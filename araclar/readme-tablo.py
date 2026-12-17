"""README'deki "Gereksinim -> dosya:satır" tablosunu üretir ve doğrular.

Satır numaraları elle yazılmaz: her gereksinim için dosyada aranacak bir kod parçası verilir,
betik o parçanın geçtiği ilk satırı bulur.

  python araclar/readme-tablo.py            -> tabloyu Markdown olarak yazdırır
  python araclar/readme-tablo.py --kontrol  -> README.md'deki her satırın hâlâ doğru yeri
                                               gösterdiğini denetler (kod değişince çalıştır)
  python araclar/readme-tablo.py --yaz      -> README.md'deki tabloyu yeniden üretip yerine yazar
"""
import re
import sys
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent

# (bölüm, gereksinim, dosya, aranan kod parçası)
GEREKSINIMLER = [
    ("HTML", "En az 3 sayfa ve ortak gezinme menüsü (8 sayfa)", "index.html", '<nav id="anaMenu"'),
    ("HTML", "Anlamsal etiketler: header", "oyun.html", '<header class="ust-bar">'),
    ("HTML", "Anlamsal etiketler: main / section / article", "index.html", '<article class="mod-karti mod-karti-blackjack"'),
    ("HTML", "Oyun kuralları article bölümleri hâlinde (öğretici)", "ogretici.html", '<div class="kurallar-izgara">'),
    ("HTML", "Anlamsal etiketler: footer", "skorlar.html", '<footer class="alt-bilgi">'),
    ("HTML", "meta viewport (her sayfada)", "iletisim.html", '<meta name="viewport"'),
    ("HTML", "Doğrulama nitelikli form: required + minlength", "iletisim.html", 'required minlength="2"'),
    ("HTML", "Doğrulama nitelikli form: type=\"email\"", "iletisim.html", 'type="email"'),
    ("HTML", "Görsellerde anlamlı alt metin", "404.html", 'alt="Karanlık bir atari salonunda'),
    ("HTML", "Kart görsellerinde alt metin (\"Maça Ası\", \"Kupa 10\")", "js/kart-cizim.js", "gorsel.alt = kartAdi(kart);"),
    ("CSS", "Tek harici stil dosyası", "index.html", '<link rel="stylesheet" href="css/style.css">'),
    ("CSS", "CSS değişkenleri (:root)", "css/style.css", ":root {"),
    ("CSS", "Flexbox (menü)", "css/style.css", "  display: flex;\n  align-items: center;\n  flex-wrap: wrap;"),
    ("CSS", "CSS Grid (masa)", "css/style.css", "  display: grid;\n  gap: clamp(var(--bosluk-2), 1.6vh, var(--bosluk-4));"),
    ("CSS", "Geniş ekranda masa + yan sütun düzeni", "css/style.css", "grid-template-columns: minmax(0, 1fr) 360px;"),
    ("CSS", "CSS Grid (skor/istatistik kartları)", "css/style.css", "  grid-template-columns: repeat(4, 1fr);"),
    ("CSS", "Kırılma noktası: tablet (1024px)", "css/style.css", "@media (max-width: 1024px)"),
    ("CSS", "Kırılma noktası: telefon (600px)", "css/style.css", "@media (max-width: 600px)"),
    ("CSS", "Mobilde açılıp kapanan menü", "css/style.css", ".ana-menu.acik {"),
    ("CSS", "Geçiş (transition)", "css/style.css", "  transition: transform var(--gecis-hizli), box-shadow var(--gecis-hizli), background"),
    ("CSS", "Animasyon: kart dağıtma @keyframes", "css/style.css", "@keyframes kart-dagit"),
    ("CSS", "Animasyon: kapalı kartın çevrilmesi", "css/style.css", ".kart.kapali .kart-ic {"),
    ("CSS", ":hover durumu", "css/style.css", ".dugme:hover {"),
    ("CSS", ":focus-visible durumu", "css/style.css", ":focus-visible {"),
    ("CSS", "Karanlık/açık tema renkleri", "css/style.css", ".tema-acik {"),
    ("CSS", "prefers-reduced-motion", "css/style.css", "@media (prefers-reduced-motion: reduce)"),
    ("JS: DOM", "Harici .js, ES modülü (satır içi olay yok)", "oyun.html", '<script type="module" src="js/oyun.js">'),
    ("JS: DOM", "addEventListener: click", "js/oyun.js", "ogeler.dagit.addEventListener('click', dagit);"),
    ("JS: DOM", "addEventListener: submit", "js/iletisim.js", "form.addEventListener('submit'"),
    ("JS: DOM", "addEventListener: input", "js/skorlar.js", "$('oyuncuArama').addEventListener('input'"),
    ("JS: DOM", "addEventListener: change", "js/skorlar.js", "$('sonucFiltresi').addEventListener('change'"),
    ("JS: DOM", "addEventListener: keydown (A / S / D / F / Space)", "js/oyun.js", "document.addEventListener('keydown'"),
    ("JS: DOM", "JSON verisinden createElement ile öğe (mağaza)", "js/magaza.js", "const kart = olustur('article', 'urun-karti');"),
    ("JS: DOM", "Diziden createElement ile tablo satırı (skorlar)", "js/skorlar.js", "const satir = document.createElement('tr');"),
    ("JS: DOM", "Arama ve filtreleme", "js/istatistik.js", "export function gecmisiSuz("),
    ("JS: DOM", "classList ile görünüm (tema)", "js/ortak.js", "kok.classList.toggle('tema-acik', acikOlacak);"),
    ("JS: DOM", "classList ile görünüm (menü)", "js/ortak.js", "menu.classList.toggle('acik', acikMi);"),
    ("JS: Veri", "fetch + async/await (API)", "js/api.js", "const yanit = await fetch(adres, { signal: denetleyici.signal });"),
    ("JS: Veri", "fetch ile yerel JSON (çevrimdışı deste)", "js/api.js", "const yanit = await fetch('data/deste.json');"),
    ("JS: Veri", "Yükleniyor göstergesi", "js/oyun.js", "ogeler.yukleniyor.hidden = !olay.mesgul;"),
    ("JS: Veri", "Hata durumu ekranda", "js/oyun.js", "hataGoster('Kart çekilemedi."),
    ("JS: Veri", "localStorage (tek modül)", "js/depo.js", "depo.setItem(anahtar, metin);"),
    ("JS: Form", "Gönderimde preventDefault ile doğrulama", "js/iletisim.js", "olay.preventDefault();"),
    ("JS: Form", "Hata mesajı ilgili alanın yanında", "js/iletisim.js", "hataAlani(ad).textContent = hatalar[ad];"),
    ("JS: Form", "Başarılı gönderimde geri bildirim", "js/iletisim.js", "basariAlani.textContent = `Teşekkürler"),
    ("JS: Form", "Form taslağı localStorage'da", "js/iletisim.js", "taslakYaz(formVerisi());"),
    ("Güvenli kod", "Kullanıcı girdisi textContent ile (innerHTML yok)", "js/ortak.js", "yazi.textContent = ad || 'Ad gir';"),
    ("Oyun", "6 desteli shoe", "js/api.js", "export const DESTE_SAYISI = 6;"),
    ("Oyun", "As 1 ya da 11", "js/kurallar.js", "export function elDegeri("),
    ("Oyun", "Krupiye 17'de durur", "js/kurallar.js", "export function krupiyeCekmeli(kartlar, esik = 17"),
    ("Oyun", "Blackjack 3:2, kazanç 1:1, beraberlik iade", "js/kurallar.js", "if (sonuc === 'kazanc') return blackjackMi"),
    ("Oyun", "Eli böl (split): aynı değerde iki kart bölünür", "js/kurallar.js", "export function bolunebilirMi("),
    ("Oyun", "Bölünen iki el sırayla oynanır", "js/oyun-motoru.js", "async function bol() {"),
    ("Oyun", "Krupiye blackjack'i el sonunda; katlama ve bölme jetonu iade", "js/oyun-motoru.js", "function eliHesapla(el, sira, krupiyeBJ) {"),
    ("Oyun", "El bitince masa temizlenir, sıradaki hamle yanıp söner", "js/oyun.js", "ogeler.dagit.classList.toggle('cagiriyor', bahisAcik);"),
    ("Oyun", "Fisher-Yates karıştırma", "js/kurallar.js", "export function karistir("),
    ("Oyun", "deck_id localStorage'da", "js/api.js", "deckIdYaz(deckId);"),
    ("Oyun", "Çevrimdışı bildirimi", "oyun.html", "Sunucuya ulaşılamadı, çevrimdışı desteyle oynanıyor"),
    ("Oyun", "Bakiye bitince sıfırlama önerisi", "js/oyun.js", "sonucYaz('Bakiyen bitti — Bakiyeyi sıfırla'"),
    ("Oyun", "Oyuncu adı: açılışta ya da oyun sayfasında sorulur, üst bardaki rozetten değiştirilir (localStorage)", "js/ad-sor.js", "oyuncuAdiYaz(ad);"),
    ("Erişilebilirlik", "aria-live sonuç bölgesi", "oyun.html", 'aria-live="polite">Masa hazırlanıyor'),
    ("Erişilebilirlik", "İçeriğe atla bağlantısı", "index.html", '<a class="icerige-atla" href="#ana">'),
    ("Ekstra", "Kazanma oranı seviyesi (soğuk/ılık/sıcak/ateş)", "js/istatistik.js", "export function oranSeviyesi("),
    ("Ekstra", "Ana sayfa açılış animasyonu", "js/acilis.js", "export function acilisOynat("),
    ("Ekstra", "8-bit ses efektleri (Web Audio API, dosyasız)", "js/ses.js", "export function sesCal("),
    ("Ekstra", "Oyun modlarına özgün müzik (adım sıralayıcı)", "js/muzik.js", "export function muzikCal("),
    ("Ekstra", "Bakiye sıfırlamanın bilet bedeli", "js/kurallar.js", "export function sifirlamaCezasi("),
    ("Ekstra", "Skorlarda bakiye sıfırlama sayısı", "js/skorlar.js", "$('istSifirlama').textContent"),
    ("Ekstra", "Dağıtım stili (kartların masaya geliş animasyonu)", "css/style.css", ".dagitim-firildak {"),
    ("HiJack", "Puanlama (taban, hack bonusları, ×2, Seri)", "js/hijack-kurallar.js", "export function elPuani("),
    ("HiJack", "Kara market (sahip olunmayan 3 hack)", "js/hijack-kurallar.js", "export function marketSunumu("),
    ("HiJack", "DOM'suz koşu durum makinesi", "js/hijack-kosu.js", "export function kosuOlustur("),
    ("HiJack", "Ödül yalnızca koşu sonunda (bilet + en iyi koşu)", "js/hijack-kosu.js", "function kosuyuBitir(son) {"),
    ("HiJack", "Hack kartları createElement ile", "js/hijack.js", "const kart = olustur('article', 'urun-karti hack-karti');"),
    ("HiJack", "Klavye: A / S / D / Space", "js/hijack.js", "document.addEventListener('keydown'"),
    ("Erişilebilirlik", "Hamburger menüde aria-expanded", "js/ortak.js", "dugme.setAttribute('aria-expanded', String(acikMi));"),
]


def satir_bul(dosya, parca):
    metin = (KOK / dosya).read_text(encoding="utf-8")
    konum = metin.find(parca)
    if konum < 0:
        raise SystemExit(f"BULUNAMADI: {dosya}: {parca!r}")
    return metin.count("\n", 0, konum) + 1


def ilk_satir(parca):
    return parca.split("\n")[0].strip()


def tablo():
    satirlar = ["| Bölüm | Gereksinim | Dosya:satır | Kodda |", "|---|---|---|---|"]
    for bolum, madde, dosya, parca in GEREKSINIMLER:
        no = satir_bul(dosya, parca)
        kod = ilk_satir(parca).replace("|", "\\|")
        satirlar.append(f"| {bolum} | {madde} | [{dosya}:{no}]({dosya}#L{no}) | `{kod}` |")
    return "\n".join(satirlar)


def kontrol():
    readme = (KOK / "README.md").read_text(encoding="utf-8")
    hatali = 0
    for eslesme in re.finditer(r"\[([\w./-]+):(\d+)\]\([^)]*\) \| `([^`]*)`", readme):
        dosya, no, kod = eslesme.group(1), int(eslesme.group(2)), eslesme.group(3).replace("\\|", "|")
        satir = (KOK / dosya).read_text(encoding="utf-8").split("\n")[no - 1]
        if kod not in satir:
            print(f"YANLIŞ: {dosya}:{no} satırında `{kod}` yok")
            hatali += 1
    sayi = len(re.findall(r"\]\([^)]*#L\d+\) \|", readme))
    print(f"{sayi} satır denetlendi, {hatali} hatalı")
    return 1 if hatali else 0


def yaz():
    yol = KOK / "README.md"
    readme = yol.read_text(encoding="utf-8")
    bas = readme.index("| Bölüm | Gereksinim |")
    son = readme.index("\n\n", bas)
    yol.write_text(readme[:bas] + tablo() + readme[son:], encoding="utf-8", newline="\n")
    print("README.md tablosu güncellendi")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    if "--yaz" in sys.argv:
        yaz()
        raise SystemExit(kontrol())
    if "--kontrol" in sys.argv:
        raise SystemExit(kontrol())
    print(tablo())
