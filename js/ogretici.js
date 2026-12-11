// ogretici.js — ogretici.html: Blackjack / HiJack sekmeleri. HiJack'in kat tablosu ve hack
// listesi oyunun kendi verisinden (hijack-kurallar.js) üretilir; kural değişince öğretici de güncellenir.
import { sekmeleriKur } from './sekmeler.js';
import { HEDEFLER, HACKLER, PATRONLAR } from './hijack-kurallar.js';

function olustur(etiket, sinif, metin) {
  const eleman = document.createElement(etiket);
  if (sinif) eleman.className = sinif;
  if (metin !== undefined) eleman.textContent = metin;
  return eleman;
}

function hackSimgesi(id) {
  const simge = document.createElement('img');
  simge.className = 'hack-simgesi';
  simge.src = `img/hack-${id}.svg`;
  simge.alt = '';
  simge.width = 16;
  simge.height = 16;
  return simge;
}

function katTablosunuDoldur() {
  const satirlar = HEDEFLER.map((hedef, sira) => {
    const kat = sira + 1;
    const patron = PATRONLAR[kat];
    const satir = document.createElement('tr');
    satir.append(
      olustur('td', 'sayi', String(kat)),
      olustur('td', 'sayi', String(hedef)),
      olustur('td', patron ? 'patron-hucresi' : '', patron ? `${patron.ad}: ${patron.aciklama}` : '—'),
    );
    return satir;
  });
  document.getElementById('katTablosu').replaceChildren(...satirlar);
}

function hackListesiniDoldur() {
  const kartlar = HACKLER.map((hack) => {
    const kart = olustur('article', 'urun-karti hack-karti');
    kart.append(
      hackSimgesi(hack.id),
      olustur('h3', 'urun-adi', hack.ad),
      olustur('p', 'urun-aciklama', hack.aciklama),
      olustur('p', 'urun-fiyat', `${hack.fiyat} kredi`),
    );
    return kart;
  });
  document.getElementById('hackListesi').replaceChildren(...kartlar);
}

katTablosunuDoldur();
hackListesiniDoldur();
sekmeleriKur(document.querySelector('.mod-sekmeleri'));
