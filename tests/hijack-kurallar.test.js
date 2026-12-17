// HiJack kuralları: kat kuralları, el sonucu, puanlama, hack'ler, market ve ödül.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HEDEFLER, HACKLER, PATRONLAR, katKurallari, oyuncuToplami, elSonucu, elPuani, seriCarpani,
  krediHesapla, marketSunumu, kosuOdulu, baslangicSecenekleri,
} from '../js/hijack-kurallar.js';

const k = (deger, renk = 'SPADES') => ({ kod: '??', deger: String(deger), renk, gorsel: null });
const el = (...degerler) => degerler.map((d) => k(d));

// Bir eli baştan sona puanlar
function puanla(oyuncu, krupiye, hackler = [], { kat = 1, ikiyeKatlandiMi = false, seri = 1 } = {}) {
  const kurallar = katKurallari(kat, hackler);
  const sonuc = elSonucu(oyuncu, krupiye, kurallar);
  return elPuani({ ...sonuc, oyuncuKartlari: oyuncu, ikiyeKatlandiMi, seri }, hackler);
}

test('hedefler_ve_hackler', () => {
  assert.deepEqual(HEDEFLER, [35, 50, 70, 90, 110, 135]);
  assert.deepEqual(HACKLER.map((h) => h.id), [
    'sizinti', 'onsezi', 'yumusak22', 'asFabrikasi', 'resimGucu', 'kirmiziAlarm', 'seri', 'yorgunKrupiye', 'ikinciSans', 'ekstraEl',
    'cokenKrupiye', 'karaPara',
  ]);
  assert.deepEqual(HACKLER.map((h) => h.fiyat), [4, 5, 6, 4, 4, 3, 6, 5, 5, 6, 4, 5]);
  assert.ok(PATRONLAR[3] && PATRONLAR[6]);
});

test('kat_kurallari', () => {
  const k1 = katKurallari(1, []);
  assert.equal(k1.hedef, 35);
  assert.equal(k1.krupiyeEsigi, 17);
  assert.equal(k1.elSayisi, 4);
  assert.equal(k1.asDegeri, 11);
  assert.equal(k1.patron, null);
  assert.equal(katKurallari(3, []).krupiyeEsigi, 18);
  assert.ok(katKurallari(3, []).patron);
  assert.equal(katKurallari(3, ['yorgunKrupiye']).krupiyeEsigi, 17);
  assert.equal(katKurallari(1, ['yorgunKrupiye']).krupiyeEsigi, 16);
  assert.equal(katKurallari(6, []).asDegeri, 1);
  assert.equal(katKurallari(1, ['ekstraEl']).elSayisi, 5);
  assert.equal(katKurallari(1, ['yumusak22']).yumusak22, true);
});

test('taban_puanlar', () => {
  assert.equal(puanla(el('KING', 9), el(10, 8)).puan, 29);
  assert.equal(puanla(el(7, 4, 'KING'), el(10, 9)).puan, 41);
  assert.equal(puanla(el('ACE', 'KING'), el(10, 9)).puan, 50);
  assert.equal(puanla(el(10, 8), el(10, 8)).puan, 10);
  assert.equal(puanla(el(10, 6, 'KING'), el(10, 8)).puan, 0);
  assert.equal(puanla(el(10, 8), el(10, 6, 'KING')).puan, 28); // krupiye batar
});

test('ikiye_katla', () => {
  assert.equal(puanla(el('KING', 9), el(10, 8), [], { ikiyeKatlandiMi: true }).puan, 58);
  assert.equal(puanla(el(10, 8), el(10, 8), [], { ikiyeKatlandiMi: true }).puan, 20);
  assert.equal(puanla(el(10, 6, 'KING'), el(10, 8), [], { ikiyeKatlandiMi: true }).puan, 0);
});

test('hack_bonuslari', () => {
  assert.equal(puanla(el('ACE', 9), el(10, 8), ['asFabrikasi']).puan, 45);
  assert.equal(puanla(el('KING', 'QUEEN'), el(10, 8), ['resimGucu']).puan, 40);
  assert.equal(puanla([k(10, 'HEARTS'), k(9, 'DIAMONDS')], el(10, 8), ['kirmiziAlarm']).puan, 39);
  assert.equal(puanla(el('ACE', 5, 'KING'), el(10, 9), ['asFabrikasi']).puan, 0); // 16 < 19 kayıp
  const dokum = puanla(el('ACE', 9), el(10, 8), ['asFabrikasi']).dokum;
  assert.ok(dokum.some((satir) => satir.ad.includes('As')));
});

test('seri_carpani', () => {
  assert.deepEqual([1, 2, 3, 4, 9].map(seriCarpani), [1, 1.5, 2, 2.5, 2.5]);
  assert.equal(puanla(el('KING', 9), el(10, 8), ['seri'], { seri: 2 }).puan, 43);
  assert.equal(puanla(el('KING', 9), el(10, 8), [], { seri: 2 }).puan, 29); // hack yoksa çarpan yok
});

test('yumusak22_ikiye_katlada_da_gecerli', () => {
  const kurallar = katKurallari(1, ['yumusak22']);
  assert.equal(oyuncuToplami(el(10, 5, 7), kurallar), 21);
  const sonuc = puanla(el(10, 5, 7), el(10, 8), ['yumusak22'], { ikiyeKatlandiMi: true });
  assert.equal(sonuc.puan, 82);
  assert.equal(oyuncuToplami(el(10, 6, 7), kurallar), 23);
});

test('tek_as_blackjack_yok', () => {
  const kurallar = katKurallari(6, []);
  const sonuc = elSonucu(el('ACE', 'KING'), el(10, 8), kurallar);
  assert.equal(sonuc.blackjackMi, false);
  assert.equal(sonuc.oyuncuToplam, 11);
  assert.equal(sonuc.sonuc, 'kayip');
});

test('iki_blackjack_berabere', () => {
  const sonuc = elSonucu(el('ACE', 'KING'), el('ACE', 'QUEEN'), katKurallari(1, []));
  assert.equal(sonuc.sonuc, 'berabere');
});

test('kredi', () => {
  assert.equal(krediHesapla(40, 40), 3);
  assert.equal(krediHesapla(57, 40), 4);
  assert.equal(krediHesapla(95, 40), 8);
});

test('market_sahip_olunanlari_sunmaz', () => {
  const hepsi = HACKLER.map((h) => h.id);
  const sunum = marketSunumu([], () => 0);
  assert.equal(sunum.length, 3);
  assert.equal(new Set(sunum.map((h) => h.id)).size, 3);
  const onu = hepsi.slice(0, 10);
  const ikili = marketSunumu(onu);
  assert.equal(ikili.length, 2);
  assert.ok(ikili.every((h) => !onu.includes(h.id)));
  assert.deepEqual(marketSunumu(hepsi), []);
});

test('odul', () => {
  // Kat ödülleri 5, 10, 15, 20, 30, 40; altı katın hepsi +60 (tam koşu 180)
  assert.equal(kosuOdulu(0), 0);
  assert.equal(kosuOdulu(1), 5);
  assert.equal(kosuOdulu(2), 15);
  assert.equal(kosuOdulu(3), 30);
  assert.equal(kosuOdulu(5), 80);
  assert.equal(kosuOdulu(6), 180);
});

test('her_hackin_kendi_simgesi_var', async () => {
  const { existsSync, readFileSync } = await import('node:fs');
  const icerikler = HACKLER.map((hack) => {
    const yol = new URL(`../img/hack-${hack.id}.svg`, import.meta.url);
    assert.ok(existsSync(yol), `img/hack-${hack.id}.svg yok`);
    return readFileSync(yol, 'utf8');
  });
  assert.equal(new Set(icerikler).size, HACKLER.length, 'iki hack aynı simgeyi kullanıyor');
});

test('baslangic_secenekleri_kayitliysa_ayni_kalir', () => {
  const ilk = baslangicSecenekleri(null, () => 0);
  assert.equal(ilk.length, 3);
  const ikinci = baslangicSecenekleri(ilk.map((h) => h.id), () => 0.99);
  assert.deepEqual(ikinci.map((h) => h.id), ilk.map((h) => h.id));
  // Bozuk ya da eksik kayıt yeniden çekilir
  assert.equal(baslangicSecenekleri(['olmayan', 'seri', 'onsezi']).length, 3);
  assert.ok(!baslangicSecenekleri(['olmayan', 'seri', 'onsezi']).some((h) => h.id === 'olmayan'));
  assert.equal(baslangicSecenekleri(['seri', 'seri', 'onsezi']).length, 3);
});

test('coken_krupiye_bonusu', () => {
  // Krupiye batınca kazanılan el +20; krupiye batmadan kazanılan elde bonus yok
  assert.equal(puanla(el(10, 8), el(10, 6, 'KING'), ['cokenKrupiye']).puan, 48);
  assert.equal(puanla(el('KING', 9), el(10, 8), ['cokenKrupiye']).puan, 29);
  assert.equal(puanla(el(10, 8), el(10, 6, 'KING'), []).puan, 28);
  // Oyuncu da battıysa kayıp: bonus yok
  assert.equal(puanla(el(10, 6, 'KING'), el(10, 6, 'KING'), ['cokenKrupiye']).puan, 0);
});
