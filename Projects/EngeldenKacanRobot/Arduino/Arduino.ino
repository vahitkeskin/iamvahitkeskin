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
float lastBeamDist = 400.0f;
float lastFrontDist = 400.0f;
float lastLeftDist = 400.0f;
float lastRightDist = 400.0f;
float currentBatteryVoltage = 7.84f;
int currentBatteryPercent = 85;
uint8_t isCharging = 0;
unsigned long lastTelemetryTime = 0;
unsigned long lastBatteryReadTime = 0;
unsigned long lastCommandTime = 0;
unsigned long lastBeamSampleTime = 0;
uint32_t commandCount = 0;
bool autoScanEnabled = true;
int8_t scanDir = 1;
char cmdBuf[40];
uint8_t cmdLen = 0;
bool sensorBusy = false;
bool servicing = false;
bool executingCommand = false;
uint32_t stopGeneration = 0;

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

bool stateIsValid(RobotState state) {
    return state == STATE_CRUISING ||
           state == STATE_AVOIDING ||
           state == STATE_STOPPED ||
           state == STATE_MANUAL_OVERRIDE;
}

void recoverInvalidState() {
    if (stateIsValid(currentState)) return;
    currentState = STATE_STOPPED;
    motors.stop();
    autoScanEnabled = false;
    scanner.setAngle(scanner.getCurrentAngle());
}

void publishTelemetry() {
    recoverInvalidState();
    Serial.print(F("{\"front\":"));
    Serial.print((int)lastBeamDist);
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

float readBeamDistance() {
    float distance = sensor.getRawDistance();
    if (!sensor.lastReadingValid() && lastBeamDist <= OBSTACLE_LIMIT_CM) {
        return lastBeamDist;
    }
    return distance;
}

void sampleBeam(bool force) {
    if (sensorBusy) return;
    unsigned long now = millis();
    if (!force && lastBeamSampleTime != 0 && (now - lastBeamSampleTime) < 60) {
        return;
    }
    lastBeamSampleTime = now;
    sensorBusy = true;
    lastBeamDist = readBeamDistance();
    sensorBusy = false;

    uint8_t angle = scanner.getCurrentAngle();
    if (angle >= FORWARD_CONE_MIN && angle <= FORWARD_CONE_MAX) {
        lastFrontDist = lastBeamDist;
    }
    if (angle <= (SERVO_RIGHT_ANGLE + 12)) {
        lastRightDist = lastBeamDist;
    }
    if (angle >= (SERVO_LEFT_ANGLE - 12)) {
        lastLeftDist = lastBeamDist;
    }
}

void maybePublishTelemetry() {
    if (millis() - lastTelemetryTime >= 50) {
        lastTelemetryTime = millis();
        publishTelemetry();
    }
}

void holdServo() {
    autoScanEnabled = false;
    scanner.setAngle(scanner.getCurrentAngle());
}

void startRadarSweep() {
    autoScanEnabled = true;
    uint8_t angle = scanner.getCurrentAngle();
    if (angle >= SERVO_LEFT_ANGLE) {
        scanDir = -1;
        scanner.setAngle(SERVO_RIGHT_ANGLE);
    } else if (angle <= SERVO_RIGHT_ANGLE) {
        scanDir = 1;
        scanner.setAngle(SERVO_LEFT_ANGLE);
    } else if (scanDir >= 0) {
        scanDir = 1;
        scanner.setAngle(SERVO_LEFT_ANGLE);
    } else {
        scanDir = -1;
        scanner.setAngle(SERVO_RIGHT_ANGLE);
    }
}

void updateRadarSweep() {
    if (!autoScanEnabled) {
        scanner.update();
        return;
    }

    if (scanner.atTarget()) {
        uint8_t angle = scanner.getCurrentAngle();
        if (scanDir >= 0) {
            if (angle >= SERVO_LEFT_ANGLE) {
                scanDir = -1;
                scanner.setAngle(SERVO_RIGHT_ANGLE);
            } else {
                scanner.setAngle(SERVO_LEFT_ANGLE);
            }
        } else {
            if (angle <= SERVO_RIGHT_ANGLE) {
                scanDir = 1;
                scanner.setAngle(SERVO_LEFT_ANGLE);
            } else {
                scanner.setAngle(SERVO_RIGHT_ANGLE);
            }
        }
    }
    scanner.update();
}

void serviceRobot() {
    if (servicing) return;
    servicing = true;
    processSerialCommands();
    recoverInvalidState();
    scanner.update();
    maybePublishTelemetry();
    servicing = false;
}

void serviceWait(unsigned long durationMs) {
    unsigned long start = millis();
    while (millis() - start < durationMs) {
        serviceRobot();
        if (currentState == STATE_STOPPED || currentState == STATE_MANUAL_OVERRIDE) {
            motors.stop();
            return;
        }
    }
}

bool pathBlockedAhead() {
    uint8_t angle = scanner.getCurrentAngle();
    if (angle >= FORWARD_CONE_MIN && angle <= FORWARD_CONE_MAX) {
        return lastBeamDist <= OBSTACLE_LIMIT_CM;
    }
    return lastFrontDist <= OBSTACLE_LIMIT_CM;
}

void waitForServo() {
    while (!scanner.atTarget()) {
        serviceRobot();
        if (currentState == STATE_STOPPED || currentState == STATE_MANUAL_OVERRIDE) {
            scanner.setAngle(scanner.getCurrentAngle());
            motors.stop();
            return;
        }
        sampleBeam(false);
    }
    serviceWait(SERVO_SETTLE_DELAY);
    if (currentState == STATE_STOPPED || currentState == STATE_MANUAL_OVERRIDE) return;
    sampleBeam(true);
}

void driveFor(unsigned long durationMs) {
    unsigned long start = millis();
    while (millis() - start < durationMs) {
        serviceRobot();
        sampleBeam(false);
        if (currentState != STATE_AVOIDING) {
            motors.stop();
            return;
        }
    }
}

void scanUartLink() {
    Serial.println(F("[UART] Arduino pin 1 TX -> ESP32 D21 RX"));
    Serial.println(F("[UART] Arduino pin 0 RX -> ESP32 D22 TX"));
    Serial.println(F("[UART] GND -> GND, 115200 8N1"));
    Serial.print(F("[UART] Komut sayisi: "));
    Serial.println(commandCount);
}

void trimInPlace(char* text) {
    uint8_t start = 0;
    while (text[start] == ' ' || text[start] == '\t') start++;
    if (start > 0) {
        uint8_t i = 0;
        while (text[start] != 0) {
            text[i++] = text[start++];
        }
        text[i] = 0;
    }
    uint8_t len = 0;
    while (text[len] != 0) len++;
    while (len > 0 && (text[len - 1] == ' ' || text[len - 1] == '\t')) {
        text[--len] = 0;
    }
}

void toUpperInPlace(char* text) {
    for (uint8_t i = 0; text[i] != 0; i++) {
        if (text[i] >= 'a' && text[i] <= 'z') {
            text[i] = (char)(text[i] - 32);
        }
    }
}

bool startsWith(const char* text, const char* prefix) {
    while (*prefix != 0) {
        if (*text++ != *prefix++) return false;
    }
    return true;
}

void executeCommand(char* cmd) {
    trimInPlace(cmd);
    toUpperInPlace(cmd);
    if (cmd[0] == 0) return;
    lastCommandTime = millis();
    commandCount++;

    if (strcmp(cmd, "STOP") == 0 || strcmp(cmd, "EMERGENCY") == 0 || strcmp(cmd, "ESTOP") == 0) {
        stopGeneration++;
        currentState = STATE_STOPPED;
        motors.stop();
        holdServo();
        publishTelemetry();
    } else if (strcmp(cmd, "START") == 0 || strcmp(cmd, "CRUISE") == 0 || strcmp(cmd, "MODE:AUTO") == 0) {
        uint32_t startStopGen = stopGeneration;
        motors.stop();
        sampleBeam(true);
        if (stopGeneration != startStopGen) {
            currentState = STATE_STOPPED;
            motors.stop();
            holdServo();
            publishTelemetry();
            return;
        }
        startRadarSweep();
        if (pathBlockedAhead()) {
            currentState = STATE_AVOIDING;
        } else {
            currentState = STATE_CRUISING;
            motors.forward(SPEED_CRUISE);
        }
        publishTelemetry();
    } else if (strcmp(cmd, "MODE:MANUAL") == 0) {
        currentState = STATE_MANUAL_OVERRIDE;
        motors.stop();
        startRadarSweep();
        publishTelemetry();
    } else if (startsWith(cmd, "DRIVE:")) {
        currentState = STATE_MANUAL_OVERRIDE;
        char* dir = cmd + 6;
        char* secondColon = strchr(dir, ':');
        uint8_t spd = SPEED_CRUISE;
        if (secondColon != 0) {
            *secondColon = 0;
            int parsed = atoi(secondColon + 1);
            if (parsed > 0) spd = (uint8_t)constrain(parsed, 0, 255);
        }

        if (strcmp(dir, "FWD") == 0 || strcmp(dir, "FORWARD") == 0) {
            motors.forward(spd);
        } else if (strcmp(dir, "REV") == 0 || strcmp(dir, "BACKWARD") == 0) {
            motors.backward(spd);
        } else if (strcmp(dir, "LEFT") == 0) {
            motors.turnLeft(spd);
        } else if (strcmp(dir, "RIGHT") == 0) {
            motors.turnRight(spd);
        } else {
            motors.stop();
        }
        publishTelemetry();
    } else if (startsWith(cmd, "SERVO:")) {
        int targetAngle = atoi(cmd + 6);
        targetAngle = constrain(targetAngle, 0, 180);
        autoScanEnabled = false;
        scanner.setAngle((uint8_t)targetAngle);
        publishTelemetry();
    } else if (startsWith(cmd, "BUZZER") || startsWith(cmd, "HORN")) {
        digitalWrite(PIN_BUZZER, HIGH);
        delay(150);
        digitalWrite(PIN_BUZZER, LOW);
    } else if (strcmp(cmd, "UART:SCAN") == 0 || strcmp(cmd, "SCAN") == 0 || strcmp(cmd, "I2C:SCAN") == 0) {
        scanUartLink();
    } else if (strcmp(cmd, "PINS") == 0) {
        publishTelemetry();
    }
}

void processSerialCommands() {
    if (executingCommand) return;
    while (Serial.available()) {
        char c = (char)Serial.read();
        if (c == '\n' || c == '\r') {
            if (cmdLen > 0) {
                cmdBuf[cmdLen] = 0;
                executingCommand = true;
                executeCommand(cmdBuf);
                executingCommand = false;
                cmdLen = 0;
                if (currentState == STATE_STOPPED) {
                    motors.stop();
                }
            }
        } else if (cmdLen < sizeof(cmdBuf) - 1) {
            cmdBuf[cmdLen++] = c;
        } else {
            cmdLen = 0;
        }
    }
}

void setup() {
    Serial.begin(115200);

    pinMode(PIN_BUZZER, OUTPUT);
    digitalWrite(PIN_BUZZER, LOW);

    sensor.begin();
    sensor.setIdleHook(serviceRobot);
    motors.begin();
    scanner.begin();

    currentBatteryVoltage = readBatteryVoltage();
    currentBatteryPercent = calculateBatteryPercent(currentBatteryVoltage);

    delay(500);
    scanner.lookCenter();
    motors.stop();
    currentState = STATE_STOPPED;
    holdServo();
    sampleBeam(true);
    lastFrontDist = lastBeamDist;
    Serial.println(F("[UART] Arduino hazir. ESP32 D21/D22/GND bekleniyor."));
    Serial.println(F("[UART] Acilista motorlar durduruldu. START ile seyir baslar."));
    publishTelemetry();
}

void loop() {
    processSerialCommands();
    recoverInvalidState();

    if (millis() - lastBatteryReadTime >= 2000) {
        lastBatteryReadTime = millis();
        currentBatteryVoltage = readBatteryVoltage();
        currentBatteryPercent = calculateBatteryPercent(currentBatteryVoltage);
    }

    switch (currentState) {
        case STATE_CRUISING: {
            updateRadarSweep();
            sampleBeam(false);
            if (currentState != STATE_CRUISING) break;
            maybePublishTelemetry();

            if (lastFrontDist <= OBSTACLE_LIMIT_CM) {
                motors.stop();
                currentState = STATE_AVOIDING;
                autoScanEnabled = false;
                publishTelemetry();
            } else {
                motors.forward(SPEED_CRUISE);
            }
            break;
        }

        case STATE_AVOIDING: {
            motors.stop();
            autoScanEnabled = false;
            serviceWait(80);
            if (currentState != STATE_AVOIDING) break;

            sampleBeam(true);
            if (currentState != STATE_AVOIDING) break;
            if (pathBlockedAhead()) {
                motors.backward(SPEED_REVERSE);
                publishTelemetry();
                driveFor(500);
                motors.stop();
            }
            if (currentState != STATE_AVOIDING) break;

            scanner.lookRight();
            waitForServo();
            if (currentState != STATE_AVOIDING) break;
            sensorBusy = true;
            lastRightDist = sensor.getFilteredDistance(3);
            sensorBusy = false;
            if (currentState != STATE_AVOIDING) break;
            if (!sensor.lastReadingValid()) lastRightDist = lastBeamDist;
            lastBeamDist = lastRightDist;
            publishTelemetry();

            scanner.lookLeft();
            waitForServo();
            if (currentState != STATE_AVOIDING) break;
            sensorBusy = true;
            lastLeftDist = sensor.getFilteredDistance(3);
            sensorBusy = false;
            if (currentState != STATE_AVOIDING) break;
            if (!sensor.lastReadingValid()) lastLeftDist = lastBeamDist;
            lastBeamDist = lastLeftDist;
            publishTelemetry();

            scanner.lookCenter();
            waitForServo();
            if (currentState != STATE_AVOIDING) break;
            sampleBeam(true);
            lastFrontDist = lastBeamDist;
            publishTelemetry();

            if (lastRightDist < OBSTACLE_LIMIT_CM && lastLeftDist < OBSTACLE_LIMIT_CM) {
                motors.backward(SPEED_REVERSE);
                publishTelemetry();
                driveFor(500);
                if (currentState != STATE_AVOIDING) break;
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
            if (currentState != STATE_AVOIDING) break;

            motors.stop();
            sampleBeam(true);
            lastFrontDist = lastBeamDist;
            publishTelemetry();
            serviceWait(100);
            if (currentState != STATE_AVOIDING) break;
            if (pathBlockedAhead()) {
                currentState = STATE_AVOIDING;
            } else {
                currentState = STATE_CRUISING;
                startRadarSweep();
            }
            publishTelemetry();
            break;
        }

        case STATE_MANUAL_OVERRIDE:
        case STATE_STOPPED:
            updateRadarSweep();
            sampleBeam(false);
            maybePublishTelemetry();
            break;

        default:
            currentState = STATE_STOPPED;
            motors.stop();
            holdServo();
            break;
    }
}
