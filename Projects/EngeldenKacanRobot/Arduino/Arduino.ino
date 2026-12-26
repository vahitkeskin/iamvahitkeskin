/**
 * @file Arduino.ino
 * @brief Otonom Engelden Kaçan Robot - UART JSON telemetri ve kumanda
 *
 * Wi-Fi kartı (ESP32) köprüsü:
 *   Ana kart pin 1 TX -> Wi-Fi kartı D21 RX (Arduino Uno, ESP32)
 *   Ana kart pin 0 RX -> Wi-Fi kartı D22 TX (Arduino Uno, ESP32)
 *   Ortak toprak GND
 * USB Serial ile pin 0/1 paylaşılır. Wi-Fi kartı bağlıyken ana kart USB'sini çıkarın.
 */

#include "src/Config.h"
#include "src/DistanceSensor.h"
#include "src/MotorDriver.h"
#include "src/ServoScanner.h"
#include "src/IrReceiver.h"

DistanceSensor sensor(PIN_TRIG, PIN_ECHO);
MotorDriver motors(PIN_ENA, PIN_IN1, PIN_IN2, PIN_IN3, PIN_IN4, PIN_ENB);
ServoScanner scanner(PIN_SERVO);
IrReceiver irReceiver(PIN_IR);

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
float currentBatteryVoltage = 0.0f;
int currentBatteryPercent = 0;
uint8_t batteryValid = 0;
uint8_t isCharging = 0;
uint8_t isUsbPower = 0;
uint16_t currentVccMv = 0;
int currentBatteryRaw = 0;
float previousBatteryVoltage = 0.0f;
unsigned long previousBatteryRiseMs = 0;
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

uint16_t readVccMv() {
    ADMUX = _BV(REFS0) | _BV(MUX3) | _BV(MUX2) | _BV(MUX1);
    delay(3);
    ADCSRA |= _BV(ADSC);
    while (bit_is_set(ADCSRA, ADSC)) {}
    long result = ADCL;
    result |= (long)ADCH << 8;
    if (result <= 0) return 0;
    return (uint16_t)(1125300L / result);
}

int readBatteryRaw() {
    scanner.releaseForBatteryRead();
    delay(8);
    analogRead(PIN_BATTERY);
    delay(2);
    long sum = 0;
    for (uint8_t i = 0; i < 10; i++) {
        sum += analogRead(PIN_BATTERY);
        delay(1);
    }
    scanner.restoreAfterBatteryRead();
    return (int)(sum / 10);
}

float readBatteryVoltage(int raw, uint16_t vccMv) {
    if (vccMv < 3000) return 0.0f;
    float vPin = (raw / 1023.0f) * (vccMv / 1000.0f);
    return vPin * BATTERY_VOLT_DIV;
}

int calculateBatteryPercent(float vBat) {
    static const float volts[] = {6.00f, 6.40f, 6.80f, 7.00f, 7.20f, 7.40f, 7.60f, 7.80f, 8.00f, 8.20f, 8.40f};
    static const int pcts[] = {0, 5, 12, 20, 32, 45, 58, 70, 82, 92, 100};
    if (vBat <= volts[0]) return 0;
    if (vBat >= volts[10]) return 100;
    for (uint8_t i = 0; i < 10; i++) {
        if (vBat <= volts[i + 1]) {
            float t = (vBat - volts[i]) / (volts[i + 1] - volts[i]);
            return pcts[i] + (int)((pcts[i + 1] - pcts[i]) * t + 0.5f);
        }
    }
    return 0;
}

void updatePowerState() {
    currentVccMv = readVccMv();
    currentBatteryRaw = readBatteryRaw();
    float measured = readBatteryVoltage(currentBatteryRaw, currentVccMv);
    batteryValid = (measured >= BATTERY_VALID_MIN && measured <= BATTERY_VALID_MAX) ? 1 : 0;

    if (batteryValid) {
        currentBatteryVoltage = measured;
        currentBatteryPercent = calculateBatteryPercent(measured);
    } else {
        currentBatteryVoltage = 0.0f;
        currentBatteryPercent = 0;
    }

    // Pil yokken kart ayaktaysa güç USB hattından geliyordur.
    isUsbPower = (!batteryValid && currentVccMv >= 4500) ? 1 : 0;

    unsigned long now = millis();
    if (batteryValid && previousBatteryVoltage > 0.0f) {
        float delta = currentBatteryVoltage - previousBatteryVoltage;
        if (delta >= 0.06f) {
            isCharging = 1;
            previousBatteryRiseMs = now;
        } else if (delta <= -0.03f || (isCharging && (now - previousBatteryRiseMs) > 20000)) {
            isCharging = 0;
        }
    } else if (!batteryValid) {
        isCharging = 0;
    }
    if (batteryValid) {
        previousBatteryVoltage = currentBatteryVoltage;
    }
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
    Serial.print(F(",\"bat_ok\":"));
    Serial.print((int)batteryValid);
    Serial.print(F(",\"chg\":"));
    Serial.print((int)isCharging);
    Serial.print(F(",\"usb\":"));
    Serial.print((int)isUsbPower);
    Serial.print(F(",\"vcc\":"));
    Serial.print(currentVccMv / 1000.0f, 2);
    Serial.print(F(",\"adc\":"));
    Serial.print(currentBatteryRaw);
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
    Serial.print(digitalRead(PIN_ENA));
    Serial.print(F(",\"sv\":"));
    Serial.print(scanner.isAttached() ? 1 : 0);
    Serial.print(F(",\"ir\":"));
    Serial.print(irReceiver.hasCode() ? (int)irReceiver.lastCommand() : -1);
    Serial.print(F(",\"ir_n\":"));
    Serial.print(irReceiver.receiveCount());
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
    pollIrReceiver();
    maybePublishTelemetry();
    servicing = false;
}

void serviceWait(unsigned long durationMs) {
    unsigned long start = millis();
    while (millis() - start < durationMs) {
        serviceRobot();
        if (currentState == STATE_STOPPED) {
            motors.stop();
            return;
        }
        if (currentState == STATE_MANUAL_OVERRIDE) {
            motors.refresh();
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
        if (currentState == STATE_STOPPED) {
            scanner.setAngle(scanner.getCurrentAngle());
            motors.stop();
            return;
        }
        if (currentState == STATE_MANUAL_OVERRIDE) {
            scanner.setAngle(scanner.getCurrentAngle());
            motors.refresh();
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
    Serial.println(F("[Wi-Fi kartı ESP32] Ana kart pin 1 TX -> D21 RX"));
    Serial.println(F("[Wi-Fi kartı ESP32] Ana kart pin 0 RX -> D22 TX"));
    Serial.println(F("[Wi-Fi kartı ESP32] Ortak toprak GND, 115200 8N1"));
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
        } else if (strcmp(dir, "LMOTOR") == 0) {
            motors.leftOnly(spd);
        } else if (strcmp(dir, "RMOTOR") == 0) {
            motors.rightOnly(spd);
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

    sensor.begin();
    irReceiver.begin();
    sensor.setIdleHook(serviceRobot);
    motors.begin();
    scanner.begin();

    updatePowerState();

    delay(500);
    scanner.lookCenter();
    motors.stop();
    currentState = STATE_STOPPED;
    holdServo();
    sampleBeam(true);
    lastFrontDist = lastBeamDist;
    Serial.println(F("[Wi-Fi kartı ESP32] Ana kart hazir. D21/D22/GND bekleniyor."));
    Serial.println(F("[Tekerler] Acilista durduruldu. START ile seyir baslar."));
    publishTelemetry();
}

void pollIrReceiver() {
    uint32_t before = irReceiver.receiveCount();
    irReceiver.update();
    if (irReceiver.receiveCount() != before) {
        publishTelemetry();
    }
}

void loop() {
    processSerialCommands();
    recoverInvalidState();
    pollIrReceiver();

    if (millis() - lastBatteryReadTime >= 2000) {
        lastBatteryReadTime = millis();
        updatePowerState();
        // Battery read detaches the servo and can disturb Timer1 pins 9 and 10.
        motors.refresh();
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
            motors.refresh();
            updateRadarSweep();
            sampleBeam(false);
            maybePublishTelemetry();
            break;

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
