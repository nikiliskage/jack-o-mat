// oyun.js — oyun.html masasının arayüzü. Oyun kurallarını oyun-motoru.js yürütür;
// bu dosya yalnızca butonları, klavyeyi, bahis alanlarını ve ekrandaki kartları yönetir.
import { desteHazirla, kartCek, gerekirseKaristir, cevrimdisiMi } from './api.js';
import { oyunMotoruOlustur } from './oyun-motoru.js';
import { kartElemaniOlustur, kartiAc } from './kart-cizim.js';
import { elDegeri, bahisiSinirla, doubleYapilabilirMi, sifirlamaCezasi, BAHIS_ADIMI } from './kurallar.js';
import { bakiyeAl, biletAl, sonBahisAl, oyuncuAdiAl, bakiyeyiSifirla } from './depo.js';
import { adYoksaSor, AD_OLAYI } from './ad-sor.js';
import { ustBariGuncelle } from './ortak.js';
import { kusanilanKartYuzu, kusanilanEfekt } from './kozmetik.js';
import { sonucEfektiOynat, ustSayaciCanlandir, hareketAzMi } from './efektler.js';
import { sesCal } from './ses.js';
import { muzikCal, muzikDugmesiniKur } from './muzik.js';

const sayiBicimi = new Intl.NumberFormat('tr-TR');
const $ = (id) => document.getElementById(id);

const ogeler = {
  masaAlani: document.querySelector('.masa-alani'),
  masa: $('masa'),
  krupiyeEli: $('krupiyeEli'),
  oyuncuEli: $('oyuncuEli'),
  krupiyeToplam: $('krupiyeToplam'),
  oyuncuToplam: $('oyuncuToplam'),
  sonucBandi: $('sonucBandi'),
  masaBahis: $('masaBahisMiktari'),
  yukleniyor: $('yukleniyor'),
  cevrimdisiBandi: $('cevrimdisiBandi'),
  hataBandi: $('hataBandi'),
  hataMetni: $('hataMetni'),
  tekrarDene: $('tekrarDeneDugmesi'),
  bahisSayi: $('bahisSayi'),
  bahisKaydirici: $('bahisKaydirici'),
  hizliBahisler: [...document.querySelectorAll('[data-bahis]')],
  bakiyeSifirla: $('bakiyeSifirlaDugmesi'),
  kartCek: $('kartCekDugmesi'),
  dur: $('durDugmesi'),
  ikiyeKatla: $('ikiyeKatlaDugmesi'),
  dagit: $('dagitDugmesi'),
};

const motor = oyunMotoruOlustur({ kartCek, gerekirseKaristir });
let desteHazirMi = false;
let kapaliKartElemani = null;
let dagitimSirasi = 0; // ilk dağıtımda kartlar sırayla (150 ms arayla) uçar

// ---------------------------------------------------------------------------
// Ekranı güncelleyen yardımcılar
// ---------------------------------------------------------------------------

function sonucYaz(metin, { yanipSon = false, tur = '' } = {}) {
  ogeler.sonucBandi.textContent = metin;
  ogeler.sonucBandi.classList.toggle('yanip', yanipSon);
  ogeler.sonucBandi.dataset.tur = tur;
}

function toplamlariGuncelle() {
  ogeler.oyuncuToplam.textContent = String(elDegeri(motor.oyuncuKartlari).toplam);
  // Krupiyenin kapalı kartı varken yalnızca açık kartının değeri gösterilir
  const krupiyeKartlari = motor.krupiyeKapaliMi ? motor.krupiyeKartlari.slice(0, 1) : motor.krupiyeKartlari;
  ogeler.krupiyeToplam.textContent = String(elDegeri(krupiyeKartlari).toplam);
}

function masayiTemizle() {
  ogeler.krupiyeEli.replaceChildren();
  ogeler.oyuncuEli.replaceChildren();
  kapaliKartElemani = null;
  dagitimSirasi = 0;
  ogeler.masaAlani.querySelector('.efekt-katmani')?.remove();
  ogeler.masaAlani.classList.remove('efekt-kayip', 'efekt-sars', 'efekt-neon');
  toplamlariGuncelle();
}

function cevrimdisiBandiniGuncelle() {
  ogeler.cevrimdisiBandi.hidden = !cevrimdisiMi();
}

function hataGoster(metin) {
  ogeler.hataMetni.textContent = metin;
  ogeler.hataBandi.hidden = false;
}

function hatayiGizle() {
  ogeler.hataBandi.hidden = true;
}

// Bahis alanlarını bakiyeye göre ayarlar: kaydırıcının üst sınırı bakiyedir.
function bahisAlanlariniGuncelle() {
  const bakiye = bakiyeAl();
  const bahis = bahisiSinirla(ogeler.bahisSayi.value || sonBahisAl(), bakiye);
  const enBuyuk = Math.max(BAHIS_ADIMI, Math.floor(bakiye / BAHIS_ADIMI) * BAHIS_ADIMI);
  ogeler.bahisKaydirici.max = String(enBuyuk);
  ogeler.bahisSayi.max = String(enBuyuk);
  ogeler.bahisSayi.value = String(bahis || BAHIS_ADIMI);
  ogeler.bahisKaydirici.value = String(bahis || BAHIS_ADIMI);
}

function bahisAktifMi() {
  return desteHazirMi && !motor.mesgulMu && ['BAHIS', 'SONUC'].includes(motor.durum) && bakiyeAl() >= BAHIS_ADIMI;
}

// Her durumda yalnızca geçerli butonlar aktiftir; kart beklenirken hepsi pasif.
function butonlariGuncelle() {
  const bakiye = bakiyeAl();
  const bahisAcik = bahisAktifMi();
  const oyuncuSirasi = !motor.mesgulMu && motor.durum === 'OYUNCU';

  ogeler.bahisSayi.disabled = !bahisAcik;
  ogeler.bahisKaydirici.disabled = !bahisAcik;
  for (const dugme of ogeler.hizliBahisler) {
    const deger = dugme.dataset.bahis === 'max' ? bakiye : Number(dugme.dataset.bahis);
    dugme.disabled = !bahisAcik || deger > bakiye;
  }
  ogeler.dagit.disabled = !bahisAcik;
  ogeler.kartCek.disabled = !oyuncuSirasi;
  ogeler.dur.disabled = !oyuncuSirasi;
  ogeler.ikiyeKatla.disabled =
    !oyuncuSirasi || !doubleYapilabilirMi(motor.oyuncuKartlari.length, motor.bahis, bakiye);
  ogeler.bakiyeSifirla.disabled = motor.mesgulMu || !['BAHIS', 'SONUC'].includes(motor.durum);
  ogeler.bakiyeSifirla.classList.toggle('dikkat', bakiye < BAHIS_ADIMI);
}

function sonucMetni({ sonuc, blackjackMi, net, bilet }) {
  if (sonuc === 'kazanc') {
    const baslik = blackjackMi ? 'BLACKJACK!' : 'Kazandın!';
    return `${baslik} +${sayiBicimi.format(net)} jeton, +${bilet} bilet`;
  }
  if (sonuc === 'berabere') return 'Berabere — bahis iade edildi';
  return `Kaybettin (-${sayiBicimi.format(-net)} jeton)`;
}

// ---------------------------------------------------------------------------
// Motor olayları
// ---------------------------------------------------------------------------

motor.dinle((olay) => {
  switch (olay.tur) {
    case 'kart': {
      const eleman = kartElemaniOlustur(olay.kart, { kapaliMi: olay.kapaliMi, kartYuzu: kusanilanKartYuzu() });
      eleman.classList.add('dagit');
      const gecikme = motor.durum === 'DAGITIM' ? dagitimSirasi++ * 150 : 0;
      eleman.style.setProperty('--gecikme', `${gecikme}ms`);
      setTimeout(() => sesCal('kart'), gecikme);
      if (olay.kapaliMi) kapaliKartElemani = eleman;
      (olay.kime === 'oyuncu' ? ogeler.oyuncuEli : ogeler.krupiyeEli).append(eleman);
      toplamlariGuncelle();
      break;
    }
    case 'krupiyeAcildi':
      if (kapaliKartElemani) kartiAc(kapaliKartElemani, olay.kart);
      sesCal('cevir');
      toplamlariGuncelle();
      break;
    case 'durum':
      if (olay.durum === 'DAGITIM') {
        hatayiGizle();
        masayiTemizle();
        sonucYaz('Kartlar dağıtılıyor…');
        ogeler.masaBahis.textContent = sayiBicimi.format(motor.bahis);
        ustBariGuncelle();
      } else if (olay.durum === 'OYUNCU') {
        sonucYaz('Senin sıran: kart çek (A) ya da dur (S)');
      } else if (olay.durum === 'KRUPIYE') {
        sonucYaz('Krupiye oynuyor…');
      } else if (olay.durum === 'BAHIS') {
        sonucYaz('BAHSİNİ KOY', { yanipSon: true });
      }
      butonlariGuncelle();
      break;
    case 'bahis':
      ogeler.masaBahis.textContent = sayiBicimi.format(olay.bahis);
      ustBariGuncelle();
      break;
    case 'mesgul':
      ogeler.masa.setAttribute('aria-busy', String(olay.mesgul));
      ogeler.yukleniyor.hidden = !olay.mesgul;
      butonlariGuncelle();
      break;
    case 'sonuc':
      sonucBittiginde(olay);
      break;
    case 'hata':
      hataGoster('Kart çekilemedi. İnternet bağlantını kontrol edip tekrar dene.');
      butonlariGuncelle();
      break;
    default:
      break;
  }
  cevrimdisiBandiniGuncelle();
});

function sonucBittiginde(olay) {
  // Depo zaten güncel; üst bardaki sayılar eski değerden yeniye sayarak değişir
  const yeniBakiye = olay.kayit.bakiyeSonra;
  const yeniBilet = biletAl();
  ustSayaciCanlandir('ustBakiye', yeniBakiye - olay.odeme, yeniBakiye);
  ustSayaciCanlandir('ustBilet', yeniBilet - olay.bilet, yeniBilet);
  bahisAlanlariniGuncelle();
  sonucYaz(sonucMetni(olay), { tur: olay.sonuc });
  sonucEfektiOynat(ogeler.masaAlani, { ...olay, efekt: kusanilanEfekt() });
  const sonucSesi = { kazanc: 'kazan', kayip: 'kaybet', berabere: 'berabere' };
  const battiMi = olay.sonuc === 'kayip' && olay.kayit?.oyuncuToplam > 21;
  sesCal(olay.blackjackMi ? 'blackjack' : battiMi ? 'bat' : sonucSesi[olay.sonuc]);
  if (bakiyeAl() < BAHIS_ADIMI) {
    sonucYaz('Bakiyen bitti — Bakiyeyi sıfırla', { tur: 'kayip' });
    // Odak, hamle bitip butonlar yeniden etkinleşince verilir
    setTimeout(() => ogeler.bakiyeSifirla.focus(), 0);
  }
}

// ---------------------------------------------------------------------------
// Kullanıcı olayları
// ---------------------------------------------------------------------------

// Geniş ekranda kontroller ekranın altında kalıyorsa masa üste kaydırılır (başlık yukarıda kalır)
function masayiGorunurYap() {
  if (!window.matchMedia('(min-width: 1000px)').matches) return;
  if (ogeler.dagit.getBoundingClientRect().bottom <= window.innerHeight) return;
  ogeler.masaAlani.scrollIntoView({ block: 'start', behavior: hareketAzMi() ? 'auto' : 'smooth' });
}

async function dagit() {
  if (ogeler.dagit.disabled) return;
  masayiGorunurYap();
  const bahis = bahisiSinirla(ogeler.bahisSayi.value, bakiyeAl());
  if (motor.durum === 'SONUC') await motor.siradakiEl();
  await motor.yeniEl(bahis);
}

// Sayı alanı ve kaydırıcı birbirini izler
ogeler.bahisSayi.addEventListener('input', () => {
  const deger = Number(ogeler.bahisSayi.value);
  if (Number.isFinite(deger) && deger >= BAHIS_ADIMI) ogeler.bahisKaydirici.value = String(deger);
});
ogeler.bahisSayi.addEventListener('change', () => {
  ogeler.bahisSayi.value = String(bahisiSinirla(ogeler.bahisSayi.value, bakiyeAl()));
  ogeler.bahisKaydirici.value = ogeler.bahisSayi.value;
});
ogeler.bahisKaydirici.addEventListener('input', () => {
  ogeler.bahisSayi.value = ogeler.bahisKaydirici.value;
});
for (const dugme of ogeler.hizliBahisler) {
  dugme.addEventListener('click', () => {
    const deger = dugme.dataset.bahis === 'max' ? bakiyeAl() : Number(dugme.dataset.bahis);
    ogeler.bahisSayi.value = String(bahisiSinirla(deger, bakiyeAl()));
    ogeler.bahisKaydirici.value = ogeler.bahisSayi.value;
    sesCal('jeton');
  });
}

ogeler.dagit.addEventListener('click', dagit);
ogeler.kartCek.addEventListener('click', () => motor.kartAl());
ogeler.dur.addEventListener('click', () => motor.dur());
ogeler.ikiyeKatla.addEventListener('click', () => {
  sesCal('ikiyeKatla');
  motor.ikiyeKatla();
});
ogeler.tekrarDene.addEventListener('click', () => {
  hatayiGizle();
  if (!desteHazirMi) masayiHazirla();
  else if (motor.durum === 'KRUPIYE') motor.dur();
});

ogeler.bakiyeSifirla.addEventListener('click', () => {
  // Sıfırlamanın bedeli biletlerin yarısıdır; oyuncu onaylamadan önce ne kaybedeceğini görür
  const bilet = biletAl();
  const ceza = sifirlamaCezasi(bilet);
  const bedel = ceza > 0
    ? `Bedeli: biletlerinin yarısı (${ceza} bilet, ${bilet} → ${bilet - ceza}).`
    : 'Biletin olmadığı için bedeli yok.';
  const onay = window.confirm(`Bakiyen 1000 jetona sıfırlanacak. ${bedel} Geçmişin ve aldığın kozmetikler korunur. Devam?`);
  if (!onay) return;
  const eskiBilet = biletAl();
  bakiyeyiSifirla();
  sesCal('jetonAt');
  ustBariGuncelle();
  ustSayaciCanlandir('ustBilet', eskiBilet, biletAl());
  bahisAlanlariniGuncelle();
  butonlariGuncelle();
  sonucYaz('Bakiyen 1000 jetona sıfırlandı. BAHSİNİ KOY', { yanipSon: true });
});

// Klavye kısayolları: A = kart çek, S = dur, D = ikiye katla, Space (ya da Enter) = dağıt.
// A-S-D yan yana ve Space başparmağın altında: oyun tek elle oynanır.
document.addEventListener('keydown', (olay) => {
  if (olay.repeat || olay.ctrlKey || olay.metaKey || olay.altKey) return;
  if (document.querySelector('dialog[open]')) return; // ad penceresi açıkken oyun tuşları çalışmaz
  const hedef = olay.target;
  const yaziAlaniMi = ['INPUT', 'TEXTAREA', 'SELECT'].includes(hedef.tagName);
  const tus = olay.key.toLocaleLowerCase('tr');

  const harfDugmeleri = { a: ogeler.kartCek, s: ogeler.dur, d: ogeler.ikiyeKatla };
  if (!yaziAlaniMi && harfDugmeleri[tus]) {
    olay.preventDefault();
    if (!harfDugmeleri[tus].disabled) harfDugmeleri[tus].click();
    return;
  }
  // Space / Enter, odak bir buton ya da bağlantıdayken onun kendi işini yapsın.
  // Space sayı alanında dağıtmaz (yazma alanı); kaydırıcıdayken dağıtır.
  const dagitTusuMu = olay.key === 'Enter' || (olay.key === ' ' && hedef !== ogeler.bahisSayi);
  if (dagitTusuMu && hedef.tagName !== 'BUTTON' && hedef.tagName !== 'A') {
    olay.preventDefault(); // Space sayfayı kaydırmasın
    if (hedef === ogeler.bahisSayi) ogeler.bahisSayi.dispatchEvent(new Event('change'));
    dagit();
  }
});

// ---------------------------------------------------------------------------
// Açılış
// ---------------------------------------------------------------------------

async function masayiHazirla() {
  ogeler.yukleniyor.hidden = false;
  ogeler.masa.setAttribute('aria-busy', 'true');
  try {
    await desteHazirla();
    desteHazirMi = true;
    if (!ogeler.sonucBandi.dataset.tur) sonucYaz('BAHSİNİ KOY', { yanipSon: true });
  } catch {
    hataGoster('Kartlar yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.');
  } finally {
    ogeler.yukleniyor.hidden = true;
    ogeler.masa.setAttribute('aria-busy', 'false');
    cevrimdisiBandiniGuncelle();
    butonlariGuncelle();
  }
}

function baslat() {
  muzikDugmesiniKur($('muzikDugmesi'), 'blackjack');
  muzikCal('blackjack');
  $('oyuncuAdi').textContent = oyuncuAdiAl() || 'Oyuncu';
  const yarimKalan = motor.yarimKalanEliKapat();
  if (yarimKalan) {
    sonucYaz(`Yarım kalan el kayıp sayıldı (-${sayiBicimi.format(yarimKalan.bahis)} jeton)`, { tur: 'kayip' });
  }
  ogeler.bahisSayi.value = String(sonBahisAl());
  bahisAlanlariniGuncelle();
  ustBariGuncelle();
  butonlariGuncelle();
  masayiHazirla();
  // Ad açılışta girilmediyse burada bir kez sorulur; rozetten değiştirilirse masadaki ad da değişir
  document.addEventListener(AD_OLAYI, (olay) => {
    $('oyuncuAdi').textContent = olay.detail.ad || 'Oyuncu';
  });
  adYoksaSor();
}

baslat();
