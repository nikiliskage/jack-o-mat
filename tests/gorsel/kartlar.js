// Geliştirme önizlemesi: 52 kartı iki yüzle çizer, bozuk görselin CSS'e düştüğünü
// ve kapalı kartın açılmasını gösterir.
import { kartElemaniOlustur, kartiAc } from '../../js/kart-cizim.js';

const yanit = await fetch('../../data/deste.json');
const deste = await yanit.json();
const gorselAdresi = (kod) => `https://deckofcardsapi.com/static/img/${kod}.png`;

for (const kart of deste) {
  document.getElementById('piksel').append(kartElemaniOlustur({ ...kart, gorsel: null }, { kartYuzu: 'yuz-piksel' }));
  document.getElementById('klasik').append(kartElemaniOlustur({ ...kart, gorsel: gorselAdresi(kart.kod) }));
}

const ozel = document.getElementById('ozel');
const bozuk = { kod: 'QH', deger: 'QUEEN', renk: 'HEARTS', gorsel: 'https://deckofcardsapi.com/static/img/YOK.png' };
ozel.append(kartElemaniOlustur(bozuk));
const gizli = { kod: 'AS', deger: 'ACE', renk: 'SPADES', gorsel: gorselAdresi('AS') };
const kapaliKart = kartElemaniOlustur(gizli, { kapaliMi: true });
ozel.append(kapaliKart);
document.getElementById('kapaliAc').addEventListener('click', () => kartiAc(kapaliKart, gizli));
