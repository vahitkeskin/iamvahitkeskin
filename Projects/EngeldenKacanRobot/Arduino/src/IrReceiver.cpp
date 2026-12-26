#include "IrReceiver.h"

static IrReceiver* activeIrReceiver = nullptr;

IrReceiver::IrReceiver(uint8_t pin)
    : _pin(pin),
      _lastFallUs(0),
      _shift(0),
      _bitCount(0),
      _collecting(false),
      _frameReady(false),
      _frameRaw(0),
      _hasCode(false),
      _lastCommand(0),
      _lastRaw(0),
      _receiveCount(0),
      _lastAcceptMs(0) {}

void IrReceiver::begin() {
    pinMode(_pin, INPUT);
    activeIrReceiver = this;
    attachInterrupt(digitalPinToInterrupt(_pin), IrReceiver::handleInterrupt, FALLING);
}

void IrReceiver::handleInterrupt() {
    if (activeIrReceiver != nullptr) {
        activeIrReceiver->onEdge();
    }
}

void IrReceiver::onEdge() {
    uint32_t now = micros();
    uint32_t dt = now - _lastFallUs;
    _lastFallUs = now;

    if (_frameReady) {
        return;
    }

    // Uzun boşluktan sonraki ilk düşen kenar, 9 ms liderin başlangıcıdır.
    if (dt > 20000UL) {
        _collecting = false;
        _bitCount = 0;
        _shift = 0;
        return;
    }

    if (!_collecting) {
        // NEC tekrar çerçevesi: 9 ms + 2.25 ms. Son komutu koru.
        if (dt >= 10000UL && dt <= 12500UL) {
            if (_hasCode) {
                _frameRaw = _lastRaw;
                _frameReady = true;
            }
            return;
        }
        // NEC lideri: 9 ms işaret + 4.5 ms boşluk.
        if (dt >= 12500UL && dt <= 15000UL) {
            _collecting = true;
            _bitCount = 0;
            _shift = 0;
        }
        return;
    }

    uint8_t bit = 0;
    if (dt >= 900UL && dt <= 1400UL) {
        bit = 0;
    } else if (dt >= 1800UL && dt <= 2800UL) {
        bit = 1;
    } else {
        _collecting = false;
        _bitCount = 0;
        _shift = 0;
        return;
    }

    _shift |= ((uint32_t)bit << _bitCount);
    _bitCount++;
    if (_bitCount >= 32) {
        _frameRaw = _shift;
        _frameReady = true;
        _collecting = false;
        _bitCount = 0;
        _shift = 0;
    }
}

void IrReceiver::acceptFrame(uint32_t raw) {
    uint8_t command = (uint8_t)((raw >> 16) & 0xFF);
    uint8_t commandInv = (uint8_t)((raw >> 24) & 0xFF);
    if ((uint8_t)(command ^ commandInv) != 0xFF) {
        return;
    }

    unsigned long now = millis();
    if (_hasCode && command == _lastCommand && (now - _lastAcceptMs) < 180) {
        _lastAcceptMs = now;
        return;
    }

    _hasCode = true;
    _lastCommand = command;
    _lastRaw = raw;
    _receiveCount++;
    _lastAcceptMs = now;
}

void IrReceiver::update() {
    if (!_frameReady) {
        if (_collecting && (micros() - _lastFallUs) > 12000UL) {
            noInterrupts();
            _collecting = false;
            _bitCount = 0;
            _shift = 0;
            interrupts();
        }
        return;
    }

    noInterrupts();
    uint32_t raw = _frameRaw;
    _frameReady = false;
    interrupts();
    acceptFrame(raw);
}
