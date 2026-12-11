// Çevrimdışı deste verisi ve karıştırma testleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { karistir, cokluDesteOlustur } from '../js/kurallar.js';

const deste = JSON.parse(readFileSync(new URL('../data/deste.json', import.meta.url), 'utf-8'));

test('deste_json_52_benzersiz_kart', () => {
  assert.equal(deste.length, 52);
  assert.equal(new Set(deste.map((k) => k.kod)).size, 52);
  for (const renk of ['SPADES', 'HEARTS', 'DIAMONDS', 'CLUBS']) {
    assert.equal(deste.filter((k) => k.renk === renk).length, 13, renk);
  }
  assert.deepEqual(deste.find((k) => k.kod === '0H'), {
    kod: '0H', deger: '10', renk: 'HEARTS', gorsel: 'https://deckofcardsapi.com/static/img/0H.png',
  });
});

// HiJack yerel desteyi kullanır; "Klasik" kart yüzü API'nin aynı resimlerini göstersin diye
// her kartta Deck of Cards resim adresi vardır (karo ası API'de aceDiamonds.png adını taşır)
test('deste_json_kart_gorselleri_api_ile_ayni', () => {
  for (const kart of deste) {
    const dosya = kart.kod === 'AD' ? 'aceDiamonds' : kart.kod;
    assert.equal(kart.gorsel, `https://deckofcardsapi.com/static/img/${dosya}.png`, kart.kod);
  }
});

test('alti_deste_312_kart', () => {
  const ayakkabi = cokluDesteOlustur(deste, 6);
  assert.equal(ayakkabi.length, 312);
  assert.equal(ayakkabi.filter((k) => k.kod === 'AS').length, 6);
  assert.equal(ayakkabi[0].gorsel, deste[0].gorsel);
});

test('karistir_ayni_elemanlar', () => {
  const girdi = [1, 2, 3, 4, 5, 6];
  const sonuc = karistir(girdi);
  assert.deepEqual([...sonuc].sort(), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(girdi, [1, 2, 3, 4, 5, 6]);
});

test('karistir_deterministik', () => {
  assert.deepEqual(karistir([1, 2, 3, 4], () => 0), [2, 3, 4, 1]);
});
