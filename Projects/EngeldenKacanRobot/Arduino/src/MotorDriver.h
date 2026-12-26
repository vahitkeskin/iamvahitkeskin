#ifndef MOTOR_DRIVER_H
#define MOTOR_DRIVER_H

#include <Arduino.h>

// Sol teker ve sağ tekeri süren motor sürücü kartı (L298N).
class MotorDriver {
public:
    MotorDriver(uint8_t ena, uint8_t in1, uint8_t in2,
                uint8_t in3, uint8_t in4, uint8_t enb);
                
    void begin();
    
    void forward(uint8_t speed);
    void backward(uint8_t speed);
    void turnLeft(uint8_t speed);
    void turnRight(uint8_t speed);
    void leftOnly(uint8_t speed);
    void rightOnly(uint8_t speed);
    void stop();
    void refresh();

    uint8_t getLeftSpeed() const { return _leftSpeed; }
    uint8_t getRightSpeed() const { return _rightSpeed; }
    int8_t getLeftDir() const { return _leftDir; }
    int8_t getRightDir() const { return _rightDir; }

private:
    void writeEnable(uint8_t pin, uint8_t speed);
    void applyEnables();
    void driveLeft(int8_t dir, uint8_t speed);
    void driveRight(int8_t dir, uint8_t speed);

    uint8_t _ena, _in1, _in2;
    uint8_t _in3, _in4, _enb;
    uint8_t _leftSpeed;
    uint8_t _rightSpeed;
    int8_t _leftDir;
    int8_t _rightDir;
};

#endif // MOTOR_DRIVER_H

