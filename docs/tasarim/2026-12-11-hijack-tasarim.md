# HiJack — Roguelike 21 Modu · Tasarım Belgesi

Tarih: 2026-12-11 · Ana tasarım: `docs/tasarim/2026-12-10-blackjack-tasarim.md`

## 1. Amaç ve neden

Mevcut Blackjack sitesine ayrı bir oyun modu: **HiJack** (*Hit* + *Jack*, "oyunu ele geçirmek").
Oyuncu kısa bir koşu oynar: katları geçmek için puan toplar, katlar arasında kuralları kendi
lehine büken **hack**'ler alır, kaybedince koşu biter. Kullanıcı Balatro'nun roguelike/deste
kurma hissini sevdi ve bunu Blackjack'e taşımak istiyor.

**Başarı:** Bir koşu 5–10 dakika sürer, her kat bir öncekinden zor hissettirir, hack seçimleri
fark yaratır; ana oyun hiç etkilenmez; mod hocaya "kurallar ortak, iki mod ayrı" diye anlatılabilir.

## 2. Hedefler / hedef dışı / anti-hedefler

**Hedefler**
- Yeni sayfa `hijack.html`, menüde "HiJack".
- 6 katlık koşu, kat başına 4 el, puan hedefi, 10 hack (sonradan 12: Çöken Krupiye, Kara Para), kara market, 2 patron katı.
- Koşu sonunda mağaza bileti ödülü ve en iyi koşu kaydı.

**Hedef dışı**
- Jeton/bahis (HiJack jetonsuzdur), API destesi, koşuyu sayfa yenilemeden sonra sürdürmek,
  hack satma/yükseltme, rastgele patron havuzu, çevrimiçi skor.

**Anti-hedefler**
- **Balatro'yu kopyalamak:** joker adları, çip × çarpan puanlaması, görünümü alınmaz. Mekanikler
  Blackjack'e özgü ve özgün. README'de "Balatro'dan esinlenilmiştir" diye belirtilir (kullanıcı kararı).
- Ana oyunu (oyun.html, oyun-motoru.js, ekonomi) bozmak ya da test edilmiş davranışını değiştirmek.
- Büyük kapsam: mod küçük kalır (kullanıcı kararı).

## 3. Kısıtlar

Ana belgedeki bütün kısıtlar geçerli: vanilla HTML/CSS/JS, ES modülleri, `addEventListener`,
`textContent`, göreli yollar, tek CSS dosyası, Türkçe adlar, Conventional Commits, TDD.
Teslim 25.12.2026; bu mod yaklaşık bir günlük iş olarak planlanır.

## 4. Yaklaşımlar

| Yaklaşım | Artı | Eksi |
|---|---|---|
| 1) Mevcut oyun motorunu ayar kancalarıyla genişlet | Tek motor | Motor her eli bakiye/bilet/geçmişe yazar; ayırmak test edilmiş ana oyunu riske atar |
| **2) Kuralları paylaşan ayrı küçük HiJack motoru** ✅ seçildi | Ana oyun dokunulmaz; HiJack kuralları bağımsız test edilir | El akışının (dağıt/çek/dur) kısa bir kısmı benzer kod |
| 3) Genel "değiştirici" kanca sistemi | Esnek | 10 hack için aşırı; anlatması zor |

Kullanıcı 2'yi seçti.

## 5. Dosyalar

```
hijack.html                 → sayfa (ortak üst bar/menü/footer)
js/hijack-kurallar.js       → saf: puan, hedefler, kredi, hack tanımları, market, patron kuralları
js/hijack-kosu.js           → DOM'suz koşu motoru (durum makinesi); deste dışarıdan verilir
js/hijack.js                → arayüz: olaylar, klavye, çizim
tests/hijack-kurallar.test.js, tests/hijack-kosu.test.js
```
- `js/kurallar.js`: iki isteğe bağlı parametre eklenir, varsayılanlar bugünkü davranış:
  `elDegeri(kartlar, { asDegeri = 11 } = {})` — `asDegeri: 1` ise As hep 1 sayılır;
  `krupiyeCekmeli(kartlar, esik = 17, secenek)` — krupiye `toplam < esik` iken çeker.
- Menü: 6 sayfanın `nav`'ına "HiJack" bağlantısı (Oyna ile Mağaza arasına).

## 6. Oyun kuralları

### Koşu
- 6 kat. Her katta **4 el** (Ekstra El hack'i ile 5). Katın el sayısı bitince kat puanı hedefle
  karşılaştırılır: **puan ≥ hedef** → kat geçildi → Kara Market → sonraki kat. Değilse koşu biter.
- Hedefler: **30, 40, 50 (patron), 60, 70, 85 (patron)**. Kat puanı her katta sıfırlanır.
  *(Güncelleme 2026-12-11: ilk değerler 40, 55, 70, 85, 105, 130 idi; oyuncu testi "çok zor" dedi,
  benzetimde 3. kata ulaşma ~%16'ydı. Yeni değerlerle basit bir bot koşuların ~%84'ünde 1. katı,
  ~%48'inde 3. katı geçiyor, ~%10'unda koşuyu bitiriyor.)*
  *(Güncelleme 2026-12-17: hack'ler ve hack kaldırma eklendikten sonra oyun kolaylaştı; oyuncular "çerez" dedi.
  araclar/hijack-benzetim.mjs ile ölçüldü: iyi oynayan bot koşuların %35'ini bitirip ortalama 81 bilet alıyordu.
  Hedefler **35, 50, 70, 90, 110, 135** oldu: iyi bot 1. katı %83, 3. katı %50, koşuların %9'unu geçiyor,
  ortalama 38 bilet; basit bot %80 / %38 / %2, ortalama 24 bilet. Kat ödülleri değişmedi.)*
- Koşu başında rastgele 3 hack sunulur; oyuncu birini ücretsiz seçer ve koşu o hack'le başlar
  (oyuncu isteğiyle eklendi).
- 6. katı geçmek = koşuyu kazanmak.

### El
- Ana oyundaki gibi: 2+2 dağıtım, krupiyenin ikinci kartı kapalı, Kart Çek (A), Dur (S),
  İkiye Katla (D; yalnızca ilk iki kartta), Enter = sonraki el / devam. Krupiye 17'de durur
  (yumuşak 17 dahil), Aslar 1/11. Peek yok (sade tutmak için) — *tasarımcı kararı*.
- Jeton ve bahis yoktur.

### Puan (el başına)
- **Kazanç:** `10 + oyuncu toplamı`; tam 21 (blackjack değil) ise **+10**.
- **Blackjack:** **50**.
- **Beraberlik:** **10**. **Kayıp / batma:** **0**.
- **İkiye Katla:** elin puanı ×2 (kazanç ya da beraberlikte); kayıpta 0.
- Hack bonusları bu taban puana eklenir/çarpılır (sıra: taban → toplama bonusları → çarpanlar).
- Hedefler, hack'siz ortalama oyunda 1. katın rahat, 3.'den sonrasının hack'siz zor olacağı
  biçimde seçildi (el başına beklenen ≈ 13 puan). *Tasarımcı kararı; denge testle ayarlanabilir.*

### Kara Market (kat geçilince)
- **Kredi:** `3 + floor((puan − hedef) / 10)`; harcanmayan kredi sonraki markete taşınır.
- Elinde olmayan hack'lerden rastgele **3** tanesi sunulur; fiyatları 3–6 kredi.
  Parası yettiği kadar alabilir ya da "Devam" der. **4 yuva** doluysa yeni hack alırken
  birini bırakmak zorundadır (bırakılan geri gelmez).
- Rastgelelik testte sabitlenebilsin diye dışarıdan verilen bir `rastgele` fonksiyonuyla.

### Hack'ler (10)
| Kimlik | Ad | Etki | Fiyat |
|---|---|---|---|
| `sizinti` | Sızıntı | Krupiyenin kapalı kartı en baştan açık görünür | 4 |
| `onsezi` | Önsezi | Desteden çekilecek **sonraki kart** her an görünür | 5 |
| `yumusak22` | Yumuşak 22 | Oyuncu 22 yapınca batmaz; 22 her şeyde **21** sayılır | 6 |
| `asFabrikasi` | As Fabrikası | Kazanılan elde oyuncunun her Ası +15 puan | 4 |
| `resimGucu` | Resim Gücü | Kazanılan elde oyuncunun her J/Q/K'sı +5 puan | 4 |
| `kirmiziAlarm` | Kırmızı Alarm | Kazanılan elde oyuncunun her ♥/♦ kartı +5 puan | 3 |
| `seri` | Seri | Art arda kazanılan ellerde çarpan: 1. ×1, 2. ×1.5, 3. ×2, en çok **×2.5**. Kayıp/beraberlik ve **her yeni kat** seriyi sıfırlar; sonuç aşağı yuvarlanır | 6 |
| `yorgunKrupiye` | Yorgun Krupiye | Krupiye 16'da durur (`esik 16`) | 5 |
| `ikinciSans` | İkinci Şans | Katta bir kez, **otomatik**: katın ilk kaybedilen eli (batma ve krupiye blackjack'i dahil) beraberlik sayılır — 10 puan, ikiye katlanmışsa 20 | 5 |
| `ekstraEl` | Ekstra El | Her katta 5 el | 6 |

### Patron katları
- **3. kat — "Açgözlü Krupiye":** krupiye **18**'de durur (Yorgun Krupiye bu katta 17 yapar).
- **6. kat — "Tek As":** Aslar yalnızca **1** sayılır (oyuncu ve krupiye için).
- Patron kuralı kat başında büyük bir afişle gösterilir.

### Deste
- `data/deste.json`'dan 6 deste, Fisher-Yates (mevcut `karistir`, `cokluDesteOlustur`); koşu
  başında karıştırılır, 30 kartın altına inince eller arasında yeniden karıştırılır. API kullanılmaz.

### Ödül ve kayıt
- Koşu bitince (kayıp ya da kazanç) **geçilen kat sayısı kadar bilet**; 6 katın hepsi geçilirse
  **+10 bonus** (toplam 16). Bilet ana ekonomiye (`bj_bilet`) eklenir.
  *(Güncelleme 2026-12-11: mağaza fiyatları 4 katına çıkınca ödül kat kat artan bir ölçeğe geçti:
  geçilen katlar 5, 10, 15, 20, 30, 40 bilet, altı kat +60 (tam koşu 180). Ortalama koşu ~40 bilet,
  dakikada ~12–15 bilet: iyi Blackjack oyunuyla başa baş.)*
- Koşu ortasında sayfa kapanırsa koşu bir sonraki açılışta "yarıda bırakıldı" olarak kaydedilir (bilet yok);
  başlangıç hack üçlüsü bir koşu normal bitene kadar değişmez (oyuncu isteği).
- `bj_hijackEnIyi`: `{ kat, puan, tarih }` — en çok kat, eşitlikte toplam puan.
- Koşu kalıcı değildir: sayfa yenilenirse koşu kaybolur (ödül verilmez) — *tasarımcı kararı*.

## 7. Arayüz (hijack.html)

```
HiJACK  KAT 2/6   HEDEF 55   PUAN 38   EL 3/4   KREDİ 5
[Sızıntı] [As Fabrikası] [ boş ] [ boş ]        Önsezi: sonraki kart 7♦
        krupiye: K♠  7♦
        sen:     A♥  9♣   → 20
   [Kart Çek A] [Dur S] [İkiye Katla D]
```
- Başlangıç ekranı: kısa kurallar, "Koşuya başla", en iyi koşu.
- Masa: mevcut kart çizimi ve kuşanılan kozmetikler (kart yüzü/arkası/çuha/salon/dağıtım) kullanılır.
- Her el sonunda puanın hesabı satır satır görünür (taban + bonuslar × çarpan) ve sayaç sayarak artar.
- Kat sonu: "KAT GEÇİLDİ" / "KOŞU BİTTİ" afişi (mevcut `sonucEfektiOynat` ile).
- Kara Market: 3 hack kartı, fiyat, "Al", "Devam"; yuva doluysa bırakılacak hack seçimi.
- Sesler mevcut `ses.js`'ten. Hareket azaltma ve klavye kuralları ana oyundaki gibi.
- Ana sayfaya kısa bir "HiJack modu" `article`'ı ve README'ye bölüm + "Balatro'dan esinlenilmiştir".

## 7b. Okuyucu kontrolünden sonra netleşenler (tasarımcı kararı)

- **Seri** kat içinde yaşar, ×2.5'te durur (sınırsız ve katlar arası taşınan bir seri geç katların
  hedeflerini anlamsızlaştırırdı). Ondalıklı puanlar aşağı yuvarlanır.
- **İkinci Şans** oyuncuya sorulmaz; katın ilk kaybını otomatik kurtarır (ekstra düğme/durum yok).
- **El sonucu HiJack'e özeldir:** Aslar-1 (6. kat) ve "22 = 21" (Yumuşak 22) kuralları için sonuç ve
  blackjack hesabı `hijack-kurallar.js`'te yapılır. `kurallar.js`'e yalnızca §5'teki iki isteğe bağlı
  parametre eklenir; `sonucBelirle`/`blackjackMi` değişmez. 6. katta As 1 sayıldığı için blackjack
  mümkün değildir (A+K = 11) — patronun zorluğu budur.

## 8. Testler (TDD)
- `kurallar.js`: `asDegeri: 1`, `krupiyeCekmeli` eşiği; mevcut testler değişmeden geçer.
- `hijack-kurallar.js`: taban puanlar, ikiye katla, her hack'in puan etkisi, seri çarpanı,
  yumuşak 22, kredi hesabı, market seçimi (sabit rastgele), patron kuralları, hedefler, ödül.
- `hijack-kosu.js`: sabit desteyle bir koşu: kat geçme, kat kaybetme, market, yuva sınırı,
  ikinci şans katta bir kez, ekstra el, patron eşiği, koşu sonu ödülü.

## 9. Builder'a bırakılanlar
Hack'lerin ikon/renkleri, afiş metinleri, market kartı görünümü, puan dökümü biçimi, değişken adları.
