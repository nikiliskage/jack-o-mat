// Geçmişten istatistik hesabı ve filtre + Türkçe arama testleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { istatistikHesapla, gecmisiSuz } from '../js/istatistik.js';

const kayit = (oyuncu, sonuc, net, bilet = 0) => ({ oyuncu, sonuc, net, bilet, bahis: 10 });
const gecmis = [
  kayit('Ayşe', 'kazanc', 10, 1),
  kayit('İSMAİL', 'kazanc', 15, 3),
  kayit('ali', 'kazanc', 10, 1),
  kayit('Ayşe', 'kayip', -10),
  kayit('ali', 'berabere', 0),
];

test('istatistik', () => {
  assert.deepEqual(istatistikHesapla(gecmis), {
    toplamEl: 5, kazanc: 3, kayip: 1, berabere: 1, kazanmaOrani: 60, netKazanc: 25, toplamBilet: 5,
  });
});

test('bos_gecmis_oran_sifir', () => {
  assert.equal(istatistikHesapla([]).kazanmaOrani, 0);
  assert.equal(istatistikHesapla([]).toplamEl, 0);
});

test('turkce_arama', () => {
  assert.equal(gecmisiSuz(gecmis, 'tumu', 'ismail').length, 1);
  assert.equal(gecmisiSuz(gecmis, 'tumu', 'AYŞE').length, 2);
  assert.equal(gecmisiSuz(gecmis, 'tumu', '  ayşe ').length, 2);
  assert.equal(gecmisiSuz(gecmis, 'tumu', '').length, 5);
});

test('filtre_ve_arama_birlikte', () => {
  assert.equal(gecmisiSuz(gecmis, 'kazanc', '').length, 3);
  assert.equal(gecmisiSuz(gecmis, 'kazanc', 'ayşe').length, 1);
  assert.equal(gecmisiSuz(gecmis, 'berabere', 'ali').length, 1);
  assert.equal(gecmisiSuz(gecmis, 'kayip', 'ali').length, 0);
});
