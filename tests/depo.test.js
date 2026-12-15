// depo.js testleri: Node'da localStorage olmadığı için modülün bellek içi yedeği kullanılır.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  yaz, bakiyeAl, bakiyeYaz, enYuksekBakiyeAl, gecmisAl, gecmiseEkle,
  envanterAl, envantereEkle, kusanilanAl, biletAl, biletYaz, bakiyeyiSifirla,
  oyuncuAdiAl, oyuncuAdiYaz, UCRETSIZ_URUNLER, VARSAYILAN_KUSANILAN,
  sifirlamaSayisiAl, _testIcinSifirla, _testIcinHamYaz,
} from '../js/depo.js';

beforeEach(() => _testIcinSifirla());

test('bakiye_yoksa_1000', () => {
  assert.equal(bakiyeAl(), 1000);
});

test('bozuk_bakiye_1000_doner', () => {
  yaz('bj_bakiye', 'abc');
  assert.equal(bakiyeAl(), 1000);
  yaz('bj_bakiye', -50);
  assert.equal(bakiyeAl(), 1000);
  yaz('bj_bakiye', null);
  assert.equal(bakiyeAl(), 1000);
});

test('sifir_bakiye_gecerlidir', () => {
  bakiyeYaz(0);
  assert.equal(bakiyeAl(), 0);
});

test('bakiye_yazinca_en_yuksek_guncellenir', () => {
  bakiyeYaz(1500);
  bakiyeYaz(800);
  assert.equal(bakiyeAl(), 800);
  assert.equal(enYuksekBakiyeAl(), 1500);
});

test('bozuk_gecmis_bos_dizi', () => {
  _testIcinHamYaz('bj_gecmis', '{');
  assert.deepEqual(gecmisAl(), []);
});

test('gecmis_500_ile_sinirli', () => {
  for (let i = 0; i < 501; i++) gecmiseEkle({ id: i });
  const gecmis = gecmisAl();
  assert.equal(gecmis.length, 500);
  assert.equal(gecmis[0].id, 500);
});

test('envanter_ucretsizleri_icerir', () => {
  const envanter = envanterAl();
  for (const id of UCRETSIZ_URUNLER) assert.ok(envanter.includes(id), id);
});

test('kusanilan_varsayilan', () => {
  assert.deepEqual(kusanilanAl(), VARSAYILAN_KUSANILAN);
});

test('sifirlama_biletin_yarisini_alir_envanter_kalir', () => {
  biletYaz(41);
  bakiyeYaz(0);
  envantereEkle('arka-uzayli');
  const kaybedilen = bakiyeyiSifirla();
  assert.equal(bakiyeAl(), 1000);
  assert.equal(kaybedilen, 21);
  assert.equal(biletAl(), 20);
  assert.ok(envanterAl().includes('arka-uzayli'));
});

test('oyuncu_adi_kirpilir', () => {
  oyuncuAdiYaz('  ' + 'a'.repeat(30));
  assert.equal(oyuncuAdiAl().length, 20);
});

test('sifirlama_sayilir', () => {
  assert.equal(sifirlamaSayisiAl(), 0);
  bakiyeyiSifirla();
  bakiyeyiSifirla();
  assert.equal(sifirlamaSayisiAl(), 2);
});
