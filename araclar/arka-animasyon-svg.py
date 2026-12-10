"""Animasyonlu kart arkası SVG'leri üretir: plazma, alev ve yıldız tüneli.

Animasyonlar SVG'nin kendi içindedir (SMIL), bu yüzden CSS arka planı olarak da oynar.
Her biri için bir de "-durgun" sürüm üretilir (hareket azaltma tercihi için ilk kare).

Kullanım: python araclar/arka-animasyon-svg.py   -> img/arka-{plazma,alev,tunel,parazit}[-durgun].svg
"""
import math
import random

GEN, YUK = 20, 28


def svg(icerik, zemin):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {GEN} {YUK}" width="{GEN}" height="{YUK}" '
            f'shape-rendering="crispEdges"><rect width="{GEN}" height="{YUK}" fill="{zemin}"/>{icerik}</svg>\n')


def plazma(durgun):
    """2×2 piksellik hücreler renk paletinde dolaşır; her hücre merkeze uzaklığına göre gecikir."""
    palet = ["#ff3df2", "#7b2cbf", "#1d4ed8", "#00e5ff", "#4ade80", "#ffe600", "#ff8a00"]
    sure = 2.8
    parcalar = []
    for y in range(0, YUK, 2):
        for x in range(0, GEN, 2):
            # Dalga: merkeze uzaklık ve çapraz konumun karışımı
            faz = (math.hypot(x - GEN / 2, y - YUK / 2) * 0.09 + (x + y) * 0.035) % 1
            renk = palet[int(faz * len(palet)) % len(palet)]
            if durgun:
                parcalar.append(f'<rect x="{x}" y="{y}" width="2" height="2" fill="{renk}"/>')
            else:
                degerler = ";".join(palet + [palet[0]])
                parcalar.append(
                    f'<rect x="{x}" y="{y}" width="2" height="2" fill="{renk}">'
                    f'<animate attributeName="fill" values="{degerler}" dur="{sure}s" begin="-{faz * sure:.2f}s" '
                    f'calcMode="discrete" repeatCount="indefinite"/></rect>'
                )
    return svg("".join(parcalar), "#000")


def alev(durgun, tohum=4):
    """Her 2 piksellik sütunda kırmızı, turuncu ve sarı katmanlar boy değiştirerek titrer."""
    rnd = random.Random(tohum)
    katmanlar = [("#b91c1c", 9, 20), ("#ff5a1f", 5, 13), ("#ffe600", 2, 7)]
    parcalar = []
    for x in range(0, GEN, 2):
        sure = rnd.uniform(0.45, 0.8)
        for renk, en_az, en_cok in katmanlar:
            boylar = [rnd.randint(en_az, en_cok) for _ in range(5)]
            ilk = boylar[0]
            if durgun:
                parcalar.append(f'<rect x="{x}" y="{YUK - ilk}" width="2" height="{ilk}" fill="{renk}"/>')
                continue
            ydeger = ";".join(str(YUK - b) for b in boylar + [ilk])
            hdeger = ";".join(str(b) for b in boylar + [ilk])
            parcalar.append(
                f'<rect x="{x}" y="{YUK - ilk}" width="2" height="{ilk}" fill="{renk}">'
                f'<animate attributeName="y" values="{ydeger}" dur="{sure:.2f}s" calcMode="discrete" repeatCount="indefinite"/>'
                f'<animate attributeName="height" values="{hdeger}" dur="{sure:.2f}s" calcMode="discrete" repeatCount="indefinite"/>'
                f'</rect>'
            )
    # Yukarı uçuşan kıvılcımlar
    for _ in range(6):
        x = rnd.randrange(GEN)
        if durgun:
            parcalar.append(f'<rect x="{x}" y="{rnd.randrange(4, 14)}" width="1" height="1" fill="#ffe600"/>')
        else:
            parcalar.append(
                f'<rect x="{x}" y="18" width="1" height="1" fill="#ffe600">'
                f'<animate attributeName="y" values="18;4" dur="{rnd.uniform(1, 2):.2f}s" begin="-{rnd.uniform(0, 2):.2f}s" '
                f'repeatCount="indefinite"/></rect>'
            )
    return svg("".join(parcalar), "#1a0505")


def tunel(durgun, tohum=8):
    """Yıldızlar merkezden kenarlara doğru hızlanarak uçar (ışık hızı tüneli)."""
    rnd = random.Random(tohum)
    merkez_x, merkez_y = GEN / 2, YUK / 2
    parcalar = [f'<rect x="{merkez_x - 1}" y="{merkez_y - 1}" width="2" height="2" fill="#7b2cbf"/>']
    for i in range(40):
        aci = rnd.uniform(0, 2 * math.pi)
        uzaklik = 22
        dx, dy = math.cos(aci) * uzaklik, math.sin(aci) * uzaklik
        renk = rnd.choice(["#fffaf0", "#fffaf0", "#00e5ff", "#ff3df2"])
        if durgun:
            oran = rnd.uniform(0.15, 0.9)
            parcalar.append(f'<rect x="{merkez_x + dx * oran:.1f}" y="{merkez_y + dy * oran:.1f}" width="1" height="1" fill="{renk}"/>')
            continue
        sure = rnd.uniform(0.9, 1.8)
        gecikme = rnd.uniform(0, sure)
        parcalar.append(
            f'<rect x="{merkez_x}" y="{merkez_y}" width="1" height="1" fill="{renk}">'
            f'<animateTransform attributeName="transform" type="translate" values="0 0;{dx:.1f} {dy:.1f}" '
            f'keyTimes="0;1" keySplines="0.6 0 1 1" calcMode="spline" dur="{sure:.2f}s" begin="-{gecikme:.2f}s" repeatCount="indefinite"/>'
            f'<animate attributeName="width" values="1;2" dur="{sure:.2f}s" begin="-{gecikme:.2f}s" repeatCount="indefinite"/>'
            f'<animate attributeName="height" values="1;2" dur="{sure:.2f}s" begin="-{gecikme:.2f}s" repeatCount="indefinite"/>'
            f'</rect>'
        )
    return svg("".join(parcalar), "#05030f")


def parazit(durgun, tohum=15):
    """Sinyal yok: 2×2 piksellik gri hücreler rastgele yanıp söner (televizyon karlanması)."""
    rnd = random.Random(tohum)
    tonlar = ["#111", "#444", "#888", "#bbb", "#eee"]
    parcalar = []
    for y in range(0, YUK, 2):
        for x in range(0, GEN, 2):
            sira = [rnd.choice(tonlar) for _ in range(4)]
            if durgun:
                parcalar.append(f'<rect x="{x}" y="{y}" width="2" height="2" fill="{sira[0]}"/>')
                continue
            parcalar.append(
                f'<rect x="{x}" y="{y}" width="2" height="2" fill="{sira[0]}">'
                f'<animate attributeName="fill" values="{";".join(sira)}" dur="0.32s" calcMode="discrete" repeatCount="indefinite"/></rect>'
            )
    # Ekranın ortasında yanıp sönen "sinyal yok" şeridi
    parcalar.append(f'<rect x="0" y="12" width="{GEN}" height="4" fill="#000"/>')
    parcalar.append(f'<rect x="3" y="13" width="14" height="2" fill="#ff0040"/>')
    return svg("".join(parcalar), "#000")


if __name__ == "__main__":
    for ad, uretici in (("plazma", plazma), ("alev", alev), ("tunel", tunel), ("parazit", parazit)):
        for durgun in (False, True):
            yol = f"img/arka-{ad}{'-durgun' if durgun else ''}.svg"
            with open(yol, "w", encoding="utf-8", newline="\n") as dosya:
                dosya.write(uretici(durgun))
            print(yol)
