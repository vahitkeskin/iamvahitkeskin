/**
 * @file Arduino.ino
 * @brief Otonom Engelden Kaçan Robot - UART JSON telemetri ve kumanda
 *
 * ESP32 köprüsü:
 *   Arduino pin 1 (TX) -> ESP32 D21 (RX)
 *   Arduino pin 0 (RX) -> ESP32 D22 (TX)
 *   GND -> GND
 * USB Serial ile pin 0/1 paylaşılır. ESP32 bağlıyken Arduino USB'sini çıkarın.
 */

#include "src/Config.h"
#include "src/DistanceSensor.h"
#include "src/MotorDriver.h"
#include "src/ServoScanner.h"

DistanceSensor sensor(PIN_TRIG, PIN_ECHO);
MotorDriver motors(PIN_ENA, PIN_IN1, PIN_IN2, PIN_IN3, PIN_IN4, PIN_ENB);
ServoScanner scanner(PIN_SERVO);

enum RobotState {
    STATE_CRUISING        = 0,
    STATE_AVOIDING        = 1,
    STATE_STOPPED         = 2,
    STATE_MANUAL_OVERRIDE = 3
};

// USB Serial acilinca Uno resetlenir. Cruise ile baslamak tekerlekleri surer.
RobotState currentState = STATE_STOPPED;
float lastFrontDist = 400.0f;
float lastLeftDist = 400.0f;
float lastRightDist = 400.0f;
float currentBatteryVoltage = 7.84f;
int currentBatteryPercent = 85;
uint8_t isCharging = 0;
unsigned long lastTelemetryTime = 0;
unsigned long lastBatteryReadTime = 0;
unsigned long lastCommandTime = 0;
uint32_t commandCount = 0;

float readBatteryVoltage() {
    int raw = analogRead(PIN_BATTERY);
    float vPin = (raw / 1023.0f) * 5.0f;
    float vBat = vPin * BATTERY_VOLT_DIV;
    if (vBat < 2.0f) return 7.84f;
    return vBat;
}

int calculateBatteryPercent(float vBat) {
    if (vBat >= BATTERY_MAX_VOLT) return 100;
    if (vBat <= BATTERY_MIN_VOLT) return 0;
    return (int)(((vBat - BATTERY_MIN_VOLT) / (BATTERY_MAX_VOLT - BATTERY_MIN_VOLT)) * 100.0f);
}

void publishTelemetry() {
    Serial.print(F("{\"front\":"));
    Serial.print((int)lastFrontDist);
    Serial.print(F(",\"angle\":"));
    Serial.print(scanner.getCurrentAngle());
    Serial.print(F(",\"state\":"));
    Serial.print((int)currentState);
    Serial.print(F(",\"left\":"));
    Serial.print((int)lastLeftDist);
    Serial.print(F(",\"right\":"));
    Serial.print((int)lastRightDist);
    Serial.print(F(",\"vbat\":"));
    Serial.print(currentBatteryVoltage, 2);
    Serial.print(F(",\"bat\":"));
    Serial.print(currentBatteryPercent);
    Serial.print(F(",\"chg\":"));
    Serial.print((int)isCharging);
    long uartAge = (lastCommandTime > 0) ? (long)(millis() - lastCommandTime) : -1;
    Serial.print(F(",\"uart\":"));
    Serial.print(uartAge);
    Serial.print(F(",\"uart_pkts\":"));
    Serial.print(commandCount);
    Serial.print(F(",\"ml\":"));
    Serial.print((int)motors.getLeftSpeed());
    Serial.print(F(",\"mr\":"));
    Serial.print((int)motors.getRightSpeed());
    Serial.print(F(",\"ld\":"));
    Serial.print((int)motors.getLeftDir());
    Serial.print(F(",\"rd\":"));
    Serial.print((int)motors.getRightDir());
    Serial.print(F(",\"in1\":"));
    Serial.print(digitalRead(PIN_IN1));
    Serial.print(F(",\"in2\":"));
    Serial.print(digitalRead(PIN_IN2));
    Serial.print(F(",\"in3\":"));
    Serial.print(digitalRead(PIN_IN3));
    Serial.print(F(",\"in4\":"));
    Serial.print(digitalRead(PIN_IN4));
    Serial.print(F(",\"enb\":"));
    Serial.print(digitalRead(PIN_ENB));
    Serial.print(F(",\"ena\":"));
    Serial.print((int)motors.getLeftSpeed());
    Serial.print(F(",\"sv\":"));
    Serial.print(scanner.isAttached() ? 1 : 0);
    Serial.println(F("}"));
}

void waitForServo() {
    while (!scanner.atTarget()) {
        processSerialCommands();
        if (currentState == STATE_STOPPED) {
            scanner.setAngle(scanner.getCurrentAngle());
            break;
        }
        scanner.update();
        if (millis() - lastTelemetryTime >= 50) {
            lastTelemetryTime = millis();
            publishTelemetry();
        }
    }
    delay(SERVO_SETTLE_DELAY);
}

void driveFor(unsigned long durationMs) {
    unsigned long start = millis();
    while (millis() - start < durationMs) {
        processSerialCommands();
        scanner.update();
        if (currentState != STATE_AVOIDING) {
            motors.stop();
            return;
        }
        if (millis() - lastTelemetryTime >= 50) {
            lastTelemetryTime = millis();
            publishTelemetry();
        }
    }
}

float readFrontDistance() {
    float distance = sensor.getRawDistance();
    if (!sensor.lastReadingValid() && lastFrontDist <= OBSTACLE_LIMIT_CM) {
        return lastFrontDist;
    }
    return distance;
}

void scanUartLink() {
    Serial.println(F("[UART] Arduino pin 1 TX -> ESP32 D21 RX"));
    Serial.println(F("[UART] Arduino pin 0 RX -> ESP32 D22 TX"));
    Serial.println(F("[UART] GND -> GND, 115200 8N1"));
    Serial.print(F("[UART] Komut sayisi: "));
    Serial.println(commandCount);
}

void executeCommand(String cmd) {
    cmd.trim();
    if (cmd.length() == 0) return;
    cmd.toUpperCase();
    lastCommandTime = millis();
    commandCount++;

    if (cmd == "STOP" || cmd == "EMERGENCY" || cmd == "ESTOP") {
        currentState = STATE_STOPPED;
        motors.stop();
        scanner.setAngle(scanner.getCurrentAngle());
        publishTelemetry();
    } else if (cmd == "START" || cmd == "CRUISE" || cmd == "MODE:AUTO") {
        currentState = STATE_CRUISING;
        motors.forward(SPEED_CRUISE);
        publishTelemetry();
    } else if (cmd == "MODE:MANUAL") {
        currentState = STATE_MANUAL_OVERRIDE;
        motors.stop();
        publishTelemetry();
    } else if (cmd.startsWith("DRIVE:")) {
        currentState = STATE_MANUAL_OVERRIDE;
        int firstColon = cmd.indexOf(':');
        int secondColon = cmd.indexOf(':', firstColon + 1);
        String dir = (secondColon > 0) ? cmd.substring(firstColon + 1, secondColon) : cmd.substring(firstColon + 1);
        uint8_t spd = SPEED_CRUISE;
        if (secondColon > 0) {
            spd = cmd.substring(secondColon + 1).toInt();
            if (spd == 0) spd = SPEED_CRUISE;
        }

        if (dir == "FWD" || dir == "FORWARD") {
            motors.forward(spd);
        } else if (dir == "REV" || dir == "BACKWARD") {
            motors.backward(spd);
        } else if (dir == "LEFT") {
            motors.turnLeft(spd);
        } else if (dir == "RIGHT") {
            motors.turnRight(spd);
        } else {
            motors.stop();
        }
        publishTelemetry();
    } else if (cmd.startsWith("SERVO:")) {
        int targetAngle = cmd.substring(6).toInt();
        targetAngle = constrain(targetAngle, 0, 180);
        scanner.setAngle(targetAngle);
        publishTelemetry();
    } else if (cmd.startsWith("BUZZER") || cmd.startsWith("HORN")) {
        digitalWrite(PIN_BUZZER, HIGH);
        delay(150);
        digitalWrite(PIN_BUZZER, LOW);
    } else if (cmd == "UART:SCAN" || cmd == "SCAN" || cmd == "I2C:SCAN") {
        scanUartLink();
    } else if (cmd == "PINS") {
        publishTelemetry();
    }
}

void processSerialCommands() {
    if (!Serial.available()) return;
    String cmd = Serial.readStringUntil('\n');
    executeCommand(cmd);
}

void setup() {
    Serial.begin(115200);

    pinMode(PIN_BUZZER, OUTPUT);
    digitalWrite(PIN_BUZZER, LOW);

    sensor.begin();
    motors.begin();
    scanner.begin();

    currentBatteryVoltage = readBatteryVoltage();
    currentBatteryPercent = calculateBatteryPercent(currentBatteryVoltage);

    delay(500);
    scanner.lookCenter();
    motors.stop();
    currentState = STATE_STOPPED;
    lastFrontDist = readFrontDistance();
    Serial.println(F("[UART] Arduino hazir. ESP32 D21/D22/GND bekleniyor."));
    Serial.println(F("[UART] Acilista motorlar durduruldu. START ile seyir baslar."));
    publishTelemetry();
}

void loop() {
    processSerialCommands();
    scanner.update();

    if (millis() - lastBatteryReadTime >= 2000) {
        lastBatteryReadTime = millis();
        currentBatteryVoltage = readBatteryVoltage();
        currentBatteryPercent = calculateBatteryPercent(currentBatteryVoltage);
    }

    if (millis() - lastTelemetryTime >= 50) {
        lastTelemetryTime = millis();
        if (currentState != STATE_CRUISING && currentState != STATE_AVOIDING) {
            lastFrontDist = readFrontDistance();
        }
        publishTelemetry();
    }

    switch (currentState) {
        case STATE_CRUISING: {
            lastFrontDist = readFrontDistance();

            if (lastFrontDist <= OBSTACLE_LIMIT_CM) {
                motors.stop();
                currentState = STATE_AVOIDING;
                publishTelemetry();
            } else {
                motors.forward(SPEED_CRUISE);
            }
            break;
        }

        case STATE_AVOIDING: {
            motors.stop();
            delay(80);

            lastFrontDist = readFrontDistance();
            if (lastFrontDist <= OBSTACLE_LIMIT_CM) {
                motors.backward(SPEED_REVERSE);
                publishTelemetry();
                driveFor(500);
                motors.stop();
            }
            if (currentState != STATE_AVOIDING) break;

            scanner.lookRight();
            waitForServo();
            if (currentState != STATE_AVOIDING) break;
            publishTelemetry();
            lastRightDist = sensor.getFilteredDistance(3);
            if (!sensor.lastReadingValid()) lastRightDist = 0;
            publishTelemetry();

            scanner.lookLeft();
            waitForServo();
            if (currentState != STATE_AVOIDING) break;
            publishTelemetry();
            lastLeftDist = sensor.getFilteredDistance(3);
            if (!sensor.lastReadingValid()) lastLeftDist = 0;
            publishTelemetry();

            scanner.lookCenter();
            waitForServo();
            if (currentState != STATE_AVOIDING) break;
            lastFrontDist = readFrontDistance();
            publishTelemetry();

            if (lastRightDist < OBSTACLE_LIMIT_CM && lastLeftDist < OBSTACLE_LIMIT_CM) {
                motors.backward(SPEED_REVERSE);
                publishTelemetry();
                driveFor(500);
                motors.turnRight(SPEED_TURN);
                publishTelemetry();
                driveFor(800);
            } else if (lastRightDist >= lastLeftDist) {
                motors.turnRight(SPEED_TURN);
                publishTelemetry();
                driveFor(800);
            } else {
                motors.turnLeft(SPEED_TURN);
                publishTelemetry();
                driveFor(800);
            }

            motors.stop();
            lastFrontDist = readFrontDistance();
            publishTelemetry();
            delay(100);
            if (lastFrontDist <= OBSTACLE_LIMIT_CM) {
                currentState = STATE_AVOIDING;
            } else {
                currentState = STATE_CRUISING;
            }
            publishTelemetry();
            break;
        }

        case STATE_MANUAL_OVERRIDE:
        case STATE_STOPPED:
            break;
    }
}
