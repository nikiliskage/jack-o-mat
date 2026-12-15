// Blackjack kuralları: el değeri, blackjack, krupiye, sonuç ve ödeme testleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  elDegeri, blackjackMi, krupiyeCekmeli, bolunebilirMi, sonucBelirle, odemeHesapla,
} from '../js/kurallar.js';

// Kısa yardımcı: k('ACE') -> Maça Ası, k('10','HEARTS') -> Kupa 10
const k = (deger, renk = 'SPADES') => ({ kod: '??', deger, renk, gorsel: null });
const el = (...degerler) => degerler.map((d) => k(String(d)));

test('as_11_sayilir', () => {
  assert.deepEqual(elDegeri(el('ACE', 6)), { toplam: 17, yumusakMi: true });
});

test('as_1e_duser', () => {
  assert.deepEqual(elDegeri(el('ACE', 6, 9)), { toplam: 16, yumusakMi: false });
  assert.deepEqual(elDegeri(el('ACE', 'ACE')), { toplam: 12, yumusakMi: true });
  assert.deepEqual(elDegeri(el('ACE', 'ACE', 'ACE', 8)), { toplam: 21, yumusakMi: true });
  assert.deepEqual(elDegeri(el('ACE', 'ACE', 'KING', 'KING')), { toplam: 22, yumusakMi: false });
});

test('resim_kartlari_10', () => {
  assert.equal(elDegeri(el('KING', 'QUEEN')).toplam, 20);
  assert.equal(elDegeri(el('JACK', 10)).toplam, 20);
});

test('bos_el_sifir', () => {
  assert.deepEqual(elDegeri([]), { toplam: 0, yumusakMi: false });
});

test('blackjack_sadece_iki_kart', () => {
  assert.equal(blackjackMi(el('ACE', 'KING')), true);
  assert.equal(blackjackMi(el(7, 7, 7)), false);
  assert.equal(blackjackMi(el('ACE', 5, 5)), false);
  assert.equal(blackjackMi(el(10, 9)), false);
});

test('krupiye_16da_ceker_17de_durur', () => {
  assert.equal(krupiyeCekmeli(el(10, 6)), true);
  assert.equal(krupiyeCekmeli(el(10, 7)), false);
  assert.equal(krupiyeCekmeli(el('ACE', 6)), false); // yumuşak 17'de durur
  assert.equal(krupiyeCekmeli(el('ACE', 5)), true);
});

test('sonuclar', () => {
  assert.deepEqual(sonucBelirle(el(10, 6, 6), el(10, 6, 6)), { sonuc: 'kayip', blackjackMi: false });
  assert.deepEqual(sonucBelirle(el(10, 10), el(10, 6, 6)), { sonuc: 'kazanc', blackjackMi: false });
  assert.deepEqual(sonucBelirle(el(10, 8), el(10, 8)), { sonuc: 'berabere', blackjackMi: false });
  assert.deepEqual(sonucBelirle(el(10, 9), el(10, 10)), { sonuc: 'kayip', blackjackMi: false });
  assert.deepEqual(sonucBelirle(el('ACE', 'KING'), el(10, 9, 2)), { sonuc: 'kazanc', blackjackMi: true });
  assert.deepEqual(sonucBelirle(el('ACE', 'KING'), el('ACE', 'QUEEN')), { sonuc: 'berabere', blackjackMi: false });
  assert.deepEqual(sonucBelirle(el(10, 9, 2), el('ACE', 'KING')), { sonuc: 'kayip', blackjackMi: false });
});

test('odeme', () => {
  assert.equal(odemeHesapla(100, 'kazanc', false), 200);
  assert.equal(odemeHesapla(100, 'kazanc', true), 250);
  assert.equal(odemeHesapla(25, 'kazanc', true), 62);
  assert.equal(odemeHesapla(100, 'berabere', false), 100);
  assert.equal(odemeHesapla(100, 'kayip', false), 0);
});

test('as_degeri_1', () => {
  assert.deepEqual(elDegeri(el('ACE', 'KING'), { asDegeri: 1 }), { toplam: 11, yumusakMi: false });
  assert.deepEqual(elDegeri(el('ACE', 'ACE', 9), { asDegeri: 1 }), { toplam: 11, yumusakMi: false });
});

test('krupiye_esigi', () => {
  assert.equal(krupiyeCekmeli(el(10, 6), 16), false);
  assert.equal(krupiyeCekmeli(el(10, 7), 18), true);
  assert.equal(krupiyeCekmeli(el('ACE', 6), 17, { asDegeri: 1 }), true);
});

test('bolunebilir', () => {
  assert.equal(bolunebilirMi(el(8, 8)), true);
  assert.equal(bolunebilirMi(el('KING', 10)), true);
  assert.equal(bolunebilirMi(el('ACE', 'ACE')), true);
  assert.equal(bolunebilirMi(el(9, 8)), false);
  assert.equal(bolunebilirMi(el(8, 8, 8)), false);
});

test('bolunmus_elde_21_blackjack_degil', () => {
  assert.deepEqual(sonucBelirle(el('ACE', 'KING'), el(10, 9), { bolunmusMu: true }), { sonuc: 'kazanc', blackjackMi: false });
  assert.deepEqual(sonucBelirle(el('ACE', 'KING'), el('ACE', 'QUEEN'), { bolunmusMu: true }), { sonuc: 'kayip', blackjackMi: false });
});
