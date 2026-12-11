"""Geliştirme sunucusu: `python -m http.server` gibi, ama tarayıcıya önbelleği her seferinde
doğrulatır (Cache-Control: no-cache).

Neden: düz http.server önbellek başlığı göndermez; Chrome da eski ES modüllerini (ör. api.js)
sunucuya sormadan kullanabilir. Yeni bir dosya eski modülden olmayan bir şey içe aktarınca
modül yüklenmez ve sayfa sessizce çalışmaz. no-cache ile her dosya 304/200 ile denetlenir.

Kullanım: python araclar/sunucu.py [port]   (varsayılan 8080, proje kökünden sunar)
"""
import functools
import http.server
import pathlib
import sys

KOK = pathlib.Path(__file__).resolve().parent.parent


class OnbellekDenetleyen(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    isleyici = functools.partial(OnbellekDenetleyen, directory=str(KOK))
    with http.server.ThreadingHTTPServer(("", port), isleyici) as sunucu:
        print(f"http://localhost:{port} adresinde sunuluyor (Ctrl+C ile dur)")
        sunucu.serve_forever()
