# Blackjack — Tasarım Belgesi

Tarih: 2026-12-10 · Ders: CEN303 Web Mobil Programlama — final projesi
Görsel taslak: `tasarim/taslak-retro.html` (D · Arcade '85 yönü)

## 1. Amaç ve neden

Tarayıcıda oynanan, Türkçe, retro arcade görünümlü bir Blackjack sitesi. GitHub Pages'te
`/jack-o-mat/` alt yolunda yayınlanır (depo adı sonradan blackjack-web yerine jack-o-mat oldu). Oyuncu **sanal jetonla** oynar (başlangıç 1000);
gerçek para, ödeme ya da kumar içermez.

Projenin amacı bir ders finalinde değerlendirilmek: her şartnamenin maddesi görünür ve
kanıtlanabilir biçimde karşılanmalı (README'de dosya + satır eşlemesi). İkinci amaç: güzel ve
eğlenceli görünmesi — kullanıcı açıkça "tasarımsal olarak güzel" ve "retro, animasyonlu" istedi.

**Başarı:** Hoca şartnamedeki her maddeyi README tablosundan bulup kodda görebiliyor; oyun
masaüstünde ve telefonda akıcı oynanıyor; API kapalıyken bile oyun kesintisiz sürüyor.

## 2. Hedefler / hedef dışı / anti-hedefler

**Hedefler**
- 6 sayfa: `index.html`, `oyun.html`, `magaza.html`, `skorlar.html`, `iletisim.html`, `404.html`.
- Kozmetik ekonomi: kazanılan ellerden **bilet** düşer; biletle mağazadan kart yüzü, kart
  arkası, masa çuhası ve kazanma efekti alınır (şartname dışı ekstra, bkz. §8b).
- Standart Blackjack (6 deste, S17, 3:2), Hit / Stand / Double.
- Deck of Cards API + çevrimdışı yedek deste.
- Tüm kalıcı veri localStorage'da.
- Arcade '85 görsel dili, animasyonlar, karanlık/açık mod, mobil uyum, erişilebilirlik.
- Sonradan eklenen **HiJack** roguelike modu (`hijack.html`, 7. sayfa): ayrı tasarım belgesi
  [2026-12-11-hijack-tasarim.md](2026-12-11-hijack-tasarim.md).
- Sonradan eklenen **Öğretici** sayfası (`ogretici.html`, 8. sayfa): iki modun kuralları burada toplandı;
  ana sayfa iki modun vitrini oldu, skorlar iki sekmeye ayrıldı, açılışa mod seçimi eklendi (oyuncu isteği).

**Hedef dışı (yapılmayacak)**
- Split (bölme), sigorta, teslim olma (surrender), çok elli oyun.
- Ortak/çevrimiçi skor tablosu, sunucu, hesap sistemi.
- ~~Ses efektleri~~ → kullanıcı isteğiyle eklendi: js/ses.js, Web Audio API ile üretilen 8-bit sesler, üst barda aç/kapa (bj_ses).
- İletişim formunun gerçekten bir yere gönderilmesi (sunucu yok).

**Anti-hedefler (çalışsa bile başarısızlık sayılır)**
- Herhangi bir kütüphane/framework (Bootstrap, Tailwind, jQuery vb.) kullanmak.
- `innerHTML` ile kullanıcı ya da API verisi yazmak; HTML içinde `onclick` vb. satır içi olay.
- Başında `/` olan mutlak yol (alt yolda site kırılır).
- Okunamayan arayüz: 8-bit font uzun metinde kullanılmaz, kontrast ≥ 4.5:1.
- Gerçek kumar izlenimi: her sayfada "sanal jeton, gerçek para yok" ibaresi görünür.

## 3. Kısıtlar (şartnameden, değişmez)

- Yalnızca HTML, CSS, vanilla JS. Google Fonts ve ikon kullanılabilir.
- Tek harici CSS: `css/style.css`. JS dosyaları `js/` altında, `type="module"`.
- Olaylar yalnızca `addEventListener`. Kullanıcı/API verisi yalnızca `textContent`.
- Tüm yollar göreli. Klasörler: `css/`, `js/`, `img/`, `data/`.
- Her sayfada `header/nav/main/section/article/footer`, meta viewport, ortak menü.
- Conventional Commits (`feat:`, `fix:`, `style:`, `docs:`, gerekirse `test:`, `chore:`), her anlamlı adımda commit.
- Çalışma 9 adımda, her adım sonunda kullanıcı onayı (bkz. §12).

**Ders PDF'inden gelen ek kısıtlar** (bkz. Ek B):
- Son teslim **25.12.2026**, Google Classroom, tek zip: `AdSoyad_OgrenciNo.zip` (kaynaklar + README).
- Öğrenciden kod hakkında **yazılı açıklama istenebilir** → kod okunabilir, sade, Türkçe
  yorumlu olmalı; öğrencinin anlatamayacağı "sihirli" kısımlar yok.
- AI kullanımı (kod **ve** görseller) README'de nerede/nasıl diye beyan edilir.
- Kopya yasak: tüm görseller ve tasarımlar özgün; bilinen oyunların karakter/sprite'ları
  taklit edilmez.
- ES modülleri ve `fetch`, dosya `index.html` çift tıklanarak (file://) açılınca çalışmaz.
  Ana yol GitHub Pages; README'de yerel çalıştırma için Live Server talimatı yazılır.
- README'de **gerçek ekran görüntüleri** (telefon + masaüstü) teslimde bulunmalı; yer
  tutucular adım 9'da gerçek görüntülerle değiştirilir.

## 4. Yaklaşımlar (kod yapısı)

| Yaklaşım | Artı | Eksi |
|---|---|---|
| **A) Saf kural modülü + ayrı arayüz modülleri** ✅ seçildi | Kurallar DOM'suz → `node --test` ile kurulumsuz test edilir; README eşlemesi net | Dosya sayısı fazla |
| B) Sınıf tabanlı (`Deste`, `El`, `Oyun`) | OOP vurgusu | DOM sınıflara sızar, test zor |
| C) Sayfa başına tek dosya | Hızlı | "Tüm API çağrıları api.js'te" kuralını zorlar, okunabilirlik düşük |

Seçim: A (önerildi, kullanıcı itiraz etmedi). Gerekçe: oyunun doğruluğu en kritik nokta; as
hesabı ve ödeme testle kanıtlanır.

## 5. Dosya yapısı

```
index.html  oyun.html  magaza.html  skorlar.html  iletisim.html  404.html  README.md
css/style.css
js/tema-erken.js   → <head>'de normal (modül olmayan) script; tema sınıfını sayfa çizilmeden koyar (renk yanıp sönmesini önler)
js/ortak.js        → her sayfa: menü/hamburger, tema düğmesi, üst bardaki bakiye, footer yılı
js/depo.js         → localStorage okuma/yazma (tek giriş noktası)
js/api.js          → Deck of Cards API + çevrimdışı yedek (tüm fetch burada)
js/kurallar.js     → saf fonksiyonlar: el değeri, blackjack mı, krupiye çeker mi, sonuç, ödeme
js/kart-cizim.js   → kart DOM'u (API görseli ya da CSS kart), Türkçe alt metin
js/oyun-motoru.js  → el akışı (durum makinesi), DOM'suz; kart çekme fonksiyonu dışarıdan verilir → test edilir
js/efektler.js     → kazanma sahnesi, sayaç, para yağmuru (DOM animasyonları)
js/istatistik.js   → saf: geçmişten istatistik, filtre + arama
js/oyun.js         → oyun.html: durum makinesi, olaylar, klavye
js/anasayfa.js     → index.html: ad formu, istatistik özeti
js/magaza.js       → magaza.html: katalog, satın alma, kuşanma
js/kozmetik.js     → her sayfa: kuşanılan öğelerin sınıflarını <body>'ye uygular
js/skorlar.js      → skorlar.html: tablo, filtre, arama, istatistik, temizleme
js/iletisim.js     → iletisim.html: doğrulama, taslak
data/deste.json    → 52 kart: kod, değer, renk (ve sembol)
data/magaza.json   → kozmetik katalog: kimlik, kategori, ad, fiyat, ücretsizMi
img/               → favicon, README ekran görüntüleri
tests/*.test.js    → node --test (sitede kullanılmaz); package.json yalnızca "type": "module" için
araclar/pikselle.py → AI görselini pikselleştirme betiği (görsel üretim süreci belgelensin diye)
docs/tasarim/      → bu belge
tasarim/           → görsel taslaklar (sitede bağlantısı yok)
```

## 6. Görsel dil — Arcade '85

Taslaktaki D yönü esas alınır.

- **Renk değişkenleri (`:root`, koyu varsayılan):** zemin `#07060f`, yüzey `#12102a`,
  yüzey-2 `#1d1a44`, çizgi `#3b35a0`, metin `#e8e6ff`, soluk `#9aa5d8`, çuha `#0a7a3a`,
  vurgu (sarı) `#ffe600`, vurgu-2 (camgöbeği) `#00e5ff`, neon (pembe) `#ff3df2`,
  kazanç `#4ade80`, kayıp `#fb7185`, berabere `#facc15`. Boşluk ölçeği `--bosluk-1..6` (4–48px).
- **Açık mod:** krem zemin `#e9e4d4`, koyu metin, vurgu kırmızı `#d62828`. Masa yeşil kalır.
- **Tema mantığı:** `localStorage` tercihi varsa o; yoksa `prefers-color-scheme`. `<html>`
  elemanına `tema-acik` / `tema-koyu` sınıfı (`classList`).
- **Fontlar:** `Press Start 2P` → logo, başlıklar, butonlar, sayılar (toplamlar, bakiye).
  `VT323` → kısa arayüz etiketleri (≥ 20px). Uzun metin (kurallar, tablo, form) →
  `IBM Plex Mono` 16px+ (okunabilirlik için; retro havayı korur).
- **Biçim:** köşesiz (radius 0), 3–4px kalın kenar, sert ofset gölge (`4px 4px 0 #000`),
  butona basınca gölgeye "çökme". Masa: yeşil, ince piksel ızgara deseni, camgöbeği çerçeve.
- **Kartlar:** beyaz zemin, siyah kalın kenar, sert gölge; kırmızı renkler (♥♦) `#c1121f`.
  Kart arkası camgöbeği dama deseni + ortada "21".
- **Jetonlar:** 10 mavi, 50 kırmızı, 100 siyah, MAX sarı; kare/pikselli.
- **Dekor:** CRT tarama çizgileri katmanı (`pointer-events: none`), ara sıra hafif titreme;
  "Bahsini koy" yanıp sönen yazı.

## 7. Animasyonlar

Hepsi CSS; zamanlama çoğunlukla `steps()` (kare kare atari hissi). `prefers-reduced-motion:
reduce` → tüm animasyon/geçişler kapanır, CRT titremesi ve yanıp sönme durur.

- Kart dağıtma `@keyframes` (desteden masaya uçuş, kartlar sırayla, ~150ms arayla).
- Krupiyenin kapalı kartının 3D çevrilmesi (dış katman dağıtma animasyonu, iç katman
  `rotateY` — taslakta bulunan çakışma bu ayrımla çözüldü).
- **Kazanma sahnesi** (onaylı deneme: `tasarim/deneme/hero-v3.html`), ~2,5 sn:
  beyaz flaş + ekran sarsıntısı → kartlar zıplar ve parlar → arkada dönen sarı ışık hüzmeleri →
  "BLACKJACK!" / "KAZANDIN!" harf harf yukarıdan düşer ve renk yanıp söner → duvardaki neonlar
  ritimle pompalanır → dönerek düşen altın paralar (JS `createElement`) ve piksel yıldızlar →
  "+N JETON · +M BİLET" sayacı sayarak yükselir, üst bardaki bakiye/bilet büyüyüp yeşile döner.
  Şiddet sonuca göre: normal kazanç daha kısa (flaş/sarsıntı yok, az para), blackjack tam sahne,
  kayıpta kısa kırmızı titreme, beraberlikte sade yazı. Mağazadaki efektler bu sahnenin para
  yağmuru kısmını değiştirir (havai fişek, JACKPOT yazısı).
- Butonlarda `transition`, `:hover` (yukarı kalkma), `:active` (çökme), belirgin
  `:focus-visible` (3px camgöbeği dış çizgi).

## 8. Sayfalar

Ortak: üst bar (logo, menü — Ana Sayfa / Oyna / Mağaza / Skorlar / İletişim, bakiye, bilet, tema düğmesi, 600px altında hamburger —
`aria-expanded`/`aria-controls`), "İçeriğe atla" bağlantısı, footer ("Sanal jeton · gerçek para
yok", ders adı, yıl). Aktif sayfa menüde `aria-current="page"`.

**index.html**
- Hero: büyük piksel başlık, kısa tanıtım, "Oyna" butonu.
- Oyuncu adı: ilk girişte küçük form (`required`, `maxlength=20`); kayıtlıysa
  "Merhaba, Ayşe · [Adı değiştir]". Değiştir aynı formu açar. Adsız da "Oyna"ya basılabilir
  (masada ad yerine "Oyuncu" yazar) — *builder kararı*.
- İstatistik özeti (Grid, 4 kart): bakiye, kazanma oranı, oynanan el, en yüksek bakiye.
- Oyun kuralları: her kural konusu ayrı `<article>` (Amaç, Kart değerleri, Hamleler,
  Krupiye, Ödemeler, Klavye kısayolları).

**oyun.html** — taslaktaki düzen:
- Masa (Grid): krupiye eli + toplam, ortada sonuç bandı (`aria-live="polite"`), oyuncu eli + toplam.
- Bahis kutusu: sayı alanı + kaydırıcı (`range`, 1 … bakiye, ikisi senkron) + 10/50/100/MAX
  hızlı butonları (değeri o sayıya ayarlar; bakiyeyi aşan buton pasif).
- Hamle kutusu: Kart Çek (H), Dur (S), İkiye Katla (D), Dağıt (Enter).
- Bakiyeyi sıfırla butonu (onay ister: `confirm`). Bakiye 0 olunca sonuç bandında
  "Bakiyen bitti — Bakiyeyi sıfırla" önerisi ve butona odak.
- Yükleniyor göstergesi (kart çekilirken, `aria-busy`), hata bandı, çevrimdışı bildirimi.
- Mobil: masa üstte, hamle butonları ekranın altında sabit çubuk; butonlar ≥ 48px.

**magaza.html** — bkz. §8b.

**skorlar.html**
- İstatistik kartları (Grid): toplam el, kazanma oranı, en yüksek bakiye, net kazanç.
- Filtre: `select` (Tümü / Kazanç / Kayıp / Berabere) — `change` olayı.
- Arama: oyuncu adı `input type="search"` — `input` olayı, büyük/küçük harf duyarsız (`tr` locale).
- Filtre + arama birlikte uygulanır. Tablo `createElement` ile; en yeni üstte.
  Sütunlar: Tarih, Oyuncu, Bahis, Sonuç, Oyuncu toplamı, Krupiye toplamı, Net.
  Sonuç rozet + metinle (yalnızca renge dayanmaz). Mobilde tablo yatay kayar
  (`overflow-x: auto` kapsayıcı) — *builder kararı*.
- Boş durum mesajı ("Henüz el oynanmadı" / "Eşleşen kayıt yok").
- Geçmişi temizle (onay ister). Bakiye ve en yüksek bakiye silinmez.

**iletisim.html**
- Alanlar: ad (`required`, `minlength=2`), e-posta (`required`, `type=email`), mesaj
  (`required`, `minlength=10`). Form `novalidate` ile tarayıcı balonları kapatılır, doğrulama JS'te.
- `submit` → `preventDefault`; hata mesajı ilgili alanın hemen altında
  (`aria-describedby`, `aria-invalid`), ilk hatalı alana odak. `input` olayında hata temizlenir.
- Başarı: form üstünde `role="status"` bildirim — "Teşekkürler! Mesajın alındı. (Bu bir okul
  projesi; mesaj bir sunucuya gönderilmez.)". Form ve taslak temizlenir.
- Taslak: her `input`'ta localStorage'a yazılır, sayfa açılışında geri yüklenir.

**404.html** — "GAME OVER · 404 · Sayfa bulunamadı", "Ana sayfaya dön" butonu.
Not: GitHub Pages 404'ü her derinlikte gösterir; göreli yollar yalnızca kök seviyedeki
hatalı adreslerde tam çalışır. Şartname göreli yol istediği için bu kabul edilir — *builder kararı*.

## 8b. Bilet ekonomisi ve mağaza (kullanıcı isteği, şartname dışı)

**Neden ayrı para:** bakiye sıfırlama bedava 1000 jeton verdiği için kozmetikler jetonla
satılırsa anlamsızlaşır. Kullanıcı ayrı bir kozmetik para birimi istedi.

**Bilet kazanma** (kullanıcının kuralı: en az 1, bahisle orantılı, yalnızca kazançta):
- `bilet = max(1, floor(bahis / 50))` — 50 → 1, 100 → 2, 250 → 5, 1000 → 20 (kullanıcı isteği; önce 1/10'du). Double'da katlanmış bahis esas alınır.
- Blackjack ile kazanınca ×2 *(tasarımcı kararı)*. Kayıp ve beraberlik → 0.
- Bilet harcanmadıkça birikir. Bir elden en fazla 5 bilet (blackjack 10). Bakiye sıfırlamanın bedeli
  biletlerin yarısıdır (kullanıcı isteği: all-in + sıfırlama açığını kapatmak); envanter korunur.
- Üst barda bakiyenin yanında bilet sayacı (piksel bilet ikonu). Kazançta sonuç bandında
  "+5 BİLET" yazısı yukarı süzülür.
- Hesap `kurallar.js`'te saf fonksiyon (`kazanilanBilet(bahis, blackjackMi)`), test edilir.

**Katalog** (`data/magaza.json`, fetch ile okunur; fiyatlar bilet — tasarımcı kararı, ortalama
75 jetonluk bahisle el başına ~3 bilet beklenir):

> *Güncelleme (2026-12-11, oyuncu isteği):* fiyatlar 4 katına çıkarıldı (5'e yuvarlı; toplam 5310 bilet).
>
> *Güncelleme (2026-12-12, oyuncu isteği):* 16 yeni ürün ve 12 uyumlu set (`data/setler.json`); setin eksik
> parçaları %10 indirimle birlikte alınır. Matrix seti
> Matrix dağıtımını hediye eder. Toplam 88 ürün (her kategori 4'ün katı), 6230 bilet.
> Benzetimde temel stratejiyle 250'lik bahis el başına 2,35, 50'lik bahis 0,50 bilet getiriyor; saatte
> ~400 elle iyi oynayan biri her şeyi ~5,5–6 saatte açar (önceki fiyatlarla ~1,4 saat).

| Kategori | Ücretsiz (başlangıçta sahip) | Satılık |
|---|---|---|
| Kart yüzü | Klasik (API görseli, varsayılan), Piksel (CSS) | Neon (60), Altın varak (200) |
| Kart arkası | Camgöbeği dama | Synthwave güneşi (30), Piksel uzaylı (60), Piksel ejderha (150) |
| Masa çuhası | Yeşil | Kırmızı kadife (40), Gece mavisi (40), Galaksi (250) |
| Kazanma efekti | Jeton yağmuru | Piksel havai fişek (80), "JACKPOT" yazısı (120) |
| Salon (arka plan) | Neon atari salonu | Retro casino lobisi (50), Uzay istasyonu barı (100), Synthwave sahil (100), Yağmurlu şehir çatısı (150) |

- **Varyasyonlar** (kullanıcı isteği): kart arkaları ve salon arka planları çoğaltılabilir; her
  salon aynı kompozisyonla (ortada oval casino masası, kartsız, yazısız) yerel AI ile üretilip
  pikselleştirilir, böylece CSS kartlar her salonda masaya oturur. Salon, ana sayfa hero'sunda ve
  oyun masasının arka planında kullanılır. Liste ve fiyatlar mağaza adımında genişletilebilir.

- Kart yüzü "Klasik" = API görseli (şartname V8 birebir). Klasik seçiliyken çevrimdışıysa ya da
  görsel yüklenemezse Piksel CSS kart gösterilir. Neon ve Altın, CSS kart çeşitleridir.
  → §13-1 açık sorusu bununla kapandı.
- Uygulama: kuşanılan her öğe `<body>`'de bir sınıf (`kart-yuzu-neon`, `kart-arkasi-ejderha`,
  `cuha-galaksi`, `efekt-havaifisek`); görünüm tamamen CSS değişkenleri ve sınıflarla.
  Kazanma efekti oyun.js'te sınıfa göre seçilen bir animasyon fonksiyonu.

**magaza.html**
- Üstte bilet sayacı; kategori sekmeleri (6 sekme: + Dağıtım stili, `role="tablist"`, ok tuşlarıyla gezilir).
- Ürün kartları Grid; her birinde canlı önizleme (kart arkası üzerine gelince/odaklanınca döner;
  çuha için mini masa; efekt için "Önizle" butonu), ad, fiyat, durum butonu:
  **Al (N bilet)** → **Kuşan** → **Kuşanıldı ✓**. Bilet yetmiyorsa "Al" pasif + "N bilet eksik".
- Satın alma onay istemez (geri alınamaz değil, sadece kozmetik) — *tasarımcı kararı*.
- Animasyon: üst bardaki bilet ikonlarından ürüne uçuş, kart sallanır, "AÇILDI!" piksel damgası,
  bilet sayacı geriye sayar. Kuşanınca parlayan çerçeve. Hepsi reduced-motion'da sade geçiş.
- Sonuç ve hata mesajları `aria-live` bölgesinde.

## 8c. Görsel varlıklar (img/)

Yerelde ComfyUI var (RTX 3070 Ti 8 GB): Z-Image-Turbo, FLUX.2 klein 4B, SDXL; arka plan
silme (BiRefNet) ve PNG→SVG dönüştürücü. Piksel sanat LoRA'sı yok.

- **Küçük sprite'lar → elle SVG piksel sanat** (ızgaraya `<rect>`): logo, favicon, bilet ve
  jeton ikonları, kart arkaları (dama, synthwave güneşi, piksel uzaylı, piksel ejderha).
  Keskin, birkaç KB, ölçeklenir, %100 özgün; AI çıktısı bu boyutta tutarsız ızgara verir.
- **Büyük görseller → yerel AI + pikselleştirme:** ana sayfa hero arka planı (neon atari salonu),
  Galaksi çuha dokusu, mağaza başlık görseli, 404 görseli. İş akışı: Z-Image-Turbo ile üret →
  en yakın komşu ile küçült (ör. 1/8) → sınırlı palete indir (tema renkleri) → büyütürken
  `image-rendering: pixelated`. Çıktı WebP, her biri < 150 KB.
- Tüm görsellerde anlamlı `alt` (dekoratifse `alt=""`). AI ile üretilenler README'de listelenir.
- Yeterlilik doğrulandı (2026-12-10 denemesi, `tasarim/deneme/`): Z-Image-Turbo 1216×832 →
  BOX ile 1/4 küçültme → 32 renk (MEDIANCUT, dither yok) → kayıpsız WebP 304×208, **13 KB**.
  Gerçek piksel ızgarası, keskin kenar; hero'da `image-rendering: pixelated` ile tam ekran iyi duruyor.
- **Kural: AI görsellerinde oyun kartı ve yazı olmaz.** Model kartları ve yazıları bozuk
  üretiyor (ilk denemede anlamsız kartlar). Prompt'a "no playing cards, no text, not a pool
  table" eklenir; kartlar ve yazılar her zaman CSS/SVG ile görselin üstüne konur.
  Seçilen hero: `hero_yarimay_00003` (oval casino masası, 12 KB). Hero'da kartlar, görselle aynı
  en-boy oranındaki bir sahnede yüzdeyle konumlanır, masaya uçar, çevrilir, "BLACKJACK!" yanıp söner
  (6 sn döngü; reduced-motion'da durağan).

## 9. Oyun kuralları (kurallar.js)

- **El değeri:** 2–10 kendi değeri; J/Q/K = 10; As = 11, toplam 21'i aşarsa 1'e düşer
  (gerektiği kadar as). Fonksiyon `{toplam, yumusakMi}` döner.
- **Blackjack:** ilk iki kartla 21.
- **Krupiye:** toplam < 17 ise çeker; 17 ve üstünde (yumuşak 17 dahil) durur.
- **Krupiye kontrolü (peek):** krupiyenin açık kartı As ya da 10 değerliyse dağıtımdan hemen
  sonra blackjack kontrol edilir; varsa kapalı kart açılır ve el biter.
- **Sonuçlar ve ödeme** (bahis dağıtımda bakiyeden düşülür; el bitince geri ödenen tutar eklenir):
  - Oyuncu blackjack, krupiye değil → bahis + `Math.floor(bahis × 1.5)`.
  - İkisi de blackjack → berabere, bahis iade.
  - Oyuncu batar (>21) → kayıp (krupiye oynamaz).
  - Krupiye batar → bahis × 2.
  - Toplam karşılaştırması: büyük olan kazanır, eşitse berabere (iade).
- **Double:** yalnızca ilk iki kartta ve bakiye ≥ bahis ise. Bahis ikiye katlanır, tek kart
  çekilir, otomatik Dur.
- **Durum makinesi (oyun.js):** `BAHIS → DAGITIM → OYUNCU → KRUPIYE → SONUC → BAHIS`.
  Her durumda yalnızca geçerli butonlar aktif; API beklenirken hepsi pasif.
- **Bahis:** 50'nin katları (kullanıcı isteği, 2026-12-10; önce 10'du): 50 ≤ bahis ≤ bakiyeye sığan en büyük 50'nin katı; bakiye < 50 ise "bakiye bitti". Hızlı butonlar 50/100/250/MAX. Son bahis hatırlanır; bakiyeden büyükse bakiyeye çekilir.
- **Bakiye sıfırlama:** 1000'e döner; geçmiş korunur.
- **Klavye:** A/S/D/Space `keydown` ile (kullanıcı isteğiyle H yerine A, Enter yerine Space: tek elle oynanır; Enter da çalışır); odak bir metin/sayı alanındayken harf kısayolları
  çalışmaz; tuş geçerli değilse yok sayılır.
- **Testler** (`tests/kurallar.test.js`): bilet hesabı, çoklu as, yumuşak/sert 17, blackjack vs 21, peek,
  tüm sonuç türleri, 3:2 yuvarlama (ör. 25 → 37).

## 10. Veri

### API (api.js)
- `yeniDeste()` → `/api/deck/new/shuffle/?deck_count=6`
- `kartCek(adet)` → `/api/deck/{id}/draw/?count=N`
- `desteyiKaristir()` → `/api/deck/{id}/shuffle/`
- `fetch` + `async/await`; 6 sn zaman aşımı (`AbortController`). Ağ hatası, zaman aşımı ya da
  `success:false` → çevrimdışı moda geç.
- `deck_id` localStorage'da; sayfa yenilenince aynı desteyle devam. Kayıtlı deste sunucuda
  yoksa sessizce yenisi oluşturulur.
- Karıştırma yalnızca **eller arasında**, `remaining < 60` olunca (API eldeki kartları da desteye
  kattığı için el ortasında yapılmaz).
- API kart nesnesi iç biçime çevrilir: `{kod, deger, renk, gorsel}` (örn. `{kod:"AS", deger:"ACE", renk:"SPADES", gorsel:"https://…/AS.png"}`).

### Çevrimdışı yedek
- `data/deste.json`: 52 kart, her biri `{kod, deger, renk}` (API ile aynı adlandırma).
- 6 kopya → Fisher-Yates karıştırma → diziden çekilir; < 60 kalınca eller arasında yeniden
  oluşturulur. Oturum boyunca çevrimdışı kalınır (sayfa yenilenince API tekrar denenir).
- Ekranda kalıcı bant: "Sunucuya ulaşılamadı, çevrimdışı desteyle oynanıyor."

### Kart çizimi (kart-cizim.js)
- Kart yüzü "Klasik" (varsayılan, bkz. §8b): API modunda `<img>` (API görseli) +
  arcade çerçevesi; görsel yüklenemezse (`error` olayı) CSS kart. Çevrimdışında hep CSS kart.
- CSS kart: köşelerde değer + sembol, ortada büyük sembol (♠♥♦♣), `textContent` ile.
- Alt metin / `aria-label` Türkçe: renkler Maça/Kupa/Karo/Sinek; As → "Ası", K → "Papazı",
  Q → "Kızı", J → "Valesi", sayılar "Kupa 10". Örnekler: "Maça Ası", "Karo Papazı", "Kupa 10".
  Kapalı kart: "Kapalı kart".

### localStorage (depo.js, `bj_` önekli, JSON)
| Anahtar | İçerik |
|---|---|
| `bj_oyuncu` | ad (string) |
| `bj_bakiye` | sayı (yoksa 1000) |
| `bj_enYuksekBakiye` | sayı |
| `bj_sonBahis` | sayı |
| `bj_deckId` | API deste kimliği |
| `bj_gecmis` | dizi: `{id, tarih (ISO), oyuncu, bahis, sonuc: "kazanc"/"kayip"/"berabere", blackjackMi, bilet, oyuncuToplam, krupiyeToplam, net, bakiyeSonra}`; en fazla 500 kayıt (eskiler atılır) |
| `bj_bilet` | sayı (yoksa 0) |
| `bj_envanter` | sahip olunan ürün kimlikleri dizisi (ücretsizler hep dahil) |
| `bj_kusanilan` | `{kartYuzu, kartArkasi, cuha, efekt, salon}` ürün kimlikleri |
| `bj_aktifEl` | yarım kalan el `{bahis, tarih}` (bkz. §13b) |
| `bj_tema` | `"acik"` / `"koyu"` |
| `bj_formTaslak` | `{ad, eposta, mesaj}` |

localStorage erişilemezse (gizli mod vb.) bellek içi yedekle çalışılır. Bozuk JSON → varsayılan değer.

**İstatistik tanımları:** kazanma oranı = kazanç / toplam el (beraberlikler paydada);
en yüksek bakiye her el sonunda güncellenir; net kazanç = Σ net.

## 11. Duyarlılık ve erişilebilirlik

- Mobil öncelikli; kırılma noktaları 600px ve 1024px. Menü Flexbox; masa, panel, istatistik
  kartları Grid. Yatay kaydırma yok (tablo kapsayıcısı hariç).
- Dokunma hedefleri ≥ 44px; telefonda tek elle oynanabilir.
- İçeriğe atla, `aria-live` sonuç bandı, görünür odak, tüm oyun klavyeyle oynanır,
  form hataları alanla ilişkili, renk dışı ipuçları (metin + ikon/rozet).

## 12. Uygulama sırası (her adım sonunda özet + onay + commit)

1. Klasör yapısı, 6 sayfa iskeleti, style.css temeli, menü + tema (`git init` burada).
2. api.js + çevrimdışı yedek, data/deste.json, kart çizimi.
3. kurallar.js + testler; bahis/bakiye mantığı.
4. Masa arayüzü ve animasyonlar.
5. Bilet ekonomisi + mağaza sayfası + kozmetikler.
6. Skorlar sayfası.
7. İletişim formu.
8. Mobil uyum ve erişilebilirlik kontrolü.
9. README.md (canlı site + repo linki, amaç, sayfalar, şart→dosya:satır tablosu, API,
   ekran görüntüsü yer tutucuları, "Yapay zekâ kullanımı", sanal jeton notu).

## 13. Açık sorular

1. ~~Kart görselleri~~ → kapandı: mağazada "Klasik" (API) varsayılan + CSS kart yüzleri (§8b).
2. GitHub kullanıcı adı ve yayınlama yöntemi → adım 9'a (README) ertelendi; o zamana kadar
   repo yerelde, push/yayın öncesi kullanıcıya sorulur.

## 13b. Ara kararlar (tasarımcı kararı, kullanıcı değiştirebilir)

- **El ortasında sayfa yenilenir/kapanırsa:** el başlarken `bj_aktifEl` = `{bahis, tarih}`
  yazılır, el bitince silinir. Sayfa açıldığında kayıt varsa el **kayıp** olarak geçmişe
  eklenir (toplamlar "—"), sonuç bandında "Yarım kalan el kayıp sayıldı" yazar. Böylece
  kaybeden el yenileyerek kaçırılamaz ve jeton kayıtsız kaybolmaz.

## 14. Builder'a bırakılanlar

Değişken/fonksiyon adlarının ayrıntısı (Türkçe, açıklayıcı), animasyon süreleri, tam boşluk
değerleri, favicon çizimi, boş durum metinleri, README tablo satır numaraları (son adımda
otomatik doğrulanır).

## Ek A — Şartname kontrol listesi

Kullanıcının verdiği şartnamenin tamamı madde madde. README'deki "şart → dosya:satır"
tablosu bu listeden üretilir; her madde en az bir satıra bağlanmalı.

**Genel kurallar**
- G1 Sadece HTML/CSS/vanilla JS; framework/kütüphane yok (Google Fonts, ikon serbest)
- G2 Tek harici CSS: css/style.css
- G3 JS dosyaları js/ altında, ES modülü (`type="module"`)
- G4 Satır içi olay yok; tüm olaylar addEventListener
- G5 Kullanıcı girdisi ve API verisi yalnızca textContent; innerHTML yok
- G6 Tüm yollar göreli (alt yol /jack-o-mat/)
- G7 Klasörler css/, js/, img/, data/; açıklayıcı adlar
- G8 Conventional Commits, her anlamlı adımda commit
- G9 Site Türkçe; sanal jeton, başlangıç 1000, gerçek para yok

**Sayfalar**
- S1 index: tanıtım, kurallar (`article` bölümleri), "Oyna" butonu, bakiye + istatistik özeti
- S2 oyun: bahis seçimi 10/50/100 butonları; Hit, Stand, Double; krupiye ve oyuncu elleri; el toplamları; sonuç mesajı; bakiye sıfırlama; klavye H/S (`keydown`)
- S3 skorlar: geçmiş tablosu `createElement` ile (tarih, bahis, sonuç, oyuncu ve krupiye toplamı); sonuç filtresi (`change`); oyuncu adı arama (`input`); istatistik (kazanma oranı, en yüksek bakiye); geçmişi temizle
- S4 iletisim: ad, e-posta, mesaj; `required`, `type="email"`, `minlength`; submit'te `preventDefault` + JS doğrulama; hata alanın yanında; başarı bildirimi; taslak localStorage'da
- S5 Tüm sayfalarda header/nav/main/section/article/footer, meta viewport, ortak menü

**Oyun kuralları**
- O1 6 desteli shoe
- O2 Krupiye 17 ve üstünde durur
- O3 As 1 ya da 11 (en iyi şekilde)
- O4 Blackjack 3:2, normal kazanç 1:1, beraberlikte iade
- O5 Oyuncu adı ilk girişte form alanıyla sorulur, localStorage'da
- O6 Bakiye 0 olursa "Bakiyeyi sıfırla" önerilir

**Veri / API**
- V1 Yeni deste, kart çekme, karıştırma uç noktaları
- V2 fetch + async/await; tüm API çağrıları js/api.js'te
- V3 Kart çekilirken butonlar pasif + yükleniyor göstergesi
- V4 Hata durumunda anlaşılır mesaj
- V5 deck_id localStorage'da, yenilemede aynı desteyle devam
- V6 Çevrimdışı yedek: data/deste.json (52 kart: kod, değer, renk) fetch ile; 6 deste; Fisher-Yates; kesintisiz oyun
- V7 "Sunucuya ulaşılamadı, çevrimdışı desteyle oynanıyor" bildirimi
- V8 Çevrimdışında CSS ile çizilen kartlar (değer + ♠♥♦♣); API görseli yüklenemezse de CSS kart
- V9 Anlamlı alt metin ("Maça Ası", "Kupa 10")

**localStorage**
- L1 Bakiye, oyuncu adı, deck_id, oyun geçmişi, tema tercihi, form taslağı

**CSS**
- C1 :root renk ve boşluk değişkenleri
- C2 Yeşil çuha masa teması
- C3 Karanlık/açık mod: classList, localStorage'da hatırlanır, prefers-color-scheme
- C4 Menü Flexbox; masa ve skor kartları Grid
- C5 600px ve 1024px kırılma noktaları
- C6 Mobilde hamburger menü (aria-expanded); telefonda rahat oynanış
- C7 Kart dağıtma @keyframes; kapalı kartın çevrilme animasyonu
- C8 Butonlarda transition, :hover, belirgin :focus-visible
- C9 prefers-reduced-motion

**Ekstralar**
- E1 aria-live sonuç bölgesi
- E2 "İçeriğe atla" linki
- E3 Klavye ile oynanabilirlik
- E4 404.html

**README (adım 9)**
- R1 En başta canlı site ve repo linki
- R2 Amaç, sayfa açıklamaları
- R3 Şart → dosya ve satır tablosu
- R4 Kullanılan API
- R5 Ekran görüntüsü yer tutucuları
- R6 "Yapay zekâ kullanımı" bölümü (Claude Code; nerede, nasıl)
- R7 Sanal jeton, gerçek para yok notu

**Şartname dışı ekstralar (README'de ayrı bölüm)**
- X1 Bilet ekonomisi ve magaza.html (kozmetik kart yüzü/arkası, çuha, kazanma efekti, salon arka planı)
- X2 Yarım kalan elin kayıp sayılması
- X3 `node --test` ile kural testleri

## Ek B — Ders PDF'i (CEN303 Final) gereksinimleri

PDF: "CEN303 Web Mobil Programlama – Final Projesi" (13.11.2026). Ek A'daki kullanıcı
şartnamesi bunların hepsini kapsıyor ya da aşıyor; eşleme:

| PDF maddesi | Ek A karşılığı |
|---|---|
| En az 3 sayfa + ortak menü | S1–S5 (6 sayfa) |
| header/nav/main/section/article/footer | S5 |
| meta viewport | S5 |
| Doğrulama nitelikli form (required, type=email, minlength) | S4 |
| Görsellerde anlamlı alt | V9 + §8c |
| Tek harici CSS | G2 |
| Flexbox ve Grid | C4 |
| ≥ 2 kırılma noktası (telefon/tablet/masaüstü) | C5 |
| Mobilde açılır-kapanır menü | C6 |
| :root değişkenleri | C1 |
| transition / animasyon | C7, C8 |
| :hover ve :focus | C8 |
| Harici .js, satır içi olay yok | G3, G4 |
| addEventListener ile ≥ 3 farklı olay | click, submit, input, change, keydown (+error) |
| Diziden/JSON'dan createElement ile dinamik öğe | S3 tablo, mağaza kataloğu (data/magaza.json) |
| Arama veya filtreleme | S3 |
| classList ile görünüm değişimi | C3, C6 |
| fetch + async/await (API ya da data.json) | V1, V2, V6 |
| Yükleniyor ve hata durumu ekranda | V3, V4 |
| localStorage | L1 |
| Form: preventDefault, alan yanında hata, başarı bildirimi | S4 |
| textContent, innerHTML yok; API anahtarı depoda yok | G5; API anahtarsız |
| GitHub deposu, anlamlı commit, css/ js/ img/ | G7, G8 |
| Yayın (GitHub Pages) | §13-2 |
| README: canlı site + repo linki en başta, amaç, sayfalar, şart→dosya:satır, API, ekran görüntüleri | R1–R5 |
| AI kullanımı beyanı | R6 |
| Teslim: AdSoyad_OgrenciNo.zip | adım 9 sonunda zip hazırlanır |
