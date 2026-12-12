// HiJack koşu motoru: sabit bir kart kuyruğuyla kat, market, ödül ve kayıt akışı.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { kosuOlustur, yarimKalanKosuyuKapat } from '../js/hijack-kosu.js';
import {
  biletAl, hijackEnIyiAl, hijackGecmisAl, hijackGecmiseEkle, oyuncuAdiYaz, hijackSeceneklerAl, hijackSeceneklerYaz, _testIcinSifirla,
} from '../js/depo.js';

const kart = (deger) => ({ kod: '??', deger: String(deger), renk: 'SPADES', gorsel: null });

// Dağıtım sırası: oyuncu, krupiye, oyuncu, krupiye (kapalı), sonra çekilenler
const KAZAN = [10, 10, 9, 8]; // 19'a karşı 18 → dur → kazanç (29 puan)
const KAYBET = [10, 10, 6, 8]; // 16'ya karşı 18 → dur → kayıp
const KATLA_21 = [5, 10, 6, 8, 10]; // 11 → ikiye katla 10 → 21 → (10+21+10)×2 = 82

function kosuKur(eller, secenek = {}) {
  const kuyruk = eller.flat().map(kart);
  return kosuOlustur({ desteOlustur: () => [...kuyruk], yenilemeEsigi: 0, rastgele: () => 0, ...secenek });
}

function durarakOyna(kosu, adet) {
  for (let i = 0; i < adet; i++) {
    kosu.elDagit();
    if (kosu.durum === 'OYUNCU') kosu.dur();
  }
}

function katlayarakOyna(kosu, adet) {
  for (let i = 0; i < adet; i++) {
    kosu.elDagit();
    kosu.ikiyeKatla();
  }
}

beforeEach(() => _testIcinSifirla());

test('ilk_el', () => {
  const kosu = kosuKur([KAZAN]);
  kosu.elDagit();
  assert.equal(kosu.durum, 'OYUNCU');
  assert.equal(kosu.oyuncuKartlari.length, 2);
  assert.equal(kosu.krupiyeKartlari.length, 2);
  assert.equal(kosu.krupiyeKapaliMi, true);
  assert.equal(kosu.kat, 1);
  assert.equal(kosu.hedef, 30);
});

test('kat_gecilir_markete_gecer', () => {
  const kosu = kosuKur(Array(4).fill(KAZAN));
  durarakOyna(kosu, 4);
  assert.equal(kosu.puan, 116);
  assert.equal(kosu.durum, 'MARKET');
  assert.equal(kosu.kredi, 11); // 3 + floor((116 - 30) / 10)
  assert.equal(kosu.market.length, 3);
});

test('kat_gecilemezse_kosu_biter_odul', () => {
  const kosu = kosuKur(Array(4).fill(KAYBET));
  durarakOyna(kosu, 4);
  assert.equal(kosu.durum, 'BITTI');
  assert.equal(kosu.odul, 0);
  assert.equal(biletAl(), 0);
});

test('iki_kat_gecip_kaybedince_15_bilet', () => {
  const kosu = kosuKur([...Array(8).fill(KAZAN), ...Array(4).fill(KAYBET)]);
  durarakOyna(kosu, 4);
  kosu.marketDevam();
  durarakOyna(kosu, 4);
  kosu.marketDevam();
  assert.equal(kosu.kat, 3);
  durarakOyna(kosu, 4);
  assert.equal(kosu.durum, 'BITTI');
  assert.equal(kosu.odul, 15);
  assert.equal(biletAl(), 15);
});

test('alti_kat_kazaninca_180_bilet', () => {
  const kosu = kosuKur(Array(24).fill(KATLA_21));
  for (let kat = 1; kat <= 6; kat++) {
    katlayarakOyna(kosu, 4);
    if (kat < 6) {
      assert.equal(kosu.durum, 'MARKET', `kat ${kat}`);
      kosu.marketDevam();
    }
  }
  assert.equal(kosu.durum, 'KAZANDI');
  assert.equal(kosu.odul, 180);
  assert.equal(biletAl(), 180);
});

test('ikinci_sans_katta_bir_kez', () => {
  const kosu = kosuKur(Array(4).fill(KAYBET), { baslangicHackleri: ['ikinciSans'] });
  durarakOyna(kosu, 1);
  assert.equal(kosu.puan, 10);
  assert.equal(kosu.sonEl.ikinciSans, true);
  durarakOyna(kosu, 1);
  assert.equal(kosu.puan, 10);
});

test('ekstra_el', () => {
  const kosu = kosuKur(Array(5).fill(KAYBET), { baslangicHackleri: ['ekstraEl'] });
  assert.equal(kosu.elSayisi, 5);
  durarakOyna(kosu, 4);
  assert.equal(kosu.durum, 'HAZIR');
  durarakOyna(kosu, 1);
  assert.equal(kosu.durum, 'BITTI');
});

test('patron_kati_esigi', () => {
  const kosu = kosuKur([[10, 10, 9, 7, 5]], { baslangicKati: 3 });
  kosu.elDagit();
  kosu.dur();
  assert.equal(kosu.krupiyeKartlari.length, 3); // 17'de durmadı, 18 eşiği
  assert.equal(kosu.sonEl.sonuc, 'kazanc'); // krupiye 22 battı
});

test('yuva_doluyken_once_hack_kaldirilir', () => {
  const dort = ['sizinti', 'kirmiziAlarm', 'resimGucu', 'ikinciSans'];
  const kosu = kosuKur(Array(4).fill(KAZAN), { baslangicHackleri: dort });
  durarakOyna(kosu, 4);
  assert.equal(kosu.durum, 'MARKET');
  const kredi = kosu.kredi;
  const hedefHack = kosu.market[0];
  assert.deepEqual(kosu.marketAl(hedefHack.id), { basarili: false, hata: 'yuva-dolu' });
  assert.equal(kosu.kredi, kredi);
  assert.equal(kosu.marketKaldir('yokBoyle'), false);
  assert.equal(kosu.marketKaldir('sizinti'), true);
  assert.equal(kosu.hackler.length, 3);
  assert.equal(kosu.kredi, kredi); // kaldırmak bedava, kredi de geri gelmez
  assert.deepEqual(kosu.marketAl(hedefHack.id), { basarili: true, hata: '' });
  assert.equal(kosu.hackler.length, 4);
  assert.ok(!kosu.hackler.includes('sizinti'));
  assert.ok(kosu.hackler.includes(hedefHack.id));
  assert.equal(kosu.kredi, kredi - hedefHack.fiyat);
});

test('kaldirilan_hack_markette_geri_alinabilir', () => {
  const dort = ['sizinti', 'kirmiziAlarm', 'resimGucu', 'ikinciSans'];
  const kosu = kosuKur(Array(8).fill(KAZAN), { baslangicHackleri: dort });
  assert.equal(kosu.marketKaldir('sizinti'), false); // yalnızca markette
  durarakOyna(kosu, 4);
  assert.equal(kosu.marketGeriAl('resimGucu'), false); // zaten sende
  kosu.marketKaldir('resimGucu');
  assert.equal(kosu.marketGeriAl('resimGucu'), true);
  assert.deepEqual([...kosu.hackler].sort(), [...dort].sort());

  kosu.marketKaldir('resimGucu');
  assert.equal(kosu.marketAl(kosu.market[0].id).basarili, true);
  assert.equal(kosu.marketGeriAl('resimGucu'), false); // yuva doldu
  kosu.marketKaldir('sizinti');
  kosu.marketDevam();
  assert.equal(kosu.marketGeriAl('sizinti'), false); // marketten çıkınca kalıcı
  assert.ok(!kosu.hackler.includes('sizinti'));
});

// Önsezi'nin gösterdiği kart gerçekten gelmeli: deste azaldıysa el başında değil el sonunda yenilenir
test('onsezi_deste_yenilense_de_dogru_karti_gosterir', () => {
  let sira = 0;
  const desteler = [[10, 9, 10, 8, 2, 3], [7, 5, 7, 5, 10, 10, 10, 10, 10, 10]];
  const kosu = kosuOlustur({
    desteOlustur: () => desteler[Math.min(sira++, 1)].map(kart), yenilemeEsigi: 5, baslangicHackleri: ['onsezi'],
  });
  kosu.elDagit();
  kosu.dur();
  assert.equal(kosu.durum, 'HAZIR');
  const gosterilen = kosu.sonrakiKart.deger;
  kosu.elDagit();
  assert.equal(kosu.oyuncuKartlari[0].deger, gosterilen);
});

test('yetersiz_kredi', () => {
  const kosu = kosuKur(Array(4).fill(KAZAN));
  durarakOyna(kosu, 4); // 11 kredi
  const [birinci, ikinci, ucuncu] = kosu.market; // sabit rastgele: Önsezi (5), Yumuşak 22 (6), ...
  assert.equal(kosu.marketAl(birinci.id).basarili, true);
  assert.equal(kosu.marketAl(ikinci.id).basarili, true);
  assert.equal(kosu.kredi, 0);
  assert.deepEqual(kosu.marketAl(ucuncu.id), { basarili: false, hata: 'yetersiz-kredi' });
});

test('deste_bitince_yenilenir', () => {
  const kosu = kosuOlustur({ desteOlustur: () => [2, 2, 2, 2, 2].map(kart), yenilemeEsigi: 0 });
  kosu.elDagit();
  for (let i = 0; i < 12 && kosu.durum === 'OYUNCU'; i++) kosu.kartAl();
  assert.equal(kosu.durum, 'HAZIR'); // oyuncu battı, el bitti, hata yok
});

test('odul_sadece_kosu_sonunda', () => {
  const kosu = kosuKur(Array(4).fill(KAZAN));
  durarakOyna(kosu, 4);
  assert.equal(kosu.durum, 'MARKET');
  assert.equal(biletAl(), 0);
  assert.equal(hijackEnIyiAl(), null);
});

test('en_iyi_kayit', () => {
  const iyi = kosuKur([...Array(8).fill(KAZAN), ...Array(4).fill(KAYBET)]);
  durarakOyna(iyi, 4);
  iyi.marketDevam();
  durarakOyna(iyi, 4);
  iyi.marketDevam();
  durarakOyna(iyi, 4);
  assert.equal(hijackEnIyiAl().kat, 2);
  const kotu = kosuKur(Array(4).fill(KAYBET));
  durarakOyna(kotu, 4);
  assert.equal(hijackEnIyiAl().kat, 2);
});

test('onsezi_ve_sizinti', () => {
  const kosu = kosuKur([KAZAN, KAZAN], { baslangicHackleri: ['onsezi', 'sizinti'] });
  kosu.elDagit();
  assert.equal(kosu.sonrakiKart.deger, '10'); // sonraki elin ilk kartı
  assert.equal(kosu.kapaliKartGorunurMu, true);
  const sade = kosuKur([KAZAN]);
  sade.elDagit();
  assert.equal(sade.sonrakiKart, null);
  assert.equal(sade.kapaliKartGorunurMu, false);
});

test('kosu_gecmise_yazilir', () => {
  oyuncuAdiYaz('nikiliskage');
  const kosu = kosuKur([...Array(4).fill(KAZAN), ...Array(4).fill(KAYBET)], {
    baslangicHackleri: ['kirmiziAlarm'], simdi: () => new Date('2026-12-11T10:00:00Z'),
  });
  durarakOyna(kosu, 4);
  assert.deepEqual(hijackGecmisAl(), []); // koşu ortasında kayıt yok
  kosu.marketDevam();
  durarakOyna(kosu, 4);
  const [kayit] = hijackGecmisAl();
  assert.deepEqual(kayit, {
    tarih: '2026-12-11T10:00:00.000Z', oyuncu: 'nikiliskage', ulasilanKat: 2, gecilenKat: 1,
    puan: 116, odul: 5, kazandiMi: false, hackler: ['kirmiziAlarm'],
  });
});

test('hijack_gecmisi_100_kayit', () => {
  for (let i = 0; i < 105; i++) hijackGecmiseEkle({ puan: i });
  const gecmis = hijackGecmisAl();
  assert.equal(gecmis.length, 100);
  assert.equal(gecmis[0].puan, 104); // en yeni başta
});

test('yarida_birakilan_kosu_bitmis_sayilir', () => {
  const kosu = kosuKur([...Array(4).fill(KAZAN), ...Array(4).fill(KAYBET)], { baslangicHackleri: ['seri'] });
  durarakOyna(kosu, 4);
  kosu.marketDevam();
  durarakOyna(kosu, 1); // 2. katın ortasında sayfa kapandı
  const kayit = yarimKalanKosuyuKapat(() => new Date('2026-12-11T12:00:00Z'));
  assert.equal(kayit.yarida, true);
  assert.equal(kayit.gecilenKat, 1);
  assert.equal(kayit.ulasilanKat, 2);
  assert.equal(kayit.odul, 0);
  assert.equal(kayit.puan, 202); // Seri: 29 + 43 + 58 + 72
  assert.deepEqual(kayit.hackler, ['seri']);
  assert.equal(biletAl(), 0); // yarım koşu bilet getirmez
  assert.equal(hijackGecmisAl()[0].yarida, true);
  assert.equal(yarimKalanKosuyuKapat(), null); // ikinci kez kaydedilmez
});

test('biten_kosu_yarim_sayilmaz', () => {
  const kosu = kosuKur(Array(4).fill(KAYBET));
  durarakOyna(kosu, 4);
  assert.equal(kosu.durum, 'BITTI');
  assert.equal(yarimKalanKosuyuKapat(), null);
  assert.equal(hijackGecmisAl().length, 1);
});

test('secenekler_yalnizca_normal_bitiste_yenilenir', () => {
  hijackSeceneklerYaz(['seri', 'onsezi', 'sizinti']);
  const kosu = kosuKur(Array(4).fill(KAZAN));
  durarakOyna(kosu, 4); // markette, koşu sürüyor
  yarimKalanKosuyuKapat();
  assert.deepEqual(hijackSeceneklerAl(), ['seri', 'onsezi', 'sizinti']); // yarım koşu yeni seçenek getirmez
  const ikinci = kosuKur(Array(4).fill(KAYBET));
  durarakOyna(ikinci, 4);
  assert.equal(hijackSeceneklerAl(), null); // normal bitiş: sonraki açılışta yeni üçlü
});

test('kara_para_kat_sonu_kredisi', () => {
  const kosu = kosuKur(Array(4).fill(KAZAN), { baslangicHackleri: ['karaPara'] });
  durarakOyna(kosu, 4);
  assert.equal(kosu.durum, 'MARKET');
  assert.equal(kosu.kredi, 14); // 3 + floor((116 - 30) / 10) = 11, Kara Para +3
});

test('kosu_sonu_ozeti_kat_kat_ve_rekor', () => {
  const olaylar = [];
  const ilk = kosuKur([...Array(8).fill(KAZAN), ...Array(4).fill(KAYBET)], { baslangicHackleri: ['karaPara'] });
  ilk.dinle((olay) => { if (olay.tur === 'kosuSonu') olaylar.push(olay); });
  durarakOyna(ilk, 4);
  ilk.marketDevam();
  durarakOyna(ilk, 4);
  ilk.marketDevam();
  durarakOyna(ilk, 4);
  const [sonuc] = olaylar;
  assert.deepEqual(sonuc.katlar.map((k) => [k.kat, k.hedef, k.puan, k.gecildi, k.patron]), [
    [1, 30, 116, true, false],
    [2, 40, 116, true, false],
    [3, 50, 0, false, true],
  ]);
  assert.deepEqual(sonuc.hackler, ['karaPara']);
  assert.equal(sonuc.yeniRekor, true);
  assert.deepEqual(ilk.katGecmisi.map((k) => k.kat), [1, 2, 3]);

  // Daha kötü bir koşu rekor kırmaz
  const ikinci = kosuKur(Array(4).fill(KAYBET));
  let ikinciSonuc = null;
  ikinci.dinle((olay) => { if (olay.tur === 'kosuSonu') ikinciSonuc = olay; });
  durarakOyna(ikinci, 4);
  assert.equal(ikinciSonuc.yeniRekor, false);
});
