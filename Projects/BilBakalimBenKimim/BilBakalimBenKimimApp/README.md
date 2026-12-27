# Bil Bakalım Ben Kimim

Kotlin Multiplatform + Compose uygulaması. Kameradan, galeriden veya web görselinden yüz algılar; kayıtlı kişilerle eşleştirir.

Mimari Clean Architecture katmanlarına ayrılmıştır:

- `domain`: modeller, repository arayüzleri, use case'ler, yüz eşleştirici
- `data`: yerel kayıt, web görsel indirme, yüz hizalama ve repository uygulamaları
- `presentation`: ekranlar ve ViewModel'ler
- platform kodu yalnızca `androidMain` / `iosMain` / `jvmMain` içinde durur

## Özellikler

- Kameradan yüz tarama
- Galeriden görsel tarama
- `http` / `https` adresinden web görseli tarama
- Kişi kaydı (kamera, galeri, web)
- Kayıtlı kişilerle cosine benzerliği üzerinden kimlik tespiti

Android ve masaüstünde RetinaFace + MobileFaceNet kullanılır. iOS'ta yüz algılama Vision ile yapılır.

## Çalıştırma

- Android: `./gradlew :androidApp:assembleDebug`
- Desktop: `./gradlew :desktopApp:run`
- iOS: `/iosApp` dizinini Xcode ile açıp çalıştır

## Test

- `./gradlew :shared:jvmTest`
- `./gradlew :shared:testAndroidHostTest`
