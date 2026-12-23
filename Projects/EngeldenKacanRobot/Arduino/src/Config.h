#ifndef CONFIG_H
#define CONFIG_H

#include <Arduino.h>

// ==========================================
// HC-SR04 Ultrasonik Mesafe Sensörü Pinleri
// TRIG: Sensor Shield A1 S hattı
// ECHO: Sensor Shield A0 S hattı
// ==========================================
#define PIN_TRIG A1
#define PIN_ECHO A0

// ==========================================
// SG90 Servo Motor Pini (Sensör Tarama)
// ==========================================
#define PIN_SERVO A2  // Sensor Shield A2 S hattı, SG90 sinyal

// ==========================================
// L298N Çift Motor Sürücü Pinleri
// ==========================================
// Sol Motorlar
#define PIN_ENA 5   // Sol motor PWM hız kontrolü
#define PIN_IN1 6   // Sol motor ileri
#define PIN_IN2 7   // Sol motor geri

// Sağ Motorlar
#define PIN_IN3 8   // Sağ motor ileri
#define PIN_IN4 9   // Sağ motor geri
#define PIN_ENB 10  // Sağ motor enable. Servo Timer1 PWM'i kapattığı için dijital enable kullanılır.

// ==========================================
// Batarya ve Güç Yönetimi Pinleri (2S Li-Ion)
// ==========================================
#define PIN_BATTERY         A2   // Direnç bölücü üzerinden analog voltaj okuma (R1=10k, R2=10k)
#define PIN_BUZZER          4    // Korna / Sesli İkaz Buzzer Pini
#define BATTERY_VOLT_DIV    2.0f // Gerilim bölücü çarpanı (R1+R2)/R2
#define BATTERY_MIN_VOLT    6.4f // 2S Li-ion minimum deşarj kesme gerilimi (0%)
#define BATTERY_MAX_VOLT    8.4f // 2S Li-ion tam dolu şarj gerilimi (100%)

// ==========================================
// ESP32 UART köprüsü (Sensor Shield 0/1 S hattı)
// Arduino pin 1 TX -> ESP32 D21 RX
// Arduino pin 0 RX -> ESP32 D22 TX
// GND -> GND, 115200 8N1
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
// Servo Açı Parametreleri
// ==========================================
#define SERVO_CENTER_ANGLE  90
#define SERVO_RIGHT_ANGLE   20
#define SERVO_LEFT_ANGLE    160
#define SERVO_SETTLE_DELAY  80  // Hedefe vardıktan sonra ultrasonik ölçüm için kısa bekleme (ms)
#define SERVO_STEP_INTERVAL_MS 16 // Radar taraması: her 1° için bekleme. ~60°/s
#define FORWARD_CONE_MIN    70  // Ön engel kararı için tarama konisi
#define FORWARD_CONE_MAX    110

#endif // CONFIG_H
