// anasayfa.js — index.html: iki modun vitrini (Blackjack masa sahnesi), oyuncu adı formu ve
// Blackjack / HiJack / genel istatistik özeti. HiJack sahnesi yalnızca CSS ile canlanır.
import {
  oyuncuAdiAl, oyuncuAdiYaz, bakiyeAl, enYuksekBakiyeAl, gecmisAl, biletAl, envanterAl, hijackGecmisAl,
  hijackEnIyiAl, UCRETSIZ_URUNLER,
} from './depo.js';
import { istatistikHesapla, oranSeviyesi, hijackIstatistik } from './istatistik.js';
import { kartElemaniOlustur, kartiAc } from './kart-cizim.js';
import { sonucEfektiOynat, hareketAzMi, oranGoster } from './efektler.js';
import { kusanilanKartYuzu } from './kozmetik.js';
import { acilisOynat } from './acilis.js';

const sayiBicimi = new Intl.NumberFormat('tr-TR');
const $ = (id) => document.getElementById(id);

// --- Blackjack kartının sahnesi: A♠ ve K♥ masaya dağıtılır, çevrilir ve blackjack efekti oynar (8 sn döngü) ---
const heroKartlari = [
  { kod: 'AS', deger: 'ACE', renk: 'SPADES', gorsel: 'https://deckofcardsapi.com/static/img/AS.png' },
  { kod: 'KH', deger: 'KING', renk: 'HEARTS', gorsel: 'https://deckofcardsapi.com/static/img/KH.png' },
];

function heroElDagit(kapaliMi) {
  const el = $('heroEli');
  const elemanlar = heroKartlari.map((kart, sira) => {
    const eleman = kartElemaniOlustur(kart, { kapaliMi, kartYuzu: kusanilanKartYuzu() });
    if (kapaliMi) {
      eleman.classList.add('dagit');
      eleman.style.setProperty('--gecikme', `${sira * 250}ms`);
    }
    return eleman;
  });
  el.replaceChildren(...elemanlar);
  return elemanlar;
}

function heroDongusu() {
  const sahne = document.querySelector('.hero-sahne');
  const elemanlar = heroElDagit(true);
  setTimeout(() => elemanlar.forEach((eleman, sira) => kartiAc(eleman, heroKartlari[sira])), 900);
  // Görsel bir gösteri: gerçek bakiyeye dokunmaz
  // Kart içindeki sahne küçük: büyük yazı ve sayaç yerine yalnızca ışık ve paralar oynar
  setTimeout(() => sonucEfektiOynat(sahne, { sonuc: 'kazanc', blackjackMi: true, net: 150, bilet: 4, yaziGoster: false }), 1400);
}

function heroBaslat() {
  if (hareketAzMi()) {
    heroElDagit(false);
    return;
  }
  heroDongusu();
  setInterval(heroDongusu, 8000);
}

// --- Oyuncu adı ---
function adiGoster() {
  const ad = oyuncuAdiAl();
  $('adFormu').hidden = Boolean(ad);
  $('selam').hidden = !ad;
  $('selamAdi').textContent = ad;
}

$('adFormu').addEventListener('submit', (olay) => {
  olay.preventDefault();
  const alan = $('oyuncuAdi');
  const ad = alan.value.trim();
  if (!ad) {
    $('adHata').textContent = 'Lütfen bir ad yaz.';
    alan.setAttribute('aria-invalid', 'true');
    alan.focus();
    return;
  }
  oyuncuAdiYaz(ad);
  $('adHata').textContent = '';
  alan.removeAttribute('aria-invalid');
  adiGoster();
  $('adDegistirDugmesi').focus();
});

$('oyuncuAdi').addEventListener('input', () => {
  $('adHata').textContent = '';
  $('oyuncuAdi').removeAttribute('aria-invalid');
});

$('adDegistirDugmesi').addEventListener('click', () => {
  $('selam').hidden = true;
  $('adFormu').hidden = false;
  $('oyuncuAdi').value = oyuncuAdiAl();
  $('oyuncuAdi').focus();
});

// --- İstatistik özeti ---
function ozetiYaz() {
  const istatistik = istatistikHesapla(gecmisAl());
  $('ozetBakiye').textContent = sayiBicimi.format(bakiyeAl());
  oranGoster($('ozetOran'), istatistik.kazanmaOrani, oranSeviyesi(istatistik.kazanmaOrani, istatistik.toplamEl));
  $('ozetEl').textContent = sayiBicimi.format(istatistik.toplamEl);
  $('ozetEnYuksek').textContent = sayiBicimi.format(enYuksekBakiyeAl());

  const hijack = hijackIstatistik(hijackGecmisAl());
  const enIyi = hijackEnIyiAl();
  $('ozetHjEnIyi').textContent = enIyi ? `${enIyi.kat}/6 kat` : '—';
  $('ozetHjKosu').textContent = sayiBicimi.format(hijack.kosu);
  $('ozetHjTamam').textContent = sayiBicimi.format(hijack.tamamlanan);
  $('ozetHjOrtalama').textContent = sayiBicimi.format(hijack.ortalamaKat);

  $('ozetBilet').textContent = sayiBicimi.format(biletAl());
  $('ozetKozmetik').textContent = sayiBicimi.format(new Set([...UCRETSIZ_URUNLER, ...envanterAl()]).size);
}

adiGoster();
// Açılış animasyonu bitince istatistikler yazılır ve Blackjack sahnesi başlar
acilisOynat().then(() => {
  ozetiYaz();
  heroBaslat();
});
