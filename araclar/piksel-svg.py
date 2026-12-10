"""Metinle çizilmiş piksel ızgarasını keskin kenarlı bir SVG'ye çevirir.

Girdi dosyası biçimi (araclar/sprite/*.txt):
  palet: K=#000000 Y=#ffe600 ...   (harf=renk; '.' saydamdır)
  golge: P                         (isteğe bağlı: her pikselin sağ-altına bu renkte gölge)
  ardından her satırı aynı uzunlukta olan ızgara

Kullanım: python araclar/piksel-svg.py araclar/sprite/favicon.txt img/favicon.svg
"""
import sys


def oku(yol):
    palet, golge, izgara = {}, None, []
    with open(yol, encoding="utf-8") as dosya:
        for satir in dosya.read().splitlines():
            if satir.startswith("palet:"):
                for parca in satir[6:].split():
                    harf, renk = parca.split("=")
                    palet[harf] = renk
            elif satir.startswith("golge:"):
                golge = satir[6:].strip()
            elif satir.strip():
                izgara.append(satir.rstrip())
    genislik = len(izgara[0])
    if any(len(s) != genislik for s in izgara):
        raise SystemExit(f"{yol}: satır uzunlukları eşit değil")
    return palet, golge, izgara


def golge_ekle(izgara, golge):
    """Dolu her pikselin bir sağ-altı boşsa oraya gölge rengi koyar."""
    satirlar = [list(s) for s in izgara]
    for y, satir in enumerate(izgara):
        for x, harf in enumerate(satir):
            if harf != "." and y + 1 < len(izgara) and x + 1 < len(satir):
                if izgara[y + 1][x + 1] == "." and satirlar[y + 1][x + 1] == ".":
                    satirlar[y + 1][x + 1] = golge
    return ["".join(s) for s in satirlar]


def svg_yap(palet, izgara):
    genislik, yukseklik = len(izgara[0]), len(izgara)
    parcalar = []
    for y, satir in enumerate(izgara):
        x = 0
        while x < genislik:
            harf = satir[x]
            if harf == ".":
                x += 1
                continue
            bas = x
            while x < genislik and satir[x] == harf:  # aynı renkli yatay pikselleri birleştir
                x += 1
            parcalar.append(f'<rect x="{bas}" y="{y}" width="{x - bas}" height="1" fill="{palet[harf]}"/>')
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {genislik} {yukseklik}" '
        f'width="{genislik}" height="{yukseklik}" shape-rendering="crispEdges">'
        + "".join(parcalar)
        + "</svg>\n"
    )


if __name__ == "__main__":
    girdi, cikti = sys.argv[1], sys.argv[2]
    palet, golge, izgara = oku(girdi)
    if golge:
        izgara = golge_ekle(izgara, golge)
    with open(cikti, "w", encoding="utf-8", newline="\n") as dosya:
        dosya.write(svg_yap(palet, izgara))
    print(cikti)
