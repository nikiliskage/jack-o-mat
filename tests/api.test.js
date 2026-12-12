// api.js testleri: gerçek ağ yerine sahte bir fetch kullanılır.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  desteHazirla, kartCek, gerekirseKaristir, cevrimdisiMi, kalanKart, katalogYukle,
  _testIcinSifirla, _testIcinZamanAsimi,
} from '../js/api.js';
import { deckIdAl, deckIdYaz, _testIcinSifirla as depoyuSifirla } from '../js/depo.js';

const yerelDeste = readFileSync(new URL('../data/deste.json', import.meta.url), 'utf-8');
let istekler = [];

// Sahte fetch: yonlendirici(url) bir nesne döndürürse JSON yanıtı olur,
// Error döndürürse fetch o hatayla reddeder.
function sahteFetch(yonlendirici) {
  globalThis.fetch = async (url, secenek = {}) => {
    const adres = String(url);
    istekler.push(adres);
    if (adres.endsWith('data/deste.json')) {
      return { ok: true, status: 200, json: async () => JSON.parse(yerelDeste) };
    }
    const yanit = await yonlendirici(adres, secenek);
    if (yanit instanceof Error) throw yanit;
    const durum = yanit.durum ?? 200;
    return { ok: durum < 400, status: durum, json: async () => yanit.govde };
  };
}

function apiKarti(kod, deger, renk) {
  return { code: kod, value: deger, suit: renk, image: `https://deckofcardsapi.com/static/img/${kod}.png` };
}

// Basit çalışan bir API: yeni deste "abc", her çekişte istenen kadar As döner.
function calisanApi(adres) {
  if (adres.includes('/new/shuffle/')) return { govde: { success: true, deck_id: 'abc', remaining: 312 } };
  const adet = Number(new URL(adres).searchParams.get('count') ?? 0);
  if (adres.includes('/draw/')) {
    return {
      govde: {
        success: true,
        cards: Array.from({ length: adet }, () => apiKarti('AS', 'ACE', 'SPADES')),
        remaining: 300 - adet,
      },
    };
  }
  if (adres.includes('/shuffle/')) return { govde: { success: true, remaining: 312, shuffled: true } };
  return new Error('beklenmeyen istek ' + adres);
}

beforeEach(() => {
  _testIcinSifirla();
  depoyuSifirla();
  istekler = [];
});

test('yeni_deste_olusturur_ve_kaydeder', async () => {
  sahteFetch(calisanApi);
  await desteHazirla();
  assert.ok(istekler.some((u) => u.includes('/new/shuffle/?deck_count=6')));
  assert.equal(deckIdAl(), 'abc');
  assert.equal(cevrimdisiMi(), false);
});

test('kayitli_deste_kullanilir', async () => {
  deckIdYaz('eski');
  sahteFetch((adres) => {
    if (adres.includes('/eski/draw/?count=0')) return { govde: { success: true, cards: [], remaining: 250 } };
    return calisanApi(adres);
  });
  await desteHazirla();
  assert.ok(!istekler.some((u) => u.includes('/new/')));
  assert.equal(kalanKart(), 250);
});

// Her ziyarette tek el oynanıp sayfa kapatılırsa deste eller arasında hiç karıştırılmaz ve biter
test('kayitli_destede_az_kart_varsa_acilista_karistirilir', async () => {
  let kalan = 3;
  deckIdYaz('abc');
  sahteFetch((adres) => {
    if (adres.includes('/abc/shuffle/')) {
      kalan = 312;
      return { govde: { success: true, remaining: kalan } };
    }
    const adet = Number(new URL(adres).searchParams.get('count'));
    if (adet > kalan) return { govde: { success: false, error: 'Not enough cards remaining', cards: [], remaining: 0 } };
    kalan -= adet;
    return { govde: { success: true, cards: Array.from({ length: adet }, () => apiKarti('AS', 'ACE', 'SPADES')), remaining: kalan } };
  });
  await desteHazirla();
  assert.equal(kalanKart(), 312);
  assert.equal((await kartCek(4)).length, 4);
  assert.equal(cevrimdisiMi(), false);
});

test('kayitli_deste_yoksa_yenisi_olusturulur', async () => {
  deckIdYaz('silinmis');
  sahteFetch((adres) => {
    if (adres.includes('/silinmis/')) return { durum: 404, govde: { success: false, error: 'Deck ID does not exist.' } };
    return calisanApi(adres);
  });
  await desteHazirla();
  assert.equal(deckIdAl(), 'abc');
  assert.equal(cevrimdisiMi(), false);
});

test('api_kartlari_ic_bicime_cevrilir', async () => {
  sahteFetch(calisanApi);
  await desteHazirla();
  const kartlar = await kartCek(2);
  assert.deepEqual(kartlar[0], {
    kod: 'AS', deger: 'ACE', renk: 'SPADES', gorsel: 'https://deckofcardsapi.com/static/img/AS.png',
  });
  assert.equal(kartlar.length, 2);
});

test('ag_hatasinda_cevrimdisi', async () => {
  sahteFetch(() => new TypeError('Failed to fetch'));
  await desteHazirla();
  const kartlar = await kartCek(3);
  assert.equal(kartlar.length, 3);
  assert.equal(cevrimdisiMi(), true);
  assert.ok(kartlar.every((k) => k.gorsel === null && typeof k.kod === 'string'));
});

test('el_ortasinda_ag_koparsa_cevrimdisi_devam', async () => {
  let cekis = 0;
  sahteFetch((adres) => {
    if (adres.includes('/draw/')) {
      cekis++;
      if (cekis > 1) return { govde: { success: false, error: 'sunucu hatası' } };
    }
    return calisanApi(adres);
  });
  await desteHazirla();
  assert.equal((await kartCek(2)).length, 2);
  const ikinci = await kartCek(1);
  assert.equal(ikinci.length, 1);
  assert.equal(cevrimdisiMi(), true);
});

test('az_kart_donerse_eksik_tamamlanir', async () => {
  sahteFetch((adres) => {
    if (adres.includes('/draw/')) {
      return { govde: { success: true, cards: [apiKarti('KH', 'KING', 'HEARTS')], remaining: 0 } };
    }
    return calisanApi(adres);
  });
  await desteHazirla();
  const kartlar = await kartCek(3);
  assert.equal(kartlar.length, 3);
  assert.equal(kartlar[0].kod, 'KH');
});

test('zaman_asiminda_cevrimdisi', async () => {
  _testIcinZamanAsimi(10);
  sahteFetch((adres, secenek) => new Promise((coz, reddet) => {
    secenek.signal?.addEventListener('abort', () => reddet(new DOMException('zaman aşımı', 'AbortError')));
  }));
  await desteHazirla();
  assert.equal((await kartCek(2)).length, 2);
  assert.equal(cevrimdisiMi(), true);
});

test('yedek_de_yuklenemezse_hata', async () => {
  globalThis.fetch = async () => {
    throw new TypeError('Failed to fetch');
  };
  await desteHazirla().catch(() => {});
  await assert.rejects(() => kartCek(1), /Kartlar yüklenemedi/);
});

test('esik_altinda_karistirir', async () => {
  let kalan = 59;
  sahteFetch((adres) => {
    if (adres.includes('/draw/')) return { govde: { success: true, cards: [], remaining: kalan } };
    return calisanApi(adres);
  });
  deckIdYaz('abc');
  kalan = 200; // açılışta yeterli kart var
  await desteHazirla();
  assert.ok(!istekler.some((u) => u.includes('/shuffle/')));
  kalan = 59; // el oynandı, eşiğin altına inildi
  await kartCek(0);
  await gerekirseKaristir();
  assert.ok(istekler.some((u) => u.endsWith('/abc/shuffle/')));

  istekler = [];
  kalan = 60;
  _testIcinSifirla();
  deckIdYaz('abc');
  await desteHazirla();
  await gerekirseKaristir();
  assert.ok(!istekler.some((u) => u.includes('/shuffle/')));
});

test('cevrimdisi_yedek_esik_altinda_yenilenir', async () => {
  sahteFetch(() => new TypeError('Failed to fetch'));
  await desteHazirla();
  await kartCek(260); // 312 - 260 = 52 kart kalır
  assert.equal(kalanKart(), 52);
  await gerekirseKaristir();
  assert.equal(kalanKart(), 312);
});

test('katalog_yuklenir', async () => {
  const katalog = readFileSync(new URL('../data/magaza.json', import.meta.url), 'utf-8');
  globalThis.fetch = async (url) => {
    assert.ok(String(url).endsWith('data/magaza.json'));
    return { ok: true, status: 200, json: async () => JSON.parse(katalog) };
  };
  const urunler = await katalogYukle();
  assert.equal(urunler.length, 88);
});

test('katalog_hatasi_firlatir', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) });
  await assert.rejects(() => katalogYukle(), /Mağaza yüklenemedi/);
  globalThis.fetch = async () => {
    throw new TypeError('Failed to fetch');
  };
  await assert.rejects(() => katalogYukle(), /Mağaza yüklenemedi/);
});
