"""Geliştirme sunucusu: `python -m http.server` gibi, ama tarayıcıya önbelleği her seferinde
doğrulatır (Cache-Control: no-cache).

Neden: düz http.server önbellek başlığı göndermez; Chrome da eski ES modüllerini (ör. api.js)
sunucuya sormadan kullanabilir. Yeni bir dosya eski modülden olmayan bir şey içe aktarınca
modül yüklenmez ve sayfa sessizce çalışmaz. no-cache ile her dosya 304/200 ile denetlenir.
Ayrıca olmayan adreslerde, yayındaki GitHub Pages gibi sitenin 404.html sayfasını gönderir.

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

    def send_error(self, code, message=None, explain=None):
        """Olmayan adreste GitHub Pages gibi sitenin kendi 404.html sayfası gönderilir (durum kodu 404 kalır)."""
        sayfa = KOK / "404.html"
        if code != 404 or not sayfa.exists():
            return super().send_error(code, message, explain)
        govde = sayfa.read_bytes()
        self.send_response(404, message)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(govde)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(govde)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
    isleyici = functools.partial(OnbellekDenetleyen, directory=str(KOK))
    with http.server.ThreadingHTTPServer(("", port), isleyici) as sunucu:
        print(f"http://localhost:{port} adresinde sunuluyor (Ctrl+C ile dur)")
        sunucu.serve_forever()
