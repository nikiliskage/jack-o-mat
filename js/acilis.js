// acilis.js — Ana sayfanın açılışı: iki oyunlu bir atari makinesi, JACK-O-MAT.
// 1) Tüplü ekran açılır, "INSERT COIN" yanıp söner ve bekler.
// 2) Tıklayınca ya da bir tuşa basınca jeton yuvaya düşer, "CREDIT 01", makinenin adı JACK-O-MAT
//    harf harf düşer ("2 OYUN · 1 MAKİNE"), "PRESS START" yanıp söner ve bekler.
// 3) Tekrar basınca, oyuncunun adı henüz yoksa "ADINI GİR" ekranı gelir (atari skor tablosu gibi);
//    ad kaydedilince ya da zaten varsa "OYUN SEÇ" listesi gelir: ok tuşlarıyla Blackjack ya da HiJack seçilir.
// 4) Seçilen oyunun adı kendi renginde dev harflerle düşer, "GAME START" yanıp söner ve açılış
//    kapanmadan o oyunun sayfası açılır (ana sayfa arada görünmez). Esc her an açılışı geçer ve ana sayfada kalır.
// Oturum başına bir kez oynar; hareket azaltma tercihinde hiç oynamaz.
import { hareketAzMi } from './efektler.js';
import { sesCal } from './ses.js';
import { oyuncuAdiAl } from './depo.js';
import { adiKaydet } from './ad-sor.js';
import { oyuncuAdiHatasi, OYUNCU_ADI_SINIRI } from './dogrulama.js';

const OTURUM_ANAHTARI = 'bj_acilisGoruldu';
const MAKINE_ADI = 'JACK-O-MAT';
const OYUN_ADI_SURESI_MS = 1700;

// Metni harf harf düşecek kutucuklara böler (boşluklar korunur)
function harfleriDiz(kap, metin) {
  const harfler = [...metin].map((harf, sira) => {
    const span = document.createElement('span');
    span.className = 'acilis-harf';
    span.textContent = harf;
    span.style.setProperty('--sira', String(sira));
    return span;
  });
  kap.replaceChildren(...harfler);
}

function olustur(etiket, sinif, metin) {
  const eleman = document.createElement(etiket);
  eleman.className = sinif;
  if (metin !== undefined) eleman.textContent = metin;
  return eleman;
}

function dahaOnceGorulduMu() {
  try {
    return sessionStorage.getItem(OTURUM_ANAHTARI) === '1';
  } catch {
    return false;
  }
}

function gorulduOlarakIsaretle() {
  try {
    sessionStorage.setItem(OTURUM_ANAHTARI, '1');
  } catch {
    /* oturum deposu yoksa her seferinde oynar */
  }
}

/** Açılışı oynatır; oyuncu başlattığında ya da geçtiğinde çözülen bir Promise döndürür. */
export function acilisOynat() {
  if (hareketAzMi() || dahaOnceGorulduMu()) return Promise.resolve();
  gorulduOlarakIsaretle();

  // Açılış bir iletişim kutusu gibidir: odak içindeki düğmededir, Esc kapatır
  const perde = olustur('div', 'acilis');
  perde.setAttribute('role', 'dialog');
  perde.setAttribute('aria-modal', 'true');
  perde.setAttribute('aria-label', 'Açılış ekranı');
  const ekran = olustur('div', 'acilis-ekran');

  const jetonSahnesi = olustur('div', 'acilis-sahne acilis-jeton-sahnesi');
  const jetonYazisi = olustur('p', 'acilis-yazi acilis-jeton-yazisi', 'INSERT COIN');
  const jeton = document.createElement('img');
  jeton.src = 'img/ikon-jeton.svg';
  jeton.alt = '';
  jeton.className = 'acilis-jeton';
  const yuva = olustur('span', 'acilis-yuva');
  const kredi = olustur('p', 'acilis-yazi acilis-kredi', 'CREDIT 01');
  jetonSahnesi.append(jetonYazisi, jeton, yuva, kredi);

  const logoSahnesi = olustur('div', 'acilis-sahne acilis-logo-sahnesi');
  const logo = olustur('p', 'acilis-logo');
  logo.setAttribute('aria-hidden', 'true');
  harfleriDiz(logo, MAKINE_ADI);
  const makineAlt = olustur('p', 'acilis-makine-alt', '2 OYUN · 1 MAKİNE');
  const basla = olustur('p', 'acilis-yazi acilis-basla', 'PRESS START');
  logoSahnesi.append(logo, makineAlt, basla);

  // Seçimden sonra: seçilen oyunun adı ve "GAME START"
  const oyunSahnesi = olustur('div', 'acilis-sahne acilis-oyun-sahnesi');
  const oyunAdi = olustur('p', 'acilis-logo acilis-oyun-adi');
  oyunAdi.setAttribute('aria-hidden', 'true');
  const oyunBasliyor = olustur('p', 'acilis-yazi acilis-oyun-basliyor', 'GAME START');
  const oyunDuyurusu = olustur('p', 'gorsel-gizli');
  oyunDuyurusu.setAttribute('role', 'status');
  oyunSahnesi.append(oyunAdi, oyunBasliyor, oyunDuyurusu);

  // Ad girişi: atari skor tablosundaki gibi, yanıp sönen imleçli tek satır
  const adSahnesi = olustur('div', 'acilis-sahne acilis-ad-sahnesi');
  const adFormu = olustur('form', 'acilis-ad-formu');
  adFormu.noValidate = true;
  const adEtiketi = olustur('label', 'acilis-yazi acilis-ad-basligi', 'ADINI GİR');
  adEtiketi.htmlFor = 'acilisAd';
  const adGirisi = document.createElement('input');
  adGirisi.id = 'acilisAd';
  adGirisi.className = 'acilis-ad-girisi';
  adGirisi.type = 'text';
  adGirisi.maxLength = OYUNCU_ADI_SINIRI;
  adGirisi.autocomplete = 'nickname';
  adGirisi.spellcheck = false;
  adGirisi.setAttribute('aria-describedby', 'acilisAdHata');
  const adHata = olustur('p', 'acilis-ad-hata');
  adHata.id = 'acilisAdHata';
  adHata.setAttribute('role', 'alert');
  const adNotu = olustur('p', 'acilis-ad-notu', 'Skor tablosunda bu adla görünürsün.');
  adFormu.append(adEtiketi, adGirisi, adHata, adNotu);
  adSahnesi.append(adFormu);

  // Mod seçimi: atari menüsü gibi, seçili satırın önünde ▶ imleci
  const modSahnesi = olustur('div', 'acilis-sahne acilis-mod-sahnesi');
  const modBasligi = olustur('p', 'acilis-yazi acilis-mod-basligi', 'OYUN SEÇ');
  const modListesi = olustur('div', 'acilis-modlar');
  modListesi.setAttribute('role', 'group');
  modListesi.setAttribute('aria-label', 'Oyun modu seç');
  const modlar = [
    { metin: '♠ BLACKJACK', ad: 'BLACKJACK', okunur: 'Blackjack', alt: 'Klasik 21', adres: 'oyun.html', sinif: 'acilis-mod-blackjack' },
    { metin: 'HIJACK', ad: 'HIJACK', okunur: 'HiJack', simge: true, alt: 'Roguelike 21', adres: 'hijack.html', sinif: 'acilis-mod-hijack' },
  ].map((mod) => {
    const secenek = olustur('button', `acilis-mod ${mod.sinif}`);
    secenek.type = 'button';
    secenek.tabIndex = -1;
    secenek.dataset.adres = mod.adres;
    secenek.dataset.ad = mod.ad;
    secenek.dataset.okunur = mod.okunur;
    secenek.dataset.sinif = mod.sinif;
    const ad = olustur('span', 'acilis-mod-adi', mod.metin);
    if (mod.simge) {
      // Simge yazının rengini alır (CSS maskesi), ♠ gibi
      const simge = olustur('span', 'mod-ikonu');
      simge.setAttribute('aria-hidden', 'true');
      ad.prepend(simge, ' ');
    }
    secenek.append(ad, olustur('span', 'acilis-mod-alt', mod.alt));
    modListesi.append(secenek);
    return secenek;
  });
  modSahnesi.append(modBasligi, modListesi);

  const alt = olustur('div', 'acilis-alt');
  const dugme = olustur('button', 'acilis-dugme', '▶ Jeton at');
  dugme.type = 'button';
  const ipucu = olustur('p', 'acilis-ipucu', 'Tıkla ya da bir tuşa bas · Esc: geç');
  alt.append(dugme, ipucu);

  ekran.append(jetonSahnesi, logoSahnesi, adSahnesi, modSahnesi, oyunSahnesi, alt);
  perde.append(ekran);
  document.body.append(perde);
  dugme.focus();

  return new Promise((coz) => {
    let asama = 'jeton'; // jeton -> bekle -> basla -> (ad) -> mod -> oyun -> bitti

    function bitir() {
      if (asama === 'bitti') return;
      asama = 'bitti';
      perde.classList.add('acilis-kapan');
      document.removeEventListener('keydown', tusaBasildi);
      setTimeout(() => {
        perde.remove();
        coz();
      }, 450);
    }

    function ilerle() {
      if (asama === 'jeton') {
        // Jeton yuvaya düşer; ardından logo sahnesi gelir ve başlatmak için yeniden beklenir
        asama = 'bekle';
        sesCal('jetonAt');
        perde.classList.add('acilis-jeton-atildi');
        dugme.textContent = '…';
        setTimeout(() => {
          perde.classList.add('acilis-logo-goster');
          dugme.textContent = '▶ Başla';
          asama = 'basla';
        }, 1100);
      } else if (asama === 'basla') {
        sesCal('basla');
        dugme.hidden = true;
        if (oyuncuAdiAl()) {
          modlariGoster();
        } else {
          // Ad yoksa önce sorulur; odak yazı alanında
          asama = 'ad';
          perde.classList.add('acilis-ad-goster');
          ipucu.textContent = 'Adını yaz · Enter: tamam · Esc: geç';
          adGirisi.focus();
        }
      }
    }

    // Mod seçimine geçilir; odak ilk modda
    function modlariGoster() {
      asama = 'mod';
      perde.classList.remove('acilis-ad-goster');
      perde.classList.add('acilis-mod-goster');
      ipucu.textContent = '↑ ↓ seç · Enter: oyna · Esc: ana sayfa';
      modSec(0);
    }

    adFormu.addEventListener('submit', (olay) => {
      olay.preventDefault();
      if (asama !== 'ad') return;
      const hata = oyuncuAdiHatasi(adGirisi.value);
      if (hata) {
        adHata.textContent = hata;
        adGirisi.setAttribute('aria-invalid', 'true');
        adGirisi.focus();
        return;
      }
      adiKaydet(adGirisi.value); // üst bardaki rozet de güncellenir
      sesCal('menuSec');
      modlariGoster();
    });

    adGirisi.addEventListener('input', () => {
      adHata.textContent = '';
      adGirisi.removeAttribute('aria-invalid');
    });

    function modSec(sira) {
      if (modlar[sira] && !modlar[sira].classList.contains('secili')) sesCal('menuSec');
      modlar.forEach((secenek, i) => {
        secenek.classList.toggle('secili', i === sira);
        secenek.tabIndex = i === sira ? 0 : -1;
      });
      modlar[sira].focus();
    }

    // Seçilen oyunun adı dev harflerle düşer, "GAME START" yanıp söner, sonra o oyunun sayfası açılır
    function moduAc(secenek) {
      if (asama !== 'mod') return;
      asama = 'oyun';
      sesCal('basla');
      oyunAdi.className = `acilis-logo acilis-oyun-adi ${secenek.dataset.sinif}`;
      harfleriDiz(oyunAdi, secenek.dataset.ad);
      oyunDuyurusu.textContent = `${secenek.dataset.okunur} başlıyor`;
      perde.classList.add('acilis-oyun-goster');
      ipucu.textContent = '';
      // Açılış kapanmadan doğrudan oyuna gidilir; arada ana sayfa görünmez
      setTimeout(() => {
        sesCal('jetonAt');
        asama = 'bitti';
        document.removeEventListener('keydown', tusaBasildi);
        location.assign(secenek.dataset.adres);
      }, OYUN_ADI_SURESI_MS);
    }

    modlar.forEach((secenek, sira) => {
      secenek.addEventListener('click', (olay) => {
        olay.stopPropagation();
        moduAc(secenek);
      });
      secenek.addEventListener('mouseenter', () => {
        if (asama === 'mod') modSec(sira);
      });
    });

    function tusaBasildi(olay) {
      if (olay.key === 'Escape') {
        olay.preventDefault();
        bitir();
        return;
      }
      if (olay.key === 'Tab') {
        olay.preventDefault(); // odak açılışın içinde kalsın
        return;
      }
      // Ad yazılırken tuşlar yazı alanına gider (Enter formu gönderir)
      if (asama === 'ad') return;
      if (olay.repeat || olay.ctrlKey || olay.metaKey || olay.altKey) return;
      olay.preventDefault();
      if (asama === 'mod') {
        const sira = modlar.findIndex((secenek) => secenek.classList.contains('secili'));
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(olay.key)) modSec(1 - sira);
        else if (olay.key === 'Enter' || olay.key === ' ') moduAc(modlar[sira]);
        return;
      }
      ilerle();
    }

    // Oyundan "Geri" ile dönülürse tarayıcı sayfayı önbellekten açar: açılış ekranı kalmasın
    window.addEventListener('pageshow', (olay) => {
      if (olay.persisted && perde.isConnected) {
        perde.remove();
        coz();
      }
    });

    document.addEventListener('keydown', tusaBasildi);
    perde.addEventListener('click', () => {
      if (asama === 'ad') adGirisi.focus(); // ekrana tıklanınca da yazmaya devam edilebilsin
      else if (asama !== 'mod') ilerle();
    });
  });
}
