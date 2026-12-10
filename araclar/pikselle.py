r"""Yapay zekâ ile üretilen görseli gerçek piksel sanata çevirir.

Adımlar: kutu (BOX) yöntemiyle küçült -> renk sayısını sınırla (dither yok)
-> kayıpsız WebP olarak kaydet. Var olan dosyanın üzerine yazmaz.

Kullanım (ComfyUI'nin gömülü Python'u ile, Pillow orada kurulu):
  D:\ComfyUI\python_embeded\python.exe -I araclar/pikselle.py girdi.png img/cikti.webp --bolen 4 --renk 32
"""
import argparse
import os
import sys

from PIL import Image


def main() -> int:
    ayristirici = argparse.ArgumentParser(description="Görseli pikselleştirir.")
    ayristirici.add_argument("girdi")
    ayristirici.add_argument("cikti")
    ayristirici.add_argument("--bolen", type=int, default=4, help="Küçültme oranı (4 = 1/4)")
    ayristirici.add_argument("--renk", type=int, default=32, help="Paletteki renk sayısı")
    secenek = ayristirici.parse_args()

    if os.path.exists(secenek.cikti):
        print(f"HATA: {secenek.cikti} zaten var, üzerine yazılmadı.", file=sys.stderr)
        return 1

    gorsel = Image.open(secenek.girdi).convert("RGB")
    genislik, yukseklik = gorsel.width // secenek.bolen, gorsel.height // secenek.bolen
    kucuk = gorsel.resize((genislik, yukseklik), Image.Resampling.BOX)
    paletli = kucuk.quantize(colors=secenek.renk, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    paletli.convert("RGB").save(secenek.cikti, lossless=True, method=6)
    print(f"{secenek.cikti}: {genislik}x{yukseklik}, {os.path.getsize(secenek.cikti) // 1024} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main())
