"""Masa çuhası SVG'leri üretir: disko pisti, okyanus, neon ızgara, kar, neon yağmur, kum tepeleri,
hazine haritası ve atari halısı.

Animasyonlar SVG'nin kendi içindedir (SMIL), bu yüzden CSS arka planı olarak da oynar.
Her biri için bir de "-durgun" sürüm üretilir (hareket azaltma tercihi için ilk kare).

Kullanım: python araclar/cuha-animasyon-svg.py   -> img/cuha-{disko,okyanus,izgara,kar,yagmur,kum,harita}[-durgun].svg
                                           ve img/cuha-hali.svg (halı hareketsizdir)
"""
import math
import random

GEN, YUK = 64, 40


def svg(icerik, zemin, gen=GEN, yuk=YUK):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {gen} {yuk}" width="{gen}" height="{yuk}" '
            f'preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">'
            f'<rect width="{gen}" height="{yuk}" fill="{zemin}"/>{icerik}</svg>\n')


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


def yagmur(durgun, tohum=7):
    """Neon yağmur: ıslak asfaltta tabela ve fener yansımaları titreşir, üstüne yağmur düşer."""
    rnd = random.Random(tohum)
    gen, yuk = 96, 60
    parcalar = []
    # Yansımalar: aşağı doğru uzayan, satır satır kırılan renk sütunları
    for x, renk in ((6, "#ff3df2"), (19, "#ffa94d"), (33, "#00e5ff"), (47, "#ff3df2"), (62, "#ffa94d"), (75, "#00e5ff"), (88, "#ff3df2")):
        satirlar = []
        for y in range(0, yuk, 2):
            if rnd.random() < 0.25:
                continue
            en = rnd.choice([2, 4, 5, 7])
            satirlar.append(f'<rect x="{x - en // 2 + rnd.choice([-1, 0, 1])}" y="{y}" width="{en}" height="1" fill="{renk}"/>')
        titresim = "" if durgun else (
            f'<animate attributeName="opacity" values="0.42;0.3;0.46;0.34;0.42" dur="{rnd.uniform(2.4, 4):.1f}s" '
            f'calcMode="discrete" repeatCount="indefinite"/>')
        parcalar.append(f'<g opacity="0.4">{"".join(satirlar)}{titresim}</g>')
    # Yağmur damlaları
    for _ in range(46):
        x, boy = rnd.randrange(gen), rnd.choice([2, 3, 4])
        if durgun:
            parcalar.append(f'<rect x="{x}" y="{rnd.randrange(yuk)}" width="1" height="{boy}" fill="#a9c4ff" opacity="0.6"/>')
            continue
        sure = rnd.uniform(0.7, 1.3)
        parcalar.append(
            f'<rect x="{x}" y="-5" width="1" height="{boy}" fill="#a9c4ff" opacity="0.6">'
            f'<animate attributeName="y" values="-5;{yuk + 2}" dur="{sure:.2f}s" begin="-{rnd.uniform(0, sure):.2f}s" '
            f'repeatCount="indefinite"/></rect>')
    return svg("".join(parcalar), "#10122e", gen, yuk)


def kum(durgun, tohum=30):
    """Kum tepeleri: üst üste binen kumul sırtları; rüzgâr kum tanelerini yana sürükler."""
    rnd = random.Random(tohum)
    gen, yuk = 96, 60
    parcalar = []
    tonlar = ["#b98a45", "#ad7d3b", "#a07033", "#93642c", "#865826", "#784d20"]
    for sira, ton in enumerate(tonlar):
        taban, faz = 4 + sira * 10, rnd.uniform(0, 6.28)
        for x in range(0, gen, 2):
            y = round(taban + math.sin(x / gen * 2 * math.pi * (1 + sira % 2) + faz) * 4)
            parcalar.append(f'<rect x="{x}" y="{y}" width="2" height="{yuk - y}" fill="{ton}"/>')
            parcalar.append(f'<rect x="{x}" y="{y}" width="2" height="1" fill="#d9ae63" opacity="0.7"/>')
    for _ in range(34):
        x, y = rnd.randrange(gen), rnd.randrange(yuk)
        if durgun:
            parcalar.append(f'<rect x="{x}" y="{y}" width="2" height="1" fill="#f3d596" opacity="0.6"/>')
            continue
        sure = rnd.uniform(3, 6)
        parcalar.append(
            f'<rect x="-3" y="{y}" width="2" height="1" fill="#f3d596" opacity="0.6">'
            f'<animate attributeName="x" values="-3;{gen + 2}" dur="{sure:.1f}s" begin="-{rnd.uniform(0, sure):.1f}s" '
            f'repeatCount="indefinite"/></rect>')
    return svg("".join(parcalar), "#c2944e", gen, yuk)


def harita(durgun, tohum=4):
    """Hazine haritası: eski parşömende adalar, kesik çizgili rota ve sırayla yanan bir kırmızı X."""
    rnd = random.Random(tohum)
    gen, yuk = 120, 75
    parcalar = []
    for _ in range(90):  # parşömen lekeleri
        parcalar.append(f'<rect x="{rnd.randrange(gen)}" y="{rnd.randrange(yuk)}" width="{rnd.choice([1, 2, 3])}" height="1" '
                        f'fill="{rnd.choice(["#a98a55", "#c9ab74"])}" opacity="0.6"/>')
    for mx, my, rx, ry in ((20, 18, 13, 9), (101, 20, 12, 10), (18, 56, 11, 8), (99, 57, 14, 9)):  # adalar
        kara = set()
        for y in range(my - ry - 2, my + ry + 3):
            for x in range(mx - rx - 2, mx + rx + 3):
                aci = math.atan2(y - my, x - mx)
                sinir = 1 + 0.16 * math.sin(aci * 3 + mx) + 0.1 * math.sin(aci * 5 + my)
                if ((x - mx) / rx) ** 2 + ((y - my) / ry) ** 2 < sinir:
                    kara.add((x, y))
        # Önce kıyı rengiyle satır şeritleri, üstüne bir piksel içeriden kara rengi
        ic = {(x, y) for x, y in kara if all((x + dx, y + dy) in kara for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
        for bolge, renk in ((kara, "#5c4020"), (ic, "#94874a")):
            for y in sorted({y for _, y in bolge}):
                xler = [x for x, yy in bolge if yy == y]
                parcalar.append(f'<rect x="{min(xler)}" y="{y}" width="{max(xler) - min(xler) + 1}" height="1" fill="{renk}"/>')
        for dx in () if (mx, my) == (99, 57) else (-4, 1, 5):  # dağ işaretleri (hazinenin adasında yok)
            parcalar.append(f'<path d="M{mx + dx - 2} {my + 2}h1v-1h1v-1h1v1h1v1h1" fill="none" stroke="#5c4020" stroke-width="0.8"/>')
    for t in range(0, 41):  # rota: sol üst adadan sağ alttaki X'e
        if t % 2:
            continue
        o = t / 40
        x, y = round(30 + 62 * o), round(22 + 32 * o + math.sin(o * 2 * math.pi) * 9)
        yanma = "" if durgun else (
            f'<animate attributeName="fill" values="#5c4020;#b3261e;#5c4020" keyTimes="0;{0.02 + o * 0.8:.2f};{0.06 + o * 0.8:.2f}" '
            f'dur="5s" calcMode="discrete" repeatCount="indefinite"/>')
        parcalar.append(f'<rect x="{x}" y="{y}" width="2" height="1" fill="#5c4020">{yanma}</rect>')
    for i in range(7):  # X işareti
        parcalar.append(f'<rect x="{96 + i}" y="{54 + i}" width="2" height="1" fill="#b3261e"/>'
                        f'<rect x="{102 - i}" y="{54 + i}" width="2" height="1" fill="#b3261e"/>')
    return svg("".join(parcalar), "#b89a63", gen, yuk)


def hali(tohum=85):
    """Atari halısı: 90'ların atari salonlarındaki gibi koyu zemine saçılmış renkli şekiller."""
    rnd = random.Random(tohum)
    gen, yuk, kare = 120, 75, 15
    sekiller = [
        ["##....", ".##...", "..##..", "...##.", "..##..", ".##..."],  # zikzak
        ["...#...", "..###..", ".##.##.", "#######"],  # üçgen
        [".###.", "#...#", "#...#", "#...#", ".###."],  # halka
        ["##...##..", "..#.#..#.", "..###...#"],  # dalga
        ["..#..", "..#..", "#####", "..#..", "..#.."],  # artı
    ]
    renkler = ["#d63bcb", "#19b8d1", "#e0b21c", "#e06a2b", "#7d4ad6"]
    parcalar = []
    sira = 0
    for y in range(0, yuk, kare):
        for x in range(0, gen, kare):
            sekil, renk = sekiller[sira % len(sekiller)], rnd.choice(renkler)
            sira += rnd.choice([1, 2, 3])
            if rnd.random() < 0.5:
                sekil = [satir[::-1] for satir in sekil]
            sx = x + rnd.randrange(1, kare - len(sekil[0]))
            sy = y + rnd.randrange(1, kare - len(sekil))
            for dy, satir in enumerate(sekil):
                for dx, piksel in enumerate(satir):
                    if piksel == "#":
                        parcalar.append(f'<rect x="{sx + dx}" y="{sy + dy}" width="1" height="1" fill="{renk}"/>')
            for _ in range(2):
                parcalar.append(f'<rect x="{x + rnd.randrange(kare)}" y="{y + rnd.randrange(kare)}" width="1" height="1" '
                                f'fill="{rnd.choice(renkler)}" opacity="0.7"/>')
    return svg(f'<g opacity="0.75">{"".join(parcalar)}</g>', "#170d33", gen, yuk)


if __name__ == "__main__":
    for ad, uretici in (("disko", disko), ("okyanus", okyanus), ("izgara", izgara), ("kar", kar), ("yagmur", yagmur), ("kum", kum), ("harita", harita)):
        for durgun in (False, True):
            yol = f"img/cuha-{ad}{'-durgun' if durgun else ''}.svg"
            with open(yol, "w", encoding="utf-8", newline="\n") as dosya:
                dosya.write(uretici(durgun))
            print(yol)
    with open("img/cuha-hali.svg", "w", encoding="utf-8", newline="\n") as dosya:
        dosya.write(hali())
    print("img/cuha-hali.svg")
