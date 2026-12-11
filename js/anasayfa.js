// anasayfa.js — index.html: iki modun vitrini (Blackjack masa sahnesi), oyuncu adı formu ve
// Blackjack / HiJack / genel istatistik özeti. HiJack sahnesi oyunu adım adım anlatan bir döngü oynatır.
import {
  oyuncuAdiAl, oyuncuAdiYaz, bakiyeAl, enYuksekBakiyeAl, gecmisAl, biletAl, envanterAl, hijackGecmisAl,
  hijackEnIyiAl, UCRETSIZ_URUNLER,
} from './depo.js';
import { istatistikHesapla, oranSeviyesi, hijackIstatistik } from './istatistik.js';
import { kartElemaniOlustur, kartiAc } from './kart-cizim.js';
import { sonucEfektiOynat, hareketAzMi, oranGoster, sayacArtir } from './efektler.js';
import { HACKLER } from './hijack-kurallar.js';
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

// --- HiJack kartının sahnesi: ilk kez bakana oyunu anlatır ---
// Her kat: 1) bir el oynanır, 2) puan çubuğu dolar, 3) kat geçilir, 4) yuvaya hack düşer.
// Eller HiJack'in gerçek puanlamasına uyar (Blackjack 50, tam 21 = 10 + 21 + 10).
const apiKarti = (kod, deger, renk) => ({ kod, deger, renk, gorsel: `https://deckofcardsapi.com/static/img/${kod}.png` });
const HIJACK_HIKAYESI = [
  { kat: 1, hedef: 30, puan: 50, etiket: '+50 PUAN · BLACKJACK', hack: 'seri',
    kartlar: [apiKarti('AS', 'ACE', 'SPADES'), apiKarti('KH', 'KING', 'HEARTS')] },
  { kat: 2, hedef: 40, puan: 41, etiket: '+41 PUAN · TAM 21', hack: 'sizinti',
    kartlar: [apiKarti('7D', '7', 'DIAMONDS'), apiKarti('4S', '4', 'SPADES'), apiKarti('KC', 'KING', 'CLUBS')] },
  { kat: 3, hedef: 50, puan: 50, etiket: '+50 PUAN · PATRON YENİLDİ', hack: 'yumusak22',
    kartlar: [apiKarti('AC', 'ACE', 'CLUBS'), apiKarti('QD', 'QUEEN', 'DIAMONDS')] },
];

function hsAdimiYak(sira) {
  [...$('hsAdimlar').children].forEach((adim, i) => adim.classList.toggle('aktif', sira === 'hepsi' || i === sira));
}

function hsKuleyiCiz(simdikiKat, gecilenKat) {
  for (const kat of $('hsKule').children) {
    const no = Number(kat.dataset.kat);
    kat.classList.toggle('gecti', no <= gecilenKat);
    kat.classList.toggle('simdi', no === simdikiKat);
  }
}

function hsYuvayaHackKoy(sira, hackId) {
  const yuva = $('hsYuvalar').children[sira];
  const simge = document.createElement('img');
  simge.src = `img/hack-${hackId}.svg`;
  simge.alt = '';
  const ad = document.createElement('span');
  ad.textContent = HACKLER.find((hack) => hack.id === hackId)?.ad ?? hackId;
  yuva.replaceChildren(simge, ad);
  yuva.classList.add('dolu');
}

function hsYuvalariBosalt() {
  for (const yuva of $('hsYuvalar').children) {
    yuva.replaceChildren();
    yuva.classList.remove('dolu');
  }
}

function hsElDagit(kartlar, animasyonlu) {
  const elemanlar = kartlar.map((kart, sira) => {
    const eleman = kartElemaniOlustur(kart, { kartYuzu: kusanilanKartYuzu() });
    if (animasyonlu) {
      eleman.classList.add('dagit');
      eleman.style.setProperty('--gecikme', `${sira * 200}ms`);
    }
    return eleman;
  });
  $('hsEl').replaceChildren(...elemanlar);
}

function hsKatiOyna(sira) {
  const adim = HIJACK_HIKAYESI[sira];
  const cubuk = $('hsCubuk');
  if (sira === 0) hsYuvalariBosalt();
  // 1) El oynanır
  hsAdimiYak(0);
  $('hsKat').textContent = String(adim.kat);
  cubuk.classList.remove('gecti');
  $('hsDolum').style.width = '0';
  $('hsHedef').textContent = `0 / ${adim.hedef} PUAN`;
  $('hsPuan').textContent = '';
  hsKuleyiCiz(adim.kat, adim.kat - 1);
  hsElDagit(adim.kartlar, true);
  // 2) Puan çubuğu dolar
  setTimeout(() => {
    hsAdimiYak(1);
    $('hsPuan').textContent = adim.etiket;
    $('hsDolum').style.width = '100%';
    sayacArtir($('hsHedef'), 0, adim.puan, 800, (n) => `${n} / ${adim.hedef} PUAN`);
  }, 1000);
  // 3) Kat geçilir, işaretçi bir üst kata çıkar
  setTimeout(() => {
    hsAdimiYak(2);
    cubuk.classList.add('gecti');
    hsKuleyiCiz(adim.kat + 1, adim.kat);
  }, 2100);
  // 4) Yuvaya hack düşer
  setTimeout(() => {
    hsAdimiYak(3);
    hsYuvayaHackKoy(sira, adim.hack);
  }, 3100);
  setTimeout(() => hsKatiOyna((sira + 1) % HIJACK_HIKAYESI.length), 4800);
}

function hijackSahnesiniBaslat() {
  if (hareketAzMi()) {
    // Hareket yok: ilk katın geçildiği an sabit gösterilir, dört adım birden yanar
    const adim = HIJACK_HIKAYESI[0];
    hsElDagit(adim.kartlar, false);
    $('hsPuan').textContent = adim.etiket;
    $('hsDolum').style.width = '100%';
    $('hsCubuk').classList.add('gecti');
    $('hsHedef').textContent = `${adim.puan} / ${adim.hedef} PUAN`;
    hsKuleyiCiz(2, 1);
    hsYuvayaHackKoy(0, adim.hack);
    hsAdimiYak('hepsi');
    return;
  }
  hsKatiOyna(0);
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
  hijackSahnesiniBaslat();
});
