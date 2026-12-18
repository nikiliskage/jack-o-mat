// oyun.js — oyun.html masasının arayüzü. Oyun kurallarını oyun-motoru.js yürütür;
// bu dosya yalnızca butonları, klavyeyi, bahis alanlarını ve ekrandaki kartları yönetir.
import { desteHazirla, kartCek, gerekirseKaristir, cevrimdisiMi } from './api.js';
import { oyunMotoruOlustur } from './oyun-motoru.js';
import { kartElemaniOlustur, kartiAc, gorseliOnYukle } from './kart-cizim.js';
import { elDegeri, bahisiSinirla, sifirlamaCezasi, BAHIS_ADIMI } from './kurallar.js';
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
  oyuncuElleri: $('oyuncuElleri'),
  oyuncuEli: $('oyuncuEli'),
  oyuncuEli2: $('oyuncuEli2'),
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
  bol: $('bolDugmesi'),
};

const motor = oyunMotoruOlustur({ kartCek, gerekirseKaristir });
let desteHazirMi = false;
let kapaliKartElemani = null;
let temizlemeZamanlayici = null;
const MASA_TEMIZLEME_MS = 2900; // el sonucu ve kutlama görüldükten sonra kartlar kalkar

// Masanın temposu (ms). Motor eli anında bitirir; ekran olayları sıraya alıp bu aralıklarla gösterir,
// böylece sonuç ancak kartlar masaya oturduktan sonra yazılır.
const TEMPO = {
  dagitimArasi: 130, // dağıtımda kartlar arası
  acilisOncesi: 350, // krupiye kapalı kartını açmadan önce bekler
  acilisSonrasi: 300, // açılan kart görülsün
  krupiyeKarti: 500, // krupiyenin çektiği her kart arası
  sonucOncesi: 200, // son karttan sonra sonuç yazısına kadar
  kartOturmaEnCok: 300, // uzun dağıtım stillerinde bile oyuncu bundan fazla beklemez
};

// Ekranda görünen masa: motorun durumu değil, şu ana kadar gösterilen kartlar (toplamlar bundan hesaplanır)
const gorunen = { eller: [[]], krupiye: [], kapali: false, aktif: 0, durum: 'BAHIS' };
const kuyruk = [];
let kuyrukCalisiyor = false;
let sonGosterilenKart = null; // dağıtımın son kartı yerine oturmadan oyuncuya sıra gelmez

// ---------------------------------------------------------------------------
// Ekranı güncelleyen yardımcılar
// ---------------------------------------------------------------------------

function sonucYaz(metin, { yanipSon = false, tur = '' } = {}) {
  ogeler.sonucBandi.textContent = metin;
  ogeler.sonucBandi.classList.toggle('yanip', yanipSon);
  ogeler.sonucBandi.dataset.tur = tur;
}

const elKutusu = (sira) => (sira === 1 ? ogeler.oyuncuEli2 : ogeler.oyuncuEli);

function toplamlariGuncelle() {
  const { eller, aktif } = gorunen;
  ogeler.oyuncuToplam.textContent = String(elDegeri(eller[aktif] ?? []).toplam);
  // Eli böl: her elin toplamı kendi kartlarının üstünde; sırası gelen el vurgulanır
  const bolunmus = eller.length > 1;
  ogeler.oyuncuElleri.classList.toggle('bolunmus', bolunmus);
  ogeler.oyuncuEli2.hidden = !bolunmus;
  const oynaniyor = ['OYUNCU', 'DAGITIM'].includes(gorunen.durum);
  eller.forEach((el, sira) => {
    const kutu = elKutusu(sira);
    kutu.dataset.toplam = String(elDegeri(el).toplam);
    kutu.classList.toggle('aktif-el', bolunmus && oynaniyor && sira === aktif);
    kutu.classList.toggle('el-bitti', bolunmus && !oynaniyor);
  });
  // Krupiyenin kapalı kartı varken yalnızca açık kartının değeri gösterilir
  const krupiyeKartlari = gorunen.kapali ? gorunen.krupiye.slice(0, 1) : gorunen.krupiye;
  ogeler.krupiyeToplam.textContent = String(elDegeri(krupiyeKartlari).toplam);
}

function masayiTemizle() {
  clearTimeout(temizlemeZamanlayici);
  ogeler.masa.classList.remove('temizleniyor');
  ogeler.krupiyeEli.replaceChildren();
  ogeler.oyuncuEli.replaceChildren();
  ogeler.oyuncuEli2.replaceChildren();
  for (const kutu of [ogeler.oyuncuEli, ogeler.oyuncuEli2]) kutu.classList.remove('aktif-el', 'el-bitti');
  kapaliKartElemani = null;
  Object.assign(gorunen, { eller: [[]], krupiye: [], kapali: false, aktif: 0 });
  ogeler.masaAlani.querySelector('.efekt-katmani')?.remove();
  ogeler.masaAlani.classList.remove('efekt-kayip', 'efekt-sars', 'efekt-neon');
  // Masa boş: biten elin toplamları ve split görünümü de kalkar
  ogeler.oyuncuElleri.classList.remove('bolunmus');
  ogeler.oyuncuEli2.hidden = true;
  ogeler.oyuncuToplam.textContent = '0';
  ogeler.krupiyeToplam.textContent = '0';
}

function cevrimdisiBandiniGuncelle() {
  ogeler.cevrimdisiBandi.hidden = !cevrimdisiMi();
}

// Oyuncunun sırası: split olduysa hangi elin oynandığı da yazılır
function oyuncuSirasiniYaz() {
  if (gorunen.durum !== 'OYUNCU') return;
  const hamleler = motor.bolunebilirMi ? 'kart çek (A), dur (S) ya da eli böl (F)' : 'kart çek (A) ya da dur (S)';
  const kim = gorunen.eller.length > 1 ? `${gorunen.aktif + 1}. el` : 'Senin sıran';
  sonucYaz(`${kim}: ${hamleler}`);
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
  return desteHazirMi && !motor.mesgulMu && !kuyrukCalisiyor && ['BAHIS', 'SONUC'].includes(motor.durum) && bakiyeAl() >= BAHIS_ADIMI;
}

// Her durumda yalnızca geçerli butonlar aktiftir; kart beklenirken hepsi pasif.
function butonlariGuncelle() {
  const bakiye = bakiyeAl();
  const bahisAcik = bahisAktifMi();
  // Kartlar ekrana gelirken hamle yapılamaz: oyuncu gördüğü masaya göre karar verir
  const oyuncuSirasi = !motor.mesgulMu && !kuyrukCalisiyor && motor.durum === 'OYUNCU';

  ogeler.bahisSayi.disabled = !bahisAcik;
  ogeler.bahisKaydirici.disabled = !bahisAcik;
  for (const dugme of ogeler.hizliBahisler) {
    const deger = dugme.dataset.bahis === 'max' ? bakiye : Number(dugme.dataset.bahis);
    dugme.disabled = !bahisAcik || deger > bakiye;
  }
  ogeler.dagit.disabled = !bahisAcik;
  ogeler.kartCek.disabled = !oyuncuSirasi;
  ogeler.dur.disabled = !oyuncuSirasi;
  ogeler.ikiyeKatla.disabled = !oyuncuSirasi || !motor.katlanabilirMi;
  ogeler.bol.disabled = !oyuncuSirasi || !motor.bolunebilirMi;
  // Sıradaki hamle yanıp söner: el başlamadıysa Dağıt, bölünebilirse Eli Böl
  ogeler.dagit.classList.toggle('cagiriyor', bahisAcik);
  ogeler.bol.classList.toggle('cagiriyor', !ogeler.bol.disabled);
  ogeler.bakiyeSifirla.disabled = motor.mesgulMu || kuyrukCalisiyor || !['BAHIS', 'SONUC'].includes(motor.durum);
  ogeler.bakiyeSifirla.classList.toggle('dikkat', bakiye < BAHIS_ADIMI);
}

const SONUC_ADI = { kazanc: 'kazandı', kayip: 'kaybetti', berabere: 'berabere' };

// Sonuç yazısı üst bardaki sayacın neden değiştiğini anlatır: bahis dağıtımda zaten düştüğü için
// "geri gelen" jeton sayacın artışıdır; kâr ya da kayıp elin net sonucudur.
function paraMetni({ odeme, net }) {
  const bicim = (n) => sayiBicimi.format(n);
  if (odeme === 0) return `masadaki ${bicim(-net)} jeton gitti`;
  const fark = net > 0 ? ` (+${bicim(net)} kâr)` : net < 0 ? ` (${bicim(-net)} kayıp)` : '';
  return `${bicim(odeme)} jeton geri geldi${fark}`;
}

function sonucMetni(olay) {
  const { sonuc, blackjackMi, bilet, kayitlar } = olay;
  const biletEki = bilet > 0 ? `, +${bilet} bilet` : '';
  if (kayitlar.length > 1) {
    const eller = kayitlar
      .map((kayit, sira) => `${sira + 1}. el ${kayit.oyuncuToplam > 21 ? 'battı' : SONUC_ADI[kayit.sonuc]}`)
      .join(', ');
    return `${eller} · ${paraMetni(olay)}${biletEki}`;
  }
  if (sonuc === 'kazanc') return `${blackjackMi ? 'BLACKJACK!' : 'Kazandın!'} ${paraMetni(olay)}${biletEki}`;
  if (sonuc === 'berabere') return `Berabere — ${paraMetni(olay)}`;
  // Krupiye blackjack'inde ikiye katlarken eklenen jeton iade edilir
  if (olay.odeme > 0) return `Kaybettin — katlarken eklediğin ${sayiBicimi.format(olay.odeme)} jeton geri geldi`;
  if (olay.battiMi) return `Battın (${olay.kayit.oyuncuToplam}) — ${paraMetni(olay)}`;
  return `Kaybettin — ${paraMetni(olay)}`;
}

// ---------------------------------------------------------------------------
// Motor olayları
// ---------------------------------------------------------------------------

const uyu = (ms) => new Promise((coz) => setTimeout(coz, ms));

// Kartın masaya oturma süresi (kuşanılan dağıtım stiline göre değişir; hareket azaltılmışsa 0)
function kartSuresi(eleman) {
  if (hareketAzMi()) return 0;
  const sure = (parseFloat(getComputedStyle(eleman).animationDuration) || 0) * 1000;
  return Math.min(sure, TEMPO.kartOturmaEnCok);
}

// Bir olayı ekrana yansıtır; ardından beklenecek süreyi döndürür
function olayiGoster(olay) {
  switch (olay.tur) {
    case 'kart': {
      const eleman = kartElemaniOlustur(olay.kart, { kapaliMi: olay.kapaliMi, kartYuzu: kusanilanKartYuzu() });
      eleman.classList.add('dagit');
      sonGosterilenKart = eleman;
      sesCal('kart');
      if (olay.kapaliMi) {
        kapaliKartElemani = eleman;
        gorunen.kapali = true;
      }
      if (olay.kime === 'oyuncu') {
        (gorunen.eller[olay.el] ??= []).push(olay.kart);
        elKutusu(olay.el).append(eleman);
      } else {
        gorunen.krupiye.push(olay.kart);
        ogeler.krupiyeEli.append(eleman);
      }
      toplamlariGuncelle();
      if (gorunen.durum === 'DAGITIM') return TEMPO.dagitimArasi;
      if (olay.kime === 'krupiye') return Math.max(kartSuresi(eleman), TEMPO.krupiyeKarti);
      return kartSuresi(eleman);
    }
    case 'bolundu':
      // İkinci kart, yeniden dağıtılmadan ikinci ele taşınır
      gorunen.eller = [[gorunen.eller[0][0]], [gorunen.eller[0][1]]];
      gorunen.aktif = 0;
      ogeler.oyuncuEli2.append(ogeler.oyuncuEli.lastElementChild);
      sesCal('ikiyeKatla');
      toplamlariGuncelle();
      oyuncuSirasiniYaz();
      return 250;
    case 'aktifEl':
      gorunen.aktif = olay.sira;
      toplamlariGuncelle();
      oyuncuSirasiniYaz();
      return 250;
    case 'krupiyeAcildi':
      if (kapaliKartElemani) kartiAc(kapaliKartElemani, olay.kart);
      gorunen.kapali = false;
      sesCal('cevir');
      toplamlariGuncelle();
      return battiBekliyor() ? 250 : TEMPO.acilisSonrasi;
    case 'durum':
      gorunen.durum = olay.durum;
      if (olay.durum === 'DAGITIM') {
        hatayiGizle();
        masayiTemizle();
        sonucYaz('Kartlar dağıtılıyor…');
      } else if (olay.durum === 'OYUNCU') {
        oyuncuSirasiniYaz();
      } else if (olay.durum === 'KRUPIYE' && !battiBekliyor()) {
        sonucYaz('Krupiye oynuyor…');
      } else if (olay.durum === 'BAHIS') {
        sonucYaz('BAHSİNİ KOY', { yanipSon: true });
      }
      toplamlariGuncelle();
      return 0;
    case 'bahis':
      // Bahis masaya konunca bakiyeden düşer: sayaç kırmızı yanıp sayarak azalır
      ogeler.masaBahis.textContent = sayiBicimi.format(olay.bahis);
      ustSayaciCanlandir('ustBakiye', olay.bakiye + olay.eklenen, olay.bakiye);
      return 0;
    case 'sonuc':
      sonucBittiginde(olay);
      return 0;
    case 'hata':
      hataGoster('Kart çekilemedi. İnternet bağlantını kontrol edip tekrar dene.');
      ustBariGuncelle(); // dağıtım olmadıysa bahis iade edildi
      return 0;
    default:
      return 0;
  }
}

// Oyuncu battıysa el zaten kaybedildi: krupiyenin kartı gerilimsiz açılır, sonuç hemen yazılır
const battiBekliyor = () => kuyruk.some((olay) => olay.tur === 'sonuc' && olay.battiMi);

// Bazı olaylardan önce beklenir: krupiye kartını açmadan önce ve sonuçtan önce
function oncesindeBekle(olay) {
  const batti = battiBekliyor() || (olay.tur === 'sonuc' && olay.battiMi);
  if (olay.tur === 'krupiyeAcildi') return batti ? 0 : TEMPO.acilisOncesi;
  if (olay.tur === 'sonuc') return batti ? 0 : TEMPO.sonucOncesi;
  return 0;
}

async function kuyruguIsle() {
  kuyrukCalisiyor = true;
  butonlariGuncelle();
  while (kuyruk.length) {
    const olay = kuyruk.shift();
    // Dağıtım bitince son kart yerine oturmadan oyuncuya sıra gelmez
    if (olay.tur === 'durum' && olay.durum === 'OYUNCU' && sonGosterilenKart) {
      await uyu(Math.max(0, kartSuresi(sonGosterilenKart) - TEMPO.dagitimArasi));
    }
    const once = oncesindeBekle(olay);
    if (once) await uyu(once);
    const sonra = olayiGoster(olay);
    cevrimdisiBandiniGuncelle();
    if (sonra) await uyu(sonra);
  }
  kuyrukCalisiyor = false;
  butonlariGuncelle();
  oyuncuSirasiniYaz();
}

motor.dinle((olay) => {
  // "Kart bekleniyor" göstergesi anında değişir; geri kalan her şey sırayla, temposuyla gösterilir
  if (olay.tur === 'mesgul') {
    ogeler.masa.setAttribute('aria-busy', String(olay.mesgul));
    ogeler.yukleniyor.hidden = !olay.mesgul;
    butonlariGuncelle();
    return;
  }
  // Kart çekildiği anda görseli inmeye başlar (ekrana gelmesi temposuyla biraz sonra)
  if (olay.tur === 'kart') gorseliOnYukle(olay.kart);
  kuyruk.push(olay);
  if (!kuyrukCalisiyor) kuyruguIsle();
});

function sonucBittiginde(olay) {
  // Depo zaten güncel; üst bardaki sayılar eski değerden yeniye sayarak değişir
  const yeniBakiye = olay.kayit.bakiyeSonra;
  const yeniBilet = biletAl();
  ustSayaciCanlandir('ustBakiye', yeniBakiye - olay.odeme, yeniBakiye);
  ustSayaciCanlandir('ustBilet', yeniBilet - olay.bilet, yeniBilet);
  bahisAlanlariniGuncelle();
  sonucYaz(sonucMetni(olay), { tur: olay.sonuc });
  // Kutlama, üst bardaki sayaçla aynı miktarı (geri gelen jetonu) sayar; kâr alttaki yazıda
  sonucEfektiOynat(ogeler.masaAlani, { ...olay, net: olay.odeme, efekt: kusanilanEfekt() });
  const sonucSesi = { kazanc: 'kazan', kayip: 'kaybet', berabere: 'berabere' };
  sesCal(olay.blackjackMi ? 'blackjack' : olay.battiMi ? 'bat' : sonucSesi[olay.sonuc]);
  toplamlariGuncelle();
  // Sonuç görüldükten sonra kartlar masadan kalkar; yeni el dağıtılırsa beklenmez
  clearTimeout(temizlemeZamanlayici);
  temizlemeZamanlayici = setTimeout(() => {
    ogeler.masa.classList.add('temizleniyor');
    temizlemeZamanlayici = setTimeout(masayiTemizle, hareketAzMi() ? 0 : 420);
  }, MASA_TEMIZLEME_MS);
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
ogeler.bol.addEventListener('click', () => motor.bol());
ogeler.tekrarDene.addEventListener('click', () => {
  hatayiGizle();
  if (!desteHazirMi) masayiHazirla();
  else motor.devamEt();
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

// Klavye kısayolları: A = kart çek, S = dur, D = ikiye katla, F = eli böl, Space (ya da Enter) = dağıt.
// A-S-D-F yan yana ve Space başparmağın altında: oyun tek elle oynanır.
document.addEventListener('keydown', (olay) => {
  if (olay.repeat || olay.ctrlKey || olay.metaKey || olay.altKey) return;
  if (document.querySelector('dialog[open]')) return; // ad penceresi açıkken oyun tuşları çalışmaz
  const hedef = olay.target;
  const yaziAlaniMi = ['INPUT', 'TEXTAREA', 'SELECT'].includes(hedef.tagName);
  const tus = olay.key.toLocaleLowerCase('tr');

  const harfDugmeleri = { a: ogeler.kartCek, s: ogeler.dur, d: ogeler.ikiyeKatla, f: ogeler.bol };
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
    sonucYaz(`Yarım kalan el kayıp sayıldı — masadaki ${sayiBicimi.format(yarimKalan.bahis)} jeton gitti`, { tur: 'kayip' });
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
