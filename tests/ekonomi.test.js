// Bahis sınırları, double, bilet kazancı ve mağaza satın alma kuralları.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bahisiSinirla, doubleYapilabilirMi, kazanilanBilet, satinAlmaSonucu, BAHIS_ADIMI } from '../js/kurallar.js';

test('bahis_10un_katlari', () => {
  assert.equal(BAHIS_ADIMI, 10);
  assert.equal(bahisiSinirla('', 1000), 10);
  assert.equal(bahisiSinirla(0, 1000), 10);
  assert.equal(bahisiSinirla('12.7', 1000), 10);
  assert.equal(bahisiSinirla(57, 1000), 50);
  assert.equal(bahisiSinirla(-5, 1000), 10);
  assert.equal(bahisiSinirla(5000, 1000), 1000);
  assert.equal(bahisiSinirla('abc', 1000), 10);
  assert.equal(bahisiSinirla(100, 95), 90);
});

test('bakiye_10dan_azsa_bahis_yok', () => {
  assert.equal(bahisiSinirla(50, 0), 0);
  assert.equal(bahisiSinirla(10, 9), 0);
});

test('double', () => {
  assert.equal(doubleYapilabilirMi(2, 100, 100), true);
  assert.equal(doubleYapilabilirMi(3, 100, 500), false);
  assert.equal(doubleYapilabilirMi(2, 100, 99), false);
});

test('bilet', () => {
  assert.equal(kazanilanBilet(5, 'kazanc', false), 1);
  assert.equal(kazanilanBilet(19, 'kazanc', false), 1);
  assert.equal(kazanilanBilet(50, 'kazanc', false), 5);
  assert.equal(kazanilanBilet(1000, 'kazanc', false), 100);
  assert.equal(kazanilanBilet(100, 'kazanc', true), 20);
  assert.equal(kazanilanBilet(100, 'kayip', false), 0);
  assert.equal(kazanilanBilet(100, 'berabere', false), 0);
});

test('satin_alma', () => {
  const urun = { id: 'arka-uzayli', fiyat: 60 };
  const basarili = satinAlmaSonucu(urun, 100, ['arka-dama']);
  assert.deepEqual(basarili, { basarili: true, yeniBilet: 40, yeniEnvanter: ['arka-dama', 'arka-uzayli'], hata: '' });

  const yetersiz = satinAlmaSonucu(urun, 59, ['arka-dama']);
  assert.deepEqual(yetersiz, { basarili: false, yeniBilet: 59, yeniEnvanter: ['arka-dama'], hata: 'yetersiz-bilet' });

  const sahip = satinAlmaSonucu(urun, 100, ['arka-uzayli']);
  assert.deepEqual(sahip, { basarili: false, yeniBilet: 100, yeniEnvanter: ['arka-uzayli'], hata: 'zaten-sahip' });
});
