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
    // Arduino Uno Servo library owns Timer1 and disconnects PWM on pins 9 and 10.
    // analogWrite() on ENB/pin 10 then cannot hold a reliable motor-enable duty.
    // Keep speed PWM on Timer0 pins such as ENA=5, and use a digital enable on 9/10.
    // Re-assert OUTPUT because a shield or previous sketch can leave the pin as input.
    pinMode(pin, OUTPUT);
    if (pin == 9 || pin == 10) {
        digitalWrite(pin, speed > 0 ? HIGH : LOW);
    } else {
        analogWrite(pin, speed);
    }
}

void MotorDriver::driveLeft(int8_t dir, uint8_t speed) {
    _leftDir = dir;
    _leftSpeed = (dir == 0) ? 0 : speed;
    pinMode(_in1, OUTPUT);
    pinMode(_in2, OUTPUT);
    if (dir > 0) {
        digitalWrite(_in1, HIGH);
        digitalWrite(_in2, LOW);
        writeEnable(_ena, speed);
    } else if (dir < 0) {
        digitalWrite(_in1, LOW);
        digitalWrite(_in2, HIGH);
        writeEnable(_ena, speed);
    } else {
        digitalWrite(_in1, LOW);
        digitalWrite(_in2, LOW);
        writeEnable(_ena, 0);
    }
}

void MotorDriver::driveRight(int8_t dir, uint8_t speed) {
    _rightDir = dir;
    _rightSpeed = (dir == 0) ? 0 : speed;
    pinMode(_in3, OUTPUT);
    pinMode(_in4, OUTPUT);
    if (dir > 0) {
        digitalWrite(_in3, HIGH);
        digitalWrite(_in4, LOW);
        writeEnable(_enb, speed);
    } else if (dir < 0) {
        digitalWrite(_in3, LOW);
        digitalWrite(_in4, HIGH);
        writeEnable(_enb, speed);
    } else {
        digitalWrite(_in3, LOW);
        digitalWrite(_in4, LOW);
        writeEnable(_enb, 0);
    }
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

void MotorDriver::stop() {
    driveLeft(0, 0);
    driveRight(0, 0);
}
