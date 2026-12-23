#include "DistanceSensor.h"

DistanceSensor::DistanceSensor(uint8_t trigPin, uint8_t echoPin)
    : _trigPin(trigPin),
      _echoPin(echoPin),
      _lastPingMs(0),
      _lastGoodCm(400.0f),
      _lastValid(false),
      _idleHook(0) {}

void DistanceSensor::idleWait(unsigned long ms) {
    unsigned long start = millis();
    while (millis() - start < ms) {
        if (_idleHook) _idleHook();
    }
}

void DistanceSensor::begin() {
    pinMode(_trigPin, OUTPUT);
    pinMode(_echoPin, INPUT);
    digitalWrite(_trigPin, LOW);
}

float DistanceSensor::pingOnce() {
    unsigned long now = millis();
    if (_lastPingMs != 0 && (now - _lastPingMs) < MIN_PING_INTERVAL_MS) {
        idleWait(MIN_PING_INTERVAL_MS - (now - _lastPingMs));
    }
    _lastPingMs = millis();

    digitalWrite(_trigPin, LOW);
    delayMicroseconds(2);
    digitalWrite(_trigPin, HIGH);
    delayMicroseconds(10);
    digitalWrite(_trigPin, LOW);

    unsigned long duration = pulseIn(_echoPin, HIGH, TIMEOUT_US);
    if (duration == 0) {
        return -1.0f;
    }

    float distance = (duration * 0.0343f) / 2.0f;
    if (distance < 2.0f) distance = 2.0f;
    if (distance > 400.0f) distance = 400.0f;
    return distance;
}

float DistanceSensor::getRawDistance() {
    float distance = pingOnce();
    if (distance < 0.0f) {
        distance = pingOnce();
    }

    if (distance < 0.0f) {
        _lastValid = false;
        // Zaman aşımını boş yol sayma. Son gerçek yankıyı koru.
        return _lastGoodCm;
    }

    _lastValid = true;
    _lastGoodCm = distance;
    return distance;
}

float DistanceSensor::getFilteredDistance(uint8_t samples) {
    if (samples < 1) samples = 1;
    if (samples > 7) samples = 7;

    float readings[7];
    uint8_t valid = 0;
    for (uint8_t i = 0; i < samples; i++) {
        float distance = pingOnce();
        if (distance < 0.0f) {
            distance = pingOnce();
        }
        if (distance >= 0.0f) {
            readings[valid++] = distance;
        }
        idleWait(10);
    }

    if (valid == 0) {
        _lastValid = false;
        return _lastGoodCm;
    }

    for (uint8_t i = 0; i < valid - 1; i++) {
        for (uint8_t j = i + 1; j < valid; j++) {
            if (readings[i] > readings[j]) {
                float temp = readings[i];
                readings[i] = readings[j];
                readings[j] = temp;
            }
        }
    }

    _lastValid = true;
    _lastGoodCm = readings[valid / 2];
    return _lastGoodCm;
}
