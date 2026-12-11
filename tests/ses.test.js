// Ses modülü: Node'da AudioContext yoktur; çalma çağrıları sessizce hiçbir şey yapmamalı.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { sesCal, SES_ADLARI, sesAcikMi, sesiAyarla, sesSeviyesi, sesSeviyesiniAyarla, seviyeKazanci, SES_KADEMESI } from '../js/ses.js';
import { _testIcinSifirla, yaz } from '../js/depo.js';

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

test('ses_seviyesi_varsayilan_2_ve_5_kademe', () => {
  assert.equal(SES_KADEMESI, 5);
  assert.equal(sesSeviyesi(), 2);
  sesSeviyesiniAyarla(5);
  assert.equal(sesSeviyesi(), 5);
  sesSeviyesiniAyarla(9);
  assert.equal(sesSeviyesi(), 5);
  sesSeviyesiniAyarla(-1);
  assert.equal(sesSeviyesi(), 0);
  assert.equal(sesAcikMi(), false);
});

test('eski_kapali_tercihi_seviye_0_olur', () => {
  yaz('bj_ses', false);
  assert.equal(sesSeviyesi(), 0);
});

test('seviye_kazanci_artar', () => {
  assert.equal(seviyeKazanci(0), 0);
  for (let seviye = 1; seviye <= 5; seviye++) assert.ok(seviyeKazanci(seviye) > seviyeKazanci(seviye - 1));
});

test('sesi_ac_onceki_seviyeye_doner', () => {
  sesSeviyesiniAyarla(4);
  sesiAyarla(false);
  assert.equal(sesSeviyesi(), 0);
  sesiAyarla(true);
  assert.equal(sesSeviyesi(), 4);
});
