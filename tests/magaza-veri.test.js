// data/magaza.json kataloğunun tutarlılık testi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UCRETSIZ_URUNLER } from '../js/depo.js';

const katalog = JSON.parse(readFileSync(new URL('../data/magaza.json', import.meta.url), 'utf-8'));
const KATEGORILER = ['kartYuzu', 'kartArkasi', 'cuha', 'efekt', 'salon'];

test('magaza_verisi_gecerli', () => {
  assert.equal(katalog.length, 20);
  assert.equal(new Set(katalog.map((u) => u.id)).size, 20);
  for (const urun of katalog) {
    assert.ok(KATEGORILER.includes(urun.kategori), urun.id);
    assert.equal(typeof urun.ad, 'string');
    assert.equal(typeof urun.aciklama, 'string');
    assert.equal(typeof urun.fiyat, 'number');
    if (urun.ucretsizMi) assert.equal(urun.fiyat, 0, urun.id);
  }
  for (const kategori of KATEGORILER) {
    assert.ok(katalog.some((u) => u.kategori === kategori && u.ucretsizMi), kategori);
  }
  const ucretsizler = katalog.filter((u) => u.ucretsizMi).map((u) => u.id).sort();
  assert.deepEqual(ucretsizler, [...UCRETSIZ_URUNLER].sort());
});

test('fiyatlar_tasarima_uygun', () => {
  const fiyat = Object.fromEntries(katalog.map((u) => [u.id, u.fiyat]));
  assert.deepEqual(
    [fiyat['yuz-neon'], fiyat['yuz-altin'], fiyat['arka-synthwave'], fiyat['arka-uzayli'], fiyat['arka-ejderha']],
    [60, 200, 30, 60, 150],
  );
  assert.deepEqual(
    [fiyat['cuha-kadife'], fiyat['cuha-gece'], fiyat['cuha-galaksi'], fiyat['efekt-havaifisek'], fiyat['efekt-jackpot']],
    [40, 40, 250, 80, 120],
  );
  assert.deepEqual(
    [fiyat['salon-casino'], fiyat['salon-uzay'], fiyat['salon-sahil'], fiyat['salon-cati']],
    [50, 100, 100, 150],
  );
});
