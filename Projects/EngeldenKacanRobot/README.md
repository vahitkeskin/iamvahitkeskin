# 🤖 Engelden Kaçan Robot - UART ve ESP32 Wi-Fi Telemetri Sistemi

Bu proje, otonom engelden kaçan robotun gömülü yazılımını, Windows, macOS ve Linux uyumlu masaüstü Java Form kontrol arayüzünü ve Android Studio Kotlin Multiplatform (KMP) mobil uygulamasını **Clean Architecture** prensiplerine uygun olarak bir araya getiren kurumsal bir mimaridir.

---

## 🎨 Dinamik Tema ve Çoklu Dil Desteği

Uygulama çalışma anında tek tıkla anlık olarak arayüz temasını ve dilini değiştirir:
- **Tema Seçenekleri**: 
  - `Sistem / System` *(Varsayılan)*: İşletim sisteminin (Windows, macOS, Linux) aktif temasını algılar.
  - `Koyu / Dark`: Slate 900 tabanlı karanlık mod.
  - `Açık / Light`: Slate 100 tabanlı aydınlık mod.
- **Dil Seçenekleri**: 
  - `Sistem / System` *(Varsayılan)*: Cihazın yerel dil ayarını (Locale) kullanır.
  - `Türkçe (TR)`: Türkçe etiketler, durum mesajları ve uyarılar.
  - `English (EN)`: Uluslararası standart İngilizce terminoloji.

> **Gerçek Telemetri Prensibi**: Arayüzde sanal veya uydurma hareketler üretilmez. HC-SR04 veya Servo donanımı veri üretmediğinde ibreler ve ışınlar sabit kalır (`[SİNYAL YOK / NO SIGNAL]`), yalnızca gerçek fiziksel veriler geldiğinde hareket eder.

---

## 📂 Proje Dizin Yapısı (Clean Architecture)

```
EngeldenKacanRobot/
├── 📁 Arduino/                     # Mikrodenetleyici Gömülü Yazılımı (C++/Wire.h)
│   ├── Arduino.ino                 # Ana döngü, FSM ve UART JSON telemetri
│   ├── esp_wifi_bridge/            # Wi-Fi kartı köprüsü (ESP32, D21/D22, TCP 8080)
│   └── src/
│       ├── Config.h                # Pin, hız ve eşik tanımlamaları
│       ├── I2CComm.h/cpp           # Eski I2C katmanı (UART hattında kullanılmaz)
│       ├── DistanceSensor.h/cpp    # Mesafe sensörü ölçümü (HC-SR04)
│       ├── MotorDriver.h/cpp       # Sol teker ve sağ teker sürücüsü (L298N)
│       ├── ServoScanner.h/cpp      # Mesafeyi taşıyan servo (SG90)
│       └── IrReceiver.h/cpp        # Kızılötesi alıcı, NEC çözümü (VS1838B)
│
├── 📁 JavaForm/                    # Çapraz Platform Masaüstü (Win, Mac, Linux)
│   ├── src/com/engeldenkacan/
│   │   ├── domain/model/           # RobotTelemetry.java, RobotState.java
│   │   ├── domain/repository/      # ITelemetryRepository.java
│   │   ├── data/                   # SerialI2CBridge.java (Win/Mac/Linux donanım köprüsü)
│   │   ├── theme/                  # ThemeDetector, ThemeColors (Dark/Light/System)
│   │   ├── i18n/                   # Strings.java (TR/EN/System)
│   │   ├── presentation/view/      # MainForm, RadarCanvas, ServoGaugeCanvas, MetricCard
│   │   └── presentation/viewmodel/ # DashboardViewModel
│   ├── build.sh & run.sh           # macOS & Linux çalıştırma betikleri
│   ├── build.bat & run.bat         # Windows çalıştırma betikleri
│   └── bin/                        # Derlenmiş sınıf çıktıları
│
├── 📱 EngeldenKacanRobotMobile/    # KMP Çoklu Platform (Android, iOS, Desktop)
│   └── 🔗 Bağımsız Depo: https://github.com/vahitkeskin/EngeldenKacanRobotMobile
│       ├── androidApp/                 # Android APK çıktısı
│       ├── desktopApp/                 # KMP Desktop JVM çıktısı
│       ├── iosApp/                     # iOS Xcode projesi
│       └── shared/                     # KMP Compose Ortak Katmanı (3D, Kokpit, Telemetri)
│
├── 📁 .vscode/                     # VS Code Görev ve Çalıştırma Yapılandırması
│   ├── launch.json                 # F5 ile Java Form uygulamasını başlatma
│   └── tasks.json                  # Build ve Run görevleri
│
├── 📁 .github/workflows/           # Otomatik CI/CD Test Hattı
│   └── engelden_kacan_robot_ci.yml # Arduino, Java ve KMP otomatik derleme kontrolü
│
├── 📁 docs/                        # 2D Web Tabanlı Simülatör (simulator.html)
└── 📁 tools/                       # ESP32 Wi-Fi kurulum ve seri port izleme araçları
```

---

## 🔌 Jumper haritası

Sensör kartı (Sensor Shield V5) üzerinde her pin için **S** sinyal, **V** 5V, **G** GND'dir. Buzzer yoktur. D3, kızılötesi alıcı sinyaline ayrılmıştır.

| Parça | Teknik ad | Uç | Sensör kartı |
|:---|:---|:---|:---|
| Mesafe sensörü | HC-SR04 | VCC | herhangi bir V |
| Mesafe sensörü | HC-SR04 | GND | herhangi bir G |
| Mesafe sensörü | HC-SR04 | TRIG | A1 S |
| Mesafe sensörü | HC-SR04 | ECHO | A0 S |
| Mesafeyi taşıyan servo | SG90 | sinyal | A2 S |
| Mesafeyi taşıyan servo | SG90 | kırmızı | A2 V |
| Mesafeyi taşıyan servo | SG90 | kahverengi | A2 G |
| Motor sürücü kartı, sol teker | L298N | IN1 | D2 S |
| Motor sürücü kartı, sol teker | L298N | IN2 | D4 S |
| Motor sürücü kartı, sağ teker | L298N | IN3 | D7 S |
| Motor sürücü kartı, sağ teker | L298N | IN4 | D8 S |
| Motor sürücü kartı, teker enable | L298N | ENB | D5 S |
| Motor sürücü kartı, sol teker enable kapağı | L298N | ENA | Shield'e bağlanmaz. Karttaki ENA kapağı takılı kalır |
| Motor sürücü kartı | L298N | GND | Ana kart GND (Arduino Uno) |
| Kızılötesi alıcı | VS1838B | S | D3 S |
| Kızılötesi alıcı | VS1838B | + | D3 V |
| Kızılötesi alıcı | VS1838B | − | D3 G |
| Wi-Fi kartı | ESP32 | D21 | Shield 1 S |
| Wi-Fi kartı | ESP32 | D22 | Shield 0 S |
| Wi-Fi kartı | ESP32 | GND | Shield POWER GND |

Kızılötesi alıcı (VS1838B) NEC kumanda kodunu çözer ve telemetriye `ir` (son komut baytı, yoksa `-1`) ile `ir_n` (alınan çerçeve sayısı) olarak yazar. Kumanda tuşları tekerleri sürmez.

## 🔌 Canlı UART ve Wi-Fi Hattı

Sinyal ile doğrulanan bağlantı:

- Ana kart pin 1 S (Arduino Uno) → Wi-Fi kartı D21 (ESP32)
- Ana kart pin 0 S (Arduino Uno) → Wi-Fi kartı D22 (ESP32)
- Sensör kartı POWER GND → Wi-Fi kartı GND (ESP32)
- UART **115200 8N1**, TCP **8080**

Telemetri JSON alanları: `front`, `angle`, `state`, `left`, `right`, `vbat`, `bat`, `bat_ok`, `chg`, `usb`, `vcc`, `adc`, `ir`, `ir_n`.
Durum kodları: `0` seyir, `1` kaçınma, `2` stop, `3` manuel.

Mobil uygulama ESP32'ye TCP ile bağlanır, `WIFI:SET` ile ağı yazar, `START` / `STOP` / `DRIVE` / `SERVO` ile robotu yönetir ve canlı telemetriyi izler.
İlk kurulumda telefon `EKRobot_WiFi` ağına bağlanıp `192.168.4.1:8080` kullanır. Ev ağında ESP32 IP'si `WIFI:GET` ile görünür.

ESP32 köprüsü, NVS'te kullanıcı kaydı yoksa yerel `Arduino/esp_wifi_bridge/wifi_sta_defaults.h` dosyasındaki varsayılan STA ağına bağlanır. Bu dosya şifre içerdiği için git'e alınmaz. Sonradan USB, AP veya uygulama üzerinden `WIFI:SET:<SSID>:<SIFRE>` ile ağ değiştirilir; kayıtlı kullanıcı değerleri varsayılanın üzerine yazar. `WIFI:CLEAR` kaydı siler ve kurulum için AP'ye döner.

## 🚀 Çalıştırma Yönergeleri

### 1. Arduino Firmware Yükleme:
```bash
arduino-cli compile --fqbn arduino:avr:uno Arduino
arduino-cli upload -p /dev/cu.usbserial-1240 --fqbn arduino:avr:uno Arduino
```

### 2. Java Form Uygulamasını Başlatma:
- **macOS / Linux**:
  ```bash
  ./JavaForm/run.sh
  ```
- **Windows**:
  `JavaForm\run.bat` dosyasına çift tıklayın veya komut satırından çalıştırın:
  ```cmd
  cd JavaForm && run.bat
  ```
- **VS Code**: **F5** tuşuna basarak başlatabilirsiniz.

### 3. KMP Masaüstü ve Android Uygulamasını Başlatma:
- **KMP Desktop (Compose)**:
  ```bash
  cd EngeldenKacanRobotMobile && ./gradlew :desktopApp:run
  ```
- **Android APK Paketleme**:
  ```bash
  cd EngeldenKacanRobotMobile && ./gradlew :androidApp:assembleDebug
  ```
