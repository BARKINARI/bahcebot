# BahçeBot

İlkokul 4. sınıf (9–10 yaş) öğrencilerine **sıralama, yön verme, hata ayıklama, tekrar ve zamanlama** becerilerini öğreten, internetsiz çalışan Türkçe web oyunu.

## Proje Bağlamı

- **Ders:** Selçuk Üniversitesi Teknoloji Fakültesi, Bilgisayar Mühendisliği — Topluma Hizmet Uygulamaları
- **Danışman:** Prof. Dr. Nurettin Doğan
- **Uygulama Okulu:** Abidin Saniye Erçal İlkokulu (Konya / Selçuklu), 4. sınıf · Sınıf Öğretmeni: Yavuz Arı
- **Ekip:** Bilal Yılmaz (Koordinatör), Ahmet Burhan Kayalı, Hakan Tekelioğlu, Barkın Arı
- **Uygulama Biçimi:** 1 ders saati (5 dk ön test · 5 dk tanıtım · 20 dk oyun · 5 dk son test + öğretmen görüşü)

## Tasarım Kısıtları (Değiştirirken Koru)

- **Sıfır bağımlılık:** Saf HTML, CSS ve ES5/vanilla JS. Build adımı, paket yöneticisi veya sunucu yok.
- **İnternetsiz kullanım:** `index.html` doğrudan `file://` ile açılır; HTTP üzerinden açılınca `sw.js` çevrimdışı önbelleğe alır.
- **Yerel kayıt:** Tek oyuncu modunda ad girişi yoktur. Sınıf modundaki ad soyadlar ve oyun sonuçları tarayıcının `localStorage` alanında saklanır. Oyun hesap veya veritabanı gerektirmez.
- **Deterministik motor:** Hareketli engeller (kedi, kötü robot) dahil tüm simülasyon %100 deterministiktir; aynı komut dizisi her seferinde aynı sonucu verir.
- **4. sınıf erişilebilirliği:** Sürükle-bırak yerine büyük dokunmatik düğmeler, kısa Türkçe geri bildirimler ve çarpılan komutun numarasını gösteren hata mesajları.

## Dosya Haritası

| Dosya | Sorumluluk |
|---|---|
| `index.html` | Mod seçimi, seviyeler, oyun, sınıf listesi ve sonuç ekranları |
| `js/engine.js` | DOM bağımsız oyun motoru (UMD: `window.BahceBotEngine` / `module.exports`) |
| `js/levels.js` | 12 seviyenin haritaları, komut izinleri, hareketli engelleri ve yönergeleri |
| `js/app.js` | Ekran akışı, SVG sprite'lar, animasyonlar, komut editörü, `localStorage`, öğretmen ekranı |
| `js/sound.js` | Harici dosya gerektirmeyen Web Audio efektleri |
| `css/style.css` | Dinamik `--w`/`--h` tahta ölçekleme, responsive düzen, `prefers-reduced-motion` |
| `sw.js`, `manifest.webmanifest`, `icon.svg` | PWA çevrimdışı önbellek ve simge |
| `tests/engine.test.js` | Node.js motor, çarpışma ve 12 seviye doğrulama testleri |

## Oyun Mekaniği ve Veri Sözleşmesi

### Komutlar (`allowed`)
- `forward` (`↑`): Baktığı yönde 1 kare ilerle.
- `left` (`←`) / `right` (`→`): Olduğu yerde 90° dön (sağ/sol robotun baktığı yöne göredir).
- `wait` (`↓`): 1 tur yerinde bekle (hareketli engeller ilerlemeye devam eder).
- `repeat`: İçindeki komutları 2–10 kez tekrarla. `maxCommands` sayımında blok başlığı + içindeki her komut 1 sayılır.

### Harita Karakterleri (`map`)
`.` çimen · `F` çiçek (hedef) · `#` taş · `T` ağaç · `~` gölet · `^ > v <` robot başlangıcı ve yönü

### Hareketli Engeller (`actors`)
Her seviye isteğe bağlı `actors` dizisi tanımlayabilir:
```js
{ kind: 'cat' | 'badbot', mode: 'patrol' | 'chase', x, y, dir, every?, path? }
```
- `dir`: `0` yukarı, `1` sağ, `2` aşağı, `3` sol.
- `patrol`: Her `every` (varsayılan `1`) turda 1 kare ilerler. `path` verilirse kapalı rotada döner; verilmezse engel/çit/çiçek görünce geri döner. Yön oku her zaman bir sonraki adımını gösterir.
- `chase`: Her `every` (varsayılan `2`) turda robota doğru 1 kare yaklaşır (önce büyük eksen farkı). Taş/ağaç/gölet/çiçeğe takılır; oyuncu engelleri araya alarak kaçabilir.
- Çarpışma: Aynı kareye girme ve kafa kafaya yer değiştirme (swap) `crash` üretir (`obstacle: 'cat' | 'badbot'`).

### Seviyeler (12 Seviye · 6×6 → 12×12)

| # | Boyut | Ad | Kavram | Yeni / Öne Çıkan |
|---|---|---|---|---|
| 1 | 6×6 | İlk adımlar | Komutların sırası | Öğretici 1: `İleri`, Çalıştır |
| 2 | 6×6 | Sağa ve sola | Sıra ve yön | Öğretici 2: `Sola dön`, `Sağa dön` |
| 3 | 6×6 | Hatayı bul | Hata ayıklama | Öğretici 3: Hazır hatalı kod (`preset`), Adım adım |
| 4 | 7×7 | Bahçe yolu | Planlama | Çoklu engel etrafında rota |
| 5 | 7×7 | Merdiven | Tekrar | `Tekrarla` zorunlu (`maxCommands: 6`) |
| 6 | 8×8 | Yaramaz kedi | Zamanlama | `Bekle` + 1 devriye kedi |
| 7 | 8×8 | İki kedi | Örüntü ve zamanlama | 2 devriye kedi |
| 8 | 9×9 | Kötü robot devriyesi | Devriye analizi | Döngüsel devriye kötü robot + devriye kedi |
| 9 | 10×10 | Peşindeki kedi | Kaçış planı | Takipçi kedi (`chase`, her 2 turda 1 adım) |
| 10 | 10×10 | Kötü robot takibi | Stratejik planlama | Takipçi kötü robot + devriye kedi |
| 11 | 11×11 | Büyük bahçe | Bileşik strateji | 2 devriye kedi + takipçi kötü robot |
| 12 | 12×12 | Büyük final: İki yol | Çözümü gerekçelendirme | Kısa-tehlikeli üst yol vs uzun-güvenli alt yol |

### Oyun Modları ve Sonuçlar

- **Tek başına oyna** seçeneği mevcut tek oyuncu ilerlemesini açar. **Öğretmen** ekranından seviye kilitleri değiştirilebilir ve tek oyuncu ilerlemesi sıfırlanabilir.
- **Sınıfça oyna** seçeneği öğrenci listesini açar. Öğretmen ad soyadları ekler ve her satırdaki **Oyna** veya **Devam et** düğmesiyle öğrencinin sırasını başlatır. Oyun sırasında seviyeler ekranına dönüp **Sınıf listesi** üzerinden sıradaki öğrenciye geçebilir.
- Sınıf tablosu tamamlanan seviyeleri, denemeleri, çarpmaları ve ipuçlarını karşılaştırır. Belirli bir seviye seçildiğinde durum ve en az komut sayısı da görüntülenir.
- **Ayrıntılar** öğrenciye ait tüm seviyeleri ve varsa finaldeki yol açıklamasını gösterir. **Sonuçları kopyala** düğmesi sonuçları Excel uyumlu TSV biçiminde panoya kopyalar.
- **Ayrıntılar** ekranında **Öğrenci ilerlemesini sıfırla** öğrenciyi birinci seviyeye döndürür. **Öğrenciyi çıkar** adını ve sonuçlarını sınıf listesinden siler. **Sınıf ilerlemesini sıfırla** mevcut listedeki tüm öğrencilerin sonuçlarını temizler. Bu işlemler onay ister.
- Sınıf listesi ve sonuçlar aynı tarayıcı profili ve oyun adresinden tekrar açılabilir. Tarayıcıdaki site verileri silinirse kayıtlar da silinir.

## Çalıştırma ve Test

- **Oyunu aç:** `index.html` dosyasına çift tıkla veya yerel sunucu başlat (`python3 -m http.server`).
- **Testleri çalıştır** (Node.js 18+):
  ```bash
  node --test tests/*.test.js
  ```
- **Yeni seviye eklerken:** `js/levels.js` içine ekle, örnek çözümünü ve beklenen boyutunu `tests/engine.test.js` içinde güncelle, `node --test tests/*.test.js` çalıştır.
