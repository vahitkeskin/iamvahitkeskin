#ifndef SERVO_SCANNER_H
#define SERVO_SCANNER_H

#include <Arduino.h>
#include <Servo.h>

// Mesafe sensörünü taşıyan servo (SG90).
class ServoScanner {
public:
    ServoScanner(uint8_t pin);
    void begin();

    void lookCenter();
    void lookRight();
    void lookLeft();
    void setAngle(uint8_t angle);
    void update();
    void releaseForBatteryRead();
    void restoreAfterBatteryRead();
    bool atTarget() const { return _currentAngle == _targetAngle; }
    uint8_t getCurrentAngle() const { return _currentAngle; }
    uint8_t getTargetAngle() const { return _targetAngle; }
    bool isAttached() { return _servo.attached(); }

private:
    void writeCurrent();

    uint8_t _pin;
    uint8_t _currentAngle;
    uint8_t _targetAngle;
    unsigned long _lastStepMs;
    Servo _servo;
};

#endif // SERVO_SCANNER_H
