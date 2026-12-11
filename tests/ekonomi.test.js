// Bahis sınırları, double, bilet kazancı ve mağaza satın alma kuralları.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bahisiSinirla, doubleYapilabilirMi, kazanilanBilet, satinAlmaSonucu, sifirlamaCezasi, BAHIS_ADIMI, EL_BASINA_EN_COK_BILET,
} from '../js/kurallar.js';

test('bahis_50nin_katlari', () => {
  assert.equal(BAHIS_ADIMI, 50);
  assert.equal(bahisiSinirla('', 1000), 50);
  assert.equal(bahisiSinirla(0, 1000), 50);
  assert.equal(bahisiSinirla('12.7', 1000), 50);
  assert.equal(bahisiSinirla(57, 1000), 50);
  assert.equal(bahisiSinirla(149, 1000), 100);
  assert.equal(bahisiSinirla(-5, 1000), 50);
  assert.equal(bahisiSinirla(5000, 1000), 1000);
  assert.equal(bahisiSinirla('abc', 1000), 50);
  assert.equal(bahisiSinirla(500, 280), 250);
});

test('bakiye_50den_azsa_bahis_yok', () => {
  assert.equal(bahisiSinirla(50, 0), 0);
  assert.equal(bahisiSinirla(50, 49), 0);
});

test('double', () => {
  assert.equal(doubleYapilabilirMi(2, 100, 100), true);
  assert.equal(doubleYapilabilirMi(3, 100, 500), false);
  assert.equal(doubleYapilabilirMi(2, 100, 99), false);
});

test('bilet_her_50_jetona_1', () => {
  assert.equal(kazanilanBilet(50, 'kazanc', false), 1);
  assert.equal(kazanilanBilet(100, 'kazanc', false), 2);
  assert.equal(kazanilanBilet(250, 'kazanc', false), 5);
  assert.equal(kazanilanBilet(100, 'kazanc', true), 4);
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

test('el_basina_bilet_sinirli', () => {
  assert.equal(EL_BASINA_EN_COK_BILET, 5);
  assert.equal(kazanilanBilet(250, 'kazanc', false), 5);
  assert.equal(kazanilanBilet(1000, 'kazanc', false), 5);
  assert.equal(kazanilanBilet(5000, 'kazanc', false), 5);
  assert.equal(kazanilanBilet(1000, 'kazanc', true), 10);
});

test('sifirlama_biletin_yarisini_alir', () => {
  assert.equal(sifirlamaCezasi(40), 20);
  assert.equal(sifirlamaCezasi(41), 21);
  assert.equal(sifirlamaCezasi(1), 1);
  assert.equal(sifirlamaCezasi(0), 0);
});
