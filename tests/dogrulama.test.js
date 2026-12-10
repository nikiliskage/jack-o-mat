// İletişim formu doğrulama kuralları.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formuDogrula } from '../js/dogrulama.js';

const gecerli = { ad: 'Ayşe', eposta: 'ayse@ornek.com', mesaj: 'Oyun çok güzel olmuş!' };

test('gecerli_form', () => {
  assert.deepEqual(formuDogrula(gecerli), { gecerliMi: true, hatalar: {} });
});

test('bos_alanlar', () => {
  const sonuc = formuDogrula({ ad: '', eposta: '', mesaj: '' });
  assert.equal(sonuc.gecerliMi, false);
  assert.deepEqual(sonuc.hatalar, {
    ad: 'Adını yaz.',
    eposta: 'E-posta adresini yaz.',
    mesaj: 'Mesajını yaz.',
  });
});

test('ad_en_az_2_karakter', () => {
  assert.equal(formuDogrula({ ...gecerli, ad: '  a ' }).hatalar.ad, 'Ad en az 2 karakter olmalı.');
});

test('eposta_bicimi', () => {
  const hata = 'Geçerli bir e-posta adresi yaz (ör. ad@ornek.com).';
  assert.equal(formuDogrula({ ...gecerli, eposta: 'ayse@ornek' }).hatalar.eposta, hata);
  assert.equal(formuDogrula({ ...gecerli, eposta: 'ayse ornek.com' }).hatalar.eposta, hata);
  assert.equal(formuDogrula({ ...gecerli, eposta: ' ayse@ornek.com ' }).gecerliMi, true);
});

test('mesaj_en_az_10_karakter', () => {
  assert.equal(formuDogrula({ ...gecerli, mesaj: 'kısa' }).hatalar.mesaj, 'Mesaj en az 10 karakter olmalı.');
});
