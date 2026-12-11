// magaza.js — magaza.html: kozmetik kataloğunu (data/magaza.json) createElement ile listeler,
// biletle satın alma ve kuşanmayı yönetir. Kurallar kurallar.js'teki satinAlmaSonucu'ndadır.
import { katalogYukle } from './api.js';
import { satinAlmaSonucu } from './kurallar.js';
import { biletAl, biletYaz, envanterAl, envantereEkle, kusanilanAl, kusan } from './depo.js';
import { kozmetikleriUygula } from './kozmetik.js';
import { kartElemaniOlustur } from './kart-cizim.js';
import { sonucEfektiOynat, sayacArtir, ustSayaciCanlandir, hareketAzMi } from './efektler.js';
import { bildirimGoster } from './ortak.js';
import { sesCal } from './ses.js';

const sayiBicimi = new Intl.NumberFormat('tr-TR');
const $ = (id) => document.getElementById(id);
const sekmeler = [...document.querySelectorAll('[role="tab"]')];
let katalog = [];

const ornekKartlar = [
  { kod: 'AS', deger: 'ACE', renk: 'SPADES', gorsel: 'https://deckofcardsapi.com/static/img/AS.png' },
  { kod: 'KH', deger: 'KING', renk: 'HEARTS', gorsel: 'https://deckofcardsapi.com/static/img/KH.png' },
];

function olustur(etiket, sinif, metin) {
  const eleman = document.createElement(etiket);
  if (sinif) eleman.className = sinif;
  if (metin !== undefined) eleman.textContent = metin;
  return eleman;
}

// ---------------------------------------------------------------------------
// Ürün önizlemeleri (kategoriye göre)
// ---------------------------------------------------------------------------

// Ürün kimliğini önizleme kabının sınıfına çevirir (kozmetik.js'teki adlandırmayla aynı)
function onizlemeSinifi(urun) {
  if (urun.kategori === 'kartYuzu') return 'kart-yuzu-' + urun.id.replace(/^yuz-/, '');
  if (urun.kategori === 'kartArkasi') return 'kart-arkasi-' + urun.id.replace(/^arka-/, '');
  return urun.id;
}

function onizlemeOlustur(urun) {
  const kap = olustur('div', `urun-onizleme ${onizlemeSinifi(urun)}`);
  kap.setAttribute('aria-hidden', 'true');

  if (urun.kategori === 'kartYuzu') {
    kap.classList.add('onizleme-kartlar');
    kap.append(...ornekKartlar.map((kart) => kartElemaniOlustur(kart, { kartYuzu: urun.id })));
  } else if (urun.kategori === 'kartArkasi') {
    // Kart kapalı gösterilir; üzerine gelince ya da odaklanınca döner
    kap.classList.add('onizleme-kartlar', 'onizleme-arka');
    const kart = kartElemaniOlustur(ornekKartlar[0], { kartYuzu: 'yuz-piksel' });
    kart.classList.add('kapali');
    kap.append(kart);
  } else if (urun.kategori === 'cuha' || urun.kategori === 'efekt' || urun.kategori === 'dagitim') {
    kap.classList.add('mini-masa');
    if (urun.kategori !== 'cuha') kap.classList.add('cuha-yesil');
    const el = olustur('div', 'el-kartlari');
    el.append(...ornekKartlar.map((kart) => kartElemaniOlustur(kart, { kartYuzu: 'yuz-piksel' })));
    kap.append(el);
  } else if (urun.kategori === 'salon') {
    kap.classList.add('mini-salon');
  }
  return kap;
}

// ---------------------------------------------------------------------------
// Ürün kartları
// ---------------------------------------------------------------------------

function urunKartiOlustur(urun, bilet, envanter, kusanilan) {
  const sahipMi = envanter.includes(urun.id);
  const kusanildiMi = kusanilan[urun.kategori] === urun.id;

  const kart = olustur('article', 'urun-karti');
  kart.dataset.id = urun.id;
  kart.classList.toggle('kusanili', kusanildiMi);
  kart.append(onizlemeOlustur(urun));

  const baslik = olustur('h3', 'urun-adi', urun.ad);
  const aciklama = olustur('p', 'urun-aciklama', urun.aciklama);
  const fiyat = olustur('p', 'urun-fiyat', urun.ucretsizMi ? 'Ücretsiz' : `${sayiBicimi.format(urun.fiyat)} bilet`);
  kart.append(baslik, aciklama, fiyat);

  const eylemler = olustur('div', 'urun-eylemleri');
  const dugme = olustur('button', 'dugme urun-dugmesi');
  dugme.type = 'button';
  dugme.dataset.id = urun.id;

  if (!sahipMi) {
    dugme.textContent = `Al (${sayiBicimi.format(urun.fiyat)} bilet)`;
    dugme.dataset.islem = 'al';
    dugme.classList.add('dugme-birincil');
    if (bilet < urun.fiyat) {
      dugme.disabled = true;
      const eksik = olustur('p', 'urun-eksik', `${sayiBicimi.format(urun.fiyat - bilet)} bilet eksik`);
      eksik.id = `eksik-${urun.id}`;
      dugme.setAttribute('aria-describedby', eksik.id);
      eylemler.append(dugme, eksik);
    } else {
      eylemler.append(dugme);
    }
  } else if (!kusanildiMi) {
    dugme.textContent = 'Kuşan';
    dugme.dataset.islem = 'kusan';
    eylemler.append(dugme);
  } else {
    dugme.textContent = 'Kuşanıldı ✓';
    dugme.disabled = true;
    dugme.setAttribute('aria-pressed', 'true');
    eylemler.append(dugme);
  }

  if (urun.kategori === 'efekt' || urun.kategori === 'dagitim') {
    const onizle = olustur('button', 'dugme dugme-kucuk', 'Önizle');
    onizle.type = 'button';
    onizle.dataset.islem = 'onizle';
    onizle.dataset.id = urun.id;
    eylemler.append(onizle);
  }
  kart.append(eylemler);
  return kart;
}

function panelleriCiz() {
  const bilet = biletAl();
  const envanter = envanterAl();
  const kusanilan = kusanilanAl();
  for (const sekme of sekmeler) {
    const kategori = sekme.dataset.kategori;
    const panel = $(`panel-${kategori}`);
    const urunler = katalog.filter((urun) => urun.kategori === kategori);
    panel.replaceChildren(...urunler.map((urun) => urunKartiOlustur(urun, bilet, envanter, kusanilan)));
  }
  $('magazaBilet').textContent = sayiBicimi.format(bilet);
}

// ---------------------------------------------------------------------------
// Satın alma, kuşanma ve önizleme
// ---------------------------------------------------------------------------

function duyur(metin) {
  $('magazaCanli').textContent = metin;
}

// Üst bardaki bilet ikonundan ürün kartına küçük biletler uçar
function biletleriUcur(hedefKart) {
  if (hareketAzMi()) return;
  const kaynak = document.getElementById('ustBilet')?.closest('.sayac');
  if (!kaynak) return;
  const bas = kaynak.getBoundingClientRect();
  const son = hedefKart.getBoundingClientRect();
  for (let i = 0; i < 6; i++) {
    const bilet = document.createElement('img');
    bilet.src = 'img/ikon-bilet.svg';
    bilet.alt = '';
    bilet.className = 'ucan-bilet';
    bilet.style.left = `${bas.left + bas.width / 2}px`;
    bilet.style.top = `${bas.top + bas.height / 2}px`;
    bilet.style.setProperty('--dx', `${son.left + son.width / 2 - (bas.left + bas.width / 2)}px`);
    bilet.style.setProperty('--dy', `${son.top + son.height / 3 - (bas.top + bas.height / 2)}px`);
    bilet.style.setProperty('--gecikme', `${i * 70}ms`);
    document.body.append(bilet);
    setTimeout(() => bilet.remove(), 1200);
  }
}

function acildiDamgasi(kartId) {
  const kart = document.querySelector(`.urun-karti[data-id="${kartId}"]`);
  if (!kart || hareketAzMi()) return;
  kart.classList.add('sallan');
  kart.append(olustur('span', 'acildi-damgasi', 'AÇILDI!'));
}

function satinAl(urun) {
  const eskiBilet = biletAl();
  const sonuc = satinAlmaSonucu(urun, eskiBilet, envanterAl());
  if (!sonuc.basarili) {
    sesCal('hata');
    bildirimGoster(sonuc.hata === 'yetersiz-bilet' ? 'Biletin yetmiyor.' : 'Bu ürün zaten sende.', 'hata');
    return;
  }
  biletYaz(sonuc.yeniBilet);
  envantereEkle(urun.id);
  sesCal('satinAl');

  const kartEski = document.querySelector(`.urun-karti[data-id="${urun.id}"]`);
  if (kartEski) biletleriUcur(kartEski);
  panelleriCiz();
  acildiDamgasi(urun.id);
  ustSayaciCanlandir('ustBilet', eskiBilet, sonuc.yeniBilet);
  sayacArtir($('magazaBilet'), eskiBilet, sonuc.yeniBilet, 700);
  duyur(`${urun.ad} açıldı. Kalan bilet: ${sayiBicimi.format(sonuc.yeniBilet)}.`);
  document.querySelector(`.urun-dugmesi[data-id="${urun.id}"]`)?.focus();
}

function kusanUrun(urun) {
  kusan(urun.kategori, urun.id);
  kozmetikleriUygula();
  sesCal('kusan');
  panelleriCiz();
  duyur(`${urun.ad} kuşanıldı.`);
  bildirimGoster(`${urun.ad} kuşanıldı`, 'basari');
  // Kuşanınca düğme pasif olur; odak kartın kendisine taşınır
  const kart = document.querySelector(`.urun-karti[data-id="${urun.id}"]`);
  if (kart) {
    kart.tabIndex = -1;
    kart.focus();
  }
}

// Dağıtım stili önizlemesi: iki kart bu stille yeniden masaya gelir
function dagitimOnizle(dugme) {
  const el = dugme.closest('.urun-karti').querySelector('.urun-onizleme .el-kartlari');
  el.replaceChildren(
    ...ornekKartlar.map((kart, sira) => {
      const eleman = kartElemaniOlustur(kart, { kartYuzu: 'yuz-piksel' });
      eleman.classList.add('dagit');
      eleman.style.setProperty('--gecikme', `${sira * 150}ms`);
      return eleman;
    }),
  );
}

function efektOnizle(urun, dugme) {
  if (urun.kategori === 'dagitim') {
    dagitimOnizle(dugme);
    return;
  }
  const sahne = dugme.closest('.urun-karti').querySelector('.urun-onizleme');
  sonucEfektiOynat(sahne, { sonuc: 'kazanc', blackjackMi: false, net: 100, bilet: 2, efekt: urun.id, yaziGoster: false });
}

// Tek dinleyiciyle tüm ürün düğmeleri (olay yetkilendirme)
document.querySelector('.magaza').addEventListener('click', (olay) => {
  const dugme = olay.target.closest('button[data-islem]');
  if (!dugme) return;
  const urun = katalog.find((u) => u.id === dugme.dataset.id);
  if (!urun) return;
  if (dugme.dataset.islem === 'al') satinAl(urun);
  else if (dugme.dataset.islem === 'kusan') kusanUrun(urun);
  else if (dugme.dataset.islem === 'onizle') efektOnizle(urun, dugme);
});

// ---------------------------------------------------------------------------
// Sekmeler: tıklama ve ok tuşları (←/→, Home/End)
// ---------------------------------------------------------------------------

function sekmeSec(secilen, odaklan = true) {
  for (const sekme of sekmeler) {
    const seciliMi = sekme === secilen;
    sekme.setAttribute('aria-selected', String(seciliMi));
    sekme.tabIndex = seciliMi ? 0 : -1;
    $(sekme.getAttribute('aria-controls')).hidden = !seciliMi;
  }
  if (odaklan) secilen.focus();
}

for (const sekme of sekmeler) {
  sekme.addEventListener('click', () => sekmeSec(sekme));
  sekme.addEventListener('keydown', (olay) => {
    const sira = sekmeler.indexOf(sekme);
    const hedefler = {
      ArrowRight: sekmeler[(sira + 1) % sekmeler.length],
      ArrowLeft: sekmeler[(sira - 1 + sekmeler.length) % sekmeler.length],
      Home: sekmeler[0],
      End: sekmeler[sekmeler.length - 1],
    };
    if (hedefler[olay.key]) {
      olay.preventDefault();
      sekmeSec(hedefler[olay.key]);
    }
  });
}

// ---------------------------------------------------------------------------
// Açılış
// ---------------------------------------------------------------------------

async function magazayiYukle() {
  $('magazaHata').hidden = true;
  $('magazaDurum').hidden = false;
  $('magazaDurum').textContent = 'Mağaza yükleniyor…';
  try {
    katalog = await katalogYukle();
    panelleriCiz();
    $('magazaDurum').hidden = true;
  } catch {
    $('magazaDurum').hidden = true;
    $('magazaHata').hidden = false;
  }
}

$('magazaTekrarDugmesi').addEventListener('click', magazayiYukle);
magazayiYukle();
