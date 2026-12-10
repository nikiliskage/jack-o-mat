// acilis.js — Ana sayfanın açılış animasyonu: atari makinesi açılır gibi.
// Tüplü ekran çizgiden açılır -> "INSERT COIN", jeton yuvaya düşer -> BLACKJACK harf harf
// düşer -> "PRESS START" -> ekran kapanır. Oturum başına bir kez oynar; herhangi bir tuş,
// tıklama ya da dokunuş atlar. Hareket azaltma tercihinde hiç oynamaz.
import { hareketAzMi } from './efektler.js';

const OTURUM_ANAHTARI = 'bj_acilisGoruldu';
const SURE_MS = 3600;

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

/** Açılışı oynatır; bittiğinde (ya da atlandığında) çözülen bir Promise döndürür. */
export function acilisOynat() {
  if (hareketAzMi() || dahaOnceGorulduMu()) return Promise.resolve();
  gorulduOlarakIsaretle();

  const perde = olustur('div', 'acilis');
  perde.setAttribute('aria-hidden', 'true');
  const ekran = olustur('div', 'acilis-ekran');

  const jetonYazisi = olustur('p', 'acilis-yazi acilis-jeton-yazisi', 'INSERT COIN');
  const jeton = document.createElement('img');
  jeton.src = 'img/ikon-jeton.svg';
  jeton.alt = '';
  jeton.className = 'acilis-jeton';
  const yuva = olustur('span', 'acilis-yuva');
  const kredi = olustur('p', 'acilis-yazi acilis-kredi', 'CREDIT 01');

  const logo = olustur('p', 'acilis-logo');
  [...'BLACKJACK'].forEach((harf, sira) => {
    const span = olustur('span', 'acilis-harf', harf);
    span.style.setProperty('--sira', String(sira));
    logo.append(span);
  });
  const basla = olustur('p', 'acilis-yazi acilis-basla', 'PRESS START');
  const atla = olustur('p', 'acilis-atla', 'Geçmek için bir tuşa bas');

  // İki sahne ekranda aynı yerde üst üste durur: önce jeton, sonra logo
  const jetonSahnesi = olustur('div', 'acilis-sahne acilis-jeton-sahnesi');
  jetonSahnesi.append(jetonYazisi, jeton, yuva, kredi);
  const logoSahnesi = olustur('div', 'acilis-sahne');
  logoSahnesi.append(logo, basla);
  ekran.append(jetonSahnesi, logoSahnesi, atla);
  perde.append(ekran);
  document.body.append(perde);

  return new Promise((coz) => {
    let bittiMi = false;
    const zamanlayicilar = [];

    function bitir() {
      if (bittiMi) return;
      bittiMi = true;
      zamanlayicilar.forEach(clearTimeout);
      perde.classList.add('acilis-kapan');
      document.removeEventListener('keydown', bitir);
      perde.removeEventListener('pointerdown', bitir);
      setTimeout(() => {
        perde.remove();
        coz();
      }, 450);
    }

    document.addEventListener('keydown', bitir);
    perde.addEventListener('pointerdown', bitir);
    zamanlayicilar.push(setTimeout(bitir, SURE_MS));
  });
}
