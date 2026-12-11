// acilis.js — Ana sayfanın açılış animasyonu: atari makinesi gibi oyuncunun hamlesini bekler.
// 1) Tüplü ekran açılır, "INSERT COIN" yanıp söner ve bekler.
// 2) Tıklayınca ya da bir tuşa basınca jeton yuvaya düşer, "CREDIT 01", BLACKJACK harf harf düşer,
//    "PRESS START" yanıp söner ve bekler.
// 3) Tekrar basınca ekran kapanır ve site açılır. Esc her an açılışı geçer.
// Oturum başına bir kez oynar; hareket azaltma tercihinde hiç oynamaz.
import { hareketAzMi } from './efektler.js';
import { sesCal } from './ses.js';

const OTURUM_ANAHTARI = 'bj_acilisGoruldu';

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
  [...'BLACKJACK'].forEach((harf, sira) => {
    const span = olustur('span', 'acilis-harf', harf);
    span.style.setProperty('--sira', String(sira));
    logo.append(span);
  });
  const basla = olustur('p', 'acilis-yazi acilis-basla', 'PRESS START');
  logoSahnesi.append(logo, basla);

  const alt = olustur('div', 'acilis-alt');
  const dugme = olustur('button', 'acilis-dugme', '▶ Jeton at');
  dugme.type = 'button';
  const ipucu = olustur('p', 'acilis-ipucu', 'Tıkla ya da bir tuşa bas · Esc: geç');
  alt.append(dugme, ipucu);

  ekran.append(jetonSahnesi, logoSahnesi, alt);
  perde.append(ekran);
  document.body.append(perde);
  dugme.focus();

  return new Promise((coz) => {
    let asama = 'jeton'; // jeton -> bekle -> basla -> bitti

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
        bitir();
      }
    }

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
      if (olay.repeat || olay.ctrlKey || olay.metaKey || olay.altKey) return;
      olay.preventDefault();
      ilerle();
    }

    document.addEventListener('keydown', tusaBasildi);
    perde.addEventListener('click', ilerle);
  });
}
