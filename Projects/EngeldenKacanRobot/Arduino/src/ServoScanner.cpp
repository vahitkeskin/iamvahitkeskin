#include "ServoScanner.h"
#include "Config.h"

ServoScanner::ServoScanner(uint8_t pin)
    : _pin(pin),
      _currentAngle(SERVO_CENTER_ANGLE),
      _targetAngle(SERVO_CENTER_ANGLE),
      _lastStepMs(0) {}

void ServoScanner::begin() {
    pinMode(_pin, OUTPUT);
    _servo.attach(_pin, 544, 2400);
    _currentAngle = SERVO_CENTER_ANGLE;
    _targetAngle = SERVO_CENTER_ANGLE;
    _servo.write(_currentAngle);
    delay(SERVO_SETTLE_DELAY);
}

void ServoScanner::setAngle(uint8_t angle) {
    if (angle > 180) angle = 180;
    _targetAngle = angle;
}

void ServoScanner::update() {
    if (_currentAngle == _targetAngle) return;

    unsigned long now = millis();
    if (_lastStepMs != 0 && (now - _lastStepMs) < SERVO_STEP_INTERVAL_MS) return;
    _lastStepMs = now;

    if (_currentAngle < _targetAngle) {
        _currentAngle++;
    } else {
        _currentAngle--;
    }
    _servo.write(_currentAngle);
}

void ServoScanner::releaseForBatteryRead() {
    if (_servo.attached()) {
        _servo.detach();
    }
    pinMode(_pin, INPUT);
}

void ServoScanner::restoreAfterBatteryRead() {
    pinMode(_pin, OUTPUT);
    _servo.attach(_pin, 544, 2400);
    _servo.write(_currentAngle);
}

void ServoScanner::lookCenter() {
    setAngle(SERVO_CENTER_ANGLE);
}

void ServoScanner::lookRight() {
    setAngle(SERVO_RIGHT_ANGLE);
}

void ServoScanner::lookLeft() {
    setAngle(SERVO_LEFT_ANGLE);
}
