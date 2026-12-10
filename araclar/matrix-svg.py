"""Akan yeşil "kod yağmuru" SVG'si üretir (kart arkası ve masa çuhası için).

Her sütun, iki kez alt alta yazılmış rastgele bir piksel deseni taşır ve SVG'nin kendi
animasyonuyla (SMIL) aşağı kayar; desen tekrarlandığı için döngü dikişsiz görünür.
--durgun ile animasyonsuz sürüm üretilir (hareket azaltma tercihi için).

Kullanım: python araclar/matrix-svg.py <genislik> <yukseklik> <cikti.svg> [--durgun] [--tohum N]
"""
import random
import sys


def uret(genislik, yukseklik, durgun, tohum):
    rnd = random.Random(tohum)
    parcalar = [f'<rect width="{genislik}" height="{yukseklik}" fill="#020a04"/>']
    for x in range(0, genislik, 2):
        desen = []
        y = 0
        while y < yukseklik:
            # Her damla: koyu yeşil bir gövde ve altında tek piksellik parlak baş
            uzunluk = min(rnd.randint(2, 6), yukseklik - y)
            renk = rnd.choice(["#15803d", "#16a34a", "#4ade80"])
            if uzunluk > 1:
                desen.append(f'<rect x="{x}" y="{y}" width="1" height="{uzunluk - 1}" fill="{renk}"/>')
            desen.append(f'<rect x="{x}" y="{y + uzunluk - 1}" width="1" height="1" fill="#d9ffd9"/>')
            y += uzunluk + rnd.randint(1, 4)
        kopya = "".join(desen)
        # Aynı desen bir de hemen üstte durur; sütun bir boy aşağı kayınca başa sarar
        sutun = f"<g>{kopya}<g transform=\"translate(0 {-yukseklik})\">{kopya}</g>"
        if not durgun:
            sure = rnd.uniform(1.6, 3.4)
            sutun += (f'<animateTransform attributeName="transform" type="translate" from="0 0" '
                      f'to="0 {yukseklik}" dur="{sure:.2f}s" repeatCount="indefinite"/>')
        parcalar.append(sutun + "</g>")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {genislik} {yukseklik}" '
            f'width="{genislik}" height="{yukseklik}" shape-rendering="crispEdges">'
            + "".join(parcalar) + "</svg>\n")


if __name__ == "__main__":
    genislik, yukseklik, cikti = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    tohum = int(sys.argv[sys.argv.index("--tohum") + 1]) if "--tohum" in sys.argv else 1
    with open(cikti, "w", encoding="utf-8", newline="\n") as dosya:
        dosya.write(uret(genislik, yukseklik, "--durgun" in sys.argv, tohum))
    print(cikti)
