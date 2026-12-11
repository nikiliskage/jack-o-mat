// Geçmişten istatistik hesabı ve filtre + Türkçe arama testleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { istatistikHesapla, gecmisiSuz, oranSeviyesi, hijackIstatistik, hijackGecmisiSuz } from '../js/istatistik.js';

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

test('oran_seviyeleri', () => {
  assert.equal(oranSeviyesi(30, 20), 'soguk');
  assert.equal(oranSeviyesi(40, 20), 'ilik');
  assert.equal(oranSeviyesi(54, 20), 'ilik');
  assert.equal(oranSeviyesi(55, 20), 'sicak');
  assert.equal(oranSeviyesi(69, 20), 'sicak');
  assert.equal(oranSeviyesi(70, 20), 'ates');
  assert.equal(oranSeviyesi(100, 20), 'ates');
});

test('az_elde_oran_coskusu_yok', () => {
  assert.equal(oranSeviyesi(100, 1), 'soguk');
  assert.equal(oranSeviyesi(80, 4), 'soguk');
  assert.equal(oranSeviyesi(80, 5), 'ates');
});

const kosuKaydi = (oyuncu, gecilenKat, odul, kazandiMi = false) => ({ oyuncu, gecilenKat, ulasilanKat: Math.min(gecilenKat + 1, 6), puan: 50 * gecilenKat, odul, kazandiMi });

test('hijack_istatistik', () => {
  assert.deepEqual(hijackIstatistik([]), { kosu: 0, enIyiKat: 0, ortalamaKat: 0, tamamlanan: 0, toplamOdul: 0 });
  const liste = [kosuKaydi('Ayşe', 6, 16, true), kosuKaydi('Can', 1, 1), kosuKaydi('Ayşe', 2, 2)];
  assert.deepEqual(hijackIstatistik(liste), { kosu: 3, enIyiKat: 6, ortalamaKat: 3, tamamlanan: 1, toplamOdul: 19 });
});

test('hijack_gecmisi_suz', () => {
  const liste = [kosuKaydi('Ayşe', 6, 16, true), kosuKaydi('Can', 1, 1), kosuKaydi('AYŞE', 2, 2)];
  assert.equal(hijackGecmisiSuz(liste, 'tumu', '').length, 3);
  assert.equal(hijackGecmisiSuz(liste, 'tamamlandi', '').length, 1);
  assert.equal(hijackGecmisiSuz(liste, 'bitti', '').length, 2);
  assert.equal(hijackGecmisiSuz(liste, 'tumu', 'ayşe').length, 2); // Türkçe büyük/küçük harf
  assert.equal(hijackGecmisiSuz(liste, 'bitti', 'ayşe').length, 1);
});
