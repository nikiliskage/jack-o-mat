// depo.js — Tarayıcının localStorage'ına okuma/yazma yapan tek modül.
// Tüm anahtarlar "bj_" önekli ve JSON olarak saklanır. localStorage kullanılamıyorsa
// (gizli mod, Node testleri) bellekteki bir Map'e yazılır; oyun yine çalışır.

import { sifirlamaCezasi } from './kurallar.js';

export const BASLANGIC_BAKIYESI = 1000;
const GECMIS_SINIRI = 500;
const AD_SINIRI = 20;

// Ücretsiz (herkesin baştan sahip olduğu) kozmetikler ve varsayılan seçimler
export const VARSAYILAN_KUSANILAN = {
  kartYuzu: 'yuz-klasik',
  kartArkasi: 'arka-dama',
  cuha: 'cuha-yesil',
  efekt: 'efekt-jeton',
  salon: 'salon-neon',
  dagitim: 'dagitim-klasik',
};
export const UCRETSIZ_URUNLER = [...Object.values(VARSAYILAN_KUSANILAN), 'yuz-piksel'];

// --- Düşük seviye okuma/yazma ---

const bellekDeposu = new Map();

// localStorage'a erişilebiliyor mu? Erişim bazı tarayıcılarda hata fırlatabilir.
function tarayiciDeposu() {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

function hamOku(anahtar) {
  const depo = tarayiciDeposu();
  if (depo) {
    try {
      return depo.getItem(anahtar);
    } catch {
      /* bellek deposuna düş */
    }
  }
  return bellekDeposu.has(anahtar) ? bellekDeposu.get(anahtar) : null;
}

function hamYaz(anahtar, metin) {
  const depo = tarayiciDeposu();
  if (depo) {
    try {
      depo.setItem(anahtar, metin);
      return;
    } catch {
      /* kota dolu ya da erişim yok: bellek deposuna yaz */
    }
  }
  bellekDeposu.set(anahtar, metin);
}

/** Anahtardaki JSON değeri döndürür; yoksa ya da bozuksa varsayılanı döndürür. */
export function oku(anahtar, varsayilan) {
  const metin = hamOku(anahtar);
  if (metin === null) return varsayilan;
  try {
    return JSON.parse(metin);
  } catch {
    return varsayilan;
  }
}

export function yaz(anahtar, deger) {
  hamYaz(anahtar, JSON.stringify(deger));
}

export function sil(anahtar) {
  const depo = tarayiciDeposu();
  if (depo) {
    try {
      depo.removeItem(anahtar);
    } catch {
      /* yok say */
    }
  }
  bellekDeposu.delete(anahtar);
}

// Sayı olarak okur; geçersiz ya da negatifse varsayılanı döndürür.
function sayiOku(anahtar, varsayilan) {
  const deger = oku(anahtar, varsayilan);
  return typeof deger === 'number' && Number.isFinite(deger) && deger >= 0 ? deger : varsayilan;
}

// --- Bakiye ve bilet ---

export function bakiyeAl() {
  return sayiOku('bj_bakiye', BASLANGIC_BAKIYESI);
}

/** Bakiyeyi yazar ve gerekirse en yüksek bakiyeyi günceller. */
export function bakiyeYaz(miktar) {
  yaz('bj_bakiye', miktar);
  if (miktar > enYuksekBakiyeAl()) yaz('bj_enYuksekBakiye', miktar);
}

export function enYuksekBakiyeAl() {
  return sayiOku('bj_enYuksekBakiye', BASLANGIC_BAKIYESI);
}

/**
 * Bakiyeyi başlangıç değerine döndürür. Bedeli: biletlerin yarısı (kurallar.js sifirlamaCezasi).
 * Geçmiş ve satın alınan kozmetikler korunur. Kaybedilen bilet sayısını döndürür.
 */
export function bakiyeyiSifirla() {
  const bilet = biletAl();
  const ceza = sifirlamaCezasi(bilet);
  biletYaz(bilet - ceza);
  bakiyeYaz(BASLANGIC_BAKIYESI);
  yaz('bj_sifirlamaSayisi', sifirlamaSayisiAl() + 1);
  return ceza;
}

/** Bakiyenin kaç kez sıfırlandığı (skorlarda gösterilir). */
export function sifirlamaSayisiAl() {
  return sayiOku('bj_sifirlamaSayisi', 0);
}

export function biletAl() {
  return sayiOku('bj_bilet', 0);
}

export function biletYaz(miktar) {
  yaz('bj_bilet', miktar);
}

// --- Oyuncu ve bahis ---

export function oyuncuAdiAl() {
  const ad = oku('bj_oyuncu', '');
  return typeof ad === 'string' ? ad : '';
}

export function oyuncuAdiYaz(ad) {
  yaz('bj_oyuncu', String(ad).trim().slice(0, AD_SINIRI));
}

export function sonBahisAl() {
  return sayiOku('bj_sonBahis', 50);
}

export function sonBahisYaz(bahis) {
  yaz('bj_sonBahis', bahis);
}

// --- Deste ---

export function deckIdAl() {
  const id = oku('bj_deckId', null);
  return typeof id === 'string' && id ? id : null;
}

export function deckIdYaz(id) {
  yaz('bj_deckId', id);
}

// --- Oyun geçmişi ---

export function gecmisAl() {
  const gecmis = oku('bj_gecmis', []);
  return Array.isArray(gecmis) ? gecmis : [];
}

/** Yeni kaydı listenin başına ekler; en fazla 500 kayıt tutulur. */
export function gecmiseEkle(kayit) {
  const gecmis = [kayit, ...gecmisAl()].slice(0, GECMIS_SINIRI);
  yaz('bj_gecmis', gecmis);
}

export function gecmisiTemizle() {
  yaz('bj_gecmis', []);
}

// --- Mağaza envanteri ve kuşanılanlar ---

export function envanterAl() {
  const kayitli = oku('bj_envanter', []);
  const liste = Array.isArray(kayitli) ? kayitli : [];
  return [...new Set([...UCRETSIZ_URUNLER, ...liste])];
}

export function envantereEkle(urunId) {
  yaz('bj_envanter', [...new Set([...envanterAl(), urunId])]);
}

export function kusanilanAl() {
  const kayitli = oku('bj_kusanilan', {});
  const nesne = kayitli && typeof kayitli === 'object' ? kayitli : {};
  return { ...VARSAYILAN_KUSANILAN, ...nesne };
}

export function kusan(kategori, urunId) {
  yaz('bj_kusanilan', { ...kusanilanAl(), [kategori]: urunId });
}

// --- Yarım kalan el ---

export function aktifElAl() {
  const el = oku('bj_aktifEl', null);
  return el && typeof el === 'object' && typeof el.bahis === 'number' ? el : null;
}

export function aktifElYaz(el) {
  yaz('bj_aktifEl', el);
}

export function aktifElSil() {
  sil('bj_aktifEl');
}

// --- HiJack en iyi koşu ---

export function hijackEnIyiAl() {
  const kayit = oku('bj_hijackEnIyi', null);
  return kayit && typeof kayit === 'object' && typeof kayit.kat === 'number' ? kayit : null;
}

export function hijackEnIyiYaz(kayit) {
  yaz('bj_hijackEnIyi', kayit);
}

const HIJACK_GECMIS_SINIRI = 100;

export function hijackGecmisAl() {
  const gecmis = oku('bj_hijackGecmis', []);
  return Array.isArray(gecmis) ? gecmis : [];
}

/** Biten koşuyu listenin başına ekler; en fazla 100 koşu tutulur. */
export function hijackGecmiseEkle(kayit) {
  yaz('bj_hijackGecmis', [kayit, ...hijackGecmisAl()].slice(0, HIJACK_GECMIS_SINIRI));
}

export function hijackGecmisiTemizle() {
  yaz('bj_hijackGecmis', []);
}

// Koşu başında sunulan hack üçlüsü: yeni üçlü ancak bir koşu normal bitince çekilir
export function hijackSeceneklerAl() {
  const kayit = oku('bj_hijackSecenekler', null);
  return Array.isArray(kayit) ? kayit : null;
}

export function hijackSeceneklerYaz(idler) {
  yaz('bj_hijackSecenekler', idler);
}

export function hijackSecenekleriSil() {
  sil('bj_hijackSecenekler');
}

// Süren koşunun özeti: sayfa kapanırsa koşu bir sonraki açılışta "yarıda bırakıldı" olarak kaydedilir
export function hijackAktifAl() {
  const kayit = oku('bj_hijackAktif', null);
  return kayit && typeof kayit === 'object' ? kayit : null;
}

export function hijackAktifYaz(kayit) {
  yaz('bj_hijackAktif', kayit);
}

export function hijackAktifSil() {
  sil('bj_hijackAktif');
}

// --- Tema ---

export function temaAl() {
  const tema = oku('bj_tema', null);
  return tema === 'acik' || tema === 'koyu' ? tema : null;
}

export function temaYaz(tema) {
  yaz('bj_tema', tema);
}

// --- İletişim formu taslağı ---

export function taslakAl() {
  const taslak = oku('bj_formTaslak', {});
  const nesne = taslak && typeof taslak === 'object' ? taslak : {};
  return { ad: '', eposta: '', mesaj: '', ...nesne };
}

export function taslakYaz(taslak) {
  yaz('bj_formTaslak', taslak);
}

export function taslakSil() {
  sil('bj_formTaslak');
}

// --- Yalnızca testler için ---

export function _testIcinSifirla() {
  bellekDeposu.clear();
}

export function _testIcinHamYaz(anahtar, metin) {
  hamYaz(anahtar, metin);
}
