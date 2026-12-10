// Oyun motoru testleri: kartlar önceden belirlenmiş bir kuyruktan çekilir, depo bellektedir.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { oyunMotoruOlustur } from '../js/oyun-motoru.js';
import {
  bakiyeAl, bakiyeYaz, biletAl, gecmisAl, aktifElAl, _testIcinSifirla,
} from '../js/depo.js';

const kart = (deger) => ({ kod: '??', deger: String(deger), renk: 'SPADES', gorsel: null });

// Kart kuyruğu sırası dağıtımda: oyuncu, krupiye (açık), oyuncu, krupiye (kapalı), sonra çekilenler
function motorKur(degerler, { gecikmeMs = 0 } = {}) {
  const kuyruk = degerler.map(kart);
  const olaylar = [];
  const motor = oyunMotoruOlustur({
    kartCek: async (adet) => {
      if (gecikmeMs) await new Promise((coz) => setTimeout(coz, gecikmeMs));
      if (kuyruk.length < adet) throw new Error('kuyruk bitti');
      return kuyruk.splice(0, adet);
    },
    gerekirseKaristir: async () => {},
  });
  motor.dinle((olay) => olaylar.push(olay));
  return { motor, olaylar };
}

beforeEach(() => _testIcinSifirla());

test('bahis_50nin_katina_yuvarlanir', async () => {
  const { motor } = motorKur([10, 9, 6, 7]);
  await motor.yeniEl(140);
  assert.equal(motor.bahis, 100);
  assert.equal(bakiyeAl(), 900);
});

test('bahis_dusulur_ve_dort_kart', async () => {
  const { motor } = motorKur([10, 9, 6, 7]);
  await motor.yeniEl(100);
  assert.equal(bakiyeAl(), 900);
  assert.equal(motor.oyuncuKartlari.length, 2);
  assert.equal(motor.krupiyeKartlari.length, 2);
  assert.equal(motor.krupiyeKapaliMi, true);
  assert.equal(motor.durum, 'OYUNCU');
  assert.deepEqual(aktifElAl()?.bahis, 100);
});

test('oyuncu_blackjack_3e2', async () => {
  const { motor, olaylar } = motorKur(['ACE', 9, 'KING', 7]);
  await motor.yeniEl(100);
  assert.equal(motor.durum, 'SONUC');
  assert.equal(bakiyeAl(), 1150);
  assert.equal(biletAl(), 4);
  const [kayit] = gecmisAl();
  assert.equal(kayit.blackjackMi, true);
  assert.equal(kayit.sonuc, 'kazanc');
  assert.equal(kayit.net, 150);
  assert.equal(aktifElAl(), null);
  assert.ok(olaylar.some((o) => o.tur === 'sonuc' && o.blackjackMi && o.odeme === 250 && o.bilet === 4));
});

test('krupiye_peek_blackjack', async () => {
  const { motor } = motorKur([9, 'ACE', 9, 'KING']);
  await motor.yeniEl(100);
  assert.equal(motor.durum, 'SONUC');
  assert.equal(motor.krupiyeKapaliMi, false);
  assert.equal(bakiyeAl(), 900);
  assert.equal(gecmisAl()[0].sonuc, 'kayip');
});

test('batinca_kayip_krupiye_oynamaz', async () => {
  const { motor } = motorKur([10, 9, 6, 7, 10]);
  await motor.yeniEl(100);
  await motor.kartAl();
  assert.equal(motor.durum, 'SONUC');
  assert.equal(motor.krupiyeKartlari.length, 2);
  const [kayit] = gecmisAl();
  assert.equal(kayit.sonuc, 'kayip');
  assert.equal(kayit.oyuncuToplam, 26);
  assert.equal(kayit.krupiyeToplam, 16);
});

test('krupiye_17ye_kadar_ceker', async () => {
  const { motor } = motorKur([10, 10, 10, 6, 5]);
  await motor.yeniEl(100);
  await motor.dur();
  assert.equal(motor.krupiyeKartlari.length, 3);
  const [kayit] = gecmisAl();
  assert.equal(kayit.krupiyeToplam, 21);
  assert.equal(kayit.sonuc, 'kayip');
});

test('tam_21de_otomatik_durur', async () => {
  const { motor } = motorKur([10, 10, 5, 7, 6]);
  await motor.yeniEl(100);
  await motor.kartAl(); // oyuncu 10+5+6 = 21
  assert.equal(motor.durum, 'SONUC');
  assert.equal(gecmisAl()[0].sonuc, 'kazanc'); // krupiye 17'de durur
});

test('ikiye_katla', async () => {
  const { motor } = motorKur([5, 10, 6, 7, 10]);
  await motor.yeniEl(100);
  await motor.ikiyeKatla();
  assert.equal(motor.durum, 'SONUC');
  assert.equal(motor.oyuncuKartlari.length, 3);
  assert.equal(bakiyeAl(), 1200);
  assert.equal(gecmisAl()[0].bahis, 200);
});

test('double_yetersiz_bakiyede_yok_sayilir', async () => {
  bakiyeYaz(100);
  const { motor } = motorKur([5, 10, 6, 7, 10]);
  await motor.yeniEl(100);
  await motor.ikiyeKatla();
  assert.equal(motor.durum, 'OYUNCU');
  assert.equal(motor.oyuncuKartlari.length, 2);
});

test('kilitliyken_ikinci_hamle_yok_sayilir', async () => {
  const { motor } = motorKur([2, 10, 3, 7, 2, 2, 2], { gecikmeMs: 30 });
  await motor.yeniEl(100);
  await Promise.all([motor.kartAl(), motor.kartAl(), motor.kartAl()]);
  assert.equal(motor.oyuncuKartlari.length, 3);
});

test('dagit_cift_tiklamada_bir_kez', async () => {
  const { motor } = motorKur([10, 9, 6, 7, 10, 9, 6, 7], { gecikmeMs: 30 });
  await Promise.all([motor.yeniEl(100), motor.yeniEl(100)]);
  assert.equal(bakiyeAl(), 900);
  assert.equal(motor.oyuncuKartlari.length, 2);
});

test('yarim_el_kayip_sayilir', async () => {
  const { motor } = motorKur([10, 9, 6, 7]);
  await motor.yeniEl(100);
  const yeniMotor = motorKur([]).motor;
  const kayit = yeniMotor.yarimKalanEliKapat();
  assert.equal(kayit.sonuc, 'kayip');
  assert.equal(kayit.net, -100);
  assert.equal(kayit.oyuncuToplam, null);
  assert.equal(aktifElAl(), null);
  assert.equal(gecmisAl().length, 1);
  assert.equal(yeniMotor.yarimKalanEliKapat(), null);
});

test('bahis_disinda_hamle_yok', async () => {
  const { motor } = motorKur([10, 9, 6, 7]);
  await motor.kartAl();
  await motor.dur();
  assert.equal(motor.durum, 'BAHIS');
  assert.equal(motor.oyuncuKartlari.length, 0);
});

test('bakiye_50den_azken_el_baslamaz', async () => {
  bakiyeYaz(49);
  const { motor } = motorKur([10, 9, 6, 7]);
  await motor.yeniEl(100);
  assert.equal(motor.durum, 'BAHIS');
});

test('kart_cekme_hatasi_olay_uretir', async () => {
  const { motor, olaylar } = motorKur([10, 9, 6, 7]); // kuyrukta 5. kart yok
  await motor.yeniEl(100);
  await motor.kartAl();
  assert.ok(olaylar.some((o) => o.tur === 'hata'));
  assert.equal(motor.mesgulMu, false);
  assert.equal(motor.durum, 'OYUNCU');
});

test('dagitim_hatasinda_bahis_iade', async () => {
  const { motor, olaylar } = motorKur([10]); // 4 kart yok
  await motor.yeniEl(100);
  assert.ok(olaylar.some((o) => o.tur === 'hata'));
  assert.equal(bakiyeAl(), 1000);
  assert.equal(aktifElAl(), null);
  assert.equal(motor.durum, 'BAHIS');
});

test('siradaki_el_bahise_doner', async () => {
  const { motor } = motorKur(['ACE', 9, 'KING', 7]);
  await motor.yeniEl(100);
  await motor.siradakiEl();
  assert.equal(motor.durum, 'BAHIS');
  assert.equal(motor.oyuncuKartlari.length, 0);
});
