# JACK-O-MAT — Blackjack ve HiJack (Arcade '85)

- **Canlı site:** https://nikiliskage.github.io/jack-o-mat/
- **GitHub deposu:** https://github.com/nikiliskage/jack-o-mat
- **Hazırlayan:** Bayramali EMİRZA

> **Sanal jetonla oynanır, gerçek para içermez.** Bu site bir okul projesidir; ödeme, para yatırma
> ya da kumar yoktur. Jetonlar ve biletler yalnızca tarayıcında saklanan oyun puanlarıdır.

CEN303 Web Mobil Programlama dersi final projesi. Yalnızca **HTML, CSS ve vanilla JavaScript** ile
yazılmış, 1980'lerin atari salonlarından esinlenen, Türkçe, çok sayfalı ve duyarlı bir oyun sitesi.
JACK-O-MAT adlı tek bir "atari makinesinde" iki oyun var: klasik **Blackjack** ve Blackjack
kurallarını roguelike bir koşuya çeviren **HiJack**. Hiçbir framework ya da kütüphane kullanılmadı
(yalnızca Google Fonts).

## Amaç

Tarayıcıda, telefonda da rahat oynanabilen eğlenceli bir Blackjack masası yapmak, bunun üstüne aynı
masada oynanan ikinci bir mod (HiJack) ve biletle açılan kozmetiklerle tekrar oynanabilirlik
katmak; dersin bütün teknik gereksinimlerini de görünür ve kanıtlanabilir biçimde karşılamak.
Kartlar [Deck of Cards API](https://deckofcardsapi.com/)'den çekilir; API'ye ulaşılamazsa oyun
yerel bir desteyle kesintisiz sürer.

## Sayfalar

| Sayfa | Ne var? |
|---|---|
| [index.html](index.html) | Atari açılışı ve mod seçimi, iki oyun modunun vitrini (`article` kartlarında temel kurallar ve animasyonlu sahneler), Blackjack / HiJack / genel özet |
| [oyun.html](oyun.html) | Oyun masası: bahis (50'nin katları; sayı alanı + kaydırıcı + 50/100/250/MAX), Kart Çek / Dur / İkiye Katla / Eli Böl, krupiye ve oyuncu elleri, toplamlar, sonuç mesajı, bakiyeyi sıfırlama, klavye kısayolları (A, S, D, F, Space; tek elle oynanır) |
| [hijack.html](hijack.html) | **HiJack**: Balatro'dan esinlenen roguelike 21 modu; 6 kat, puan hedefleri, kara market ve hack'ler, patron katları |
| [ogretici.html](ogretici.html) | Öğretici: Blackjack ve HiJack sekmeleri; adım adım anlatım, `article` bölümleri hâlinde kurallar, HiJack kat tablosu ve hack listesi (oyun verisinden üretilir) |
| [magaza.html](magaza.html) | Bilet mağazası: birbirine uyan 12 set ve 6 kategoride 88 kozmetik (kart yüzü, kart arkası, çuha, kazanma efekti, salon, dağıtım stili) |
| [skorlar.html](skorlar.html) | Blackjack ve HiJack sekmeleri: el geçmişi ve koşu geçmişi tabloları, sonuç filtresi, oyuncu adına göre arama, istatistikler (kazanma oranı yükseldikçe ısınan ve alev alan sayı), geçmişi temizleme |
| [iletisim.html](iletisim.html) | Ad / e-posta / mesaj formu; JavaScript doğrulaması, alan yanında hata, başarı bildirimi, taslak saklama |
| [404.html](404.html) | "GAME OVER" sayfası: düşen harfler, dönen jeton 0, atari tarzı "CONTINUE? 9…0" geri sayımı |

### Ekran görüntüleri

| Sayfa | Masaüstü | Telefon |
|---|---|---|
| Ana sayfa | <img src="img/ekran/anasayfa-masaustu.png" width="420" alt="Ana sayfa masaüstü görünümü"> | <img src="img/ekran/anasayfa-telefon.png" width="160" alt="Ana sayfa telefon görünümü"> |
| Oyun masası | <img src="img/ekran/oyun-masaustu.png" width="420" alt="Oyun masası masaüstü görünümü"> | <img src="img/ekran/oyun-telefon.png" width="160" alt="Oyun masası telefon görünümü"> |
| HiJack | <img src="img/ekran/hijack-masaustu.png" width="420" alt="HiJack masaüstü görünümü"> | <img src="img/ekran/hijack-telefon.png" width="160" alt="HiJack telefon görünümü"> |
| Öğretici | <img src="img/ekran/ogretici-masaustu.png" width="420" alt="Öğretici masaüstü görünümü"> | <img src="img/ekran/ogretici-telefon.png" width="160" alt="Öğretici telefon görünümü"> |
| Mağaza | <img src="img/ekran/magaza-masaustu.png" width="420" alt="Mağaza masaüstü görünümü"> | <img src="img/ekran/magaza-telefon.png" width="160" alt="Mağaza telefon görünümü"> |
| Skorlar | <img src="img/ekran/skorlar-masaustu.png" width="420" alt="Skorlar masaüstü görünümü"> | <img src="img/ekran/skorlar-telefon.png" width="160" alt="Skorlar telefon görünümü"> |
| İletişim | <img src="img/ekran/iletisim-masaustu.png" width="420" alt="İletişim masaüstü görünümü"> | <img src="img/ekran/iletisim-telefon.png" width="160" alt="İletişim telefon görünümü"> |
| 404 | <img src="img/ekran/404-masaustu.png" width="420" alt="404 sayfası masaüstü görünümü"> | <img src="img/ekran/404-telefon.png" width="160" alt="404 sayfası telefon görünümü"> |

Görüntüler `node araclar/ekran-goruntusu.mjs` ile (Edge, görünmez mod) örnek verilerle alındı.

## Oyun kuralları

- 6 desteli "ayakkabı". As 1 ya da 11 sayılır (eli en iyi yapacak şekilde); J, Q, K 10 sayılır.
- Krupiye 16 ve altında kart çeker, 17 ve üstünde (yumuşak 17 dahil) durur. Kapalı kartını oyuncu elini
  oynayınca açar; blackjack'i varsa o zaman kazanır (dağıtımda erken bakılmaz).
- Blackjack 3:2, normal kazanç 1:1 öder; beraberlikte bahis iade edilir. Krupiye blackjack yaparsa ikiye
  katlama ve eli bölme için eklenen jetonlar iade edilir, yalnızca ilk bahis kaybedilir.
- Eli böl (split): ilk iki kartın değeri aynıysa (8-8, K-10) el bir kez ikiye bölünür ve eller sırayla oynanır; bölünen
  elde ikiye katlanabilir. As bölünürse her ele tek kart gelir; bölünen elde 21 blackjack sayılmaz. Her el
  skorlarda ayrı satırdır.
- Kartlar masaya sırayla gelir; krupiye kapalı kartını kısa bir bekleyişten sonra açar ve kartlarını tek tek çeker.
  Sonuç, son kart masaya oturduktan sonra yazılır; kartlar gelirken hamle yapılamaz. 21'i geçince el hemen
  kaybedilir: krupiye beklenmez, kapalı kartı bekletilmeden açılır ve "Battın (22)" yazar.
- El bitip sonuç görülünce kartlar masadan kalkar; sıradaki hamle (Dağıt ya da Eli Böl) yanıp söner.
- Başlangıç bakiyesi 1000 sanal jeton; bahisler 50'nin katlarıdır (en az 50). Bakiye bitince "Bakiyeyi sıfırla" önerilir.
- Bahis dağıtımda bakiyeden düşer ve masada "Masada: N jeton" olarak görünür (ikiye katlama ve eli bölmede eklenen de).
  Sonuç yazısı sayacın neden değiştiğini söyler: "200 jeton geri geldi (+100 kâr)", "masadaki 100 jeton gitti".
- Oyun yarıda kalırsa (sayfa yenilenir ya da kapanırsa) o el kayıp sayılır.

## HiJack modu

> **Balatro'dan esinlenilmiştir.** Koşu → kat → market döngüsü ve "kuralları bozan güçlendirmeler"
> fikri Balatro'dan (LocalThunk, 2024) geliyor. Kurallar, hack'ler, adlar, görseller ve kod bu projeye
> özgüdür; Balatro'dan hiçbir içerik, görsel ya da ses kullanılmadı. Mod bilerek küçük tutuldu.

- Jeton ve bahis yok. Koşu 6 kattan oluşur; her katta 4 el oynanır ve katın puan hedefi
  (35, 50, 70, 90, 110, 135) geçilmelidir. Geçilemezse koşu biter. Hedefler, koşuları binlerce kez
  oynatan bir benzetimle ayarlandı ([araclar/hijack-benzetim.mjs](araclar/hijack-benzetim.mjs)): iyi oynayan
  bir oyuncu 1. katı ~%83, 3. katı ~%50 olasılıkla geçer ve koşuların ~%9'unu bitirir.
- Koşuya, rastgele sunulan üç hack'ten biri ücretsiz seçilerek başlanır. Seçenekler kaydedilir ve bir koşu
  normal bitene kadar değişmez; sayfayı yenileyerek daha iyi hack çekilemez. Yarıda bırakılan koşu
  (sayfa yenilenir ya da kapanırsa) bitmiş sayılır, bilet vermez ve skorlarda "yarıda bırakıldı" görünür.
- Puan: kazanç 10 + el toplamı (tam 21 +10), blackjack 50, beraberlik 10, kayıp 0; ikiye katla ×2.
- Kat geçilince **Kara Market** açılır: kredi = 3 + hedefin her 10 puan aşımı için 1. Market 3 rastgele
  **hack** sunar; en çok 4 hack taşınır. Marketin üstünde elindeki hack'ler açıklamalarıyla durur;
  yenisine yer açmak için biri kaldırılır, marketten çıkmadan geri alınabilir.
- 12 hack: Sızıntı (krupiyenin kapalı kartı dağıtılınca dönüp açılır), Önsezi (el dağıtılınca sıradaki kart masanın sağına gelip açılır, ara ara kapanıp açılır), Yumuşak 22,
  As Fabrikası, Resim Gücü, Kırmızı Alarm, Seri (×2.5'e kadar çarpan), Yorgun Krupiye (16'da durur),
  İkinci Şans (katta ilk kayıp beraberlik sayılır), Ekstra El, Çöken Krupiye (krupiye batınca +20 puan),
  Kara Para (kat sonunda +3 kredi). Her hack'in kendi piksel simgesi var.
- Patron katları: 3. kat *Açgözlü Krupiye* (krupiye 18'de durur), 6. kat *Tek As* (As yalnızca 1).
- Ödül: geçilen katlar sırayla 5, 10, 15, 20, 30, 40 bilet; altı katın hepsi +60 (tam koşu 180). İyi oynayan
  birinin ortalama koşusu ~38 bilet getirir, iyi Blackjack oyunuyla başa baş. En iyi koşu saklanır. Deste yereldir
  (`data/deste.json`, 6 deste; "Klasik" kart yüzünde kartlar Deck of Cards'ın resimleriyle
  görünür; resim yüklenene kadar ve yüklenemezse kart CSS ile çizilir); koşu sayfa yenilenince sıfırlanır ve ödül yalnızca koşu sonunda verilir.
- Koşu sonunda özet ekranı: kat kat puan/hedef çubukları, taşınan hack'ler, sayarak gelen bilet, rekor
  kırıldıysa "YENİ REKOR" rozeti; 6/6'da arkada kazanma efekti.
- Kurallar saf fonksiyonlar ([js/hijack-kurallar.js](js/hijack-kurallar.js)), koşu akışı DOM'suz bir
  durum makinesi ([js/hijack-kosu.js](js/hijack-kosu.js)), arayüz [js/hijack.js](js/hijack.js).

## Tasarım kararları: neden böyle?

İki mod aynı masayı ve aynı kart kurallarını paylaşır, ama farklı bir deneyim için tasarlandı:
**Blackjack sakin ve gerilimli** (her kart tek tek açılır), **HiJack hızlı bir koşu**. Aşağıdaki farkların
çoğu bu iki hedeften gelir. Bir kısmı, oyunu deneyen arkadaşların geri bildirimiyle sonradan değişti.

### Blackjack

| Karar | Neden |
|---|---|
| Krupiyenin blackjack'ine dağıtımda bakılmaz, kapalı kart oyuncu elini oynayınca açılır | Erken bakışta el, oyuncu hiç oynamadan "krupiye kazandı" diye bitiyordu; geri bildirimde en çok bu şaşırttı. Sonda açılınca gerilim de sonda kalır. |
| Krupiye blackjack yaparsa ikiye katlama ve eli bölme için eklenen jetonlar geri verilir | Oyuncu krupiyenin blackjack'ini bilmeden ek bahis koyar; yalnızca ilk bahsin gitmesi bunu adil kılar. |
| Eli böl yalnızca bir kez; As bölününce her ele tek kart; bölünen elde 21 blackjack değildir | Casinolardaki yaygın kurallar. Bir kez bölmek ekrana iki elin sığmasını ve sonucun anlaşılır kalmasını sağlar. |
| Kartlar tek tek gelir, krupiye kartlarını aralıkla çeker, sonuç son karttan sonra yazılır | Oyun motoru eli anında bitirdiği için "Kaybettin" yazısı kartlar masaya gelmeden çıkıyordu. Ekran artık olayları sırayla gösterir; kartlar gelirken hamle yapılamaz, oyuncu gördüğü masaya göre karar verir. |
| El bitince masa temizlenir, sıradaki hamle (Dağıt ya da Eli Böl) yanıp söner | Biten elin kartları yeni elle karışmaz; oyuncu sırada ne yapacağını aramaz. |
| Bahisler 50'nin katı, bir elden en çok 5 bilet (blackjack'te 10) | "Hep bütün parayı bas" en kârlı yol olmasın; bilet kazanmak bahsin büyüklüğüne değil oyuna bağlı kalsın. |
| Bakiyeyi sıfırlamak biletlerin yarısına mal olur; skorlarda kaç kez sıfırlandığı yazar | "Hepsini bas, kaybedince sıfırla" stratejisini cezalandırır. Önceden skorlarda "Toplam bilet" vardı; harcananları saymadığı için üst bardaki bilet sayısıyla karışıyordu, yerine sıfırlama sayısı kondu. |
| Yarıda kalan el (sayfa yenilenir ya da kapanırsa) kayıp sayılır | Kötü gelen eli sayfayı yenileyerek iptal etmek mümkün olmasın. |
| Bahis dağıtımda düşer; sonuç yazısı "geri gelen" jetonu ve kârı söyler | Bahis el bitmeden bakiyeden çıkmalı (yoksa sayfayı yenileyen kaybı kaçırır). Önceden yazı elin net sonucunu ("+100", "-100") gösteriyordu; kayıpta sayaç kıpırdamadığı halde "-100" görünce para iki kez gitmiş sanılıyordu. Artık yazı ve kutlama, sayacın değiştiği miktarı anlatır. |

### HiJack

| Karar | Neden |
|---|---|
| Kartlar hızlı gelir, krupiye bekletmeden çeker | HiJack kısa bir koşu: 6 kat, katta 4 el. Gerilim tek tek kartlarda değil, katın hedefinde ve hack seçimlerinde. Blackjack'teki yavaş tempo burada bilerek uygulanmadı. |
| Eli böl HiJack'te yok | Kat başına el sayısı ve puan hedefleri tek elli oyun için benzetimle ayarlandı. Bölmek bir katta oynanan el sayısını ikiye katlayıp hedefleri anlamsızlaştırır. Seri, İkinci Şans gibi hack'ler de "bir el" üzerine kurulu. |
| Krupiyenin blackjack'i zaten el sonunda açılır | Bu mod baştan böyle tasarlandı; Blackjack sonradan buna uyduruldu. |
| Deste Deck of Cards API'den değil, yerel dosyadan gelir | Önsezi hack'i sıradaki kartı gösterir; bunun için destenin sırasını bilmek gerekir. API kartı çekmeden göstermez. |
| Önsezi ve Sızıntı kartları el dağıtılınca masaya gelip dönerek açılır | Önceden Önsezi el başlamadan da görünüyordu ve bir sonraki elin kartını gösterip kafa karıştırıyordu; Sızıntı'nın kartı baştan açık geldiği için "sızdığı" anlaşılmıyordu. Dönüş, hack'in o anda çalıştığını gösterir. Önsezi açılmadan hamle yapılamaz. |
| Başlangıç hack'leri kaydedilir; yarıda bırakılan koşu bitmiş sayılır ve bilet vermez | Sayfayı yenileyerek daha iyi hack çekmek ya da kötü giden koşuyu silmek mümkün olmasın. |
| Ödül yalnızca koşu sonunda; ortalama koşu Blackjack'le başa baş bilet getirir | İki mod birbirinin bilet kaynağı olarak "doğru seçim" hâline gelmesin; hangisi keyifliyse o oynansın. |
| Hedefler 35, 50, 70, 90, 110, 135; tam koşu nadir bir başarı | İlk hedefler (40–130) "çok zor" bulununca 30–85'e indirildi. Sonra hack'ler ve hack kaldırma eklendikçe oyun güçlendi; benzetimde iyi oynayan bir bot koşuların %35'ini bitirip ortalama 81 bilet alıyordu, oyuncular da "çerez" dedi. Yeni hedeflerle 1. kat yine rahat (~%83), tam koşu ~%9, ortalama bilet ~38. |

### Genel

| Karar | Neden |
|---|---|
| Sunucu yok; bakiye, bilet ve skorlar tarayıcıda (localStorage) | Ders statik bir site istiyor. Sonucu da kabul edildi: veriler F12'den değiştirilebilir ve krupiyenin kapalı kartı ağ isteğinde görünür. Jetonlar sanal olduğu için bu bir risk değil; gerçek parayla oynanan bir oyunda hesap sunucuda yapılırdı. |
| Kurallar ekrandan ayrı, saf fonksiyonlar; oyun akışı DOM'suz durum makineleri | Kurallar tarayıcı açmadan test edilir (164 test). HiJack, Blackjack'in el hesabını ve kart çizimini yeniden kullanır. |

## Nasıl çalıştırılır?

- **Canlı:** yukarıdaki site bağlantısı.
- **Yerelde:** ES modülleri ve `fetch`, `index.html` çift tıklanarak (`file://`) açılınca tarayıcı
  güvenliği nedeniyle çalışmaz. Bir yerel sunucu gerekir:
  - VS Code **Live Server** eklentisi → `index.html` → "Open with Live Server", ya da
  - proje klasöründe `python araclar/sunucu.py` → http://localhost:8080 (düz `python -m http.server`
    da çalışır, ama önbellek başlığı göndermediği için Chrome güncellenen JS dosyalarının eskisini
    kullanabilir; o durumda Ctrl+Shift+R ile yenileyin)
- **Testler** (Node 22+): `npm test` — kurallar, bahis/bilet hesapları, localStorage, API ve oyun
  akışı, HiJack ve istatistikler için 164 test. Kurulacak paket yoktur.

## Gereksinimlerin karşılandığı yerler

Satır numaraları `python araclar/readme-tablo.py` ile koddan üretildi; `--kontrol` seçeneği her
satırın hâlâ doğru yeri gösterdiğini denetler.

| Bölüm | Gereksinim | Dosya:satır | Kodda |
|---|---|---|---|
| HTML | En az 3 sayfa ve ortak gezinme menüsü (8 sayfa) | [index.html:29](index.html#L29) | `<nav id="anaMenu"` |
| HTML | Anlamsal etiketler: header | [oyun.html:20](oyun.html#L20) | `<header class="ust-bar">` |
| HTML | Anlamsal etiketler: main / section / article | [index.html:80](index.html#L80) | `<article class="mod-karti mod-karti-blackjack"` |
| HTML | Oyun kuralları article bölümleri hâlinde (öğretici) | [ogretici.html:99](ogretici.html#L99) | `<div class="kurallar-izgara">` |
| HTML | Anlamsal etiketler: footer | [skorlar.html:200](skorlar.html#L200) | `<footer class="alt-bilgi">` |
| HTML | meta viewport (her sayfada) | [iletisim.html:5](iletisim.html#L5) | `<meta name="viewport"` |
| HTML | Doğrulama nitelikli form: required + minlength | [iletisim.html:87](iletisim.html#L87) | `required minlength="2"` |
| HTML | Doğrulama nitelikli form: type="email" | [iletisim.html:92](iletisim.html#L92) | `type="email"` |
| HTML | Görsellerde anlamlı alt metin | [404.html:75](404.html#L75) | `alt="Karanlık bir atari salonunda` |
| HTML | Kart görsellerinde alt metin ("Maça Ası", "Kupa 10") | [js/kart-cizim.js:67](js/kart-cizim.js#L67) | `gorsel.alt = kartAdi(kart);` |
| CSS | Tek harici stil dosyası | [index.html:12](index.html#L12) | `<link rel="stylesheet" href="css/style.css">` |
| CSS | CSS değişkenleri (:root) | [css/style.css:11](css/style.css#L11) | `:root {` |
| CSS | Flexbox (menü) | [css/style.css:406](css/style.css#L406) | `display: flex;` |
| CSS | CSS Grid (masa) | [css/style.css:1411](css/style.css#L1411) | `display: grid;` |
| CSS | Geniş ekranda masa + yan sütun düzeni | [css/style.css:5250](css/style.css#L5250) | `grid-template-columns: minmax(0, 1fr) 360px;` |
| CSS | CSS Grid (skor/istatistik kartları) | [css/style.css:2023](css/style.css#L2023) | `grid-template-columns: repeat(4, 1fr);` |
| CSS | Kırılma noktası: tablet (1024px) | [css/style.css:2124](css/style.css#L2124) | `@media (max-width: 1024px)` |
| CSS | Kırılma noktası: telefon (600px) | [css/style.css:2138](css/style.css#L2138) | `@media (max-width: 600px)` |
| CSS | Mobilde açılıp kapanan menü | [css/style.css:5070](css/style.css#L5070) | `.ana-menu.acik {` |
| CSS | Geçiş (transition) | [css/style.css:701](css/style.css#L701) | `transition: transform var(--gecis-hizli), box-shadow var(--gecis-hizli), background` |
| CSS | Animasyon: kart dağıtma @keyframes | [css/style.css:3711](css/style.css#L3711) | `@keyframes kart-dagit` |
| CSS | Animasyon: kapalı kartın çevrilmesi | [css/style.css:759](css/style.css#L759) | `.kart.kapali .kart-ic {` |
| CSS | :hover durumu | [css/style.css:704](css/style.css#L704) | `.dugme:hover {` |
| CSS | :focus-visible durumu | [css/style.css:353](css/style.css#L353) | `:focus-visible {` |
| CSS | Karanlık/açık tema renkleri | [css/style.css:50](css/style.css#L50) | `.tema-acik {` |
| CSS | prefers-reduced-motion | [css/style.css:1721](css/style.css#L1721) | `@media (prefers-reduced-motion: reduce)` |
| JS: DOM | Harici .js, ES modülü (satır içi olay yok) | [oyun.html:15](oyun.html#L15) | `<script type="module" src="js/oyun.js">` |
| JS: DOM | addEventListener: click | [js/oyun.js:406](js/oyun.js#L406) | `ogeler.dagit.addEventListener('click', dagit);` |
| JS: DOM | addEventListener: submit | [js/iletisim.js:33](js/iletisim.js#L33) | `form.addEventListener('submit'` |
| JS: DOM | addEventListener: input | [js/skorlar.js:142](js/skorlar.js#L142) | `$('oyuncuArama').addEventListener('input'` |
| JS: DOM | addEventListener: change | [js/skorlar.js:141](js/skorlar.js#L141) | `$('sonucFiltresi').addEventListener('change'` |
| JS: DOM | addEventListener: keydown (A / S / D / F / Space) | [js/oyun.js:441](js/oyun.js#L441) | `document.addEventListener('keydown'` |
| JS: DOM | JSON verisinden createElement ile öğe (mağaza) | [js/magaza.js:77](js/magaza.js#L77) | `const kart = olustur('article', 'urun-karti');` |
| JS: DOM | Diziden createElement ile tablo satırı (skorlar) | [js/skorlar.js:33](js/skorlar.js#L33) | `const satir = document.createElement('tr');` |
| JS: DOM | Arama ve filtreleme | [js/istatistik.js:21](js/istatistik.js#L21) | `export function gecmisiSuz(` |
| JS: DOM | classList ile görünüm (tema) | [js/ortak.js:74](js/ortak.js#L74) | `kok.classList.toggle('tema-acik', acikOlacak);` |
| JS: DOM | classList ile görünüm (menü) | [js/ortak.js:43](js/ortak.js#L43) | `menu.classList.toggle('acik', acikMi);` |
| JS: Veri | fetch + async/await (API) | [js/api.js:28](js/api.js#L28) | `const yanit = await fetch(adres, { signal: denetleyici.signal });` |
| JS: Veri | fetch ile yerel JSON (çevrimdışı deste) | [js/api.js:57](js/api.js#L57) | `const yanit = await fetch('data/deste.json');` |
| JS: Veri | Yükleniyor göstergesi | [js/oyun.js:330](js/oyun.js#L330) | `ogeler.yukleniyor.hidden = !olay.mesgul;` |
| JS: Veri | Hata durumu ekranda | [js/oyun.js:287](js/oyun.js#L287) | `hataGoster('Kart çekilemedi.` |
| JS: Veri | localStorage (tek modül) | [js/depo.js:52](js/depo.js#L52) | `depo.setItem(anahtar, metin);` |
| JS: Form | Gönderimde preventDefault ile doğrulama | [js/iletisim.js:34](js/iletisim.js#L34) | `olay.preventDefault();` |
| JS: Form | Hata mesajı ilgili alanın yanında | [js/iletisim.js:39](js/iletisim.js#L39) | `hataAlani(ad).textContent = hatalar[ad];` |
| JS: Form | Başarılı gönderimde geri bildirim | [js/iletisim.js:53](js/iletisim.js#L53) | `basariAlani.textContent = `Teşekkürler` |
| JS: Form | Form taslağı localStorage'da | [js/iletisim.js:28](js/iletisim.js#L28) | `taslakYaz(formVerisi());` |
| Güvenli kod | Kullanıcı girdisi textContent ile (innerHTML yok) | [js/ortak.js:244](js/ortak.js#L244) | `yazi.textContent = ad \|\| 'Ad gir';` |
| Oyun | 6 desteli shoe | [js/api.js:8](js/api.js#L8) | `export const DESTE_SAYISI = 6;` |
| Oyun | As 1 ya da 11 | [js/kurallar.js:47](js/kurallar.js#L47) | `export function elDegeri(` |
| Oyun | Krupiye 17'de durur | [js/kurallar.js:74](js/kurallar.js#L74) | `export function krupiyeCekmeli(kartlar, esik = 17` |
| Oyun | Blackjack 3:2, kazanç 1:1, beraberlik iade | [js/kurallar.js:107](js/kurallar.js#L107) | `if (sonuc === 'kazanc') return blackjackMi` |
| Oyun | Eli böl (split): aynı değerde iki kart bölünür | [js/kurallar.js:79](js/kurallar.js#L79) | `export function bolunebilirMi(` |
| Oyun | Bölünen iki el sırayla oynanır | [js/oyun-motoru.js:277](js/oyun-motoru.js#L277) | `async function bol() {` |
| Oyun | Krupiye blackjack'i el sonunda; katlama ve bölme jetonu iade | [js/oyun-motoru.js:70](js/oyun-motoru.js#L70) | `function eliHesapla(el, sira, krupiyeBJ) {` |
| Oyun | El bitince masa temizlenir, sıradaki hamle yanıp söner | [js/oyun.js:172](js/oyun.js#L172) | `ogeler.dagit.classList.toggle('cagiriyor', bahisAcik);` |
| Oyun | Fisher-Yates karıştırma | [js/kurallar.js:13](js/kurallar.js#L13) | `export function karistir(` |
| Oyun | deck_id localStorage'da | [js/api.js:50](js/api.js#L50) | `deckIdYaz(deckId);` |
| Oyun | Çevrimdışı bildirimi | [oyun.html:84](oyun.html#L84) | `Sunucuya ulaşılamadı, çevrimdışı desteyle oynanıyor` |
| Oyun | Bakiye bitince sıfırlama önerisi | [js/oyun.js:360](js/oyun.js#L360) | `sonucYaz('Bakiyen bitti — Bakiyeyi sıfırla'` |
| Oyun | Oyuncu adı: açılışta ya da oyun sayfasında sorulur, üst bardaki rozetten değiştirilir (localStorage) | [js/ad-sor.js:21](js/ad-sor.js#L21) | `oyuncuAdiYaz(ad);` |
| Erişilebilirlik | aria-live sonuç bölgesi | [oyun.html:97](oyun.html#L97) | `aria-live="polite">Masa hazırlanıyor` |
| Erişilebilirlik | İçeriğe atla bağlantısı | [index.html:18](index.html#L18) | `<a class="icerige-atla" href="#ana">` |
| Ekstra | Kazanma oranı seviyesi (soğuk/ılık/sıcak/ateş) | [js/istatistik.js:63](js/istatistik.js#L63) | `export function oranSeviyesi(` |
| Ekstra | Ana sayfa açılış animasyonu | [js/acilis.js:56](js/acilis.js#L56) | `export function acilisOynat(` |
| Ekstra | 8-bit ses efektleri (Web Audio API, dosyasız) | [js/ses.js:203](js/ses.js#L203) | `export function sesCal(` |
| Ekstra | Oyun modlarına özgün müzik (adım sıralayıcı) | [js/muzik.js:196](js/muzik.js#L196) | `export function muzikCal(` |
| Ekstra | Bakiye sıfırlamanın bilet bedeli | [js/kurallar.js:156](js/kurallar.js#L156) | `export function sifirlamaCezasi(` |
| Ekstra | Skorlarda bakiye sıfırlama sayısı | [js/skorlar.js:65](js/skorlar.js#L65) | `$('istSifirlama').textContent` |
| Ekstra | Dağıtım stili (kartların masaya geliş animasyonu) | [css/style.css:3397](css/style.css#L3397) | `.dagitim-firildak {` |
| HiJack | Puanlama (taban, hack bonusları, ×2, Seri) | [js/hijack-kurallar.js:88](js/hijack-kurallar.js#L88) | `export function elPuani(` |
| HiJack | Kara market (sahip olunmayan 3 hack) | [js/hijack-kurallar.js:144](js/hijack-kurallar.js#L144) | `export function marketSunumu(` |
| HiJack | DOM'suz koşu durum makinesi | [js/hijack-kosu.js:35](js/hijack-kosu.js#L35) | `export function kosuOlustur(` |
| HiJack | Ödül yalnızca koşu sonunda (bilet + en iyi koşu) | [js/hijack-kosu.js:94](js/hijack-kosu.js#L94) | `function kosuyuBitir(son) {` |
| HiJack | Hack kartları createElement ile | [js/hijack.js:389](js/hijack.js#L389) | `const kart = olustur('article', 'urun-karti hack-karti');` |
| HiJack | Klavye: A / S / D / Space | [js/hijack.js:620](js/hijack.js#L620) | `document.addEventListener('keydown'` |
| Erişilebilirlik | Hamburger menüde aria-expanded | [js/ortak.js:44](js/ortak.js#L44) | `dugme.setAttribute('aria-expanded', String(acikMi));` |

Ek denetimler:

- `node araclar/hijack-benzetim.mjs` — HiJack'i iki botla (temel strateji / hack'leri iyi kullanan) binlerce kez
  oynatır; katların geçilme oranını, tam koşu oranını ve ortalama bileti yazar. Hedefler buna göre ayarlandı.
- `bash araclar/statik-kontrol.sh` — `innerHTML`, satır içi olay, `/` ile başlayan yol, satır içi stil,
  zorunlu etiketler ve `fetch`'in yalnızca `js/api.js`'te olduğunu tarar.
- `python araclar/kontrast.py` — iki temanın renk çiftleri WCAG 4.5:1 kontrastını sağlar.

## Kullanılan API

**Deck of Cards API** — https://deckofcardsapi.com/ (ücretsiz, anahtarsız). Bütün çağrılar
[js/api.js](js/api.js)'tedir.

| İşlem | Uç nokta |
|---|---|
| Yeni 6 desteli karışık deste | `GET /api/deck/new/shuffle/?deck_count=6` |
| Kart çekme | `GET /api/deck/{deck_id}/draw/?count=N` |
| Desteyi yeniden karıştırma (60 kartın altında, açılışta ya da eller arasında) | `GET /api/deck/{deck_id}/shuffle/` |

- `deck_id` localStorage'da saklanır; sayfa yenilenince aynı desteyle devam edilir (60'tan az kart kaldıysa
  açılışta karıştırılır).
- API 6 saniyede yanıt vermezse ya da hata dönerse oyun [data/deste.json](data/deste.json)'daki
  52 karttan 6 deste oluşturur, Fisher-Yates ile karıştırır ve kesintisiz sürer. Ekranda
  "Sunucuya ulaşılamadı, çevrimdışı desteyle oynanıyor" yazar; kartlar CSS ile çizilir.
- Kart resimleri kart çekildiği anda indirilmeye başlar. İnternet yavaşsa kart, resmi gelene kadar CSS ile
  çizilmiş hâliyle (değer ve simge) görünür, resim inince yerine geçer; kart hiçbir an boş görünmez.

## localStorage

| Anahtar | İçerik |
|---|---|
| `bj_bakiye`, `bj_enYuksekBakiye` | Jeton bakiyesi ve en yüksek bakiye |
| `bj_oyuncu` | Oyuncu adı (açılışta ya da oyun sayfasında girilir, üst bardaki rozetten değiştirilir) |
| `bj_deckId` | API deste kimliği |
| `bj_gecmis` | El geçmişi (en çok 500 kayıt) |
| `bj_tema` | Karanlık / açık tema tercihi |
| `bj_sesSeviyesi`, `bj_sonSesSeviyesi`, `bj_muzik` | Ses seviyesi (0–5, başlangıç 2), sessize almadan önceki kademe ve müzik açık/kapalı (`bj_ses`: eski sürümün açık/kapalı ayarı, yalnızca okunur) |
| `bj_formTaslak` | İletişim formu taslağı |
| `bj_bilet`, `bj_envanter`, `bj_kusanilan` | Bilet, satın alınan ve kuşanılan kozmetikler |
| `bj_sonBahis`, `bj_aktifEl` | Son bahis, yarım kalan el |
| `bj_sifirlamaSayisi` | Bakiyenin kaç kez sıfırlandığı (skorlarda gösterilir) |
| `bj_hijackEnIyi`, `bj_hijackGecmis` | HiJack'te en iyi koşu ve koşu geçmişi (en çok 100 koşu) |
| `bj_hijackSecenekler`, `bj_hijackAktif` | HiJack başlangıç hack üçlüsü ve süren koşunun özeti (yarıda bırakılanı yakalamak için) |

Ayrıca sessionStorage'da `bj_acilisGoruldu` tutulur: açılış ekranı her oturumda yalnızca bir kez oynar.

## Şartname dışı ekstralar

- **Bilet ekonomisi ve mağaza:** kazanılan ellerden bilet düşer (her 50 jeton bahis için 1,
  blackjack'te iki katı), HiJack koşuları geçilen katlara göre bilet verir (tam koşu 180); biletle 6 kategoride 88 kozmetik alınıp kuşanılır:
  - *Setler:* kart yüzü, kart arkası, çuha ve salonu birbirine uyan 12 dörtlü (Atari salonu, Vahşi Batı, Synthwave,
    Altın casino, Disko, Neon Tokyo, Matrix, Firavun, Korsan, Ejderha ini, Deniz altı, Uzay). Eksik parçalar birlikte %10 indirimle alınır, sahip
    olunanlar yeniden ödenmez; tek düğmeyle dördü birden kuşanılır.
    Matrix seti, fiyatı değişmeden Matrix dağıtım stilini hediye eder
  - *Kart yüzü:* klasik, piksel, neon, altın, Game Boy, hologram, sepya, kan kırmızısı, pastel, CGA, animasyonlu gökkuşağı, glitch, terminal, inci, papirüs ve kara bayrak
  - *Kart arkası:* dama, synthwave, uzaylı, ejderha, roket, zar, 21 amblemi, şerif yıldızı, ahtapot, Firavun gözü, korsan bayrağı; animasyonlu Matrix, plazma, alev, yıldız tüneli, sinyal yok
  - *Çuha:* yeşil, kadife, gece mavisi, ahşap, atari halısı; animasyonlu galaksi, Matrix, lav, disko, okyanus, neon ızgara, kuzey ışıkları, kar, neon yağmur, kum tepeleri, hazine haritası
  - *Kazanma efekti:* jeton yağmuru, havai fişek, JACKPOT, konfeti, patlama, yıldırım, kalpler, yıldız kayması, baloncuklar, gökkuşağı, elmas patlaması, lazer
  - *Salon:* Blackjack ve HiJack sayfalarının arka planı; 16 farklı mekân (atari salonu, casino, uzay barı, sahil, çatı, mağara, deniz altı, dağ kulübesi, Vahşi Batı, Tokyo, Mısır, korsan gemisi, sunucu odası, disko kulübü, 90'lar çocuk odası, buzul kampı)
  - *Dağıtım stili:* klasik, fırıldak, sekme, ışınlanma, rüzgâr, takla, pat, tarama, Matrix, hayalet, şimşek, büyü

  Bir elden en fazla 5 bilet düşer (blackjack'te 10), bu yüzden all-in bilet için avantaj sağlamaz.
  Fiyatlar (25–200 bilet, toplam 6230; setler %10 indirimli) iyi oynayan birinin her şeyi ~6–6,5 saatte açacağı biçimde ayarlandı.
  Bakiyeyi sıfırlamanın bedeli biletlerin yarısıdır; satın alınan kozmetikler korunur.
- **8-bit ses efektleri:** kart dağıtma, çevirme, jeton, kazanma, blackjack fanfarı, kayıp, beraberlik,
  batma, ikiye katlama, satın alma, açılış; HiJack'te kat geçildi fanfarı, patron sireni, hack alma,
  koşu bitti ve 6/6 zafer melodisi; menü imleci ve 404 geri sayımı. Ses dosyası ya da kütüphane yoktur;
  hepsi Web Audio API ile anında üretilir ([js/ses.js](js/ses.js)). Üst bardaki ♪ düğmesi 5 kademeli ses
  seviyesidir (başlangıç 2; her tıklama bir kademe artırır, 5'ten sonra kapanır); efektler ve müzik birlikte kısılır.
  Düğmeyi basılı tutmak ya da her sayfada <kbd>M</kbd> tuşu sesi kapatıp önceki kademeye geri açar.
- **Özgün müzik (dosyasız):** iki oyun modunun bu proje için bestelenmiş chiptune parçaları:
  Blackjack "Neon Salon" (104 BPM, La minör) ve HiJack "Kara Market" (138 BPM, Mi minör).
  Küçük bir adım sıralayıcı notaları Web Audio API ile döngüde çalar ([js/muzik.js](js/muzik.js)).
  Oyun sayfalarındaki "♫ Müzik" düğmesiyle kapatılır; ♪ kapalıyken müzik de susar.
- **Ana sayfa açılışı (JACK-O-MAT):** iki oyunlu bir atari makinesi gibi: "INSERT COIN" ile jeton atılır,
  makinenin adı JACK-O-MAT harf harf düşer ("2 OYUN · 1 MAKİNE"), "PRESS START" sonrası oyuncunun adı
  yoksa atari skor tablosu gibi "ADINI GİR" ekranı gelir (açılış geçilirse ad Blackjack ya da HiJack
  sayfasında küçük bir pencereyle bir kez sorulur; sonradan üst barın en sağındaki ad rozetinden, telefonda
  menünün başından değiştirilir), ardından "OYUN SEÇ"
  listesinde ok tuşlarıyla Blackjack ya da HiJack seçilir; seçilen oyunun adı kendi renginde dev harflerle
  düşer, "GAME START" yanıp söner ve o oyunun sayfası açılır (tıklama ya da tuş; Esc geçer; oturumda bir kez).
- **Sayfa ve sekme geçişleri:** menüden sayfa değişirken eski sayfa kararıp kayar, yenisi basamaklı
  olarak gelir (View Transitions API); mağaza, öğretici ve skorlardaki sekmeler kısa bir animasyonla açılır.
- **Ekrana uyan açılış:** açılış ekranı pencereye sığacak biçimde büyüyüp küçülür, dik telefonda dikey olur.
- **Oyuncu adı rozeti:** üst barın en sağında piksel bir oyuncu simgesi ve ad; tıklanınca ad değiştirilir
  (telefonda menünün başında). Simgenin koyu ve açık tema için ayrı renkli sürümü vardır.
- **Geniş ekran düzeni:** oyun sayfalarında kontroller masanın yanında bir sütundadır; HiJack başlangıcında
  bilgi kutusu solda, başlangıç hack'leri sağda yan yana durur ve 1280×800'de kaydırmadan sığar. Oyun alanı
  pencerenin genişliğine ve yüksekliğine göre kendiliğinden ölçeklenir (0,75–2,2 kat): 1024 piksel ve üstünde
  bahis, masa, Kara Market ve koşu özeti kaydırma çubuğu olmadan tek ekrana sığar.
- **Oyun modu kimliği:** menüde iki mod kendi simgesi ve rengiyle ayrı bir grupta; mod sayfalarında logo
  o modun adını harf harf dalgalanarak yazar.
- **Kazanma oranı animasyonu:** oran yükseldikçe sayı dalgalanır, ısınır ve %70 üstünde alev alır
  (en az 5 el oynandıysa).
- **Kazanma sahnesi:** flaş, sarsıntı, dönen ışık hüzmeleri, harf harf düşen yazı, para yağmuru,
  sayaç; sonucun büyüklüğüne göre şiddeti değişir. Hareket azaltma tercihinde kapanır.
- **Karanlık/açık tema**, sistem temasına uyum, hatırlanan tercih.
- **Yarım kalan el** kayıp sayılır (sayfa yenilenerek kaybeden el kaçırılamaz).
- **HiJack roguelike modu** (yukarıda): Balatro'dan esinlenen kat/market/hack döngüsü.
- **Otomatik testler** (`node --test`, 164 test) ve denetim betikleri.

## Tarayıcı desteği ve sınırlamalar

- Chromium tabanlı tarayıcılarda (Chrome, Edge) masaüstü ve telefon boyutlarında denendi; yalnızca
  standart web özellikleri kullanıldığı için Firefox ve Safari'de de çalışması beklenir. Sayfa geçiş
  animasyonu (View Transitions) desteklemeyen tarayıcılarda sayfalar animasyonsuz açılır.
- Bakiye, bilet, kozmetikler ve skorlar yalnızca o tarayıcının localStorage'ında durur; başka bir
  cihazda ya da gizli pencerede görünmez. Sunucu ya da hesap yoktur.
- Site `file://` ile (dosyaya çift tıklayarak) açılmaz; bkz. "Nasıl çalıştırılır?".
- Deck of Cards API'ye ulaşılamazsa Blackjack yerel desteyle sürer; HiJack her zaman yerel desteyi kullanır.
- Bütün yollar göreli olduğu için 404 sayfası kök seviyedeki yanlış adreslerde tam görünür; iç içe bir
  adreste (ör. `/jack-o-mat/a/b`) stiller yüklenmez.
- Oyun sayfası görünmüyorken (başka sekme ya da uygulama) müzik durur, dönünce sürer.
- Hareket azaltma tercihinde animasyonlar kapanır ya da durgun sürümleriyle gösterilir.

## Klasör yapısı

```
index.html  oyun.html  hijack.html  ogretici.html  magaza.html  skorlar.html  iletisim.html  404.html
css/style.css            tek stil dosyası
js/                      ES modülleri (api, depo, kurallar, oyun-motoru, kart-cizim, efektler, ...)
data/deste.json          yerel deste (52 kart ve Deck of Cards resim adresleri; HiJack ve çevrimdışı Blackjack)
data/magaza.json         mağaza kataloğu
data/setler.json         birbirine uyan kozmetik setleri
img/                     logo, ikonlar, hack simgeleri, kart arkaları (SVG), salonlar (WebP), ekran görüntüleri
tests/                   node --test testleri ve geliştirme önizleme sayfaları
araclar/                 görsel üretim, ekran görüntüsü ve denetim betikleri
docs/                    tasarım belgesi, uygulama planı, görsel üretim notları
tasarim/                 ilk görsel taslaklar
```

## Yapay zekâ kullanımı

Bu proje, dersin kurallarına uygun olarak yapay zekâ araçlarının yardımıyla geliştirildi.
Nerede ve nasıl kullanıldığı:

- **Claude Code (Anthropic, Claude Opus 5.5 modeli)** — geliştirmenin büyük kısmında bir kodlama
  asistanı olarak kullanıldı:
  - *Tasarım:* Şartname ve ders PDF'i birlikte okunarak tasarım belgesi
    ([docs/tasarim](docs/tasarim/2026-12-10-blackjack-tasarim.md)) ve görsel taslaklar
    ([tasarim/](tasarim/)) hazırlandı. Görsel yön (Arcade '85), bahis kaydırıcısı, bilet ekonomisi,
    mağaza, bahislerin 50'nin katı olması gibi kararları ben verdim; asistan seçenekleri ve
    artı/eksilerini sundu.
  - *Plan:* 9 adımlık uygulama planı ([docs/planlar](docs/planlar/2026-12-10-blackjack.md)).
    Her adımın sonunda yapılanları inceleyip onayladım.
  - *Kod ve testler:* HTML, CSS ve JavaScript dosyaları ile `tests/` altındaki testler asistanla
    birlikte yazıldı. Oyun kuralları önce test yazılarak (TDD) geliştirildi.
  - *Doğrulama:* Tarayıcıda oynanarak, telefon/tablet boyutlarında ve klavyeyle denendi; bulunan
    hatalar düzeltildi.
  - *HiJack modu:* Fikri ve adını ben önerdim (Balatro'dan esinlenme). Asistanla birlikte ayrı bir
    tasarım belgesi ([docs/tasarim](docs/tasarim/2026-12-11-hijack-tasarim.md)) ve plan
    ([docs/planlar](docs/planlar/2026-12-11-hijack.md)) yazıldı; kurallar ve
    koşu motoru önce testle geliştirildi.
  - *Ses ve müzik:* 8-bit ses efektleri ve iki chiptune parçası ("Neon Salon", "Kara Market")
    asistanla birlikte yazıldı: notalar ve ses tasarımı kod olarak (Web Audio API) üretildi; hazır
    bir ses dosyası, örnek ya da başka bir eserden alıntı kullanılmadı.
  - *Sonradan eklenenler:* JACK-O-MAT açılış ekranı, mağaza ekonomisi ve fiyat ayarları, 88 kozmetik ve setler,
    kazanma efektleri, HiJack hack'leri ve sonuç ekranı, salonların oyun sayfası arka planı olması,
    sayfa geçiş animasyonları. Bunları ben istedim ve oynayarak yönlendirdim (ad, görünüm, denge,
    neyin beğenilip neyin değiştirileceği); kodu asistan yazdı, her değişikliği tarayıcıda denedim.
  - *README:* Bu belge ve gereksinim tablosunun üretim betiği.
- **Yerel görsel üretimi — ComfyUI + Z-Image-Turbo** (kendi bilgisayarımda çalışan, Apache-2.0
  lisanslı model): salon arka planları, galaksi ve lav çuhaları ve 404 görseli. Prompt'lar ve seçilen
  çıktılar [docs/gorsel-uretim.md](docs/gorsel-uretim.md)'de. Görseller `araclar/pikselle.py`
  ile piksel sanata çevrildi; masalar boştur; oyun kartları ve yazılar CSS ile eklenir.
- **Piksel sprite'lar** (logo, ikonlar, kart arkaları) asistanla birlikte metin ızgarası olarak
  özgün biçimde çizildi ([araclar/sprite](araclar/sprite/)); bilinen bir oyunun karakteri kopyalanmadı.

Kodun yapısını ve oyun mantığını (kurallar, oyun akışı, HiJack koşusu, kozmetiklerin uygulanışı)
açıklayabilirim; dosyaların başında ve karmaşık fonksiyonların üstünde Türkçe açıklamalar vardır.

## Kaynaklar ve lisanslar

- Kart verisi ve klasik kart görselleri: [Deck of Cards API](https://deckofcardsapi.com/)
- Yazı tipleri (Google Fonts, SIL Open Font License): Press Start 2P, VT323, IBM Plex Mono
