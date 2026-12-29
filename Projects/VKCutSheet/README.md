# VKCutSheet

VKCutSheet, görselleri milimetrik kesim çerçeveli baskı sayfalarına dönüştüren etkileşimli bir stüdyodur. Varsayılan iş akışı A4 kağıt üzerinde ortalanmış 20 × 20 cm çerçeve, kesikli makas kenarlığı ve kutuya tam sığdırmadır.

Canlı sürüm: [Projects/VKCutSheet/dist/index.html](https://vahitkeskin.github.io/iamvahitkeskin/Projects/VKCutSheet/dist/index.html)

## Özellikler

- İki çıktı türü: seçilen kağıt üzerinde PDF veya kağıt olmadan belirlenen genişlik ve yükseklikte PNG ya da PDF
- A4, A5, A3, Letter ve özel kağıt ölçüleri
- Hazır ve özel kesim çerçeveleri, W/H değiştirme, otomatik ortalama
- Kenarlık aç/kapa; kesikli, noktalı ve düz stiller
- Doldur, kapla ve sığdır yerleştirme kipleri
- İlk açılışta boş kuyruk; mobilde Dosya seç ana işlemdir, seçilen görseller önizlemede görünür
- Çoklu sürükle-bırak yükleme, EXIF yön düzeltme, saydamlığı beyaza bindirme
- Kuyrukta tek tek veya toplu seçim; aynı kağıt, çerçeve, kenarlık ve sığdırma ayarları seçilenlerin hepsine uygulanır
- Canlı önizleme, yakınlaştırma ve mm/cm kılavuzları
- Tek dosya, seçilenleri tek tek veya seçilenleri ZIP olarak PDF ya da PNG indirme; seçilenleri yazdırma
- Açık / Koyu / Sistem teması, cam görünümlü arayüz ve hafif renkli animasyonlu arka plan
- Türkçe, İngilizce ve Arapça dil desteği; varsayılan dil cihaz dilidir, desteklenmiyorsa İngilizce kullanılır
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

Sürüm `version.json` içinde tutulur. Kaynak kod değiştikten sonra `npm run build` çalıştırıldığında sürüm 1 artar (v1.0.0, v1.0.1 … v1.0.99, v1.1.0).

GitHub Pages için `dist/` klasörü yayınlanır. Dosya adları `imageHH.MM.SS.mmm.pdf` veya `imageHH.MM.SS.mmm.png` biçimindedir. PNG dosyaları 300 DPI ile üretilir ve ölçü bilgisini içinde taşır; çok büyük ölçülerde tarayıcı sınırları için çözünürlük düşürülür. Yazdırırken ölçeği %100 seçin.
