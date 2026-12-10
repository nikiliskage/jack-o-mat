# Blackjack (Arcade '85) Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** CEN303 finali için Türkçe, retro arcade görünümlü, GitHub Pages'te `/blackjack-web/` altında çalışan, sanal jetonlu Blackjack sitesi (6 sayfa + bilet ekonomisi + mağaza).

**Architecture:** Saf mantık modülleri (`kurallar.js`, `istatistik.js`, `oyun-motoru.js`, `depo.js`, `api.js`) DOM'a dokunmaz ve `node --test` ile test edilir; sayfa modülleri (`oyun.js`, `magaza.js`, `skorlar.js`, …) yalnızca DOM ve olayları yönetir. Görünüm tek `css/style.css` içinde CSS değişkenleri + `<html>`/`<body>` sınıflarıyla (tema, kozmetik) değişir.

**Tech Stack:** HTML5, CSS3, vanilla JS (ES modülleri), Google Fonts (Press Start 2P, VT323, IBM Plex Mono), Deck of Cards API, localStorage. Geliştirme: Node 24 (`node --test`), Python 3.12 (`http.server`, Pillow — ComfyUI gömülü Python'unda), yerel ComfyUI (Z-Image-Turbo), Edge headless (ekran görüntüleri), git, gh.

**Spec:** `docs/tasarim/2026-12-10-blackjack-tasarim.md` (onaylı). Görsel referanslar: `tasarim/taslak-retro.html` (D yönü), `tasarim/deneme/hero-v3.html` (kazanma sahnesi).

## Global Constraints

- Sadece HTML/CSS/vanilla JS; Bootstrap/Tailwind/jQuery/framework yok. Google Fonts ve ikon serbest.
- Tek harici CSS: `css/style.css`. Sayfada `<style>` bloğu ve `style="…"` niteliği yok (JS'in `element.style.setProperty('--degisken', …)` ile CSS değişkeni vermesi serbest).
- JS yalnızca `js/` altında, `<script type="module">` (tek istisna: `js/tema-erken.js`, `<head>`'de klasik script).
- HTML'de `onclick` vb. satır içi olay yok; tüm olaylar `addEventListener`.
- Kullanıcı ve API verisi yalnızca `textContent` / `setAttribute` ile; **`innerHTML` hiç kullanılmaz** (statik metin dahil).
- Tüm yollar göreli: `css/style.css`, `js/x.js`, `data/x.json`, `img/x.svg`. Başında `/` olan yol yok.
- Klasörler: `css/`, `js/`, `img/`, `data/`. Değişken/fonksiyon adları Türkçe, ASCII, açıklayıcı (`elDegeri`, `kartCek`).
- Her dosyanın başında 1–3 satırlık Türkçe açıklama yorumu; karmaşık her fonksiyonun üstünde kısa Türkçe yorum (öğrenci kodu açıklayabilmeli).
- Commit mesajları Conventional Commits: `feat:`, `fix:`, `style:`, `docs:`, `test:`, `chore:`. Her görev sonunda commit.
- Her sayfada: `<meta name="viewport" content="width=device-width, initial-scale=1">`, `header/nav/main/section/article/footer`, ortak menü (Ana Sayfa / Oyna / Mağaza / Skorlar / İletişim), "İçeriğe atla" linki, footer'da "Sanal jeton · gerçek para yok".
- localStorage anahtarları `bj_` önekli (spec §10 tablosu birebir).
- Başlangıç bakiyesi **1000**; bahis tam sayı, 1 ≤ bahis ≤ bakiye.
- `prefers-reduced-motion: reduce` → tüm animasyon/geçiş kapalı, oyun akışı aynı.
- Kırılma noktaları: **600px** ve **1024px**.
- Kullanıcıyla çalışma şekli: plandaki her **ADIM** sonunda dur, kullanıcıya Türkçe özet ver, onay bekle.

## Review Focus

1. **Hızlı tekrar basma** (H tuşuna art arda 5 kez, Dağıt'a çift tıklama) API beklerken → yalnızca bir işlem yapılır; kart sayısı 1 artar, bahis bir kez düşer. → Task 10 testi `kilitliyken_ikinci_hamle_yok_sayilir`.
2. **Bozuk/elle değiştirilmiş localStorage** (`bj_bakiye` = `"abc"`, `-50`, `null`; `bj_gecmis` = `"{"`) → varsayılana döner, sayfa çökmez. → Task 2 testleri.
3. **Bahis alanına tuhaf değer** (boş, `0`, `12.7`, `-5`, bakiyeden büyük, bakiye 0) → `bahisiSinirla` kurala oturtur; bakiye 0 iken Dağıt pasif. → Task 9 testleri.
4. **API yarıda kalır** (ilk istek başarılı, sonraki `kartCek` ağ hatası / `success:false` / az kart döner) → el kesintisiz çevrimdışı desteyle sürer, bildirim çıkar. → Task 6 testi `el_ortasinda_ag_koparsa_cevrimdisi_devam`.
5. **Sekme arka plandayken el biter** (requestAnimationFrame duraklar) → bakiye/bilet depoya animasyondan **önce** yazılır; sayaç sonunda kesin değeri yazar; oyun animasyonu beklemeden BAHIS durumuna döner. → Task 12 doğrulama adımı.

---

## ADIM 1 — İskelet, depo, menü ve tema

### Task 1: Depo, araçlar, dev sunucu

**Files:**
- Create: `.gitignore`, `package.json`, `.claude/launch.json`, `araclar/pikselle.py`
- Move (git'e dahil): `docs/`, `tasarim/` mevcut

- [ ] **Step 1:** `git init -b main` (proje kökünde). `.gitignore`: `.claude/settings.local.json`, `node_modules/`, `*.zip`, `tasarim/deneme/*_ham.webp`.
- [ ] **Step 2:** `package.json`: `{"name":"blackjack-web","private":true,"type":"module","scripts":{"test":"node --test tests/"}}` — yalnızca testlerin ES modülü olarak çalışması için; bağımlılık yok.
- [ ] **Step 3:** `.claude/launch.json`: ad `site`, `runtimeExecutable: "python"`, `runtimeArgs: ["-m","http.server","8080"]`, `port: 8080`.
- [ ] **Step 4:** `araclar/pikselle.py`: scratchpad'deki denemenin kalıcı hâli. CLI: `pikselle.py <girdi.png> <cikti.webp> [--bolen 4] [--renk 32]`; BOX küçültme → MEDIANCUT, dither yok → kayıpsız WebP; mevcut dosyanın üzerine yazmaz (varsa hata). ComfyUI gömülü Python ile çalışır: `D:\ComfyUI\python_embeded\python.exe -I araclar/pikselle.py …`.
- [ ] **Step 5:** Doğrula: `git status` temiz olmayan dosyaları listeler; `node --version` ≥ 24.
- [ ] **Step 6:** Commit: `chore: proje deposu, geliştirme araçları ve tasarım belgeleri`

### Task 2: depo.js (localStorage tek giriş noktası)

**Files:**
- Create: `js/depo.js`, `tests/depo.test.js`

**Interfaces:**
- Produces (hepsi senkron):
  - `oku(anahtar: string, varsayilan: any): any` — JSON.parse; hata/yoksa `varsayilan`.
  - `yaz(anahtar: string, deger: any): void`, `sil(anahtar: string): void`
  - `bakiyeAl(): number` (geçersiz/negatif/NaN → 1000), `bakiyeYaz(n: number): void` (aynı anda `bj_enYuksekBakiye`'yi max ile günceller), `enYuksekBakiyeAl(): number` (yoksa 1000)
  - `biletAl(): number` (geçersiz → 0), `biletYaz(n)`
  - `oyuncuAdiAl(): string` (yoksa `""`), `oyuncuAdiYaz(ad)` (trim, en çok 20 karakter)
  - `sonBahisAl(): number` (yoksa 10), `sonBahisYaz(n)`
  - `deckIdAl(): string|null`, `deckIdYaz(id)`
  - `gecmisAl(): Kayit[]` (dizi değilse `[]`), `gecmiseEkle(kayit: Kayit): void` (başa ekler, en çok 500), `gecmisiTemizle()`
  - `envanterAl(): string[]`, `envantereEkle(id)`, `kusanilanAl(): {kartYuzu, kartArkasi, cuha, efekt, salon}`, `kusan(kategori, id)`
  - `aktifElAl(): {bahis, tarih}|null`, `aktifElYaz(el)`, `aktifElSil()`
  - `temaAl(): "acik"|"koyu"|null`, `temaYaz(t)`
  - `taslakAl(): {ad, eposta, mesaj}`, `taslakYaz(t)`, `taslakSil()`
  - `bakiyeyiSifirla(): void` → bakiye 1000 (geçmiş, bilet, envanter dokunulmaz)
  - Sabitler: `BASLANGIC_BAKIYESI = 1000`, `VARSAYILAN_KUSANILAN = {kartYuzu:"yuz-klasik", kartArkasi:"arka-dama", cuha:"cuha-yesil", efekt:"efekt-jeton", salon:"salon-neon"}`, `UCRETSIZ_URUNLER` = bu beşi + `"yuz-piksel"`.
  - `Kayit` = `{id, tarih, oyuncu, bahis, sonuc, blackjackMi, bilet, oyuncuToplam, krupiyeToplam, net, bakiyeSonra}`.
- localStorage yoksa ya da erişim hata atarsa (Node, gizli mod) modül içi `Map` yedeği kullanılır — testler bu yoldan çalışır.

- [ ] **Step 1: Failing testler** (`tests/depo.test.js`, `node:test` + `node:assert/strict`; her testten önce `localStorage` yokken Map yedeğini temizlemek için `depo.js` ayrıca `_testIcinSifirla()` dışa aktarır):
  - `bakiye_yoksa_1000`: `bakiyeAl() === 1000`
  - `bozuk_bakiye_1000_doner`: `yaz('bj_bakiye','abc')` sonra `bakiyeAl() === 1000`; aynı `-50` ve `null` için
  - `bakiye_yazinca_en_yuksek_guncellenir`: `bakiyeYaz(1500); bakiyeYaz(800)` → `enYuksekBakiyeAl() === 1500`
  - `bozuk_gecmis_bos_dizi`: `bj_gecmis` ham değeri `"{"` iken `gecmisAl()` → `[]` (Map yedeğine ham string koymak için `_testIcinHamYaz(anahtar, string)`)
  - `gecmis_500_ile_sinirli`: 501 kayıt ekle → uzunluk 500, ilk eleman en son eklenen
  - `envanter_ucretsizleri_icerir`: boş depoda `envanterAl()` `UCRETSIZ_URUNLER`'in tümünü içerir
  - `kusanilan_varsayilan`: boş depoda `kusanilanAl()` deepEqual `VARSAYILAN_KUSANILAN`
  - `sifirlama_bileti_korur`: `biletYaz(40); bakiyeYaz(0); bakiyeyiSifirla()` → bakiye 1000, bilet 40
  - `oyuncu_adi_kirpilir`: `oyuncuAdiYaz('  ' + 'a'.repeat(30))` → uzunluk 20
- [ ] **Step 2:** `npm test` → FAIL (modül yok).
- [ ] **Step 3:** `js/depo.js`'i yaz.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat: localStorage için depo modülü ve testleri`

### Task 3: Sayfa iskeletleri, style.css temeli, menü ve tema

**Files:**
- Create: `index.html`, `oyun.html`, `magaza.html`, `skorlar.html`, `iletisim.html`, `404.html`, `css/style.css`, `js/tema-erken.js`, `js/ortak.js`, `js/kozmetik.js` (şimdilik yalnızca `kozmetikleriUygula()` iskeleti: `kusanilanAl()` değerlerini `<body>`'ye sınıf olarak ekler)

**Interfaces:**
- Consumes: `depo.js` (`temaAl/temaYaz`, `bakiyeAl`, `biletAl`, `kusanilanAl`).
- Produces: `ortak.js` → `ustBariGuncelle(): void` (üst bardaki `#ustBakiye`, `#ustBilet` metinlerini depodan yazar; `tr-TR` sayı biçimi), `bildirimGoster(metin: string, tur: "bilgi"|"hata"|"basari"): void` (sayfanın `#bildirim` `aria-live="polite"` bölgesine yazar). `ortak.js` yüklenince: menü, tema düğmesi, footer yılı, aktif menü (`aria-current="page"`, `location.pathname` sonundaki dosya adına göre; `""` → `index.html`), `kozmetikleriUygula()`, `ustBariGuncelle()`.
- Ortak HTML iskeleti (her sayfada aynı, sırayla): `<a class="icerige-atla" href="#ana">İçeriğe atla</a>` → `<header class="ust-bar">` (logo linki, `<button class="menu-dugmesi" aria-expanded="false" aria-controls="anaMenu" aria-label="Menüyü aç">`, `<nav id="anaMenu" aria-label="Ana menü">` içinde `<ul>` 5 link, `#ustBakiye`, `#ustBilet`, `<button id="temaDugmesi" aria-label="Temayı değiştir">`) → `<main id="ana">` → `<footer>`. `<head>`: charset, viewport, `<title>… · Blackjack</title>`, açıklama meta, favicon `img/favicon.svg`, Google Fonts linki (3 font, `display=swap`), `css/style.css`, `js/tema-erken.js` (klasik), sonra `<script type="module" src="js/ortak.js">` ve sayfa modülü.
- `tema-erken.js`: `bj_tema` varsa onu, yoksa `matchMedia('(prefers-color-scheme: light)')` ile `document.documentElement.classList.add('tema-acik'|'tema-koyu')`. try/catch ile localStorage hatasını yutar.
- `style.css` bölüm sırası (yorum başlıklarıyla; README satır numaraları buna dayanır): 1 Değişkenler (`:root` + `.tema-acik` — spec §6 renkleri birebir, `--bosluk-1..6` = 4/8/12/16/24/48px, font değişkenleri) · 2 Temel/sıfırlama · 3 Erişilebilirlik (`.icerige-atla`, `:focus-visible` 3px `var(--vurgu-2)` outline, `.gorsel-gizli`) · 4 Üst bar ve menü (Flexbox) · 5 Butonlar (`.dugme`, sert gölge, `:hover` yukarı, `:active` çökme, `transition`) · 6 Kartlar · 7 Masa · 8 Mağaza · 9 Skorlar · 10 Form · 11 Efektler/animasyonlar (`@keyframes`) · 12 CRT katmanı · 13 Medya sorguları (`max-width: 1024px`, `max-width: 600px`) · 14 `prefers-reduced-motion`.
- 600px altı: `nav` gizli; `.menu-dugmesi` görünür; tıklayınca `nav.classList.toggle('acik')` + `aria-expanded` güncellenir; Escape kapatır ve odağı düğmeye verir.
- Sayfa içerikleri bu görevde yer tutucu: her `main` içinde bir `<section>` + başlık + bir `<article>`. 404: "GAME OVER · 404 · Sayfa bulunamadı" + `index.html` linki.

- [ ] **Step 1:** 6 HTML iskeletini, `tema-erken.js`, `ortak.js`, `kozmetik.js` ve `style.css` 1–5, 12–14. bölümlerini yaz.
- [ ] **Step 2:** `preview_start` (`site`) → `http://localhost:8080/index.html`. Doğrula: konsolda hata yok; tema düğmesi `<html>` sınıfını değiştirir ve yenilemede kalır; 375px genişlikte hamburger açılır/kapanır, `aria-expanded` değişir; Tab ile ilk odak "İçeriğe atla".
- [ ] **Step 3:** Statik kontrol (proje kökünde, sonuç boş olmalı):
  `grep -rnE 'innerHTML|on(click|submit|input|change|load)=|(href|src)="/' --include=*.html --include=*.js . | grep -v tasarim/`
- [ ] **Step 4:** Commit: `feat: sayfa iskeletleri, ortak menü ve karanlık/açık tema`

### Task 4: SVG piksel sprite'lar (logo, favicon, ikonlar)

**Files:**
- Create: `img/logo.svg`, `img/favicon.svg`, `img/ikon-bilet.svg`, `img/ikon-jeton.svg`

- [ ] **Step 1:** Her biri `viewBox` piksel ızgarası (logo 64×16, favicon/ikonlar 16×16), yalnızca `<rect>` ve tema paleti, `shape-rendering="crispEdges"`, < 4 KB, özgün çizim (logo: "21" + maça sembolü; bilet: kenarı tırtıklı atari bileti; jeton: kenar desenli piksel fiş).
- [ ] **Step 2:** Üst bara bağla: logo `<img alt="Blackjack ana sayfa">`, bilet/jeton ikonları dekoratif `alt=""` (yanında metin var).
- [ ] **Step 3:** Tarayıcıda 375px ve 1280px'te üst barı kontrol et (ikonlar keskin, taşma yok).
- [ ] **Step 4:** Commit: `feat: piksel logo, favicon ve ikonlar`

**⏸ ADIM 1 sonu:** Kullanıcıya özet (ne yapıldı, nasıl denenir: `http://localhost:8080`), onay bekle.

---

## ADIM 2 — API, çevrimdışı yedek, kart çizimi

### Task 5: deste.json ve deste yardımcıları

**Files:**
- Create: `data/deste.json`, `tests/deste.test.js`, `js/kurallar.js` (bu görevde yalnızca deste bölümü)

**Interfaces:**
- `data/deste.json`: 52 nesnelik dizi, her biri `{ "kod": "AS", "deger": "ACE", "renk": "SPADES" }`. Kodlar API ile aynı: değer harfi `A,2–9,0(=10),J,Q,K` + renk harfi `S,H,D,C`; `deger` ∈ `ACE,2..10,JACK,QUEEN,KING`; `renk` ∈ `SPADES,HEARTS,DIAMONDS,CLUBS`.
- Produces (`kurallar.js`): `karistir<T>(dizi: T[], rastgele = Math.random): T[]` (yeni dizi, Fisher-Yates), `cokluDesteOlustur(kartlar: Kart[], desteSayisi: number): Kart[]` (kopyalar, `gorsel: null` ekler).
- `Kart` = `{kod: string, deger: string, renk: string, gorsel: string|null}`.

- [ ] **Step 1: Failing testler:** `deste_json_52_benzersiz_kart` (dosyayı `fs` ile oku: uzunluk 52, kodlar benzersiz, her renkten 13); `alti_deste_312_kart` (`cokluDesteOlustur(d,6).length === 312`, her kod 6 kez); `karistir_ayni_elemanlar` (sıralanmış kopyalar eşit, girdi dizisi değişmemiş); `karistir_deterministik` (sabit `rastgele` = `() => 0` ile beklenen permütasyon: `[1,2,3,4]` → `[2,3,4,1]`).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** `data/deste.json` ve iki fonksiyonu yaz.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat: çevrimdışı deste verisi ve Fisher-Yates karıştırma`

### Task 6: api.js (Deck of Cards + çevrimdışı yedek)

**Files:**
- Create: `js/api.js`, `tests/api.test.js`

**Interfaces:**
- Consumes: `depo.deckIdAl/deckIdYaz`, `kurallar.karistir/cokluDesteOlustur`.
- Produces:
  - `API_KOK = "https://deckofcardsapi.com/api/deck"`, `DESTE_SAYISI = 6`, `KARISTIRMA_ESIGI = 60`, `ZAMAN_ASIMI_MS = 6000`
  - `async desteHazirla(): Promise<void>` — kayıtlı `deck_id` varsa `GET {API_KOK}/{id}/` ile doğrula (başarısızsa yeni deste); yoksa `GET {API_KOK}/new/shuffle/?deck_count=6`, id'yi kaydet. Ağ hatası → çevrimdışı moda geç.
  - `async kartCek(adet: number): Promise<Kart[]>` — `GET {API_KOK}/{id}/draw/?count=N`; dönen `cards[]` → `{kod: code, deger: value, renk: suit, gorsel: image}`. Ağ hatası, zaman aşımı, `success:false` veya `cards.length < adet` → çevrimdışı moda geç ve eksik kartları yedek desteden çek. Çevrimdışıysa doğrudan yedekten.
  - `async gerekirseKaristir(): Promise<void>` — yalnızca eller arasında çağrılır; `kalanKart() < 60` ise API'de `GET {API_KOK}/{id}/shuffle/`, çevrimdışında yedek desteyi yeniden oluşturur.
  - `cevrimdisiMi(): boolean`, `kalanKart(): number`
  - İç: `async istek(url)` — `AbortController` 6000 ms; `!response.ok` ya da `json.success === false` → `Error` fırlatır. `async yedekDesteyiYukle()` — `fetch('data/deste.json')`, 6 deste, karıştır. Yedek de yüklenemezse `Error("Kartlar yüklenemedi")` fırlatır (oyun.js hata bandı gösterir).
  - Testler için: `_testIcinSifirla()`; `fetch` global'dir, testler `globalThis.fetch`'i taklitle değiştirir.

- [ ] **Step 1: Failing testler** (taklit `fetch`: URL'ye göre yanıt üreten fonksiyon; `data/deste.json` isteğine gerçek dosyayı `fs` ile döner):
  - `yeni_deste_olusturur_ve_kaydeder`: `new/shuffle/?deck_count=6` çağrılır, `deckIdAl() === 'abc'`
  - `kayitli_deste_kullanilir`: `deckIdYaz('eski')` → `new/` çağrılmaz, `eski/` doğrulanır
  - `api_kartlari_ic_bicime_cevrilir`: `kartCek(2)` → `[{kod:'AS',deger:'ACE',renk:'SPADES',gorsel:'https://…/AS.png'}, …]`
  - `ag_hatasinda_cevrimdisi`: `fetch` API için `TypeError` fırlatır → `kartCek(3)` 3 kart döner, `cevrimdisiMi() === true`, kartların `gorsel === null`
  - `el_ortasinda_ag_koparsa_cevrimdisi_devam`: ilk `kartCek(2)` başarılı, ikinci çağrıda `success:false` → yine 1 kart döner, çevrimdışı
  - `az_kart_donerse_eksik_tamamlanir`: API `count=3`'e 1 kart döner → toplam 3 kart
  - `zaman_asiminda_cevrimdisi`: taklit `fetch` `signal` abort olunca reddeder; `ZAMAN_ASIMI_MS` testte `_testIcinZamanAsimi(10)` ile kısaltılır
  - `yedek_de_yuklenemezse_hata`: hem API hem `data/deste.json` başarısız → `kartCek` `Kartlar yüklenemedi` ile reddeder
  - `esik_altinda_karistirir`: kalan 59 iken `gerekirseKaristir()` `…/shuffle/` çağırır; kalan 60 iken çağırmaz
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** `js/api.js`'i yaz (tüm `fetch` çağrıları yalnızca bu dosyada).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit: `feat: Deck of Cards API modülü ve çevrimdışı yedek deste`

### Task 7: kart-cizim.js ve kart stilleri

**Files:**
- Create: `js/kart-cizim.js`, `tests/kart-cizim.test.js`, `tests/gorsel/kartlar.html` (geliştirme önizlemesi; sitede link yok)
- Modify: `css/style.css` §6 Kartlar

**Interfaces:**
- Produces:
  - `kartAdi(kart: Kart): string` — renk: SPADES→Maça, HEARTS→Kupa, DIAMONDS→Karo, CLUBS→Sinek; değer: ACE→"Ası", KING→"Papazı", QUEEN→"Kızı", JACK→"Valesi", sayılar→rakam. Biçim: `"Maça Ası"`, `"Karo Papazı"`, `"Kupa 10"`.
  - `kartSembolu(renk): "♠"|"♥"|"♦"|"♣"`, `kartEtiketi(deger): "A"|"2"…"10"|"J"|"Q"|"K"`
  - `kartElemaniOlustur(kart: Kart, secenek: {kapaliMi?: boolean, kartYuzu?: string}): HTMLElement` — yapı: `div.kart[role=img][aria-label]` > `div.kart-ic` > `div.yuz.on` + `div.yuz.arka`. `kartYuzu === "yuz-klasik"` ve `kart.gorsel` varsa ön yüzde `<img src alt=kartAdi>`; `img` `error` olayında CSS ön yüzle değiştirilir. Aksi hâlde CSS ön yüz (`span.kose-ust`, `span.orta`, `span.kose-alt`, hepsi `textContent`). Kırmızı renklerde `.kirmizi`. Kapalıysa `.kapali` ve `aria-label="Kapalı kart"`.
  - `kartiAc(eleman: HTMLElement, kart: Kart): void` — `.kapali` kaldırır, `aria-label`'ı günceller.
- CSS: dış `.kart` dağıtma animasyonu taşır, iç `.kart-ic` `rotateY` ile çevrilir (taslaktaki çakışmanın çözümü). Kart yüzü/arkası sınıfları `body.kart-yuzu-*`, `body.kart-arkasi-*` ile; bu görevde yalnızca `yuz-piksel`/`yuz-klasik` ve `arka-dama`.

- [ ] **Step 1: Failing testler** (yalnızca saf fonksiyonlar): `kart_adlari` — `{deger:'ACE',renk:'SPADES'}`→`Maça Ası`, `{deger:'10',renk:'HEARTS'}`→`Kupa 10`, `{deger:'KING',renk:'DIAMONDS'}`→`Karo Papazı`, `{deger:'QUEEN',renk:'CLUBS'}`→`Sinek Kızı`, `{deger:'JACK',renk:'SPADES'}`→`Maça Valesi`; `semboller_ve_etiketler`.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Yaz. **Step 4:** PASS.
- [ ] **Step 5:** `tests/gorsel/kartlar.html`: `data/deste.json`'dan 52 kartı hem `yuz-piksel` hem `yuz-klasik` (API görsel URL'si `https://deckofcardsapi.com/static/img/{kod}.png`) ile çizer; bir kartın görselini bilerek bozuk URL ile verip CSS'e düştüğünü gösterir; bir kartı kapalı çizip butonla açar. Tarayıcıda kontrol et.
- [ ] **Step 6:** Commit: `feat: kart çizimi, Türkçe kart adları ve CSS piksel kartlar`

**⏸ ADIM 2 sonu:** Kullanıcıya özet + `tests/gorsel/kartlar.html` önizlemesi; onay bekle.

---

## ADIM 3 — Oyun mantığı (kurallar, istatistik, motor)

### Task 8: kurallar.js — el ve sonuç kuralları

**Files:**
- Modify: `js/kurallar.js`
- Create: `tests/kurallar.test.js`

**Interfaces (Produces):**
- `kartDegeri(deger: string): number` — ACE 11, JACK/QUEEN/KING 10, diğerleri sayı.
- `elDegeri(kartlar: Kart[]): {toplam: number, yumusakMi: boolean}` — asları 11 say, toplam > 21 oldukça bir ası 1'e düşür; `yumusakMi` = hâlâ 11 sayılan as var.
- `blackjackMi(kartlar): boolean` — tam 2 kart ve toplam 21.
- `krupiyeCekmeli(kartlar): boolean` — toplam < 17 (yumuşak 17'de durur).
- `krupiyeKontrolEtmeli(acikKart: Kart): boolean` — açık kart As ya da 10 değerli.
- `sonucBelirle(oyuncu: Kart[], krupiye: Kart[]): {sonuc: "kazanc"|"kayip"|"berabere", blackjackMi: boolean}` — `blackjackMi` = oyuncu blackjack ile kazandı mı.
- `odemeHesapla(bahis, sonuc, blackjackMi): number` — geri ödenen toplam: blackjack kazanç `bahis + Math.floor(bahis*1.5)`; kazanç `bahis*2`; berabere `bahis`; kayıp `0`.

- [ ] **Step 1: Failing testler** (kart yardımcı: `k('ACE')` → `{deger:'ACE',renk:'SPADES',kod:'AS',gorsel:null}`):
  - `as_11_sayilir`: A+6 → `{toplam:17, yumusakMi:true}`
  - `as_1e_duser`: A+6+9 → `{16, false}`; A+A → `{12, true}`; A+A+A+8 → `{21, true}`; A+A+K+K → `{22, false}`
  - `resim_kartlari_10`: K+Q → 20
  - `blackjack_sadece_iki_kart`: A+K true; 7+7+7 false; A+5+5 false
  - `krupiye_16da_ceker_17de_durur`: 10+6 true; 10+7 false; A+6 (yumuşak 17) false; A+5 true
  - `peek`: As → true, K/10 → true, 9 → false
  - `sonuclar`: oyuncu 22 vs krupiye 22 → kayip; oyuncu 20 vs krupiye 22 → kazanc; 18 vs 18 → berabere; 19 vs 20 → kayip; A+K vs 10+9+2 → kazanc+blackjack; A+K vs A+Q → berabere; 10+9+2 vs A+K → kayip
  - `odeme`: (100,'kazanc',false)→200; (100,'kazanc',true)→250; (25,'kazanc',true)→62 (25+37); (100,'berabere',false)→100; (100,'kayip',false)→0
- [ ] **Step 2:** FAIL. **Step 3:** Yaz. **Step 4:** PASS.
- [ ] **Step 5:** Commit: `feat: blackjack el hesabı, krupiye kuralları ve ödemeler`

### Task 9: kurallar.js — bahis, double, bilet, satın alma; istatistik.js

**Files:**
- Modify: `js/kurallar.js`, `tests/kurallar.test.js`
- Create: `js/istatistik.js`, `tests/istatistik.test.js`

**Interfaces (Produces):**
- `bahisiSinirla(girdi: number|string, bakiye: number): number` — sayıya çevir, aşağı yuvarla; NaN/<1 → 1; > bakiye → bakiye; bakiye ≤ 0 → 0.
- `doubleYapilabilirMi(oyuncuKartSayisi, bahis, bakiye): boolean` — kart sayısı 2 ve bakiye ≥ bahis (bahis zaten düşülmüş bakiyeye göre).
- `kazanilanBilet(bahis, sonuc, blackjackMi): number` — kazanç değilse 0; değilse `max(1, floor(bahis/10))`, blackjack ise ×2. *(Spec'teki imza `(bahis, blackjackMi)` sonucu da alacak şekilde genişletildi.)*
- `satinAlmaSonucu(urun: Urun, bilet: number, envanter: string[]): {basarili: boolean, yeniBilet: number, yeniEnvanter: string[], hata: ""|"zaten-sahip"|"yetersiz-bilet"}`.
- `istatistik.js`: `istatistikHesapla(gecmis: Kayit[]): {toplamEl, kazanc, kayip, berabere, kazanmaOrani /*0–100 tam sayı*/, netKazanc, toplamBilet}`; `gecmisiSuz(gecmis, sonucFiltresi: "tumu"|"kazanc"|"kayip"|"berabere", arama: string): Kayit[]` — arama `oyuncu` alanında, `toLocaleLowerCase('tr')` ile, boşluk kırpılmış, içerir.

- [ ] **Step 1: Failing testler:**
  - `bahis_sinirlari`: ('',1000)→1; (0,1000)→1; ('12.7',1000)→12; (-5,1000)→1; (5000,1000)→1000; (50,0)→0
  - `double`: (2,100,100)→true; (3,100,500)→false; (2,100,99)→false
  - `bilet`: (5,'kazanc',false)→1; (19,…)→1; (50,…)→5; (1000,…)→100; (100,'kazanc',true)→20; (100,'kayip',false)→0; (100,'berabere',false)→0
  - `satin_alma`: fiyat 60, bilet 100 → basarili, yeniBilet 40, envanter id içerir; bilet 59 → `yetersiz-bilet`, değişiklik yok; zaten sahip → `zaten-sahip`
  - `istatistik`: 3 kazanç, 1 kayıp, 1 berabere → kazanmaOrani 60, netKazanc doğru; boş geçmiş → oran 0
  - `turkce_arama`: oyuncu `"İSMAİL"` → arama `"ismail"` bulur; `"Ayşe"` → `"AYŞE"` bulur; filtre + arama birlikte
- [ ] **Step 2:** FAIL. **Step 3:** Yaz. **Step 4:** PASS.
- [ ] **Step 5:** Commit: `feat: bahis sınırları, bilet ekonomisi ve istatistik hesapları`

### Task 10: oyun-motoru.js — el akışı (DOM'suz)

**Files:**
- Create: `js/oyun-motoru.js`, `tests/oyun-motoru.test.js`

**Interfaces:**
- Consumes: `kurallar.*`, `depo.*` (bakiye, bilet, geçmiş, son bahis, aktif el, oyuncu adı).
- Produces: `oyunMotoruOlustur({kartCek: (adet)=>Promise<Kart[]>, gerekirseKaristir: ()=>Promise<void>, simdi?: ()=>Date}) → Motor`
  - `Motor.durum: "BAHIS"|"DAGITIM"|"OYUNCU"|"KRUPIYE"|"SONUC"`, `Motor.mesgulMu: boolean`, `Motor.oyuncuKartlari`, `Motor.krupiyeKartlari`, `Motor.krupiyeKapaliMi`, `Motor.bahis`
  - `async yeniEl(bahis: number): Promise<void>` — yalnızca BAHIS'te; `bahisiSinirla`; bakiyeden düş (`bakiyeYaz`), `aktifElYaz`, `sonBahisYaz`; 4 kart çek (oyuncu, krupiye açık, oyuncu, krupiye kapalı); peek: `krupiyeKontrolEtmeli` ve krupiye blackjack → kapalı kart açılır, `bitir()`; oyuncu blackjack → `bitir()`; değilse OYUNCU.
  - `async kartAl()`, `async dur()`, `async ikiyeKatla()` — yalnızca OYUNCU'da. `kartAl` 21'i aşarsa `bitir()`; tam 21'de otomatik `dur()`. `ikiyeKatla`: `doubleYapilabilirMi` değilse yok sayar; bakiyeden ikinci bahsi düşer, 1 kart, sonra `dur()`. `dur`: KRUPIYE → kapalı kart açılır → `krupiyeCekmeli` oldukça kart çek → `bitir()`.
  - `bitir()` (iç): `sonucBelirle`, `odemeHesapla` ile bakiyeye ekle, `kazanilanBilet` ile bileti ekle, `gecmiseEkle(Kayit)` (`net = odeme - toplamBahis`; oyuncu batarsa krupiye toplamı açık kartlarla), `aktifElSil()`, durum SONUC. **Depoya yazma animasyondan önce burada biter.**
  - `async siradakiEl()` — SONUC → `gerekirseKaristir()` → BAHIS.
  - `yarimKalanEliKapat(): Kayit|null` — `aktifElAl()` varsa kayıp kaydı ekler (`oyuncuToplam`/`krupiyeToplam` = `null`), siler, kaydı döner.
  - Olay: `Motor.dinle(fn)`; her durum/kart değişiminde `fn({tur: "durum"|"kart"|"sonuc"|"hata", ...})` çağrılır (`kart` olayında `{kime: "oyuncu"|"krupiye", kart, kapaliMi}`; `sonuc` olayında `{sonuc, blackjackMi, odeme, net, bilet}`).
  - **Kilit:** her async hamle başında `mesgulMu` true ise hemen döner; sonunda `finally` ile false. `kartCek` hata fırlatırsa `hata` olayı, durum bir önceki geçerli duruma döner, bahis iade edilmez ama el `aktifEl` olarak kalır (yeniden deneme: aynı hamle tekrar çağrılabilir).

- [ ] **Step 1: Failing testler** (taklit `kartCek`: önceden verilen kart kuyruğundan çeker; `depo` Map yedeğiyle):
  - `bahis_dusulur_ve_dort_kart`: bakiye 1000, `yeniEl(100)` → bakiye 900, oyuncu 2 kart, krupiye 2 kart, durum OYUNCU
  - `oyuncu_blackjack_3e2`: kuyruk A,9,K,7 → durum SONUC, bakiye 900+250=1150, bilet +20, geçmişte 1 kayıt `blackjackMi:true`
  - `krupiye_peek_blackjack`: kuyruk 9,A,9,K → oyuncu hamle yapmadan SONUC kayıp, bakiye 900
  - `batinca_kayip_krupiye_oynamaz`: kuyruk 10,9,6,7 + `kartAl` 10 → SONUC kayıp, krupiye 2 kart kaldı
  - `krupiye_17ye_kadar_ceker`: 10,10,10,6 → `dur()` → krupiye kuyruktan 5 çeker (21) → oyuncu 20 kayıp
  - `ikiye_katla`: bakiye 1000, bahis 100, kuyruk 5,10,6,7,10 → oyuncu 11, krupiye 17 → `ikiyeKatla()` (10 gelir, 21; bakiye 800) → krupiye 17'de durur → kazanç → bakiye 1200, geçmişte `bahis: 200`
  - `double_yetersiz_bakiyede_yok_sayilir`: bakiye 100, bahis 100 → `ikiyeKatla()` hiçbir şey yapmaz
  - `kilitliyken_ikinci_hamle_yok_sayilir`: `kartCek` 50 ms bekleyen taklit; `Promise.all([m.kartAl(), m.kartAl(), m.kartAl()])` → oyuncu kart sayısı 3
  - `yarim_el_kayip_sayilir`: `yeniEl(100)` sonrası yeni motor oluştur → `yarimKalanEliKapat()` kayıp kaydı döner, `aktifElAl() === null`
  - `bahis_disinda_hamle_yok`: BAHIS'te `kartAl()` durum değiştirmez
  - `kart_cekme_hatasi_olay_uretir`: `kartCek` reddeder → `hata` olayı, `mesgulMu === false`
- [ ] **Step 2:** FAIL. **Step 3:** Yaz. **Step 4:** PASS.
- [ ] **Step 5:** Commit: `feat: DOM'dan bağımsız oyun motoru ve el akışı testleri`

**⏸ ADIM 3 sonu:** `npm test` çıktısını özetle (test sayısı), onay bekle.

---

## ADIM 4 — Oyun masası, animasyonlar, ana sayfa

### Task 11: oyun.html ve oyun.js (masa arayüzü)

**Files:**
- Modify: `oyun.html`, `css/style.css` §5 §7 §13
- Create: `js/oyun.js`

**Interfaces:**
- Consumes: `api.desteHazirla/kartCek/gerekirseKaristir/cevrimdisiMi`, `oyunMotoruOlustur`, `kartElemaniOlustur/kartiAc`, `kurallar.elDegeri/bahisiSinirla/doubleYapilabilirMi`, `depo.*`, `ortak.ustBariGuncelle/bildirimGoster`.
- Produces (efektler.js için DOM sözleşmesi): `#masa` (sahne kapsayıcısı), `#sonucBandi` (`aria-live="polite"`), `#krupiyeEli`, `#oyuncuEli`, `#krupiyeToplam`, `#oyuncuToplam`.
- Markup (spec §8 oyun.html): BAHIS durumunda masada yanıp sönen "BAHSİNİ KOY" yazısı (`.yanip`, `steps(1)`). `section.masa` (Grid; salon arka planı `body.salon-*` sınıfından) → krupiye eli, sonuç bandı, oyuncu eli (oyuncu adı ya da "Oyuncu"). `section.panel` → bahis kutusu (`input#bahisSayi type=number min=1 step=1`, `input#bahisKaydirici type=range min=1`, butonlar `data-bahis="10|50|100|max"`), hamle kutusu (`#kartCekDugmesi` "Kart Çek", `#durDugmesi` "Dur", `#ikiyeKatlaDugmesi` "İkiye Katla", `#dagitDugmesi` "Dağıt"; her birinde `<kbd>`), `#bakiyeSifirlaDugmesi`. `#yukleniyor` (`role=status`, piksel dönen kart), `#hataBandi` (`role=alert`), `#cevrimdisiBandi` (metin birebir: "Sunucuya ulaşılamadı, çevrimdışı desteyle oynanıyor").
- Davranış:
  - Açılışta: `yarimKalanEliKapat()` kayıt dönerse sonuç bandı "Yarım kalan el kayıp sayıldı"; `desteHazirla()` (beklerken yükleniyor). Hata → hata bandı "Kartlar yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile." + "Tekrar dene" düğmesi.
  - Bahis senkronu: sayı ↔ kaydırıcı (`input` olayı), `change`'de `bahisiSinirla`; kaydırıcı `max` = bakiye; bakiyeyi aşan hızlı butonlar `disabled`.
  - Durum → butonlar: BAHIS: bahis alanları + Dağıt aktif (bakiye 0 ise Dağıt pasif); OYUNCU: Kart Çek, Dur, (koşullu) İkiye Katla; diğer durumlar ve `mesgulMu`: hepsi pasif, `#masa[aria-busy=true]`, yükleniyor görünür.
  - Klavye (`document` `keydown`): `h`/`H` Kart Çek, `s`/`S` Dur, `d`/`D` İkiye Katla, `Enter` Dağıt (yalnızca BAHIS'te ve odak bir `button` üzerinde değilken); `event.target` `input`/`textarea` ise harf kısayolları yok sayılır; `event.repeat` yok sayılır.
  - Motor olayları: `kart` → `kartElemaniOlustur` ile ele ekle (kuşanılan kart yüzüyle), toplamları güncelle (krupiye kapalıyken yalnız açık kart toplamı); `sonuc` → `ustBariGuncelle()`, sonuç bandına metin ("Kazandın! +150 jeton, +10 bilet" / "Kaybettin" / "Berabere — bahis iade" / "BLACKJACK! …"), sonra `efektler.sonucEfektiOynat` (Task 12); bakiye 0 → "Bakiyen bitti — Bakiyeyi sıfırla" ve `#bakiyeSifirlaDugmesi`'ne odak. Sonuç sonrası Dağıt'a basınca `siradakiEl()` ve masa temizlenir.
  - Her el sonrası `cevrimdisiMi()` ise çevrimdışı bandı görünür (`classList`).
  - Bakiye sıfırla: `confirm("Bakiyen 1000 jetona sıfırlanacak. Geçmiş ve biletler korunur. Devam?")` → `bakiyeyiSifirla()`.
  - Mobil (≤ 600px): hamle kutusu ekran altına `position: sticky; bottom: 0`, butonlar ≥ 48px.
- [ ] **Step 1:** Markup, CSS ve `oyun.js`'i yaz.
- [ ] **Step 2:** Tarayıcıda (`http://localhost:8080/oyun.html`) doğrula: 5 el oyna (fare ve yalnızca klavyeyle); bakiye/bilet üst barda değişir; Double yalnızca ilk iki kartta; sayfayı el ortasında yenile → "Yarım kalan el kayıp sayıldı".
- [ ] **Step 3: Review Focus #1 doğrulaması** (`javascript_tool`): OYUNCU durumunda `for (let i=0;i<5;i++) document.dispatchEvent(new KeyboardEvent('keydown',{key:'h'}))` → oyuncu eli kart sayısı tam 1 artar.
- [ ] **Step 4: Çevrimdışı doğrulama:** `navigate` öncesi `javascript_tool` ile `window.fetch` sarmalanıp `deckofcardsapi` isteklerini reddettir (ya da DevTools çevrimdışı) → bant görünür, el oynanır, kartlar CSS ile çizilir.
- [ ] **Step 5:** Commit: `feat: oyun masası arayüzü, bahis kaydırıcısı ve klavye kısayolları`

### Task 12: Animasyonlar ve kazanma sahnesi (efektler.js)

**Files:**
- Create: `js/efektler.js`, `img/salon-neon.webp`
- Modify: `css/style.css` §6 §7 §11 §14, `js/oyun.js`

**Interfaces:**
- Produces:
  - `sayacArtir(eleman: HTMLElement, baslangic: number, bitis: number, sureMs: number, bicimle: (n)=>string): void` — `requestAnimationFrame` ile sayar **ve** `setTimeout(sureMs+50)` ile son değeri kesin yazar (sekme gizliyken de doğru).
  - `async sonucEfektiOynat(sahne: HTMLElement, {sonuc, blackjackMi, odeme, net, bilet, efekt}): Promise<void>` — en geç 3000 ms'de `setTimeout` ile resolve eder (`animationend` beklemez). Şiddet: blackjack → tam sahne (flaş + sarsıntı + hüzme + harf harf "BLACKJACK!" + neon pompası + para/yıldız + sayaç); kazanç → hüzme + "KAZANDIN!" + az para + sayaç; kayıp → masaya kısa kırmızı titreme + "KAYBETTİN"; berabere → sade "BERABERE". `efekt` = kuşanılan efekt kimliği (`efekt-jeton` varsayılan; `efekt-havaifisek`, `efekt-jackpot` Task 15'te eklenir) — bu görevde yalnızca jeton yağmuru, diğerleri için `switch` dalı bırakılır.
  - `hareketAzMi(): boolean` (`matchMedia`). true ise yalnızca sonuç metni + sayacın son değeri, eleman üretilmez.
- Referans uygulama: `tasarim/deneme/hero-v3.html` (sınıf adları, keyframe'ler, zamanlama). Para/yıldızlar `createElement`, `animationend`'de kaldırılır; hepsi `pointer-events:none`.
- Kart dağıtma: `.kart.dagit` (dış katman, `steps(6)`, 0.45 s, kartlar arası 150 ms); çevirme: `.kart-ic` `rotateY` `steps(5)` 0.35 s.
- `img/salon-neon.webp`: `tasarim/deneme/hero_yarimay_00003__px4_32r.webp`'nin kopyası. Masa arka planında `body.salon-neon .masa-sahne { background-image: url("../img/salon-neon.webp") }` (CSS içinden göreli yol `../img/`), `image-rendering: pixelated`.

- [ ] **Step 1:** `efektler.js` ve CSS animasyonlarını yaz; `oyun.js` sonuç olayında `sonucEfektiOynat` çağırsın (oyun akışı onu `await` etmez; yalnızca Dağıt düğmesi efekt bitene kadar 600 ms'den uzun kilitlenmez).
- [ ] **Step 2:** Tarayıcıda dört sonucu da gör (test için `javascript_tool` ile `sonucEfektiOynat`'ı doğrudan çağır).
- [ ] **Step 3: Review Focus #5 doğrulaması:** panel gizliyken (`document.visibilityState === 'hidden'`) bir el bitir → 3 s sonra `#ustBakiye` ve sonuç sayacı kesin değerde, Dağıt aktif.
- [ ] **Step 4:** Hareket azaltma: `"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --force-prefers-reduced-motion --window-size=1280,800 --screenshot=<scratchpad>/az-hareket.png http://localhost:8080/index.html` → görüntüde hero kartları durağan ve açık, para/yıldız yok; ayrıca `style.css` §14'ün `animation: none !important; transition: none !important;` içerdiğini kontrol et.
- [ ] **Step 5:** Commit: `feat: kart dağıtma, çevirme ve sonuca göre kazanma sahnesi`

### Task 13: Ana sayfa (index.html, anasayfa.js)

**Files:**
- Modify: `index.html`, `css/style.css`
- Create: `js/anasayfa.js`

**Interfaces:**
- Consumes: `depo.oyuncuAdiAl/oyuncuAdiYaz/bakiyeAl/enYuksekBakiyeAl/gecmisAl`, `istatistik.istatistikHesapla`, `kartElemaniOlustur`, `efektler.sonucEfektiOynat`.
- İçerik:
  - "Bahsini koy" yanıp sönen yazı `oyun.html` BAHIS durumunda (Task 11) gösterilir; burada yok.
  - Hero: `hero-v3` sahnesinin site sürümü — arka plan kuşanılan salon (`body.salon-*` sınıfı; varsayılan `img/salon-neon.webp`, dekoratif CSS arka planı), "BLACKJACK" başlığı, alt metin, `oyun.html` "▶ OYNA" linki; döngüde A♠+K♥ dağıtılır, çevrilir ve `sonucEfektiOynat(... blackjackMi:true ...)` oynar (8 s döngü; hareket azaltılmışsa durağan kartlar). Hero'daki sayaçlar gerçek bakiyeyi **değiştirmez** (yalnızca görsel).
  - Ad formu (`form#adFormu`, `input#oyuncuAdi required maxlength=20`, `submit` → `preventDefault`, boşsa alan yanında hata): kayıtlı ad varsa form gizli, yerine "Merhaba, {ad}" + "Adı değiştir" düğmesi (formu açar, alanı doldurur, odaklar).
  - İstatistik özeti (Grid, 4 kart): Bakiye, Kazanma oranı (%), Oynanan el, En yüksek bakiye.
  - Kurallar: `section#kurallar` içinde 6 `<article>` (Amaç, Kart değerleri, Hamleler, Krupiye, Ödemeler — "Blackjack 3:2, kazanç 1:1, berabere iade, bilet: bahsin onda biri, blackjack'te 2 kat", Klavye kısayolları).
- [ ] **Step 1:** Yaz. **Step 2:** Tarayıcıda: ilk ziyaret (localStorage temiz) → form görünür; ad kaydet → selam görünür, üst bar ve istatistikler doğru; hero döngüsü konsol hatasız.
- [ ] **Step 3:** Commit: `feat: animasyonlu ana sayfa, oyuncu adı formu ve istatistik özeti`

**⏸ ADIM 4 sonu:** Kullanıcıya oynanabilir masa + ana sayfa; onay bekle.

---

## ADIM 5 — Bilet ekonomisi, mağaza, kozmetikler

### Task 14: Katalog, kozmetik görseller ve stiller

**Files:**
- Create: `data/magaza.json`, `img/arka-synthwave.svg`, `img/arka-uzayli.svg`, `img/arka-ejderha.svg`, `img/cuha-galaksi.webp`, `img/salon-casino.webp`, `img/salon-uzay.webp`, `img/salon-sahil.webp`, `img/salon-cati.webp`, `tests/magaza-veri.test.js`
- Modify: `js/kozmetik.js`, `js/efektler.js`, `css/style.css` §6 §7 §11

**Interfaces:**
- `data/magaza.json`: dizi, her öğe `{"id","kategori","ad","fiyat","ucretsizMi","aciklama"}`; `kategori` ∈ `kartYuzu|kartArkasi|cuha|efekt|salon`. Kimlikler ve fiyatlar (spec §8b tablosu birebir):
  `yuz-klasik` 0, `yuz-piksel` 0, `yuz-neon` 60, `yuz-altin` 200 · `arka-dama` 0, `arka-synthwave` 30, `arka-uzayli` 60, `arka-ejderha` 150 · `cuha-yesil` 0, `cuha-kadife` 40, `cuha-gece` 40, `cuha-galaksi` 250 · `efekt-jeton` 0, `efekt-havaifisek` 80, `efekt-jackpot` 120 · `salon-neon` 0, `salon-casino` 50, `salon-uzay` 100, `salon-sahil` 100, `salon-cati` 150.
- `kozmetik.js` → `kozmetikleriUygula(): void` (body'den eski `kart-yuzu-*|kart-arkasi-*|cuha-*|efekt-*|salon-*` sınıflarını kaldırıp kuşanılanları ekler), `kusanilanKartYuzu(): string`, `kusanilanEfekt(): string`.
- Görseller: SVG kart arkaları 20×28 piksel ızgara, `<rect>`, özgün (uzaylı bilinen bir oyunun sprite'ını taklit etmez). Salonlar ve galaksi: ComfyUI Z-Image-Turbo 1216×832 (galaksi 832×832), spec §8c kuralı (prompt'ta "no playing cards, no text, no signs with words, not a pool table, centered oval casino table" — salonlar `hero_yarimay` kompozisyonunu korur), her salon için 3 seed üret, masanın aynı konumda olduğu ve kart/yazı olmayanı seç; `araclar/pikselle.py --bolen 4 --renk 32`; her dosya < 150 KB. Seçilen seed ve prompt'lar `docs/gorsel-uretim.md`'ye yazılır (README AI beyanı için).
- `efektler.js`: `efekt-havaifisek` (yükselip patlayan piksel parçacık halkaları), `efekt-jackpot` (ekranı kaplayan kayan "JACKPOT" yazısı + makara benzeri sayı dönmesi) dalları.
- [ ] **Step 1: Failing test** `magaza_verisi_gecerli`: JSON okunur; 20 ürün; kimlikler benzersiz; her kategori ≥ 1 `ucretsizMi:true`; `ucretsizMi` olanlar `fiyat: 0`; ücretsiz kimlikler `depo.UCRETSIZ_URUNLER` ile aynı küme.
- [ ] **Step 2:** FAIL. **Step 3:** `data/magaza.json` yaz. **Step 4:** PASS.
- [ ] **Step 5:** SVG'leri çiz, AI görsellerini üret ve pikselleştir (ComfyUI kapalıysa `D:\AI-Tools\start_comfyui.ps1`), CSS sınıflarını ve efekt dallarını yaz.
- [ ] **Step 6:** Her salonda `oyun.html`'i aç (`javascript_tool` ile `kusan` + `kozmetikleriUygula`) → kartlar masaya oturuyor mu, metin kontrastı yeterli mi kontrol et.
- [ ] **Step 7:** Commit: `feat: kozmetik katalog, kart arkaları, salonlar ve yeni kazanma efektleri`

### Task 15: magaza.html ve magaza.js

**Files:**
- Modify: `magaza.html`, `css/style.css` §8, `js/api.js`, `tests/api.test.js` (`katalog_yuklenir`, `katalog_hatasi_firlatir`)
- Create: `js/magaza.js`

**Interfaces:**
- Consumes: `fetch('data/magaza.json')` (magaza.js içinde — **istisna değil**: spec V2 "tüm API çağrıları api.js'te" kuralı yalnızca Deck of Cards içindir; yine de tutarlılık için `api.js`'e `async katalogYukle(): Promise<Urun[]>` eklenir ve magaza.js onu kullanır), `kurallar.satinAlmaSonucu`, `depo.biletAl/biletYaz/envanterAl/envantereEkle/kusanilanAl/kusan`, `kozmetikleriUygula`, `ortak.ustBariGuncelle/bildirimGoster`, `efektler.sayacArtir/sonucEfektiOynat` (efekt önizlemesi).
- Markup: başlıkta bilet sayacı. *(Spec §8c'deki ayrı "mağaza başlık görseli" bilinçli olarak çıkarıldı: kuşanılan salon arka planı aynı işi görür — kullanıcıya ADIM 5 özetinde söylenir.)* `div[role=tablist]` 5 sekme (`button[role=tab][aria-selected][aria-controls]`), her biri için `section[role=tabpanel]` Grid. Kartlar `createElement`: önizleme (kart arkası: üzerine gelince/odakta döner; çuha: mini masa; salon: küçük resim `alt="{ad} salonu önizlemesi"`; efekt: "Önizle" düğmesi; kart yüzü: A♠ ve K♥ o yüzle), ad, açıklama, fiyat, durum düğmesi.
- Durum düğmesi: sahip değil → "Al (N bilet)" (yetmiyorsa `disabled` + "N bilet eksik"); sahip, kuşanılmamış → "Kuşan"; kuşanılmış → "Kuşanıldı ✓" (`disabled`, `aria-pressed=true`).
- Satın alma animasyonu: üst bardaki bilet ikonundan karta 6 piksel bilet uçar (konum farkı `getBoundingClientRect` → CSS değişkenleri), kart sallanır, "AÇILDI!" damgası, `sayacArtir` ile bilet geri sayar. `aria-live` bölgesine "{ad} açıldı".
- Sekmeler ok tuşlarıyla (←/→, Home/End) gezilir; Tab yalnızca seçili sekmeye girer.
- Yükleniyor / hata: katalog beklenirken "Mağaza yükleniyor…", hata → "Mağaza yüklenemedi" + "Tekrar dene".
- [ ] **Step 1:** Yaz. **Step 2:** Tarayıcıda: `biletYaz(300)` sonra bir ürün al → bilet 300−fiyat, kuşan → `oyun.html`'de görünüm değişir; yetersiz bilette düğme pasif; yalnız klavyeyle sekme değiştir ve satın al.
- [ ] **Step 3:** Commit: `feat: bilet mağazası, satın alma ve kuşanma`

**⏸ ADIM 5 sonu:** Özet + mağaza önizlemesi; onay bekle.

---

## ADIM 6 — Skorlar

### Task 16: skorlar.html ve skorlar.js

**Files:**
- Modify: `skorlar.html`, `css/style.css` §9
- Create: `js/skorlar.js`

**Interfaces:**
- Consumes: `depo.gecmisAl/gecmisiTemizle/enYuksekBakiyeAl`, `istatistik.istatistikHesapla/gecmisiSuz`, `ortak.bildirimGoster`.
- Markup: istatistik Grid (Toplam el, Kazanma oranı, En yüksek bakiye, Net kazanç, Toplam bilet); `select#sonucFiltresi` (Tümü/Kazanç/Kayıp/Berabere → `tumu|kazanc|kayip|berabere`), `input#oyuncuArama type=search` (`label` görünür); `div.tablo-kapsayici` (`overflow-x:auto`, `tabindex=0`, `aria-label`) içinde `table` + `caption`; `#bosDurum`; `#gecmisiTemizleDugmesi`.
- Satırlar her filtre/aramada `createElement('tr')` ile yeniden üretilir; sütunlar: Tarih (`toLocaleString('tr-TR')`), Oyuncu, Bahis, Sonuç (rozet: metin + sınıf; blackjack ise "Kazanç · BJ"), Oyuncu toplamı, Krupiye toplamı (`null` → "—"), Net (+/−). En yeni üstte.
- Olaylar: `change` (filtre), `input` (arama), `click` (temizle: `confirm("Tüm el geçmişi silinecek. Bakiye ve biletler korunur. Emin misin?")`).
- Boş durum: geçmiş boşsa "Henüz el oynanmadı — masaya otur!" + `oyun.html` linki; filtre sonucu boşsa "Eşleşen kayıt yok".
- [ ] **Step 1:** Yaz. **Step 2:** Tarayıcıda: `javascript_tool` ile 30 sahte kayıt ekle (farklı adlar: "Ayşe", "İSMAİL", "ali") → filtre, arama ("ismail" İSMAİL'i bulur), ikisi birlikte, boş durumlar, temizleme; 375px'te tablo kapsayıcı içinde kayar, sayfa kaymaz.
- [ ] **Step 3:** Commit: `feat: skorlar sayfası, filtre, arama ve istatistikler`

**⏸ ADIM 6 sonu:** Özet; onay bekle.

---

## ADIM 7 — İletişim formu

### Task 17: dogrulama.js, iletisim.html, iletisim.js

**Files:**
- Create: `js/dogrulama.js`, `tests/dogrulama.test.js`, `js/iletisim.js`
- Modify: `iletisim.html`, `css/style.css` §10

**Interfaces:**
- `dogrulama.js` → `formuDogrula({ad, eposta, mesaj}): {gecerliMi: boolean, hatalar: {ad?: string, eposta?: string, mesaj?: string}}`. Metinler birebir: ad boş → "Adını yaz."; ad < 2 → "Ad en az 2 karakter olmalı."; e-posta boş → "E-posta adresini yaz."; biçim (`/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/`) → "Geçerli bir e-posta adresi yaz (ör. ad@ornek.com)."; mesaj boş → "Mesajını yaz."; mesaj < 10 → "Mesaj en az 10 karakter olmalı." Tüm alanlar `trim` edilir.
- Markup: `form#iletisimFormu novalidate`; her alan: görünür `label`, `input#ad required minlength=2 autocomplete=name`, `input#eposta type=email required autocomplete=email`, `textarea#mesaj required minlength=10`, altında `p.alan-hatasi#adHata` vb. (`aria-live` yok; alan `aria-describedby` ile bağlı). Üstte `#formBasari role=status`. Altta "Bu bir okul projesi; mesaj bir sunucuya gönderilmez." notu.
- `iletisim.js`: açılışta `taslakAl()` ile alanları doldur; her `input` olayında `taslakYaz` ve o alanın hatasını temizle (`aria-invalid` kaldır); `submit` → `preventDefault` → `formuDogrula` → hatalar alan altına `textContent`, `aria-invalid=true`, ilk hatalı alana `focus()`; geçerliyse `#formBasari`: "Teşekkürler {ad}! Mesajın alındı." + `form.reset()` + `taslakSil()`.
- [ ] **Step 1: Failing testler:** her hata metni için bir test; geçerli örnek (`{ad:'Ayşe', eposta:'ayse@ornek.com', mesaj:'Oyun çok güzel olmuş!'}`) → `gecerliMi:true`; boşluklu ad `'  a '` → ad hatası; `'ayse@ornek'` → e-posta hatası.
- [ ] **Step 2:** FAIL. **Step 3:** Yaz. **Step 4:** PASS.
- [ ] **Step 5:** Tarayıcıda: boş gönder → 3 hata, odak ad alanında; alan yazınca hatası kalkar; yarım doldur, sayfayı yenile → taslak geri gelir; geçerli gönder → başarı + form ve taslak temiz.
- [ ] **Step 6:** Commit: `feat: iletişim formu, JS doğrulama ve form taslağı`

**⏸ ADIM 7 sonu:** Özet; onay bekle.

---

## ADIM 8 — Mobil uyum ve erişilebilirlik kontrolü

### Task 18: Denetim ve düzeltmeler

**Files:**
- Modify: gereken HTML/CSS/JS; Create: `img/404.webp`, `araclar/kontrast.py`, `araclar/statik-kontrol.sh`

- [ ] **Step 1:** `araclar/statik-kontrol.sh` (bash; çıktı boşsa geçer): `innerHTML`; satır içi olay nitelikleri; `/` ile başlayan `href|src|url(`; `<style>` veya `style="` HTML'de; `type="module"` olmayan script (tema-erken hariç); her HTML'de viewport, `header`, `nav`, `main`, `section`, `article`, `footer`, "İçeriğe atla" var mı. Çalıştır, düzelt.
- [ ] **Step 2:** `araclar/kontrast.py`: spec §6 renk çiftlerini (metin/zemin, soluk/zemin, vurgu-metni/vurgu, iki tema) WCAG oranıyla hesaplar; < 4.5 olanı yazdırır. Çalıştır, CSS değişkenlerini düzelt.
- [ ] **Step 3:** Her sayfayı 375×812, 768×1024, 1280×800'de aç (`resize_window`) → yatay kaydırma yok (`document.documentElement.scrollWidth <= innerWidth`), dokunma hedefleri ≥ 44px (`javascript_tool` ile `button,a,input,select` ölç), metin taşması yok. Bulunanları düzelt.
- [ ] **Step 4:** Yalnız klavyeyle tam tur: ana sayfada ad gir → oyna → 3 el (H/S/D/Enter) → mağazada al/kuşan → skorlarda filtrele → form gönder. Odak her zaman görünür, odak kapanı yok.
- [ ] **Step 5:** 404 görseli (ComfyUI, "game over" temalı boş arcade ekranı, yazısız; yazı CSS ile) → `img/404.webp`; `404.html`'e yerleştir.
- [ ] **Step 6:** Alt yol testi: proje klasörünü `blackjack-web` adlı bir dizin bağlantısıyla (`New-Item -ItemType Junction`) geçici bir kökün altına bağla, `python -m http.server` o kökten → `http://localhost:8081/blackjack-web/` altında tüm sayfalar, CSS, JS, JSON, görseller 200 (`read_network_requests` ile 404 yok).
- [ ] **Step 7:** `npm test` → PASS. Commit: `fix: mobil uyum ve erişilebilirlik düzeltmeleri` (+ ayrı `feat: 404 sayfası görseli`).

**⏸ ADIM 8 sonu:** Denetim bulguları ve düzeltmeler listesi; onay bekle.

---

## ADIM 9 — README, yayın, teslim

### Task 19: Ekran görüntüleri ve README

**Files:**
- Create: `README.md`, `img/ekran/*.png`, `araclar/ekran-goruntusu.mjs`, `araclar/readme-satir-kontrol.py`
- Modify: `docs/gorsel-uretim.md` (Task 14'te oluşturuldu)

- [ ] **Step 1:** Kullanıcıya sor: GitHub kullanıcı adı; repoyu ve Pages'i senin mi oluşturmamı istersin; zip için Ad Soyad ve öğrenci no. (Cevap gelmeden push/yayın/zip yok.)
- [ ] **Step 2:** `araclar/ekran-goruntusu.mjs` (Node 24, bağımlılıksız): Edge'i `--headless=new --remote-debugging-port=9222` ile başlatır, `fetch('http://127.0.0.1:9222/json/new?…')` + yerleşik `WebSocket` ile CDP: `Emulation.setDeviceMetricsOverride` (1280×800 ve 390×844), `Page.navigate`, gerekiyorsa `Runtime.evaluate` (oyun sayfasında Dağıt'a bas, 2 s bekle; skorlar için örnek geçmiş yükleyen betik yalnız geçici profilde), `Page.captureScreenshot` → `img/ekran/{sayfa}-{masaustu|telefon}.png`. Geçici profil klasörü scratchpad'de (`--user-data-dir`), böylece kullanıcının Edge verisine dokunulmaz. Çalıştır, 12 görüntüyü kontrol et.
- [ ] **Step 3:** `README.md` bölümleri (sırayla): başlık; **Canlı site** ve **GitHub deposu** linkleri (ilk iki satır); "Sanal jetonla oynanır, gerçek para içermez"; Amaç; Sayfalar (6 sayfa, birer paragraf + ekran görüntüleri); Nasıl çalıştırılır (canlı link; yerelde VS Code Live Server ya da `python -m http.server`, `index.html` çift tıklamayla modüller çalışmaz notu; `npm test`); **Gereksinim → dosya:satır tablosu** (Ek A G1–E4 + Ek B maddeleri; her satırda `dosya:satır` — satırlar `grep -n` ile bulunur, tahmin edilmez); Kullanılan API (3 uç nokta, anahtarsız, çevrimdışı yedek); Şartname dışı ekstralar (X1–X3); **Yapay zekâ kullanımı** (Claude Code: tasarım belgesi, plan, kod, testler, README — nerede/nasıl; yerel ComfyUI Z-Image-Turbo: hangi görseller, `docs/gorsel-uretim.md` linki; SVG'ler elle/AI destekli çizim; öğrencinin rolü: kararlar, tasarım seçimleri, test ve onay); Klasör yapısı; Lisans/kaynaklar (fontlar OFL, Deck of Cards API).
- [ ] **Step 4:** Satır numarası doğrulaması: tablodaki her `dosya:satır` için `sed -n '<satır>p' <dosya>` çıktısının ilgili öğeyi içerdiğini script ile kontrol et (`araclar/readme-satir-kontrol.py`: README tablosunu ayrıştırır, her satırda beklenen anahtar sözcüğü arar).
- [ ] **Step 5:** Commit: `docs: README, ekran görüntüleri ve gereksinim eşleme tablosu`

### Task 20: Yayın ve teslim paketi (kullanıcı onayıyla)

- [ ] **Step 1:** (Onaylıysa) `gh repo create <kullanici>/blackjack-web --public --source . --push`; `gh api -X POST repos/<kullanici>/blackjack-web/pages -f "source[branch]=main" -f "source[path]=/"`; yayın tamamlanınca `https://<kullanici>.github.io/blackjack-web/` 6 sayfada 200 ve konsol hatasız (Browser pane). README linklerini güncelle, commit + push.
- [ ] **Step 2:** Canlı sitede 1 el oyna (API modu) ve kart görsellerinin yüklendiğini doğrula.
- [ ] **Step 3:** Teslim zip'i: `git archive --format=zip -o <AdSoyad_OgrenciNo>.zip HEAD` (yalnızca izlenen dosyalar; `.git` yok). İçeriği listele, kullanıcıya konumunu bildir.
- [ ] **Step 4:** Commit (varsa): `docs: canlı site bağlantıları`

**⏸ ADIM 9 sonu:** Canlı link, repo linki, zip konumu ve teslim kontrol listesi (PDF §4) ile son özet.
