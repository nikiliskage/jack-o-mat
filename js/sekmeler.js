// sekmeler.js — erişilebilir sekme grubu (WAI-ARIA tabs): tıklama, ok tuşları, Home/End ve
// adres çubuğundaki #parça ile açılış. Öğretici ve Skorlar sayfaları kullanır.
import { sesCal } from './ses.js';

/**
 * listeEl içindeki [role="tab"] düğmelerini kurar. Her sekmenin aria-controls'u panelini gösterir.
 * Sekmenin data-sekme değeri adresteki #parça ile eşleşirse sayfa o sekmeyle açılır.
 * degisince(sekmeAdi): sekme her değiştiğinde çağrılır.
 */
export function sekmeleriKur(listeEl, { degisince = () => {} } = {}) {
  const sekmeler = [...listeEl.querySelectorAll('[role="tab"]')];

  function sec(secilen, { odaklan = false, adresiGuncelle = true } = {}) {
    for (const sekme of sekmeler) {
      const seciliMi = sekme === secilen;
      sekme.setAttribute('aria-selected', String(seciliMi));
      sekme.tabIndex = seciliMi ? 0 : -1;
      document.getElementById(sekme.getAttribute('aria-controls')).hidden = !seciliMi;
    }
    if (odaklan) secilen.focus();
    if (adresiGuncelle) history.replaceState(null, '', `#${secilen.dataset.sekme}`);
    degisince(secilen.dataset.sekme);
  }

  for (const sekme of sekmeler) {
    sekme.addEventListener('click', () => {
      sesCal('menuSec');
      sec(sekme);
    });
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
        sesCal('menuSec');
        sec(hedefler[olay.key], { odaklan: true });
      }
    });
  }

  const adrestekiSekme = sekmeler.find((sekme) => `#${sekme.dataset.sekme}` === location.hash);
  sec(adrestekiSekme ?? sekmeler[0], { adresiGuncelle: false });
  return { sec: (ad) => sec(sekmeler.find((sekme) => sekme.dataset.sekme === ad)) };
}
