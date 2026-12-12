// ortak.js — Her sayfada çalışan ortak kod: menü (hamburger), tema düğmesi, aktif menü,
// üst bardaki bakiye/bilet ve oyuncu adı rozeti, bildirim alanı, footer yılı ve kuşanılan kozmetikler.
import { temaAl, temaYaz, bakiyeAl, biletAl, oyuncuAdiAl } from './depo.js';
import { adPenceresiniAc, AD_OLAYI } from './ad-sor.js';
import { kozmetikleriUygula } from './kozmetik.js';
import { sayaciDurdur } from './efektler.js';
import { sesKilidiniAc, sesSeviyesi, sesSeviyesiniAyarla, sesCal, sesAcikMi, sesiAyarla, SES_KADEMESI } from './ses.js';

const sayiBicimi = new Intl.NumberFormat('tr-TR');
let bildirimZamanlayici;

/** Üst bardaki bakiye ve bilet sayılarını depodan okuyup yazar. */
export function ustBariGuncelle() {
  const bakiyeAlani = document.getElementById('ustBakiye');
  const biletAlani = document.getElementById('ustBilet');
  if (bakiyeAlani) {
    sayaciDurdur(bakiyeAlani);
    bakiyeAlani.textContent = sayiBicimi.format(bakiyeAl());
  }
  if (biletAlani) {
    sayaciDurdur(biletAlani);
    biletAlani.textContent = sayiBicimi.format(biletAl());
  }
}

/** Sayfanın #bildirim alanında kısa bir mesaj gösterir (ekran okuyucular da duyar). */
export function bildirimGoster(metin, tur = 'bilgi') {
  const alan = document.getElementById('bildirim');
  if (!alan) return;
  alan.textContent = metin;
  alan.dataset.tur = tur;
  alan.classList.add('gorunur');
  clearTimeout(bildirimZamanlayici);
  bildirimZamanlayici = setTimeout(() => alan.classList.remove('gorunur'), 5000);
}

function menuyuKur() {
  const dugme = document.querySelector('.menu-dugmesi');
  const menu = document.getElementById('anaMenu');
  if (!dugme || !menu) return;

  function menuyuAyarla(acikMi) {
    menu.classList.toggle('acik', acikMi);
    dugme.setAttribute('aria-expanded', String(acikMi));
    dugme.setAttribute('aria-label', acikMi ? 'Menüyü kapat' : 'Menüyü aç');
  }

  dugme.addEventListener('click', () => {
    menuyuAyarla(dugme.getAttribute('aria-expanded') !== 'true');
  });

  // Escape menüyü kapatır ve odağı düğmeye geri verir
  document.addEventListener('keydown', (olay) => {
    if (olay.key === 'Escape' && menu.classList.contains('acik')) {
      menuyuAyarla(false);
      dugme.focus();
    }
  });
}

function temaDugmesiniKur() {
  const dugme = document.getElementById('temaDugmesi');
  if (!dugme) return;
  const kok = document.documentElement;

  function dugmeyiGuncelle() {
    const acikMi = kok.classList.contains('tema-acik');
    dugme.setAttribute('aria-pressed', String(acikMi));
    dugme.title = acikMi ? 'Karanlık temaya geç' : 'Açık temaya geç';
  }

  dugme.addEventListener('click', () => {
    const acikOlacak = !kok.classList.contains('tema-acik');
    kok.classList.toggle('tema-acik', acikOlacak);
    kok.classList.toggle('tema-koyu', !acikOlacak);
    temaYaz(acikOlacak ? 'acik' : 'koyu');
    dugmeyiGuncelle();
  });

  // tema-erken.js çalışmadıysa (ör. eski tarayıcı) tercihi burada uygula
  if (!kok.classList.contains('tema-acik') && !kok.classList.contains('tema-koyu')) {
    kok.classList.add(temaAl() === 'acik' ? 'tema-acik' : 'tema-koyu');
  }
  dugmeyiGuncelle();
}

// Ses düğmesi: aria-pressed="true" ses açık demektir; tercih hatırlanır
function sesDugmesiniKur() {
  // Tarayıcılar ses motorunu ancak bir kullanıcı etkileşiminden sonra başlatmaya izin verir
  document.addEventListener('pointerdown', sesKilidiniAc);
  document.addEventListener('keydown', sesKilidiniAc);

  // Ses düğmesi 5 kademeli: her tıklama bir kademe artırır, 5'ten sonra kapanır (1 → … → 5 → kapalı → 1)
  const dugme = document.getElementById('sesDugmesi');
  if (!dugme) return;
  dugme.removeAttribute('aria-pressed');
  const cubuklar = document.createElement('span');
  cubuklar.className = 'ses-cubuklari';
  cubuklar.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < SES_KADEMESI; i++) cubuklar.append(document.createElement('span'));
  dugme.append(cubuklar);

  function guncelle() {
    const seviye = sesSeviyesi();
    document.getElementById('sesIkonu').textContent = seviye > 0 ? '♪' : '✕';
    [...cubuklar.children].forEach((cubuk, i) => cubuk.classList.toggle('dolu', i < seviye));
    const metin = seviye > 0 ? `Ses seviyesi ${seviye}/${SES_KADEMESI}` : 'Ses kapalı';
    dugme.setAttribute('aria-label', `${metin} (tıkla: değiştir, M: sessiz)`);
    dugme.title = `${metin} · tıkla: ${seviye === SES_KADEMESI ? 'kapat' : seviye === 0 ? 'aç' : 'artır'} · basılı tut ya da M: sessiz`;
  }

  // Sessiz aç/kapat: kapatmadan önceki kademe hatırlanır
  function sessiziDegistir() {
    sesiAyarla(!sesAcikMi());
    guncelle();
    sesCal('menuSec');
    bildirimGoster(sesAcikMi() ? `Ses açık: ${sesSeviyesi()}/${SES_KADEMESI}` : 'Ses kapalı (M ile aç)');
  }

  // Basılı tutma (~0,6 sn): sessize alır ya da sesi geri açar; ardından gelen tıklama kademe artırmaz
  const BASILI_TUTMA_MS = 600;
  let tutmaZamanlayici = null;
  let uzunBasildi = false;
  function tutmayiBirak() {
    clearTimeout(tutmaZamanlayici);
    tutmaZamanlayici = null;
    dugme.classList.remove('basiliyor');
  }
  dugme.addEventListener('pointerdown', (olay) => {
    if (olay.button !== 0) return;
    uzunBasildi = false;
    dugme.classList.add('basiliyor');
    tutmaZamanlayici = setTimeout(() => {
      uzunBasildi = true;
      tutmayiBirak();
      sessiziDegistir();
    }, BASILI_TUTMA_MS);
  });
  for (const tur of ['pointerup', 'pointerleave', 'pointercancel']) dugme.addEventListener(tur, tutmayiBirak);
  dugme.addEventListener('contextmenu', (olay) => olay.preventDefault()); // telefonda uzun dokunma menü açmasın

  dugme.addEventListener('click', () => {
    if (uzunBasildi) {
      uzunBasildi = false;
      return;
    }
    const seviye = sesSeviyesi();
    sesSeviyesiniAyarla(seviye === SES_KADEMESI ? 0 : seviye + 1);
    guncelle();
    sesCal('menuSec'); // yeni seviyeyi duyurur
  });

  // M tuşu: her sayfada sessiz aç/kapat (yazı alanlarında ve açılış ekranında çalışmaz)
  document.addEventListener('keydown', (olay) => {
    if (olay.repeat || olay.ctrlKey || olay.metaKey || olay.altKey) return;
    if (olay.key.toLocaleLowerCase('tr') !== 'm') return;
    const hedef = olay.target;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(hedef.tagName) || hedef.isContentEditable) return;
    if (document.querySelector('.acilis')) return;
    olay.preventDefault();
    sessiziDegistir();
  });
  guncelle();
}

// Menüde bulunulan sayfanın bağlantısını aria-current ile işaretler
function aktifSayfayiIsaretle() {
  const dosya = location.pathname.split('/').pop() || 'index.html';
  for (const baglanti of document.querySelectorAll('#anaMenu a')) {
    if (baglanti.getAttribute('href') === dosya) baglanti.setAttribute('aria-current', 'page');
  }
}

// Logodaki yazı bulunduğun sayfanın adını harf harf dalgalanarak yazar (mağazada MAĞAZA, HiJack'te HIJACK ...)
// [görünen ad, ekran okuyucu için ad]
const SAYFA_ADLARI = {
  'index.html': ['ANA SAYFA', 'Ana sayfa'],
  'oyun.html': ['BLACKJACK', 'Blackjack modu'],
  'hijack.html': ['HIJACK', 'HiJack modu'],
  'ogretici.html': ['ÖĞRETİCİ', 'Öğretici'],
  'magaza.html': ['MAĞAZA', 'Mağaza'],
  'skorlar.html': ['SKORLAR', 'Skorlar'],
  'iletisim.html': ['İLETİŞİM', 'İletişim'],
};

function sayfaLogosunuKur() {
  const dosya = location.pathname.split('/').pop() || 'index.html';
  // GitHub Pages 404 sayfasını her adreste sunar; dosya adına değil sayfanın içeriğine bakılır
  const sayfa = document.querySelector('.bulunamadi') ? ['GAME OVER', 'Sayfa bulunamadı'] : SAYFA_ADLARI[dosya];
  const logo = document.querySelector('.logo');
  const yazi = logo?.querySelector('span');
  if (!sayfa || !yazi) return;
  const [ad, okunurAd] = sayfa;
  logo.setAttribute('aria-label', dosya === 'index.html' ? 'Ana sayfa' : `Ana sayfa (şu an: ${okunurAd})`);
  yazi.classList.add('logo-mod');
  yazi.setAttribute('aria-hidden', 'true');
  const harfler = [...ad].map((harf, sira) => {
    const harfEl = document.createElement('span');
    harfEl.className = harf === ' ' ? 'logo-harf logo-bosluk' : 'logo-harf';
    harfEl.textContent = harf;
    harfEl.style.setProperty('--sira', String(sira));
    return harfEl;
  });
  yazi.replaceChildren(...harfler);
}

// Üst barın en sağındaki ad rozeti: adı gösterir, tıklanınca adı değiştirme penceresini açar.
// Telefonda üst bara sığmadığı için aynı düğme menünün başına da konur (CSS hangisinin görüneceğini seçer).
function adRozetiniKur() {
  const rozet = document.getElementById('adRozeti');
  const yazi = document.getElementById('ustOyuncuAdi');
  if (!rozet || !yazi) return;

  const menuListesi = document.querySelector('#anaMenu > ul');
  let menuYazisi = null;
  let menuDugmesi = null;
  if (menuListesi) {
    const oge = document.createElement('li');
    oge.className = 'menu-ad';
    menuDugmesi = document.createElement('button');
    menuDugmesi.type = 'button';
    menuDugmesi.className = 'menu-ad-dugmesi';
    // Simgenin koyu ve açık tema sürümü; CSS temaya uyanı gösterir
    const simgeler = [['ikon-koyu', 'img/ikon-oyuncu.svg'], ['ikon-acik', 'img/ikon-oyuncu-acik.svg']].map(([sinif, kaynak]) => {
      const simge = document.createElement('img');
      simge.className = `ikon ${sinif}`;
      simge.src = kaynak;
      simge.alt = '';
      simge.width = 16;
      simge.height = 16;
      return simge;
    });
    menuYazisi = document.createElement('span');
    const ipucu = document.createElement('span');
    ipucu.className = 'menu-ad-ipucu';
    ipucu.textContent = 'değiştir';
    menuDugmesi.append(...simgeler, menuYazisi, ipucu);
    oge.append(menuDugmesi);
    menuListesi.prepend(oge);
  }

  const yaz = () => {
    const ad = oyuncuAdiAl();
    yazi.textContent = ad || 'Ad gir';
    rozet.classList.toggle('ad-rozeti-bos', !ad);
    if (menuYazisi) menuYazisi.textContent = ad ? `Oyuncu: ${ad}` : 'Adını gir';
  };
  const ac = (dugme) => () => adPenceresiniAc().then(() => dugme.focus());
  rozet.addEventListener('click', ac(rozet));
  if (menuDugmesi) menuDugmesi.addEventListener('click', ac(menuDugmesi));
  document.addEventListener(AD_OLAYI, yaz);
  yaz();
}

function footerYiliniYaz() {
  const alan = document.getElementById('footerYil');
  if (alan) alan.textContent = String(new Date().getFullYear());
}

menuyuKur();
temaDugmesiniKur();
sesDugmesiniKur();
aktifSayfayiIsaretle();
sayfaLogosunuKur();
footerYiliniYaz();
adRozetiniKur();
kozmetikleriUygula();
ustBariGuncelle();
