// hijack.js — hijack.html: HiJack roguelike koşusunun arayüzü.
// Koşunun kuralları ve akışı hijack-kosu.js'te (senkron); bu dosya ekranları, kartların
// sırayla dağıtılmasını, puan dökümünü, kara marketi ve klavyeyi yönetir.
import { yerelDesteYukle } from './api.js';
import { karistir, cokluDesteOlustur, elDegeri } from './kurallar.js';
import { HACKLER, YUVA_SAYISI, KAT_SAYISI, oyuncuToplami, baslangicSecenekleri } from './hijack-kurallar.js';
import { kosuOlustur, yarimKalanKosuyuKapat } from './hijack-kosu.js';
import { kartElemaniOlustur, kartiAc, kartAdi, gorseliOnYukle } from './kart-cizim.js';
import { biletAl, hijackEnIyiAl, hijackSeceneklerAl, hijackSeceneklerYaz } from './depo.js';
import { kusanilanKartYuzu, kusanilanEfekt } from './kozmetik.js';
import { sonucEfektiOynat, ustSayaciCanlandir, hareketAzMi, sayacArtir } from './efektler.js';
import { sesCal } from './ses.js';
import { muzikCal, muzikDugmesiniKur } from './muzik.js';
import { adYoksaSor } from './ad-sor.js';

const DESTE_SAYISI = 6;
const KART_ARALIGI_MS = 150; // kartlar sırayla bu arayla masaya gelir
const $ = (id) => document.getElementById(id);
const hackAdi = (id) => HACKLER.find((hack) => hack.id === id)?.ad ?? id;
const hackAciklamasi = (id) => HACKLER.find((hack) => hack.id === id)?.aciklama ?? '';

const ogeler = {
  baslangic: $('hjBaslangic'),
  masaEkrani: $('hjMasaEkrani'),
  marketEkrani: $('hjMarketEkrani'),
  sonucEkrani: $('hjSonucEkrani'),
  enIyi: $('hjEnIyi'),
  yukleniyor: $('hjYukleniyor'),
  baslangicSecimi: $('hjBaslangicSecimi'),
  kat: $('hjKat'),
  hedef: $('hjHedef'),
  puan: $('hjPuan'),
  el: $('hjEl'),
  elSayisi: $('hjElSayisi'),
  kredi: $('hjKredi'),
  patron: $('hjPatron'),
  yuvalar: $('hjYuvalar'),
  onsezi: $('hjOnsezi'),
  onseziKarti: $('hjOnseziKarti'),
  masaAlani: document.querySelector('#hjMasaEkrani .masa-alani'),
  masa: document.querySelector('#hjMasaEkrani .masa'),
  krupiyeEli: $('hjKrupiyeEli'),
  oyuncuEli: $('hjOyuncuEli'),
  krupiyeToplam: $('hjKrupiyeToplam'),
  oyuncuToplam: $('hjOyuncuToplam'),
  sonucBandi: $('hjSonucBandi'),
  dokum: $('hjDokum'),
  kartCek: $('hjKartCek'),
  dur: $('hjDur'),
  katla: $('hjKatla'),
  dagit: $('hjDagit'),
  marketKredi: $('hjMarketKredi'),
  marketYuva: $('hjMarketYuva'),
  marketYuvalari: $('hjMarketYuvalari'),
  yuvaDolu: $('hjYuvaDolu'),
  marketMesaj: $('hjMarketMesaj'),
  marketUrunleri: $('hjMarketUrunleri'),
  devam: $('hjDevam'),
  sonucKutusu: $('hjSonucKutusu'),
  rekor: $('hjRekor'),
  katOzeti: $('hjKatOzeti'),
  sonucHackleri: $('hjSonucHackleri'),
  sonucBaslik: $('hjSonucBaslik'),
  sonucOzet: $('hjSonucOzet'),
  sonucOdul: $('hjSonucOdul'),
  yeniKosu: $('hjYeniKosu'),
};

let desteTabani = null; // data/deste.json'daki 52 kart
let kosu = null;
let kilitli = false; // kartlar masaya gelirken ve efekt oynarken hamle alınmaz
let siradakiGecikme = 0; // bu hamlede masaya gelecek sonraki kartın gecikmesi (ms)
let kapaliKartElemani = null;
let gosterilenOyuncu = []; // ekranda görünen kartlar (toplamlar bunlardan hesaplanır)
let gosterilenKrupiye = [];
let krupiyeKapaliGorunuyor = false;
let marketYuvalari = []; // marketteki 4 yuva: { id, kaldirildiMi } ya da null (boş)
let bekleyenOlaylar = {}; // bu hamlede motorun yaydığı elSonu / katSonu / kosuSonu

// ---------------------------------------------------------------------------
// Ekran yardımcıları
// ---------------------------------------------------------------------------

function olustur(etiket, sinif, metin) {
  const eleman = document.createElement(etiket);
  if (sinif) eleman.className = sinif;
  if (metin !== undefined) eleman.textContent = metin;
  return eleman;
}

function ekraniGoster(ekran) {
  for (const bolum of [ogeler.baslangic, ogeler.masaEkrani, ogeler.marketEkrani, ogeler.sonucEkrani]) {
    bolum.hidden = bolum !== ekran;
  }
}

function sonucYaz(metin, { yanipSon = false, tur = '' } = {}) {
  ogeler.sonucBandi.textContent = metin;
  ogeler.sonucBandi.classList.toggle('yanip', yanipSon);
  ogeler.sonucBandi.dataset.tur = tur;
}

function enIyiyiYaz() {
  const enIyi = hijackEnIyiAl();
  ogeler.enIyi.textContent = enIyi
    ? `En iyi koşun: ${enIyi.kat}/${KAT_SAYISI} kat · ${enIyi.puan} puan`
    : 'Henüz koşu yok.';
}

/** HUD'u yazar; Önsezi kartı yeni geliyorsa açılmasına kalan süreyi döndürür. */
function hudGuncelle() {
  ogeler.kat.textContent = String(kosu.kat);
  ogeler.hedef.textContent = String(kosu.hedef);
  ogeler.puan.textContent = String(kosu.puan);
  ogeler.el.textContent = String(kosu.elNo);
  ogeler.elSayisi.textContent = String(kosu.elSayisi);
  ogeler.kredi.textContent = String(kosu.kredi);
  ogeler.puan.closest('p').classList.toggle('hedef-tamam', kosu.puan >= kosu.hedef);

  // Hack yuvaları: dolu yuvada hack'in adı, üzerine gelince ya da ekran okuyucuda açıklaması
  const yuvalar = [];
  for (let i = 0; i < YUVA_SAYISI; i++) {
    const id = kosu.hackler[i];
    const yuva = olustur('li', id ? 'hack-yuvasi dolu' : 'hack-yuvasi', id ? hackAdi(id) : 'boş yuva');
    if (id) yuva.prepend(hackSimgesi(id));
    if (id) {
      yuva.title = hackAciklamasi(id);
      yuva.setAttribute('aria-label', `${hackAdi(id)}: ${hackAciklamasi(id)}`);
    }
    yuvalar.push(yuva);
  }
  ogeler.yuvalar.replaceChildren(...yuvalar);

  const { patron } = kosu.kurallar;
  ogeler.patron.hidden = !patron;
  if (patron) ogeler.patron.textContent = `PATRON · ${patron.ad}: ${patron.aciklama}`;

  return onseziyiGuncelle();
}

// Kartın masaya oturma süresi (kuşanılan dağıtım stiline göre; hareket azaltılmışsa 0)
function kartSuresi(eleman) {
  if (hareketAzMi()) return 0;
  return (parseFloat(getComputedStyle(eleman).animationDuration) || 0) * 1000;
}

// Kapalı gelen kart yerine oturunca döner
function otururkenAc(eleman, kart, gecikme, sonra = () => {}) {
  setTimeout(() => {
    if (!eleman.isConnected) return;
    kartiAc(eleman, kart);
    sesCal('cevir');
    sonra();
  }, gecikme + kartSuresi(eleman) + (hareketAzMi() ? 0 : 120));
}

// Önsezi: yalnızca el oynanırken görünür. Dağıtınca masanın sağına kapalı gelir ve döner; kart çekilince
// yenisi kapalı gelip döner, el bitince kalkar. Açıldıktan sonra ara ara kapanıp açılır (bkz. .onsezi-karti).
let gosterilenOnsezi = null;

function onseziyiGuncelle() {
  const sonraki = kosu.durum === 'OYUNCU' ? kosu.sonrakiKart : null;
  ogeler.onsezi.hidden = !sonraki;
  ogeler.onsezi.closest('.masa').classList.toggle('onsezi-var', Boolean(sonraki));
  if (!sonraki) {
    gosterilenOnsezi = null;
    ogeler.onseziKarti.replaceChildren();
    return 0;
  }
  if (sonraki === gosterilenOnsezi) return 0; // aynı kart: yeniden çevrilmez
  gosterilenOnsezi = sonraki;
  const eleman = kartElemaniOlustur(sonraki, { kapaliMi: true, kartYuzu: kusanilanKartYuzu() });
  eleman.classList.add('dagit');
  eleman.setAttribute('aria-label', 'Önsezi: sıradaki kart');
  ogeler.onseziKarti.replaceChildren(eleman);
  otururkenAc(eleman, sonraki, 0, () => {
    eleman.classList.add('onsezi-acik');
    eleman.setAttribute('aria-label', `Önsezi: sıradaki kart ${kartAdi(sonraki)}`);
  });
  return hareketAzMi() ? 0 : kartSuresi(eleman) + 470; // dönüşü de bekle
}

function butonlariGuncelle() {
  const oyuncuSirasi = !kilitli && kosu?.durum === 'OYUNCU';
  ogeler.kartCek.disabled = !oyuncuSirasi;
  ogeler.dur.disabled = !oyuncuSirasi;
  ogeler.katla.disabled = !oyuncuSirasi || !kosu.ikiyeKatlanabilirMi;
  ogeler.dagit.disabled = kilitli || kosu?.durum !== 'HAZIR';
  ogeler.dagit.classList.toggle('cagiriyor', !ogeler.dagit.disabled);
}

function toplamlariGuncelle() {
  if (!kosu) return;
  const kurallar = kosu.kurallar;
  ogeler.oyuncuToplam.textContent = String(oyuncuToplami(gosterilenOyuncu, kurallar));
  const gorunen = krupiyeKapaliGorunuyor ? gosterilenKrupiye.slice(0, 1) : gosterilenKrupiye;
  ogeler.krupiyeToplam.textContent = String(elDegeri(gorunen, { asDegeri: kurallar.asDegeri }).toplam);
}

// El sonucu görüldükten sonra kartlar masadan kalkar (puan dökümü yan sütunda kalır)
const MASA_TEMIZLEME_MS = 2900;
let temizlemeZamanlayici = null;

function kartlariKaldir() {
  clearTimeout(temizlemeZamanlayici);
  ogeler.masa.classList.remove('temizleniyor');
  ogeler.krupiyeEli.replaceChildren();
  ogeler.oyuncuEli.replaceChildren();
  kapaliKartElemani = null;
  gosterilenOyuncu = [];
  gosterilenKrupiye = [];
  krupiyeKapaliGorunuyor = false;
  toplamlariGuncelle();
}

function kartlariSonraKaldir() {
  clearTimeout(temizlemeZamanlayici);
  temizlemeZamanlayici = setTimeout(() => {
    ogeler.masa.classList.add('temizleniyor');
    temizlemeZamanlayici = setTimeout(kartlariKaldir, hareketAzMi() ? 0 : 420);
  }, MASA_TEMIZLEME_MS);
}

function masayiTemizle() {
  clearTimeout(temizlemeZamanlayici);
  ogeler.masa.classList.remove('temizleniyor');
  ogeler.krupiyeEli.replaceChildren();
  ogeler.oyuncuEli.replaceChildren();
  ogeler.dokum.replaceChildren();
  ogeler.masaAlani.querySelector('.efekt-katmani')?.remove();
  ogeler.masaAlani.classList.remove('efekt-kayip', 'efekt-sars', 'efekt-neon');
  kapaliKartElemani = null;
  gosterilenOyuncu = [];
  gosterilenKrupiye = [];
  krupiyeKapaliGorunuyor = false;
  toplamlariGuncelle();
}

function dokumuYaz(sonEl) {
  const satirlar = sonEl.dokum.map(({ ad, deger }) => {
    const metin = typeof deger === 'number' && deger > 0 ? `${ad}: +${deger}` : `${ad}: ${deger}`;
    return olustur('li', '', metin);
  });
  satirlar.push(olustur('li', 'dokum-toplam', `= ${sonEl.puan} puan`));
  ogeler.dokum.replaceChildren(...satirlar);
}

// Bir sonraki görsel adım için gecikme; hareket azaltılmışsa bekleme yok
function sonrakiAdim() {
  const gecikme = siradakiGecikme;
  if (!hareketAzMi()) siradakiGecikme += KART_ARALIGI_MS;
  return gecikme;
}

// ---------------------------------------------------------------------------
// Koşu motorunun olayları (senkron gelir; ekrana sırayla, gecikmeyle yansıtılır)
// ---------------------------------------------------------------------------

function olayiIsle(olay) {
  if (olay.tur === 'kart') {
    gorseliOnYukle(olay.kart);
    // Sızıntı hack'i varsa kapalı kart da kapalı gelir, masaya oturunca döner (oyuncu sızdığını görür)
    const sizdiriliyor = olay.kapaliMi && kosu.kapaliKartGorunurMu;
    const eleman = kartElemaniOlustur(olay.kart, { kapaliMi: olay.kapaliMi, kartYuzu: kusanilanKartYuzu() });
    eleman.classList.add('dagit');
    const gecikme = sonrakiAdim();
    eleman.style.setProperty('--gecikme', `${gecikme}ms`);
    if (olay.kapaliMi && !sizdiriliyor) kapaliKartElemani = eleman;
    (olay.kime === 'oyuncu' ? ogeler.oyuncuEli : ogeler.krupiyeEli).append(eleman);
    setTimeout(() => {
      (olay.kime === 'oyuncu' ? gosterilenOyuncu : gosterilenKrupiye).push(olay.kart);
      if (olay.kapaliMi) krupiyeKapaliGorunuyor = true;
      sesCal('kart');
      toplamlariGuncelle();
    }, gecikme);
    if (sizdiriliyor) {
      eleman.classList.add('sizdirilmis');
      otururkenAc(eleman, olay.kart, gecikme, () => {
        krupiyeKapaliGorunuyor = false;
        toplamlariGuncelle();
      });
      // Oyuncunun sırası kart dönünce gelir
      if (!hareketAzMi()) siradakiGecikme = Math.max(siradakiGecikme, gecikme + kartSuresi(eleman) + 500);
    }
  } else if (olay.tur === 'krupiyeAcildi') {
    const eleman = kapaliKartElemani;
    if (!eleman) return;
    kapaliKartElemani = null;
    setTimeout(() => {
      kartiAc(eleman, olay.kart);
      krupiyeKapaliGorunuyor = false;
      sesCal('cevir');
      toplamlariGuncelle();
    }, sonrakiAdim());
  } else if (['elSonu', 'katSonu', 'kosuSonu'].includes(olay.tur)) {
    bekleyenOlaylar[olay.tur] = olay;
  }
}

// Kullanıcının bir hamlesini motora iletir; kartlar masaya geldikten sonra sonucu gösterir
function hamleYap(islem) {
  if (kilitli || !kosu) return;
  kilitli = true;
  siradakiGecikme = 0;
  bekleyenOlaylar = {};
  butonlariGuncelle();
  islem();
  const bekleme = hareketAzMi() ? 0 : siradakiGecikme + 250;
  setTimeout(hamleSonrasi, bekleme);
}

async function hamleSonrasi() {
  const { elSonu, katSonu, kosuSonu } = bekleyenOlaylar;
  const onseziBekle = hudGuncelle();

  if (!elSonu) {
    // Önsezi kartı açılmadan hamle yapılmaz: oyuncu sıradaki kartı görerek karar verir
    if (onseziBekle) await new Promise((coz) => setTimeout(coz, onseziBekle));
    kilitli = false;
    sonucYaz('Kart çek (A), dur (S) ya da ikiye katla (D)');
    butonlariGuncelle();
    return;
  }

  dokumuYaz(elSonu);
  const metinler = { kazanc: 'KAZANDIN', kayip: 'KAYBETTİN', berabere: 'BERABERE' };
  const baslik = elSonu.blackjackMi ? 'BLACKJACK' : metinler[elSonu.sonuc];
  const kurtarma = elSonu.ikinciSans ? ' · İkinci Şans!' : '';
  sonucYaz(`${baslik} · +${elSonu.puan} puan${kurtarma}`, { tur: elSonu.sonuc });
  const sesler = { kazanc: 'kazan', kayip: 'kaybet', berabere: 'berabere' };
  const battiMi = elSonu.sonuc === 'kayip' && elSonu.oyuncuToplam > 21;
  sesCal(elSonu.blackjackMi ? 'blackjack' : battiMi ? 'bat' : sesler[elSonu.sonuc]);
  // Kat geçildiyse (ve koşu bitmediyse) el sesinin ardından kat fanfarı
  if (katSonu?.gecildi && !kosuSonu) setTimeout(() => sesCal('katGecildi'), 500);

  if (!katSonu) {
    // Katın eli sürüyor: kısa el efekti, hamleler hemen açılır
    sonucEfektiOynat(ogeler.masaAlani, {
      sonuc: elSonu.sonuc, blackjackMi: elSonu.blackjackMi, net: elSonu.puan,
      efekt: kusanilanEfekt(), sayacMetni: (n) => `+${n} PUAN`,
    });
    kilitli = false;
    butonlariGuncelle();
    ogeler.dagit.focus({ preventScroll: true });
    kartlariSonraKaldir();
    return;
  }

  // Kat bitti: büyük afiş, ardından market ya da koşu sonu
  await sonucEfektiOynat(ogeler.masaAlani, {
    sonuc: katSonu.gecildi ? 'kazanc' : 'kayip',
    blackjackMi: katSonu.gecildi && kosu.durum === 'KAZANDI',
    net: katSonu.puan,
    efekt: kusanilanEfekt(),
    afis: katSonu.gecildi ? `KAT ${katSonu.kat} GEÇİLDİ!` : 'KOŞU BİTTİ',
    sayacMetni: (n) => `${n} / ${katSonu.hedef} PUAN`,
  });
  if (hareketAzMi()) await new Promise((coz) => setTimeout(coz, 1200));
  kilitli = false;
  if (kosuSonu) kosuSonunuGoster(kosuSonu);
  else marketiGoster();
}

// ---------------------------------------------------------------------------
// Kara market
// ---------------------------------------------------------------------------

function marketiGoster() {
  marketYuvalari = Array.from({ length: YUVA_SAYISI }, (_, i) => (kosu.hackler[i] ? { id: kosu.hackler[i], kaldirildiMi: false } : null));
  ekraniGoster(ogeler.marketEkrani);
  marketiCiz();
  ogeler.marketEkrani.querySelector('h2').focus();
  sesCal('basla');
}

/** Her hack'in kendi piksel simgesi (img/hack-<id>.svg). */
function hackSimgesi(id) {
  const simge = document.createElement('img');
  simge.className = 'hack-simgesi';
  simge.src = `img/hack-${id}.svg`;
  simge.alt = '';
  simge.width = 16;
  simge.height = 16;
  return simge;
}

/** Market ve başlangıç seçimi için hack kartı (createElement; metinler textContent ile). */
function hackKartiOlustur(hack, dugmeMetni, altMetin) {
  const kart = olustur('article', 'urun-karti hack-karti');
  kart.dataset.id = hack.id;
  const dugme = olustur('button', 'dugme dugme-birincil', dugmeMetni);
  dugme.type = 'button';
  dugme.dataset.id = hack.id;
  dugme.setAttribute('aria-label', `${hack.ad}: ${dugmeMetni.replace('▶ ', '')}`);
  kart.append(
    hackSimgesi(hack.id),
    olustur('h3', 'urun-adi', hack.ad),
    olustur('p', 'urun-aciklama', hack.aciklama),
    olustur('p', 'urun-fiyat', altMetin),
    dugme,
  );
  return kart;
}

// Marketin üstündeki dört yuva: hack'in ne yaptığı yazar; kaldırılan hack yerinde soluk durur, geri alınabilir
function marketYuvasiOlustur(yuva) {
  if (!yuva) return olustur('li', 'market-yuvasi bos', 'boş yuva');
  const { id, kaldirildiMi } = yuva;
  const kutu = olustur('li', kaldirildiMi ? 'market-yuvasi kaldirildi' : 'market-yuvasi');
  const dugme = olustur('button', 'dugme dugme-kucuk', kaldirildiMi ? '↺ Geri al' : '✕ Kaldır');
  dugme.type = 'button';
  dugme.dataset.id = id;
  dugme.dataset.islem = kaldirildiMi ? 'geriAl' : 'kaldir';
  dugme.setAttribute('aria-label', `${hackAdi(id)}: ${kaldirildiMi ? 'Geri al' : 'Kaldır'}`);
  kutu.append(hackSimgesi(id), olustur('h4', 'urun-adi', hackAdi(id)), olustur('p', 'urun-aciklama', hackAciklamasi(id)), dugme);
  return kutu;
}

function marketiCiz() {
  const yuvaDolu = kosu.hackler.length >= YUVA_SAYISI;
  ogeler.marketKredi.textContent = String(kosu.kredi);
  ogeler.marketYuva.textContent = String(kosu.hackler.length);
  ogeler.yuvaDolu.hidden = !yuvaDolu || kosu.market.length === 0;
  ogeler.marketYuvalari.replaceChildren(...marketYuvalari.map(marketYuvasiOlustur));

  const kartlar = kosu.market.map((hack) => {
    const kart = hackKartiOlustur(hack, `Al (${hack.fiyat} kredi)`, `${hack.fiyat} kredi`);
    kart.querySelector('button').disabled = yuvaDolu || kosu.kredi < hack.fiyat;
    return kart;
  });
  if (kartlar.length === 0) kartlar.push(olustur('p', 'hack-bos', 'Satıştakilerin hepsini aldın.'));
  ogeler.marketUrunleri.replaceChildren(...kartlar);
}

// Yuvadaki hack'i kaldırır ya da geri alır
ogeler.marketYuvalari.addEventListener('click', (olay) => {
  const dugme = olay.target.closest('button[data-id]');
  if (!dugme || !kosu) return;
  const { id, islem } = dugme.dataset;
  const oldu = islem === 'kaldir' ? kosu.marketKaldir(id) : kosu.marketGeriAl(id);
  if (!oldu) return;
  marketYuvalari.find((yuva) => yuva?.id === id).kaldirildiMi = islem === 'kaldir';
  sesCal('menuSec');
  ogeler.marketMesaj.textContent = `${hackAdi(id)} ${islem === 'kaldir' ? 'kaldırıldı' : 'geri alındı'}.`;
  marketiCiz();
  ogeler.marketYuvalari.querySelector(`button[data-id="${id}"]`).focus();
});

ogeler.marketUrunleri.addEventListener('click', (olay) => {
  const dugme = olay.target.closest('button[data-id]');
  if (!dugme || !kosu) return;
  const { basarili, hata } = kosu.marketAl(dugme.dataset.id);
  if (basarili) {
    sesCal('hackAl');
    // Yeni hack önce boş yuvaya, yoksa kaldırılan hack'in yerine oturur
    const bos = marketYuvalari.indexOf(null);
    const yer = bos >= 0 ? bos : marketYuvalari.findIndex((yuva) => yuva.kaldirildiMi);
    marketYuvalari[yer] = { id: dugme.dataset.id, kaldirildiMi: false };
    ogeler.marketMesaj.textContent = `${hackAdi(dugme.dataset.id)} alındı.`;
    marketiCiz();
    ogeler.devam.focus();
  } else {
    sesCal('hata');
    const hatalar = { 'yetersiz-kredi': 'Kredin yetmiyor.', 'yuva-dolu': 'Yuvalar dolu: önce birini kaldır.' };
    ogeler.marketMesaj.textContent = hatalar[hata] ?? 'Bu hack alınamadı.';
  }
});

ogeler.devam.addEventListener('click', () => {
  if (!kosu || kosu.durum !== 'MARKET') return;
  kosu.marketDevam();
  ogeler.marketMesaj.textContent = '';
  kataBasla();
});

// ---------------------------------------------------------------------------
// Koşunun başı, katlar ve sonu
// ---------------------------------------------------------------------------

function kataBasla() {
  ekraniGoster(ogeler.masaEkrani);
  // HUD görünsün diye masa ekranı üstten gösterilir; odak kaydırmadan Dağıt'a verilir
  ogeler.masaEkrani.scrollIntoView({ block: 'start', behavior: hareketAzMi() ? 'auto' : 'smooth' });
  masayiTemizle();
  hudGuncelle();
  const { patron } = kosu.kurallar;
  if (patron) {
    sonucYaz(`PATRON KATI: ${patron.ad.toLocaleUpperCase('tr')} · Dağıt (Space)`, { yanipSon: true, tur: 'kayip' });
    sesCal('patron');
  } else {
    sonucYaz(`KAT ${kosu.kat} · hedef ${kosu.hedef} puan · Dağıt (Space)`, { yanipSon: true });
  }
  butonlariGuncelle();
  ogeler.dagit.focus({ preventScroll: true });
}

// Başlangıç ekranı: rastgele üç hack sunulur; biri seçilince koşu o hack'le başlar
function baslangicEkraniniGoster() {
  ekraniGoster(ogeler.baslangic);
  enIyiyiYaz();
  // Kayıtlı üçlü varsa o gösterilir: sayfayı yenileyerek daha iyi hack çekilemez
  const secenekler = baslangicSecenekleri(hijackSeceneklerAl());
  hijackSeceneklerYaz(secenekler.map((hack) => hack.id));
  const kartlar = secenekler.map((hack) => hackKartiOlustur(hack, '▶ Bununla başla', 'ücretsiz'));
  kartlar.forEach((kart) => { kart.querySelector('button').disabled = !desteTabani; });
  ogeler.baslangicSecimi.replaceChildren(...kartlar);
}

function kosuyaBasla(baslangicHackId) {
  if (!desteTabani) return;
  kosu = kosuOlustur({
    desteOlustur: () => karistir(cokluDesteOlustur(desteTabani, DESTE_SAYISI)),
    baslangicHackleri: [baslangicHackId],
  });
  kosu.dinle(olayiIsle);
  kilitli = false;
  sesCal('jetonAt');
  kataBasla();
}

// Başlık harf harf düşer; erişilebilir adı düz metin olarak kalır
function basligiYaz(metin) {
  ogeler.sonucBaslik.setAttribute('aria-label', metin);
  if (hareketAzMi()) {
    ogeler.sonucBaslik.textContent = metin;
    return;
  }
  const harfler = [...metin].map((harf, sira) => {
    const harfEl = olustur('span', harf === ' ' ? 'go-harf go-bosluk' : 'go-harf', harf);
    harfEl.setAttribute('aria-hidden', 'true');
    harfEl.style.setProperty('--sira', String(sira));
    return harfEl;
  });
  ogeler.sonucBaslik.replaceChildren(...harfler);
}

// Kat kat özet: her kat için puan/hedef çubuğu; geçilen yeşil, kalınan kırmızı, patron işaretli
function katOzetiniCiz(katlar) {
  const satirlar = katlar.map((kayit, sira) => {
    const satir = olustur('li', kayit.gecildi ? 'gecilen' : 'kalinan');
    satir.style.setProperty('--sira', String(sira));
    const etiket = olustur('span', '', `KAT ${kayit.kat}${kayit.gecildi ? ' ✓' : ' ✕'}`);
    if (kayit.patron) etiket.append(olustur('span', 'patron-etiketi', ' PATRON'));
    const cubuk = olustur('span', 'kat-cubugu');
    const dolu = olustur('span');
    dolu.style.width = `${Math.min(100, Math.round((kayit.puan / kayit.hedef) * 100))}%`;
    cubuk.append(dolu);
    satir.append(etiket, cubuk, olustur('span', 'kat-sayisi', `${kayit.puan} / ${kayit.hedef}`));
    satir.setAttribute('aria-label', `Kat ${kayit.kat}${kayit.patron ? ' (patron)' : ''}: ${kayit.puan} puan, hedef ${kayit.hedef}, ${kayit.gecildi ? 'geçildi' : 'kalındı'}`);
    return satir;
  });
  ogeler.katOzeti.replaceChildren(...satirlar);
}

function sonucHackleriniCiz(hackIdleri) {
  const satirlar = hackIdleri.map((id) => {
    const satir = olustur('li');
    satir.append(hackSimgesi(id), olustur('span', '', hackAdi(id)));
    return satir;
  });
  if (satirlar.length === 0) satirlar.push(olustur('li', '', 'Hack yok'));
  ogeler.sonucHackleri.replaceChildren(...satirlar);
}

function kosuSonunuGoster(sonuc) {
  ekraniGoster(ogeler.sonucEkrani);
  ogeler.sonucEkrani.scrollIntoView({ block: 'start', behavior: hareketAzMi() ? 'auto' : 'smooth' });
  ogeler.sonucKutusu.classList.toggle('kazandi', sonuc.kazandiMi);
  basligiYaz(sonuc.kazandiMi ? 'HIJACK TAMAM!' : 'KOŞU BİTTİ');
  ogeler.rekor.hidden = !sonuc.yeniRekor;
  ogeler.sonucOzet.textContent = sonuc.kazandiMi
    ? `Altı katın hepsini geçtin. Toplam ${sonuc.toplamPuan} puan.`
    : `${kosu.kat}. katta kaldın. Geçilen kat: ${sonuc.gecilenKat}/${KAT_SAYISI} · toplam ${sonuc.toplamPuan} puan.`;
  katOzetiniCiz(sonuc.katlar);
  sonucHackleriniCiz(sonuc.hackler);

  // Bilet ödülü sayarak artar; kazanınca arkada kuşanılan kazanma efekti oynar
  ogeler.sonucOdul.classList.toggle('odul-yok', sonuc.odul === 0);
  if (sonuc.odul > 0) {
    ogeler.sonucOdul.textContent = '+0 BİLET';
    sayacArtir(ogeler.sonucOdul, 0, sonuc.odul, 1200, (n) => `+${n} BİLET`);
  } else {
    ogeler.sonucOdul.textContent = 'Bu koşuda bilet yok.';
  }
  if (sonuc.kazandiMi) {
    sonucEfektiOynat(ogeler.sonucKutusu, { sonuc: 'kazanc', blackjackMi: true, efekt: kusanilanEfekt(), yaziGoster: false });
  }
  const yeniBilet = biletAl();
  ustSayaciCanlandir('ustBilet', yeniBilet - sonuc.odul, yeniBilet);
  sesCal(sonuc.kazandiMi ? 'kosuTamam' : 'kosuBitti');
  enIyiyiYaz();
  ogeler.yeniKosu.focus({ preventScroll: true });
}

// ---------------------------------------------------------------------------
// Kullanıcı olayları
// ---------------------------------------------------------------------------

ogeler.baslangicSecimi.addEventListener('click', (olay) => {
  const dugme = olay.target.closest('button[data-id]');
  if (dugme && !dugme.disabled) kosuyaBasla(dugme.dataset.id);
});
ogeler.yeniKosu.addEventListener('click', () => {
  baslangicEkraniniGoster();
  ogeler.baslangicSecimi.querySelector('button')?.focus();
});
ogeler.dagit.addEventListener('click', () => {
  if (ogeler.dagit.disabled) return;
  masayiTemizle();
  hamleYap(() => kosu.elDagit());
});
ogeler.kartCek.addEventListener('click', () => hamleYap(() => kosu.kartAl()));
ogeler.dur.addEventListener('click', () => hamleYap(() => kosu.dur()));
ogeler.katla.addEventListener('click', () => {
  if (!ogeler.katla.disabled) sesCal('ikiyeKatla');
  hamleYap(() => kosu.ikiyeKatla());
});

// Klavye: A = kart çek, S = dur, D = ikiye katla, Space (ya da Enter) = dağıt (ana oyundaki gibi)
document.addEventListener('keydown', (olay) => {
  if (olay.repeat || olay.ctrlKey || olay.metaKey || olay.altKey) return;
  if (document.querySelector('dialog[open]')) return; // ad penceresi açıkken oyun tuşları çalışmaz
  if (ogeler.masaEkrani.hidden) return;
  const hedef = olay.target;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(hedef.tagName)) return;
  const tus = olay.key.toLocaleLowerCase('tr');
  const harfDugmeleri = { a: ogeler.kartCek, s: ogeler.dur, d: ogeler.katla };
  if (harfDugmeleri[tus]) {
    olay.preventDefault();
    if (!harfDugmeleri[tus].disabled) harfDugmeleri[tus].click();
    return;
  }
  if ((olay.key === ' ' || olay.key === 'Enter') && hedef.tagName !== 'BUTTON' && hedef.tagName !== 'A') {
    olay.preventDefault(); // Space sayfayı kaydırmasın
    ogeler.dagit.click();
  }
});

// ---------------------------------------------------------------------------
// Açılış
// ---------------------------------------------------------------------------

async function baslat() {
  // Sayfa koşu ortasında kapanmışsa o koşu bitmiş sayılır (bilet yok), oyuncuya söylenir
  const yarim = yarimKalanKosuyuKapat();
  if (yarim) {
    const uyari = $('hjYarimUyari');
    uyari.textContent = `Yarıda bırakılan koşun bitmiş sayıldı: ${yarim.gecilenKat}/${KAT_SAYISI} kat · bilet yok. Seçenekler aynı kaldı.`;
    uyari.hidden = false;
  }
  muzikDugmesiniKur($('muzikDugmesi'), 'hijack');
  muzikCal('hijack');
  baslangicEkraniniGoster();
  adYoksaSor(); // ad açılışta girilmediyse bir kez sorulur (koşu kaydında kullanılır)
  // Deste genelde anında gelir; yazı yalnızca yükleme 300 ms'yi aşarsa görünür (göz kırpıp kutuyu zıplatmasın)
  const yaziZamanlayici = setTimeout(() => { ogeler.yukleniyor.hidden = false; }, 300);
  try {
    desteTabani = await yerelDesteYukle();
    clearTimeout(yaziZamanlayici);
    ogeler.yukleniyor.hidden = true;
    ogeler.baslangicSecimi.querySelectorAll('button').forEach((dugme) => { dugme.disabled = false; });
  } catch {
    clearTimeout(yaziZamanlayici);
    ogeler.yukleniyor.hidden = false;
    ogeler.yukleniyor.textContent = 'Kartlar yüklenemedi. Sayfayı yenileyip tekrar dene.';
  }
}

baslat();
