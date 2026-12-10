"""Galaksi çuhası için animasyonlu SVG üretir.

img/cuha-galaksi.webp görseli SVG'nin içine gömülür (CSS arka planı olarak kullanılan SVG'ler dışarıdan
dosya yükleyemez) ve SVG'nin kendi animasyonuyla (SMIL) merkez etrafında çok yavaş döner.
Üstüne rastgele yerlerde yanıp sönen piksel yıldızlar ve yavaşça nabız gibi atan bir parıltı eklenir.

Kullanım: python araclar/galaksi-svg.py img/cuha-galaksi.webp img/cuha-galaksi-animasyonlu.svg
"""
import base64
import random
import sys


def uret(gorsel_yolu, tohum=7):
    veri = base64.b64encode(open(gorsel_yolu, "rb").read()).decode("ascii")
    boyut = 208
    merkez = boyut / 2
    rnd = random.Random(tohum)
    yildizlar = []
    for _ in range(28):
        x, y = rnd.randrange(4, boyut - 4), rnd.randrange(4, boyut - 4)
        sure = rnd.uniform(1.2, 3.2)
        gecikme = rnd.uniform(0, 3)
        renk = rnd.choice(["#ffffff", "#ffe600", "#00e5ff", "#ff3df2"])
        yildizlar.append(
            f'<rect x="{x}" y="{y}" width="2" height="2" fill="{renk}" opacity="0">'
            f'<animate attributeName="opacity" values="0;1;0" dur="{sure:.2f}s" begin="{gecikme:.2f}s" '
            f'repeatCount="indefinite" calcMode="discrete"/></rect>'
        )
    # Görsel, dönerken köşeleri boş kalmasın diye 1,5 kat büyütülür
    buyuk = boyut * 1.5
    kayma = (boyut - buyuk) / 2
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {boyut} {boyut}" width="{boyut}" height="{boyut}" '
        f'preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">'
        f'<rect width="{boyut}" height="{boyut}" fill="#120a2e"/>'
        f'<g><image href="data:image/webp;base64,{veri}" x="{kayma}" y="{kayma}" width="{buyuk}" height="{buyuk}" '
        f'style="image-rendering:pixelated"/>'
        f'<animateTransform attributeName="transform" type="rotate" from="0 {merkez} {merkez}" '
        f'to="360 {merkez} {merkez}" dur="60s" repeatCount="indefinite"/></g>'
        f'<circle cx="{merkez}" cy="{merkez}" r="60" fill="#b57bff" opacity="0.08">'
        f'<animate attributeName="opacity" values="0.04;0.16;0.04" dur="6s" repeatCount="indefinite"/></circle>'
        + "".join(yildizlar)
        + "</svg>\n"
    )


if __name__ == "__main__":
    with open(sys.argv[2], "w", encoding="utf-8", newline="\n") as dosya:
        dosya.write(uret(sys.argv[1]))
    print(sys.argv[2])
