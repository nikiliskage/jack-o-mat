// bulunamadi.js — 404.html: atari makinesinin "oyun bitti" ekranı gibi animasyon.
// GAME OVER harfleri tek tek düşer ve ara sıra bozuk ekran gibi titrer (CSS), ardından
// atari oyunlarındaki "CONTINUE? 9…0" geri sayımı oynar; sıfırda "Ana sayfaya dön" düğmesi yanıp söner.
// Başlık ekran okuyucuya düz metin olarak okunur; harfler ve sayaç yalnızca görseldir.
import { hareketAzMi } from './efektler.js';
import { sesCal } from './ses.js';

const baslik = document.querySelector('.game-over');
const sayac = document.getElementById('devamSayaci');
const dugme = document.getElementById('anaSayfayaDon');

function harfleriAyir() {
  const metin = baslik.textContent;
  const gorunen = document.createElement('span');
  gorunen.className = 'game-over-harfler';
  gorunen.setAttribute('aria-hidden', 'true');
  [...metin].forEach((harf, sira) => {
    const harfEl = document.createElement('span');
    harfEl.className = harf === ' ' ? 'go-harf go-bosluk' : 'go-harf';
    harfEl.textContent = harf;
    harfEl.style.setProperty('--sira', String(sira));
    gorunen.append(harfEl);
  });
  // Başlığın erişilebilir adı tek ve düz kalır; harfler yalnızca görsel
  baslik.setAttribute('aria-label', metin);
  baslik.replaceChildren(gorunen);
}

function geriSay() {
  let kalan = 9;
  sayac.hidden = false;
  sayac.textContent = `CONTINUE? ${kalan}`;
  const zamanlayici = setInterval(() => {
    kalan -= 1;
    if (kalan >= 0) {
      sayac.textContent = `CONTINUE? ${kalan}`;
      sesCal('geriSayim');
      return;
    }
    clearInterval(zamanlayici);
    sayac.textContent = 'PRESS START';
    sesCal('gameOver');
    sayac.classList.add('bitti');
    dugme.classList.add('dugme-cagir');
  }, 1000);
}

if (baslik && !hareketAzMi()) {
  harfleriAyir();
  // Harfler düştükten sonra geri sayım başlar
  setTimeout(geriSay, 1400);
}
