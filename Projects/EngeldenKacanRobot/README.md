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
│   ├── esp_wifi_bridge/            # ESP32 Wi-Fi <-> UART köprüsü (D21/D22, TCP 8080)
│   └── src/
│       ├── Config.h                # Pin, hız ve eşik tanımlamaları
│       ├── I2CComm.h/cpp           # Eski I2C katmanı (UART hattında kullanılmaz)
│       ├── DistanceSensor.h/cpp    # HC-SR04 medyan filtreli mesafe ölçümü
│       ├── MotorDriver.h/cpp       # L298N H-Köprüsü motor hız/yön sürücüsü
│       └── ServoScanner.h/cpp      # SG90 servo motor açı ve tarama sürücüsü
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

## 🔌 Canlı UART ve Wi-Fi Hattı

Sinyal ile doğrulanan bağlantı:

- Sensor Shield **1 / S** → ESP32 **D21** (Arduino TX → ESP32 RX)
- Sensor Shield **0 / S** → ESP32 **D22** (Arduino RX → ESP32 TX)
- Sensor Shield **GND** → ESP32 **GND**
- UART **115200 8N1**, TCP **8080**

Telemetri JSON alanları: `front`, `angle`, `state`, `left`, `right`, `vbat`, `bat`, `bat_ok`, `chg`, `usb`, `vcc`, `adc`.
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
