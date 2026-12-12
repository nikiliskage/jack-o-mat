// data/magaza.json kataloğunun tutarlılık testi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UCRETSIZ_URUNLER } from '../js/depo.js';

const katalog = JSON.parse(readFileSync(new URL('../data/magaza.json', import.meta.url), 'utf-8'));
const KATEGORILER = ['kartYuzu', 'kartArkasi', 'cuha', 'efekt', 'salon', 'dagitim'];

test('magaza_verisi_gecerli', () => {
  assert.equal(katalog.length, 88);
  assert.equal(new Set(katalog.map((u) => u.id)).size, 88);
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

test('fiyatlar_olceklendi', () => {
  // Saatte ~940 bilet kazanan iyi oyuncu bütün mağazayı ~6-6,5 saatte açar (önceki fiyatların 4 katı, 5'e yuvarlı)
  const fiyat = Object.fromEntries(katalog.map((u) => [u.id, u.fiyat]));
  assert.deepEqual(
    [fiyat['yuz-neon'], fiyat['yuz-altin'], fiyat['arka-synthwave'], fiyat['arka-uzayli'], fiyat['arka-ejderha']],
    [50, 160, 25, 50, 120],
  );
  assert.deepEqual(
    [fiyat['cuha-kadife'], fiyat['cuha-gece'], fiyat['cuha-galaksi'], fiyat['efekt-havaifisek'], fiyat['efekt-jackpot']],
    [30, 30, 200, 65, 95],
  );
  assert.deepEqual(
    [fiyat['salon-casino'], fiyat['salon-uzay'], fiyat['salon-sahil'], fiyat['salon-cati']],
    [40, 80, 80, 120],
  );
  const ucretliler = katalog.filter((u) => !u.ucretsizMi);
  const toplam = ucretliler.reduce((t, u) => t + u.fiyat, 0);
  assert.ok(toplam >= 5000 && toplam <= 6300, `toplam ${toplam}`);
  for (const urun of ucretliler) assert.ok(urun.fiyat >= 25 && urun.fiyat % 5 === 0, `${urun.id}: ${urun.fiyat}`);
});

test('yeni_urunler_var', () => {
  const idler = katalog.map((u) => u.id);
  for (const id of ['dagitim-klasik', 'dagitim-firildak', 'dagitim-sekme', 'dagitim-isinlanma', 'yuz-hologram',
    'yuz-gameboy', 'arka-matrix', 'arka-roket', 'arka-zar', 'arka-amblem', 'arka-plazma', 'arka-alev', 'arka-tunel', 'efekt-konfeti', 'efekt-yildirim', 'efekt-patlama',
    'salon-magara', 'salon-denizalti', 'salon-dag', 'cuha-lav', 'cuha-matrix',
    'cuha-disko', 'cuha-okyanus', 'cuha-izgara', 'cuha-aurora',
    'dagitim-ruzgar', 'dagitim-takla', 'dagitim-pat', 'dagitim-tarama', 'dagitim-matrix']) {
    assert.ok(idler.includes(id), id);
  }
});

// Efekt ürünlerinin kimlikleri <body>'ye ve önizleme kutusuna sınıf olarak eklenir.
// Bu adlar animasyon parçalarının CSS sınıflarıyla çakışırsa sayfa düzeni bozulur.
test('efekt_kimlikleri_css_sinifiyla_cakismaz', () => {
  const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf-8');
  for (const urun of katalog.filter((u) => u.kategori === 'efekt')) {
    const secici = new RegExp(`\\.${urun.id}(?![\\w-])`);
    assert.ok(!secici.test(css), `${urun.id} CSS'te seçici olarak kullanılmış`);
  }
});

test('piksel_kedi_kaldirildi', () => {
  assert.ok(!katalog.some((u) => u.id === 'arka-kedi'));
});

// Her dağıtım stilinin CSS'te bir animasyonu olmalı; yoksa kuşanınca kartlar sessizce klasik uçar
test('her_dagitim_stilinin_animasyonu_var', () => {
  const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf-8');
  for (const urun of katalog.filter((u) => u.kategori === 'dagitim')) {
    const kural = new RegExp(`\\.${urun.id} \\{\\s*--dagitim-animasyonu: ([\\w-]+)`);
    const eslesme = css.match(kural);
    assert.ok(eslesme, `${urun.id} için --dagitim-animasyonu yok`);
    assert.ok(css.includes(`@keyframes ${eslesme[1]} `), `@keyframes ${eslesme[1]} yok`);
  }
});

test('kategori_urun_sayilari', () => {
  const sayilar = Object.fromEntries(KATEGORILER.map((k) => [k, katalog.filter((u) => u.kategori === k).length]));
  assert.deepEqual(sayilar, { kartYuzu: 16, kartArkasi: 16, cuha: 16, efekt: 12, salon: 16, dagitim: 12 });
  // Mağaza geniş ekranda 4 sütundur: her kategori satırları tam doldurur
  for (const [kategori, sayi] of Object.entries(sayilar)) assert.equal(sayi % 4, 0, kategori);
});

// data/setler.json: her set dört kategoriden birer ürün içerir ve hiçbir ürün iki sette geçmez
test('setler_gecerli', () => {
  const setler = JSON.parse(readFileSync(new URL('../data/setler.json', import.meta.url), 'utf-8'));
  assert.equal(setler.length, 12);
  assert.equal(new Set(setler.map((s) => s.id)).size, 12);
  for (const set of setler) {
    assert.ok(set.ad && set.aciklama, set.id);
    const kategoriler = set.urunler.map((id) => katalog.find((u) => u.id === id)?.kategori);
    assert.deepEqual(kategoriler, ['kartYuzu', 'kartArkasi', 'cuha', 'salon'], set.id);
  }
  const hepsi = setler.flatMap((s) => s.urunler);
  assert.equal(new Set(hepsi).size, hepsi.length);
  // Hediye, setin dört parçasından biri değil ayrı bir üründür
  const hediyeler = setler.filter((s) => s.hediye).map((s) => [s.id, s.hediye]);
  assert.deepEqual(hediyeler, [['set-matrix', 'dagitim-matrix']]);
  assert.equal(katalog.find((u) => u.id === 'dagitim-matrix').kategori, 'dagitim');
});

// Her ürünün bir görünümü olmalı: CSS'te sınıfı ya da efektler.js'te dalı.
// Yoksa ürün satılır ama kuşanınca hiçbir şey değişmez.
test('her_urunun_gorunumu_var', () => {
  const css = readFileSync(new URL('../css/style.css', import.meta.url), 'utf-8');
  const efektKodu = readFileSync(new URL('../js/efektler.js', import.meta.url), 'utf-8');
  const eksik = [];
  for (const urun of katalog) {
    if (urun.kategori === 'kartYuzu') {
      if (!css.includes(`.kart-yuzu-${urun.id.replace(/^yuz-/, '')}`)) eksik.push(urun.id);
    } else if (urun.kategori === 'kartArkasi') {
      if (!css.includes(`.kart-arkasi-${urun.id.replace(/^arka-/, '')}`)) eksik.push(urun.id);
    } else if (urun.kategori === 'efekt') {
      if (urun.id !== 'efekt-jeton' && !efektKodu.includes(`'${urun.id}'`)) eksik.push(urun.id);
    } else if (!css.includes(`.${urun.id}`)) {
      eksik.push(urun.id);
    }
  }
  assert.deepEqual(eksik, []);
});
