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

test('krupiye_blackjacki_oyuncu_oynadiktan_sonra_acilir', async () => {
  const { motor } = motorKur([10, 'ACE', 6, 'KING', 5]);
  await motor.yeniEl(100);
  assert.equal(motor.durum, 'OYUNCU'); // dağıtımda kimse "kazandı" demez
  assert.equal(motor.krupiyeKapaliMi, true);
  await motor.kartAl(); // 21: kendiliğinden durur, krupiye açar
  assert.equal(motor.durum, 'SONUC');
  assert.equal(motor.krupiyeKapaliMi, false);
  assert.equal(motor.krupiyeKartlari.length, 2);
  assert.equal(bakiyeAl(), 900);
  assert.equal(gecmisAl()[0].sonuc, 'kayip');
});

test('krupiye_blackjackinde_katlanan_jeton_iade', async () => {
  const { motor } = motorKur([6, 'ACE', 5, 'KING', 10]);
  await motor.yeniEl(100);
  await motor.ikiyeKatla();
  assert.equal(motor.durum, 'SONUC');
  assert.equal(bakiyeAl(), 900); // yalnızca ilk bahis gider
  assert.equal(gecmisAl()[0].net, -100);
});

test('iki_blackjack_dagitimda_berabere', async () => {
  const { motor } = motorKur(['ACE', 'ACE', 'KING', 'QUEEN']);
  await motor.yeniEl(100);
  assert.equal(motor.durum, 'SONUC');
  assert.equal(bakiyeAl(), 1000);
  assert.equal(gecmisAl()[0].sonuc, 'berabere');
});

test('split_iki_el_ayri_oynanir', async () => {
  // o 8, k 10, o 8, k 7; 1. ele 3, sonra 10 (21, kendiliğinden durur); 2. ele 9
  const { motor, olaylar } = motorKur([8, 10, 8, 7, 3, 10, 9]);
  await motor.yeniEl(100);
  assert.equal(motor.bolunebilirMi, true);
  await motor.bol();
  assert.equal(bakiyeAl(), 800);
  assert.equal(motor.eller.length, 2);
  assert.equal(motor.aktifElSirasi, 0);
  assert.deepEqual(motor.oyuncuKartlari.map((k) => k.deger), ['8', '3']);
  assert.equal(motor.bolunebilirMi, false);
  await motor.kartAl();
  assert.equal(motor.aktifElSirasi, 1);
  assert.deepEqual(motor.oyuncuKartlari.map((k) => k.deger), ['8', '9']);
  await motor.dur();
  assert.equal(motor.durum, 'SONUC');
  assert.equal(bakiyeAl(), 1100); // 1. el kazandı (+100), 2. el 17-17 berabere
  assert.equal(biletAl(), 2);
  const gecmis = gecmisAl();
  assert.equal(gecmis.length, 2);
  assert.deepEqual(gecmis.map((k) => k.sonuc).sort(), ['berabere', 'kazanc']);
  assert.ok(gecmis.every((k) => k.bolunduMu && k.bahis === 100));
  assert.equal(aktifElAl(), null);
  assert.ok(olaylar.some((o) => o.tur === 'bolundu'));
  assert.ok(olaylar.some((o) => o.tur === 'sonuc' && o.net === 100 && o.sonuc === 'kazanc'));
});

test('split_asa_tek_kart_ve_21_blackjack_sayilmaz', async () => {
  const { motor } = motorKur(['ACE', 9, 'ACE', 8, 'KING', 'QUEEN']);
  await motor.yeniEl(100);
  await motor.bol();
  assert.equal(motor.durum, 'SONUC'); // As bölününce iki el de tek kartla kendiliğinden biter
  assert.equal(bakiyeAl(), 1200); // iki el 1:1 kazanır, 3:2 değil
  assert.ok(gecmisAl().every((k) => k.blackjackMi === false && k.sonuc === 'kazanc'));
});

test('split_sartlari', async () => {
  let { motor } = motorKur(['KING', 9, 10, 7]);
  await motor.yeniEl(100);
  assert.equal(motor.bolunebilirMi, true); // K ve 10 aynı değer
  ({ motor } = motorKur([9, 9, 8, 7]));
  await motor.yeniEl(100);
  assert.equal(motor.bolunebilirMi, false);
  await motor.bol();
  assert.equal(motor.eller.length, 1);
  bakiyeYaz(150);
  ({ motor } = motorKur([8, 9, 8, 7]));
  await motor.yeniEl(100);
  assert.equal(motor.bolunebilirMi, false); // ikinci bahse bakiye yetmiyor
});

test('split_bir_kez_yapilir_ve_sonra_katlanir', async () => {
  const { motor } = motorKur([8, 10, 8, 7, 8, 2, 9, 10]);
  await motor.yeniEl(100);
  await motor.bol();
  assert.equal(motor.bolunebilirMi, false); // 8-8 yine çıktı ama ikinci bölme yok
  await motor.dur(); // 1. el 16'da durur
  assert.equal(motor.katlanabilirMi, true);
  await motor.ikiyeKatla(); // 2. el 8+2+9 = 19, bahsi 200
  assert.equal(motor.durum, 'SONUC');
  assert.equal(bakiyeAl(), 1000 - 300 + 400); // 16 kaybeder, 19 kazanır
});

test('splitte_krupiye_blackjack_yalnizca_ilk_bahis', async () => {
  const { motor } = motorKur([8, 'ACE', 8, 'KING', 3, 5]);
  await motor.yeniEl(100);
  await motor.bol();
  await motor.dur();
  await motor.dur();
  assert.equal(motor.durum, 'SONUC');
  assert.equal(bakiyeAl(), 900);
  assert.deepEqual(gecmisAl().map((k) => k.sonuc).sort(), ['berabere', 'kayip']);
});

test('split_eller_batarsa_krupiye_cekmez', async () => {
  const { motor } = motorKur([8, 10, 8, 6, 6, 10, 7, 10, 5]);
  await motor.yeniEl(100);
  await motor.bol();
  await motor.kartAl(); // 8+6+10 = 24
  await motor.kartAl(); // 8+7+10 = 25
  assert.equal(motor.durum, 'SONUC');
  assert.equal(motor.krupiyeKartlari.length, 2);
  assert.equal(motor.krupiyeKapaliMi, false);
  assert.equal(bakiyeAl(), 800);
});

test('splitte_yarim_kalan_el_toplam_bahisle_kayip', async () => {
  const { motor } = motorKur([8, 10, 8, 7, 3]);
  await motor.yeniEl(100);
  await motor.bol();
  assert.equal(aktifElAl().bahis, 200);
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

test('bahis_olayi_dusen_jetonu_ve_bakiyeyi_bildirir', async () => {
  const { motor, olaylar } = motorKur([5, 10, 6, 7, 10]);
  await motor.yeniEl(100);
  await motor.ikiyeKatla();
  const bahisler = olaylar.filter((o) => o.tur === 'bahis').map(({ bahis, eklenen, bakiye }) => ({ bahis, eklenen, bakiye }));
  assert.deepEqual(bahisler, [
    { bahis: 100, eklenen: 100, bakiye: 900 },
    { bahis: 200, eklenen: 100, bakiye: 800 },
  ]);
});
