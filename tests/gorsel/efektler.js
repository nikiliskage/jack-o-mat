// Geliştirme önizlemesi: ?sonuc=bj|kazanc|kayip|berabere&efekt=efekt-jeton|efekt-havaifisek|efekt-jackpot
import { kartElemaniOlustur } from '../../js/kart-cizim.js';
import { sonucEfektiOynat } from '../../js/efektler.js';

const parametre = new URLSearchParams(location.search);
const tur = parametre.get('sonuc') || 'bj';
const kart = (deger, renk) => ({ kod: '??', deger, renk, gorsel: null });
document.getElementById('krupiyeEli').append(
  kartElemaniOlustur(kart('9', 'DIAMONDS'), { kartYuzu: 'yuz-piksel' }),
  kartElemaniOlustur(kart('7', 'CLUBS'), { kartYuzu: 'yuz-piksel' }),
);
document.getElementById('oyuncuEli').append(
  kartElemaniOlustur(kart('ACE', 'SPADES'), { kartYuzu: 'yuz-piksel' }),
  kartElemaniOlustur(kart('KING', 'HEARTS'), { kartYuzu: 'yuz-piksel' }),
);
sonucEfektiOynat(document.querySelector('.masa-alani'), {
  sonuc: tur === 'bj' ? 'kazanc' : tur,
  blackjackMi: tur === 'bj',
  net: tur === 'bj' ? 150 : 100,
  bilet: tur === 'bj' ? 20 : 10,
  efekt: parametre.get('efekt') || 'efekt-jeton',
});
