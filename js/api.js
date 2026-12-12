// api.js — Kartları Deck of Cards API'sinden çeker; mağaza kataloğunu okur. Bütün fetch çağrıları bu dosyadadır.
// API'ye ulaşılamazsa data/deste.json'dan 6 desteli yerel bir "ayakkabı" oluşturulur
// ve oyun kesintisiz devam eder (çevrimdışı mod).
import { deckIdAl, deckIdYaz } from './depo.js';
import { karistir, cokluDesteOlustur } from './kurallar.js';

export const API_KOK = 'https://deckofcardsapi.com/api/deck';
export const DESTE_SAYISI = 6;
export const KARISTIRMA_ESIGI = 60;
const VARSAYILAN_ZAMAN_ASIMI_MS = 6000;

let zamanAsimiMs = VARSAYILAN_ZAMAN_ASIMI_MS;
let deckId = null; // API'deki destenin kimliği
let apiKalan = 0; // API destesinde kalan kart sayısı
let cevrimdisi = false;
let yedekTaban = null; // data/deste.json'daki 52 kart
let yedekDeste = []; // çevrimdışı modda çekilecek kartlar

/**
 * API'ye istek atar ve JSON yanıtı döndürür. 6 saniyede yanıt gelmezse iptal edilir.
 * Sunucu hata döndürürse (ör. deste bulunamadı) hata nesnesinde apiHatasi = true olur;
 * ağ hatası ve zaman aşımında olmaz. Bu ayrım desteHazirla'da kullanılır.
 */
async function istek(adres) {
  const denetleyici = new AbortController();
  const zamanlayici = setTimeout(() => denetleyici.abort(), zamanAsimiMs);
  try {
    const yanit = await fetch(adres, { signal: denetleyici.signal });
    const veri = await yanit.json();
    if (!yanit.ok || veri.success === false) {
      const hata = new Error(veri.error || `API hatası (${yanit.status})`);
      hata.apiHatasi = true;
      throw hata;
    }
    return veri;
  } finally {
    clearTimeout(zamanlayici);
  }
}

// API'nin kart nesnesini oyunun kullandığı biçime çevirir.
function apiKartiniCevir(kart) {
  return { kod: kart.code, deger: kart.value, renk: kart.suit, gorsel: kart.image };
}

async function yeniApiDestesi() {
  const veri = await istek(`${API_KOK}/new/shuffle/?deck_count=${DESTE_SAYISI}`);
  deckId = veri.deck_id;
  apiKalan = veri.remaining;
  deckIdYaz(deckId);
}

// --- Çevrimdışı yedek ---

async function yedekDesteyiYukle() {
  try {
    const yanit = await fetch('data/deste.json');
    if (!yanit.ok) throw new Error(`deste.json okunamadı (${yanit.status})`);
    yedekTaban = await yanit.json();
  } catch {
    throw new Error('Kartlar yüklenemedi');
  }
  yedekAyakkabiyiYenile();
}

function yedekAyakkabiyiYenile() {
  // API'ye ulaşılamıyorsa aynı sunucudaki kart resimleri de büyük olasılıkla yüklenmez: kartlar CSS ile çizilir
  yedekDeste = karistir(cokluDesteOlustur(yedekTaban, DESTE_SAYISI)).map((kart) => ({ ...kart, gorsel: null }));
}

async function cevrimdisinaGec() {
  cevrimdisi = true;
  if (!yedekTaban) await yedekDesteyiYukle();
}

async function yedektenCek(adet) {
  if (!yedekTaban) await yedekDesteyiYukle();
  if (yedekDeste.length < adet) yedekAyakkabiyiYenile();
  return yedekDeste.splice(0, adet);
}

// --- Dışa açık fonksiyonlar ---

/**
 * Oyun başlamadan desteyi hazırlar. Kayıtlı deste varsa onu kullanır (count=0 ile
 * kart çekmeden doğrular) ve az kart kaldıysa karıştırır; sunucuda yoksa yenisini açar.
 * Ağ yoksa çevrimdışı moda geçer.
 */
export async function desteHazirla() {
  try {
    const kayitliId = deckIdAl();
    if (kayitliId) {
      try {
        const veri = await istek(`${API_KOK}/${kayitliId}/draw/?count=0`);
        deckId = kayitliId;
        apiKalan = veri.remaining;
        await gerekirseKaristir();
        return;
      } catch (hata) {
        if (!hata.apiHatasi) throw hata; // ağ hatası: aşağıda çevrimdışına geç
      }
    }
    await yeniApiDestesi();
  } catch {
    await cevrimdisinaGec();
  }
}

/** Desteden adet kadar kart çeker. API giderse eksik kartlar yerel desteden tamamlanır. */
export async function kartCek(adet) {
  if (!deckId && !cevrimdisi) await desteHazirla();
  if (!cevrimdisi) {
    try {
      const veri = await istek(`${API_KOK}/${deckId}/draw/?count=${adet}`);
      apiKalan = veri.remaining;
      const kartlar = veri.cards.map(apiKartiniCevir);
      if (kartlar.length < adet) kartlar.push(...(await yedektenCek(adet - kartlar.length)));
      return kartlar;
    } catch (hata) {
      if (hata.message === 'Kartlar yüklenemedi') throw hata;
      await cevrimdisinaGec();
    }
  }
  return yedektenCek(adet);
}

/** Açılışta ve eller arasında çağrılır: desteye 60'tan az kart kaldıysa yeniden karıştırır. */
export async function gerekirseKaristir() {
  if (kalanKart() >= KARISTIRMA_ESIGI) return;
  if (cevrimdisi) {
    if (!yedekTaban) await yedekDesteyiYukle();
    yedekAyakkabiyiYenile();
    return;
  }
  try {
    const veri = await istek(`${API_KOK}/${deckId}/shuffle/`);
    apiKalan = veri.remaining;
  } catch {
    await cevrimdisinaGec();
    yedekAyakkabiyiYenile();
  }
}

async function magazaDosyasiOku(adres) {
  try {
    const yanit = await fetch(adres);
    if (!yanit.ok) throw new Error(`${adres} okunamadı (${yanit.status})`);
    return await yanit.json();
  } catch {
    throw new Error('Mağaza yüklenemedi');
  }
}

/** Mağaza kataloğunu (data/magaza.json) okur. */
export function katalogYukle() {
  return magazaDosyasiOku('data/magaza.json');
}

/** Birbirine uyan dörtlü setleri (data/setler.json) okur. */
export function setleriYukle() {
  return magazaDosyasiOku('data/setler.json');
}

/**
 * HiJack için: data/deste.json'daki 52 kartı yükler (API kullanılmaz; koşu kendi destesini karıştırır).
 */
export async function yerelDesteYukle() {
  if (!yedekTaban) {
    const yanit = await fetch('data/deste.json');
    if (!yanit.ok) throw new Error(`deste.json okunamadı (${yanit.status})`);
    yedekTaban = await yanit.json();
  }
  return yedekTaban;
}

export function cevrimdisiMi() {
  return cevrimdisi;
}

export function kalanKart() {
  return cevrimdisi ? yedekDeste.length : apiKalan;
}

// --- Yalnızca testler için ---

export function _testIcinSifirla() {
  zamanAsimiMs = VARSAYILAN_ZAMAN_ASIMI_MS;
  deckId = null;
  apiKalan = 0;
  cevrimdisi = false;
  yedekTaban = null;
  yedekDeste = [];
}

export function _testIcinZamanAsimi(ms) {
  zamanAsimiMs = ms;
}
