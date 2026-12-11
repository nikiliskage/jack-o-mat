#!/usr/bin/env bash
# Şartname kurallarını kaynak dosyalarda denetler. Hiçbir şey yazdırmazsa geçer.
# Kullanım: bash araclar/statik-kontrol.sh
cd "$(dirname "$0")/.." || exit 1
SAYFALAR=(index.html oyun.html hijack.html ogretici.html magaza.html skorlar.html iletisim.html 404.html)
hata=0
bildir() { echo "HATA: $*"; hata=1; }

# 1) innerHTML hiç kullanılmaz
grep -rn "innerHTML" js/ "${SAYFALAR[@]}" && bildir "innerHTML kullanılmış"
# 2) HTML'de satır içi olay yok (onclick=, onsubmit= ...)
grep -nE '\son[a-z]+=' "${SAYFALAR[@]}" && bildir "satır içi olay niteliği var"
# 3) Başında / olan yol yok (GitHub Pages alt yolu /jack-o-mat/ için)
grep -nE '(href|src)="/' "${SAYFALAR[@]}" && bildir "mutlak (/ ile başlayan) yol var"
grep -nE 'url\(\s*"?/' css/style.css && bildir "CSS'te mutlak yol var"
# 4) Sayfalarda <style> ve style="" yok; tek harici CSS
grep -nE '<style|\sstyle="' "${SAYFALAR[@]}" && bildir "satır içi stil var"
for s in "${SAYFALAR[@]}"; do
  [ "$(grep -c 'rel="stylesheet" href="css/' "$s")" -eq 1 ] || bildir "$s: tek harici CSS yok"
  # 5) Zorunlu öğeler
  for etiket in '<meta name="viewport"' '<header' '<nav' '<main' '<section' '<article' '<footer' 'İçeriğe atla'; do
    grep -q "$etiket" "$s" || bildir "$s: '$etiket' yok"
  done
  # 6) tema-erken.js dışındaki scriptler modül olmalı
  grep -n '<script' "$s" | grep -v 'type="module"' | grep -v 'tema-erken.js' && bildir "$s: modül olmayan script"
done
# 7) JS'te fetch yalnızca api.js'te
grep -ln "fetch(" js/*.js | grep -v 'js/api.js' && bildir "fetch api.js dışında kullanılmış"
exit $hata
