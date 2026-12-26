#ifndef DISTANCE_SENSOR_H
#define DISTANCE_SENSOR_H

#include <Arduino.h>

// Ön mesafeyi ölçen mesafe sensörü (HC-SR04).
class DistanceSensor {
public:
    DistanceSensor(uint8_t trigPin, uint8_t echoPin);
    void begin();

    // Tek bir ham mesafe ölçümü (cm). Yankı yoksa son geçerli ölçümü korur.
    float getRawDistance();

    // Gürültüyü engellemek için ardışık ölçümler alıp medyan filtreleyen güvenli ölçüm (cm)
    float getFilteredDistance(uint8_t samples = 3);

    bool lastReadingValid() const { return _lastValid; }
    void setIdleHook(void (*hook)()) { _idleHook = hook; }

private:
    void idleWait(unsigned long ms);
    float pingOnce();

    uint8_t _trigPin;
    uint8_t _echoPin;
    unsigned long _lastPingMs;
    float _lastGoodCm;
    bool _lastValid;
    void (*_idleHook)();
    const unsigned long TIMEOUT_US = 25000; // ~4 metre maksimum menzil zaman aşımı
    const unsigned long MIN_PING_INTERVAL_MS = 60; // Mesafe sensörü (HC-SR04) iki ölçüm arasında en az 60 ms ister
};

#endif // DISTANCE_SENSOR_H
