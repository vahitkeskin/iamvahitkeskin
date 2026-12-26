#ifndef IR_RECEIVER_H
#define IR_RECEIVER_H

#include <Arduino.h>

// Kızılötesi alıcı (VS1838B / TSOP 38 kHz). NEC ve uzatılmış NEC çerçevelerini çözer.
// Sinyal D3 (INT1) üzerindedir.
class IrReceiver {
public:
    explicit IrReceiver(uint8_t pin);
    void begin();
    void update();

    bool hasCode() const { return _hasCode; }
    uint8_t lastCommand() const { return _lastCommand; }
    uint32_t lastRaw() const { return _lastRaw; }
    uint32_t receiveCount() const { return _receiveCount; }

private:
    static void handleInterrupt();
    void onEdge();
    void acceptFrame(uint32_t raw);

    uint8_t _pin;
    volatile uint32_t _lastFallUs;
    volatile uint32_t _shift;
    volatile uint8_t _bitCount;
    volatile bool _collecting;
    volatile bool _frameReady;
    volatile uint32_t _frameRaw;
    volatile bool _hasCode;
    uint8_t _lastCommand;
    volatile uint32_t _lastRaw;
    uint32_t _receiveCount;
    unsigned long _lastAcceptMs;
};

#endif
