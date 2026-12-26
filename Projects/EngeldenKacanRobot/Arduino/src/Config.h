#ifndef CONFIG_H
#define CONFIG_H

#include <Arduino.h>

// ==========================================
// Mesafe sensörü (HC-SR04)
// TRIG ölçümü başlatır: sensör kartı A1 S (Sensor Shield V5)
// ECHO ölçümü geri verir: sensör kartı A0 S (Sensor Shield V5)
// ==========================================
#define PIN_TRIG A1
#define PIN_ECHO A0

// ==========================================
// Mesafeyi taşıyan servo (SG90)
// Sinyal: sensör kartı A2 S (Sensor Shield V5)
// ==========================================
#define PIN_SERVO A2

// ==========================================
// Motor sürücü kartı (L298N)
// Sol teker yönü: IN1 D2 S, IN2 D4 S
// Sağ teker yönü: IN3 D7 S, IN4 D8 S
// Tekerleri açan enable: ENB D5 S
// Sol teker enable kapağı (ENA) kartta takılı kalır
// Tek enable hattı iki tekeri birlikte açar
// ==========================================
#define PIN_ENA 5
#define PIN_IN1 2
#define PIN_IN2 4
#define PIN_IN3 7
#define PIN_IN4 8
#define PIN_ENB 5

// ==========================================
// Pil ölçümü (2S 18650) ve kızılötesi alıcı (VS1838B)
// A2 hem mesafeyi taşıyan servo sinyali hem pil bölücüsüdür.
// Analog okuma sırasında servo kısa süre bırakılır.
// Kızılötesi alıcı sinyali: D3 (VS1838B)
// ==========================================
#define PIN_BATTERY         A2
#define PIN_IR              3
#define BATTERY_VOLT_DIV    2.0f
#define BATTERY_MIN_VOLT    6.0f
#define BATTERY_MAX_VOLT    8.4f
#define BATTERY_VALID_MIN   5.5f
#define BATTERY_VALID_MAX   8.8f

// ==========================================
// Wi-Fi kartı (ESP32) UART köprüsü
// Ana kart pin 1 TX -> Wi-Fi kartı D21 RX (Arduino Uno, ESP32)
// Ana kart pin 0 RX -> Wi-Fi kartı D22 TX (Arduino Uno, ESP32)
// Ortak toprak GND, 115200 8N1
// ==========================================
#define UART_BAUD_RATE      115200
#define ESP_RX_PIN          21
#define ESP_TX_PIN          22

// ==========================================
// Eşik ve Hız Parametreleri
// ==========================================
#define OBSTACLE_LIMIT_CM   25  // Bu mesafenin altında engel algılanır (cm)
#define STOP_DISTANCE_CM    15  // Kritik acil durma mesafesi (cm)

#define SPEED_CRUISE        180 // Normal seyir hızı (0-255 PWM)
#define SPEED_TURN          200 // Dönüş hızı (0-255 PWM)
#define SPEED_REVERSE       160 // Geri manevra hızı (0-255 PWM)

// ==========================================
// Mesafeyi taşıyan servo açıları (SG90)
// ==========================================
#define SERVO_CENTER_ANGLE  90
#define SERVO_RIGHT_ANGLE   20
#define SERVO_LEFT_ANGLE    160
#define SERVO_SETTLE_DELAY  80  // Hedefe vardıktan sonra ultrasonik ölçüm için kısa bekleme (ms)
#define SERVO_STEP_INTERVAL_MS 16 // Radar taraması: her 1° için bekleme. ~60°/s
#define FORWARD_CONE_MIN    70  // Ön engel kararı için tarama konisi
#define FORWARD_CONE_MAX    110

#endif // CONFIG_H
