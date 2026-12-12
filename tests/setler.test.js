// Mağaza setleri: eksik parçaların indirimli fiyatı ve tek seferde satın alma.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setDurumu, setAlmaSonucu } from '../js/kurallar.js';

const katalog = [
  { id: 'yuz-a', kategori: 'kartYuzu', fiyat: 50 },
  { id: 'arka-a', kategori: 'kartArkasi', fiyat: 25 },
  { id: 'cuha-a', kategori: 'cuha', fiyat: 110 },
  { id: 'salon-a', kategori: 'salon', fiyat: 0 },
];
const set = { id: 'set-a', ad: 'A', urunler: ['yuz-a', 'arka-a', 'cuha-a', 'salon-a'] };
const kusanilan = { kartYuzu: 'yuz-a', kartArkasi: 'arka-a', cuha: 'cuha-a', salon: 'salon-a' };

test('set_fiyati_yuzde_on_indirimli', () => {
  const durum = setDurumu(set, katalog, ['salon-a'], {});
  assert.deepEqual(durum.eksikler.map((u) => u.id), ['yuz-a', 'arka-a', 'cuha-a']);
  assert.equal(durum.normalFiyat, 185);
  assert.equal(durum.fiyat, 167); // 166,5 yukarı yuvarlanır
});

test('sahip_olunan_parca_yeniden_odenmez', () => {
  const durum = setDurumu(set, katalog, ['salon-a', 'cuha-a'], {});
  assert.equal(durum.normalFiyat, 75);
  assert.equal(durum.fiyat, 68);
});

test('tamamlanan_set_bedava_ve_kusanilabilir', () => {
  const durum = setDurumu(set, katalog, set.urunler, {});
  assert.equal(durum.fiyat, 0);
  assert.equal(durum.eksikler.length, 0);
  assert.equal(durum.kusanildiMi, false);
  assert.equal(setDurumu(set, katalog, set.urunler, kusanilan).kusanildiMi, true);
  assert.equal(setDurumu(set, katalog, set.urunler, { ...kusanilan, cuha: 'cuha-b' }).kusanildiMi, false);
});

test('set_alinca_bilet_duser_eksikler_eklenir', () => {
  const durum = setDurumu(set, katalog, ['salon-a'], {});
  const sonuc = setAlmaSonucu(durum, 167, ['salon-a']);
  assert.deepEqual(sonuc, {
    basarili: true, yeniBilet: 0, yeniEnvanter: ['salon-a', 'yuz-a', 'arka-a', 'cuha-a'], hata: '',
  });
});

test('bilet_yetmezse_hicbir_parca_alinmaz', () => {
  const durum = setDurumu(set, katalog, ['salon-a'], {});
  assert.deepEqual(setAlmaSonucu(durum, 166, ['salon-a']), {
    basarili: false, yeniBilet: 166, yeniEnvanter: ['salon-a'], hata: 'yetersiz-bilet',
  });
});

test('tam_set_yeniden_alinamaz', () => {
  const durum = setDurumu(set, katalog, set.urunler, {});
  assert.equal(setAlmaSonucu(durum, 500, set.urunler).hata, 'zaten-sahip');
});

// Hediyeli set (ör. Matrix): hediye bedavadır, setin fiyatını değiştirmez
const hediyeliKatalog = [...katalog, { id: 'dagitim-a', kategori: 'dagitim', fiyat: 90 }];
const hediyeliSet = { ...set, hediye: 'dagitim-a' };

test('hediye_fiyati_degistirmez_ve_birlikte_gelir', () => {
  const durum = setDurumu(hediyeliSet, hediyeliKatalog, ['salon-a'], {});
  assert.equal(durum.fiyat, setDurumu(set, katalog, ['salon-a'], {}).fiyat);
  assert.equal(durum.hediye.id, 'dagitim-a');
  assert.equal(durum.hediyeBekliyorMu, true);
  const sonuc = setAlmaSonucu(durum, 167, ['salon-a']);
  assert.equal(sonuc.yeniBilet, 0);
  assert.deepEqual(sonuc.yeniEnvanter, ['salon-a', 'yuz-a', 'arka-a', 'cuha-a', 'dagitim-a']);
});

test('set_zaten_tamamsa_hediye_bedava_alinir', () => {
  const durum = setDurumu(hediyeliSet, hediyeliKatalog, set.urunler, {});
  assert.equal(durum.fiyat, 0);
  const sonuc = setAlmaSonucu(durum, 0, set.urunler);
  assert.equal(sonuc.basarili, true);
  assert.equal(sonuc.yeniBilet, 0);
  assert.deepEqual(sonuc.yeniEnvanter, [...set.urunler, 'dagitim-a']);
});

test('hediye_iki_kez_verilmez', () => {
  const envanter = [...set.urunler, 'dagitim-a'];
  const durum = setDurumu(hediyeliSet, hediyeliKatalog, envanter, {});
  assert.equal(durum.hediyeBekliyorMu, false);
  assert.equal(setAlmaSonucu(durum, 500, envanter).hata, 'zaten-sahip');
  assert.equal(setDurumu(set, katalog, [], {}).hediye, null);
});
