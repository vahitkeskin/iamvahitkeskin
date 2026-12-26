#include "MotorDriver.h"

MotorDriver::MotorDriver(uint8_t ena, uint8_t in1, uint8_t in2,
                         uint8_t in3, uint8_t in4, uint8_t enb)
    : _ena(ena), _in1(in1), _in2(in2),
      _in3(in3), _in4(in4), _enb(enb),
      _leftSpeed(0), _rightSpeed(0),
      _leftDir(0), _rightDir(0) {}

void MotorDriver::begin() {
    pinMode(_ena, OUTPUT);
    pinMode(_in1, OUTPUT);
    pinMode(_in2, OUTPUT);

    pinMode(_in3, OUTPUT);
    pinMode(_in4, OUTPUT);
    pinMode(_enb, OUTPUT);

    stop();
}

void MotorDriver::writeEnable(uint8_t pin, uint8_t speed) {
    // A low 2S pack cannot start the wheels through a partial enable duty.
    // Motor sürücü kartı (L298N) enable hattını, o teker hareket ederken tam aç.
    pinMode(pin, OUTPUT);
    digitalWrite(pin, speed > 0 ? HIGH : LOW);
}

void MotorDriver::applyEnables() {
    if (_ena == _enb) {
        bool moving = (_leftDir != 0) || (_rightDir != 0);
        writeEnable(_ena, moving ? 255 : 0);
        return;
    }
    writeEnable(_ena, _leftDir != 0 ? _leftSpeed : 0);
    writeEnable(_enb, _rightDir != 0 ? _rightSpeed : 0);
}

void MotorDriver::driveLeft(int8_t dir, uint8_t speed) {
    _leftDir = dir;
    _leftSpeed = (dir == 0) ? 0 : speed;
    pinMode(_in1, OUTPUT);
    pinMode(_in2, OUTPUT);
    if (dir > 0) {
        digitalWrite(_in1, HIGH);
        digitalWrite(_in2, LOW);
    } else if (dir < 0) {
        digitalWrite(_in1, LOW);
        digitalWrite(_in2, HIGH);
    } else {
        digitalWrite(_in1, LOW);
        digitalWrite(_in2, LOW);
    }
    applyEnables();
}

void MotorDriver::driveRight(int8_t dir, uint8_t speed) {
    _rightDir = dir;
    _rightSpeed = (dir == 0) ? 0 : speed;
    pinMode(_in3, OUTPUT);
    pinMode(_in4, OUTPUT);
    if (dir > 0) {
        digitalWrite(_in3, HIGH);
        digitalWrite(_in4, LOW);
    } else if (dir < 0) {
        digitalWrite(_in3, LOW);
        digitalWrite(_in4, HIGH);
    } else {
        digitalWrite(_in3, LOW);
        digitalWrite(_in4, LOW);
    }
    applyEnables();
}

void MotorDriver::forward(uint8_t speed) {
    driveLeft(1, speed);
    driveRight(1, speed);
}

void MotorDriver::backward(uint8_t speed) {
    driveLeft(-1, speed);
    driveRight(-1, speed);
}

void MotorDriver::turnLeft(uint8_t speed) {
    driveLeft(-1, speed);
    driveRight(1, speed);
}

void MotorDriver::turnRight(uint8_t speed) {
    driveLeft(1, speed);
    driveRight(-1, speed);
}

void MotorDriver::leftOnly(uint8_t speed) {
    driveRight(0, 0);
    driveLeft(1, speed);
}

void MotorDriver::rightOnly(uint8_t speed) {
    driveLeft(0, 0);
    driveRight(1, speed);
}

void MotorDriver::stop() {
    driveLeft(0, 0);
    driveRight(0, 0);
}

void MotorDriver::refresh() {
    driveLeft(_leftDir, _leftSpeed);
    driveRight(_rightDir, _rightSpeed);
}
