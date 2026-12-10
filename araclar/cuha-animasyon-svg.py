"""Animasyonlu masa çuhası SVG'leri üretir: disko pisti, okyanus ve neon ızgara.

Animasyonlar SVG'nin kendi içindedir (SMIL), bu yüzden CSS arka planı olarak da oynar.
Her biri için bir de "-durgun" sürüm üretilir (hareket azaltma tercihi için ilk kare).

Kullanım: python araclar/cuha-animasyon-svg.py   -> img/cuha-{disko,okyanus,izgara,kar}[-durgun].svg
"""
import math
import random

GEN, YUK = 64, 40


def svg(icerik, zemin):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {GEN} {YUK}" width="{GEN}" height="{YUK}" '
            f'preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">'
            f'<rect width="{GEN}" height="{YUK}" fill="{zemin}"/>{icerik}</svg>\n')


def disko(durgun, tohum=12):
    """8×8 piksellik kareler renkler arasında kesik kesik geçiş yapar."""
    rnd = random.Random(tohum)
    renkler = ["#ff3df2", "#00e5ff", "#ffe600", "#4ade80", "#7b2cbf", "#ff8a00"]
    parcalar = []
    for y in range(0, YUK, 8):
        for x in range(0, GEN, 8):
            sira = rnd.sample(renkler, len(renkler))
            if durgun:
                parcalar.append(f'<rect x="{x + 1}" y="{y + 1}" width="6" height="6" fill="{sira[0]}" opacity="0.75"/>')
                continue
            sure = rnd.choice([1.2, 1.6, 2.4])
            parcalar.append(
                f'<rect x="{x + 1}" y="{y + 1}" width="6" height="6" fill="{sira[0]}" opacity="0.75">'
                f'<animate attributeName="fill" values="{";".join(sira + [sira[0]])}" dur="{sure}s" '
                f'begin="-{rnd.uniform(0, sure):.2f}s" calcMode="discrete" repeatCount="indefinite"/></rect>'
            )
    return svg("".join(parcalar), "#120a2e")


def okyanus(durgun):
    """Açık mavi dalga çizgileri farklı hızlarda yatay akar; desen 16 pikselde bir tekrarlar."""
    parcalar = []
    for sira, y in enumerate(range(3, YUK, 6)):
        renk = "#e1f5fe" if sira % 2 == 0 else "#4fc3f7"
        dalga = []
        for x in range(0, GEN + 16):
            dy = round(math.sin(x / 16 * 2 * math.pi) * 1.5)
            dalga.append(f'<rect x="{x}" y="{y + dy}" width="1" height="1" fill="{renk}"/>')
        grup = "".join(dalga)
        if durgun:
            parcalar.append(f"<g>{grup}</g>")
        else:
            sure = 2.4 + (sira % 3) * 0.9
            yon = "-16 0" if sira % 2 == 0 else "16 0"
            baslangic = "0 0" if sira % 2 == 0 else "-16 0"
            parcalar.append(
                f'<g>{grup}<animateTransform attributeName="transform" type="translate" values="{baslangic};{yon}" '
                f'dur="{sure:.1f}s" repeatCount="indefinite"/></g>'
            )
    # Derinlik bantları
    bantlar = "".join(f'<rect x="0" y="{y}" width="{GEN}" height="3" fill="#0d47a1" opacity="0.5"/>' for y in range(6, YUK, 12))
    return svg(bantlar + "".join(parcalar), "#0b3d91")


def izgara(durgun):
    """Synthwave ızgarası: dikey çizgiler ufka doğru daralır, yatay çizgiler sana doğru akar."""
    ufuk = 10
    merkez = GEN / 2
    parcalar = [
        f'<rect x="0" y="0" width="{GEN}" height="{ufuk}" fill="#2a0845"/>',
        f'<rect x="0" y="{ufuk - 2}" width="{GEN}" height="2" fill="#ff8a00"/>',
    ]
    # Dikey (perspektif) çizgiler: ufuktaki noktadan alt kenara
    # Ufka yakın yerde çizgiler üst üste binmesin diye seyrek tutulur ve ufkun biraz altından başlar
    for alt_x in range(-80, GEN + 81, 20):
        for y in range(ufuk + 3, YUK):
            oran = (y - ufuk) / (YUK - ufuk)
            x = round(merkez + (alt_x - merkez) * oran)
            if 0 <= x < GEN:
                parcalar.append(f'<rect x="{x}" y="{y}" width="1" height="1" fill="#ff3df2"/>')
    # Yatay çizgiler: aralıkları aşağı doğru açılır, her biri kendi hızıyla aşağı kayar
    for i in range(6):
        oran0 = (i / 6) ** 2
        y0 = ufuk + oran0 * (YUK - ufuk)
        oran1 = ((i + 1) / 6) ** 2
        y1 = ufuk + oran1 * (YUK - ufuk)
        cizgi = f'<rect x="0" y="{y0:.1f}" width="{GEN}" height="1" fill="#00e5ff">'
        if not durgun:
            # Her çizgi bir sonrakinin yerine kayar; hepsi aynı sürede bittiği için akış dikişsizdir
            cizgi += f'<animate attributeName="y" values="{y0:.1f};{y1:.1f}" dur="1.2s" repeatCount="indefinite"/>'
        parcalar.append(cizgi + "</rect>")
    return svg("".join(parcalar), "#120a2e")


def kar(durgun, tohum=21):
    """Kar yağışı: beyaz pikseller farklı hızlarda düşer ve hafifçe yana salınır."""
    rnd = random.Random(tohum)
    parcalar = []
    for _ in range(55):
        x = rnd.randrange(GEN)
        boy = rnd.choice([1, 1, 2])
        renk = rnd.choice(["#ffffff", "#e1f5fe", "#cfd8dc"])
        if durgun:
            parcalar.append(f'<rect x="{x}" y="{rnd.randrange(YUK)}" width="{boy}" height="{boy}" fill="{renk}"/>')
            continue
        sure = rnd.uniform(3.0, 6.5)
        salinim = rnd.choice([-3, -2, 2, 3])
        parcalar.append(
            f'<rect x="{x}" y="-2" width="{boy}" height="{boy}" fill="{renk}">'
            f'<animateTransform attributeName="transform" type="translate" '
            f'values="0 0;{salinim} {YUK * 0.5:.0f};0 {YUK + 4}" dur="{sure:.1f}s" begin="-{rnd.uniform(0, sure):.1f}s" '
            f'repeatCount="indefinite"/></rect>'
        )
    return svg("".join(parcalar), "#22406b")


if __name__ == "__main__":
    for ad, uretici in (("disko", disko), ("okyanus", okyanus), ("izgara", izgara), ("kar", kar)):
        for durgun in (False, True):
            yol = f"img/cuha-{ad}{'-durgun' if durgun else ''}.svg"
            with open(yol, "w", encoding="utf-8", newline="\n") as dosya:
                dosya.write(uretici(durgun))
            print(yol)
