// Ses modülü: Node'da AudioContext yoktur; çalma çağrıları sessizce hiçbir şey yapmamalı.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { sesCal, SES_ADLARI, sesAcikMi, sesiAyarla } from '../js/ses.js';
import { _testIcinSifirla } from '../js/depo.js';

beforeEach(() => _testIcinSifirla());

test('butun_sesler_tanimli', () => {
  for (const ad of ['kart', 'cevir', 'jeton', 'kazan', 'blackjack', 'kaybet', 'berabere', 'satinAl', 'kusan', 'hata', 'jetonAt', 'basla']) {
    assert.ok(SES_ADLARI.includes(ad), ad);
  }
});

test('yeni_sesler_tanimli', () => {
  for (const ad of ['bat', 'ikiyeKatla', 'katGecildi', 'patron', 'hackAl', 'kosuBitti', 'kosuTamam', 'menuSec', 'geriSayim', 'gameOver']) {
    assert.ok(SES_ADLARI.includes(ad), ad);
  }
});

test('ses_motoru_yokken_hata_vermez', () => {
  for (const ad of SES_ADLARI) assert.doesNotThrow(() => sesCal(ad));
  assert.doesNotThrow(() => sesCal('olmayan-ses'));
});

test('ses_tercihi_saklanir', () => {
  assert.equal(sesAcikMi(), true);
  sesiAyarla(false);
  assert.equal(sesAcikMi(), false);
  sesiAyarla(true);
  assert.equal(sesAcikMi(), true);
});
