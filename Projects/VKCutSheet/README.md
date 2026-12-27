# VKCutSheet

VKCutSheet, görselleri milimetrik kesim çerçeveli baskı sayfalarına dönüştüren etkileşimli bir stüdyodur. Varsayılan iş akışı A4 kağıt üzerinde ortalanmış 20 × 20 cm çerçeve, kesikli makas kenarlığı ve kutuya tam sığdırmadır.

Canlı sürüm: [Projects/VKCutSheet/dist/index.html](https://vahitkeskin.github.io/iamvahitkeskin/Projects/VKCutSheet/dist/index.html)

## Özellikler

- A4, A5, A3, Letter ve özel kağıt ölçüleri
- Hazır ve özel kesim çerçeveleri, W/H değiştirme, otomatik ortalama
- Kenarlık aç/kapa; kesikli, noktalı ve düz stiller
- Doldur, kapla ve sığdır yerleştirme kipleri
- İlk açılışta boş kuyruk; mobilde Dosya seç ana işlemdir, seçilen görseller önizlemede görünür
- Çoklu sürükle-bırak yükleme, EXIF yön düzeltme, saydamlığı beyaza bindirme
- Kuyrukta tek tek veya toplu seçim; aynı kağıt, çerçeve, kenarlık ve sığdırma ayarları seçilenlerin hepsine uygulanır
- Canlı önizleme, yakınlaştırma ve mm/cm kılavuzları
- Tek PDF, seçilenleri tek tek PDF veya seçilenleri ZIP olarak indirme; seçilenleri yazdırma
- Açık / Kapalı / Sistem teması ve sade baskı yerleşimi
- Android ve iOS telefon/tablet yerleşimi

## Kurulum

```bash
npm install
npm run dev
```

Üretim derlemesi:

```bash
npm run typecheck
npm run build
```

GitHub Pages için `dist/` klasörü yayınlanır. PDF dosya adları `imageHH.MM.SS.mmm.pdf` biçimindedir. Yazdırırken ölçeği %100 seçin.
