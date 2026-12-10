// anasayfa.js — index.html: animasyonlu hero, oyuncu adı formu ve istatistik özeti.
import { oyuncuAdiAl, oyuncuAdiYaz, bakiyeAl, enYuksekBakiyeAl, gecmisAl } from './depo.js';
import { istatistikHesapla, oranSeviyesi } from './istatistik.js';
import { kartElemaniOlustur, kartiAc } from './kart-cizim.js';
import { sonucEfektiOynat, hareketAzMi, oranGoster } from './efektler.js';
import { kusanilanKartYuzu } from './kozmetik.js';
import { acilisOynat } from './acilis.js';

const sayiBicimi = new Intl.NumberFormat('tr-TR');
const $ = (id) => document.getElementById(id);

// --- Hero: A♠ ve K♥ masaya dağıtılır, çevrilir ve blackjack sahnesi oynar (8 sn döngü) ---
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
  // Dar ekranda büyük yazı başlığın üstüne bineceği için yalnızca ışık ve paralar oynar
  const genisEkranMi = window.matchMedia('(min-width: 601px)').matches;
  setTimeout(() => sonucEfektiOynat(sahne, { sonuc: 'kazanc', blackjackMi: true, net: 150, bilet: 4, yaziGoster: genisEkranMi }), 1400);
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
}

adiGoster();
// Açılış animasyonu bitince istatistikler sayar ve hero sahnesi başlar
acilisOynat().then(() => {
  ozetiYaz();
  heroBaslat();
});
