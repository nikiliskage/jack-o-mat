"""Tema renk çiftlerinin WCAG kontrast oranını hesaplar; 4.5'in altını raporlar.

Kullanım: python araclar/kontrast.py
"""


def parlaklik(renk):
    renk = renk.lstrip("#")
    kanallar = [int(renk[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    dogrusal = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in kanallar]
    return 0.2126 * dogrusal[0] + 0.7152 * dogrusal[1] + 0.0722 * dogrusal[2]


def oran(on, arka):
    a, b = sorted((parlaklik(on), parlaklik(arka)), reverse=True)
    return (a + 0.05) / (b + 0.05)


CIFTLER = {
    "koyu": [
        ("metin / zemin", "#e8e6ff", "#07060f"),
        ("soluk / zemin", "#9aa5d8", "#07060f"),
        ("soluk / yüzey", "#9aa5d8", "#12102a"),
        ("vurgu-metni / vurgu", "#07060f", "#ffe600"),
        ("vurgu / yüzey", "#ffe600", "#12102a"),
        ("vurgu-2 / zemin", "#00e5ff", "#07060f"),
        ("neon / yüzey", "#ff3df2", "#12102a"),
        ("kayıp / yüzey", "#fb7185", "#12102a"),
        ("kazanç / yüzey", "#4ade80", "#12102a"),
        ("metin / yüzey-2 (menü üstü)", "#e8e6ff", "#1d1a44"),
    ],
    "acik": [
        ("metin / zemin", "#1b1b1b", "#e9e4d4"),
        ("soluk / zemin", "#45434f", "#e9e4d4"),
        ("soluk / yüzey", "#45434f", "#f7f3e6"),
        ("vurgu-metni / vurgu", "#ffffff", "#b91c1c"),
        ("vurgu / yüzey", "#b91c1c", "#f7f3e6"),
        ("vurgu / zemin", "#b91c1c", "#e9e4d4"),
        ("vurgu-2 / zemin", "#1d4ed8", "#e9e4d4"),
        ("neon / yüzey", "#7b2cbf", "#f7f3e6"),
        ("kayıp / yüzey", "#be123c", "#f7f3e6"),
        ("kazanç / yüzey", "#15803d", "#f7f3e6"),
        ("berabere / yüzey", "#854d0e", "#f7f3e6"),
    ],
    "sabit": [
        ("sonuç bandı sarı / siyah", "#ffe600", "#000000"),
        ("kart kırmızısı / kart", "#c1121f", "#fffaf0"),
        ("bant uyarı siyah / sarı", "#000000", "#facc15"),
        ("bant hata siyah / pembe", "#000000", "#fb7185"),
        ("jeton beyaz / mavi", "#ffffff", "#1d4ed8"),
        ("jeton beyaz / kırmızı", "#ffffff", "#b91c1c"),
    ],
}

if __name__ == "__main__":
    dusuk = 0
    for tema, ciftler in CIFTLER.items():
        for ad, on, arka in ciftler:
            deger = oran(on, arka)
            isaret = "" if deger >= 4.5 else "   <-- 4.5 altında"
            dusuk += deger < 4.5
            print(f"{tema:5} {ad:32} {deger:5.2f}{isaret}")
    raise SystemExit(1 if dusuk else 0)
