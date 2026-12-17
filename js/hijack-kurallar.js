// hijack-kurallar.js — HiJack roguelike modunun saf kuralları (DOM yok, test edilir).
// Kat kuralları, el sonucu, puanlama, hack'ler, kara market ve koşu ödülü burada.
// Temel Blackjack hesapları (el değeri, krupiye) ortak kurallar.js'ten gelir.
import { elDegeri, karistir } from './kurallar.js';

export const KAT_SAYISI = 6;
export const YUVA_SAYISI = 4;
export const TABAN_EL_SAYISI = 4;
// Benzetimle ayarlandı (araclar/hijack-benzetim.mjs): iyi oynayan bir oyuncu koşuların ~%8'ini bitirir
export const HEDEFLER = [35, 50, 70, 90, 110, 135];

/** Kuralları oyuncu lehine büken hack'ler (kara markette kredi ile alınır). */
export const HACKLER = [
  { id: 'sizinti', ad: 'Sızıntı', fiyat: 4, aciklama: "Krupiyenin kapalı kartını en baştan görürsün." },
  { id: 'onsezi', ad: 'Önsezi', fiyat: 5, aciklama: 'Desteden çekilecek sonraki kartı görürsün.' },
  { id: 'yumusak22', ad: 'Yumuşak 22', fiyat: 6, aciklama: '22 yapınca batmazsın; 22 senin için 21 sayılır ama blackjack sayılmaz.' },
  { id: 'asFabrikasi', ad: 'As Fabrikası', fiyat: 4, aciklama: 'Kazandığın elde her Asın +15 puan.' },
  { id: 'resimGucu', ad: 'Resim Gücü', fiyat: 4, aciklama: 'Kazandığın elde her J, Q, K +5 puan.' },
  { id: 'kirmiziAlarm', ad: 'Kırmızı Alarm', fiyat: 3, aciklama: 'Kazandığın elde her ♥ ve ♦ kart +5 puan.' },
  { id: 'seri', ad: 'Seri', fiyat: 6, aciklama: 'Üst üste kazandıkça puan katlanır: ×1.5, ×2, en çok ×2.5.' },
  { id: 'yorgunKrupiye', ad: 'Yorgun Krupiye', fiyat: 5, aciklama: 'Krupiye bir puan erken durur (16).' },
  { id: 'ikinciSans', ad: 'İkinci Şans', fiyat: 5, aciklama: 'Her katta ilk kaybettiğin el beraberlik sayılır.' },
  { id: 'ekstraEl', ad: 'Ekstra El', fiyat: 6, aciklama: 'Her katta 4 yerine 5 el oynarsın.' },
  { id: 'cokenKrupiye', ad: 'Çöken Krupiye', fiyat: 4, aciklama: 'Krupiye batınca kazandığın el +20 puan.' },
  { id: 'karaPara', ad: 'Kara Para', fiyat: 5, aciklama: 'Her kat sonunda markete +3 kredi getirirsin.' },
];

/** Kara Para hack'inin kat sonunda eklediği kredi. */
export const KARA_PARA_KREDISI = 3;
const COKEN_KRUPIYE_BONUSU = 20;

/** Patron katları: kural bozulur. */
export const PATRONLAR = {
  3: { ad: 'Açgözlü Krupiye', aciklama: 'Krupiye 17 yerine 18\'de durur.' },
  6: { ad: 'Tek As', aciklama: 'Aslar yalnızca 1 sayılır; blackjack yok.' },
};

/** Katın kuralları: hedef, el sayısı, krupiyenin durma eşiği, As değeri ve patron. */
export function katKurallari(kat, hackIdleri) {
  const var_ = (id) => hackIdleri.includes(id);
  const esik = (kat === 3 ? 18 : 17) - (var_('yorgunKrupiye') ? 1 : 0);
  return {
    kat,
    hedef: HEDEFLER[kat - 1],
    elSayisi: TABAN_EL_SAYISI + (var_('ekstraEl') ? 1 : 0),
    krupiyeEsigi: esik,
    asDegeri: kat === 6 ? 1 : 11,
    yumusak22: var_('yumusak22'),
    patron: PATRONLAR[kat] ?? null,
  };
}

/** Oyuncunun el toplamı; Yumuşak 22 varsa 22, 21 sayılır. */
export function oyuncuToplami(kartlar, kurallar) {
  const toplam = elDegeri(kartlar, { asDegeri: kurallar.asDegeri }).toplam;
  return kurallar.yumusak22 && toplam === 22 ? 21 : toplam;
}

function blackjackMi(kartlar, kurallar) {
  return kartlar.length === 2 && elDegeri(kartlar, { asDegeri: kurallar.asDegeri }).toplam === 21;
}

/** Elin sonucu oyuncunun gözünden (HiJack'e özel As ve 22 kurallarıyla). */
export function elSonucu(oyuncu, krupiye, kurallar) {
  const oyuncuToplam = oyuncuToplami(oyuncu, kurallar);
  const krupiyeToplam = elDegeri(krupiye, { asDegeri: kurallar.asDegeri }).toplam;
  const sonucNesnesi = (sonuc, bj = false) => ({ sonuc, blackjackMi: bj, oyuncuToplam, krupiyeToplam });
  const oyuncuBJ = blackjackMi(oyuncu, kurallar);
  const krupiyeBJ = blackjackMi(krupiye, kurallar);
  if (oyuncuBJ && krupiyeBJ) return sonucNesnesi('berabere');
  if (oyuncuBJ) return sonucNesnesi('kazanc', true);
  if (krupiyeBJ) return sonucNesnesi('kayip');
  if (oyuncuToplam > 21) return sonucNesnesi('kayip');
  if (krupiyeToplam > 21 || oyuncuToplam > krupiyeToplam) return sonucNesnesi('kazanc');
  if (oyuncuToplam === krupiyeToplam) return sonucNesnesi('berabere');
  return sonucNesnesi('kayip');
}

/** Seri hack'inin çarpanı: 1. kazanç ×1, sonra her kazançta +0.5, en çok ×2.5. */
export function seriCarpani(seri) {
  return Math.min(1 + 0.5 * Math.max(0, seri - 1), 2.5);
}

/**
 * Elin puanı ve satır satır dökümü. Sıra: taban → kartlara göre bonuslar → ×2 ikiye katla →
 * Seri çarpanı → aşağı yuvarla.
 */
export function elPuani({ sonuc, blackjackMi: bjMi, oyuncuToplam, krupiyeToplam = 0, oyuncuKartlari, ikiyeKatlandiMi, seri = 1 }, hackIdleri) {
  if (sonuc === 'kayip') return { puan: 0, dokum: [{ ad: 'Kayıp', deger: 0 }] };
  const dokum = [];
  let puan = 0;

  if (sonuc === 'berabere') {
    puan = 10;
    dokum.push({ ad: 'Beraberlik', deger: 10 });
  } else if (bjMi) {
    puan = 50;
    dokum.push({ ad: 'Blackjack', deger: 50 });
  } else {
    puan = 10 + oyuncuToplam;
    dokum.push({ ad: 'Kazanç', deger: 10 }, { ad: 'El toplamı', deger: oyuncuToplam });
    if (oyuncuToplam === 21) {
      puan += 10;
      dokum.push({ ad: 'Tam 21', deger: 10 });
    }
  }

  if (sonuc === 'kazanc') {
    const say = (kosul) => oyuncuKartlari.filter(kosul).length;
    const bonuslar = [
      ['asFabrikasi', 'As Fabrikası', say((k) => k.deger === 'ACE') * 15],
      ['resimGucu', 'Resim Gücü', say((k) => ['JACK', 'QUEEN', 'KING'].includes(k.deger)) * 5],
      ['kirmiziAlarm', 'Kırmızı Alarm', say((k) => k.renk === 'HEARTS' || k.renk === 'DIAMONDS') * 5],
      ['cokenKrupiye', 'Çöken Krupiye', krupiyeToplam > 21 ? COKEN_KRUPIYE_BONUSU : 0],
    ];
    for (const [id, ad, deger] of bonuslar) {
      if (hackIdleri.includes(id) && deger > 0) {
        puan += deger;
        dokum.push({ ad, deger });
      }
    }
  }

  if (ikiyeKatlandiMi) {
    puan *= 2;
    dokum.push({ ad: 'İkiye katla', deger: '×2' });
  }

  if (sonuc === 'kazanc' && hackIdleri.includes('seri') && seri > 1) {
    const carpan = seriCarpani(seri);
    puan *= carpan;
    dokum.push({ ad: `Seri (${seri})`, deger: `×${carpan}` });
  }

  return { puan: Math.floor(puan), dokum };
}

/** Kat sonunda kazanılan kredi: 3 + hedefin her 10 puan aşımı için 1. */
export function krediHesapla(puan, hedef) {
  return 3 + Math.max(0, Math.floor((puan - hedef) / 10));
}

/** Kara market: oyuncuda olmayan hack'lerden rastgele en çok 3 tanesi. */
export function marketSunumu(sahipIdler, rastgele = Math.random) {
  const adaylar = HACKLER.filter((hack) => !sahipIdler.includes(hack.id));
  return karistir(adaylar, rastgele).slice(0, 3);
}

/**
 * Koşu başında sunulan üç hack. Kayıtlı üçlü geçerliyse (üç farklı, bilinen hack) aynısı döner:
 * sayfayı yenileyip daha iyi seçenek çekmek mümkün olmasın. Kayıt yoksa ya da bozuksa yeni üçlü çekilir.
 */
export function baslangicSecenekleri(kayitliIdler, rastgele = Math.random) {
  if (Array.isArray(kayitliIdler) && kayitliIdler.length === 3 && new Set(kayitliIdler).size === 3) {
    const hackler = kayitliIdler.map((id) => HACKLER.find((hack) => hack.id === id));
    if (hackler.every(Boolean)) return hackler;
  }
  return marketSunumu([], rastgele);
}

/**
 * Geçilen her katın bilet ödülü: katlar zorlaştıkça artar (3. ve 6. kat patron).
 * Benzetimde iyi oynayan bir oyuncunun ortalama koşusu (~2,6 kat) ~38 bilet getirir,
 * Blackjack'te iyi oyunla (250'lik bahis) başa baş.
 */
export const KAT_ODULLERI = [5, 10, 15, 20, 30, 40];
export const TAMAMLAMA_BONUSU = 60;

/** Koşu sonu ödülü (bilet): geçilen katların ödülleri toplamı; altı katın hepsi geçildiyse +60 (tam koşu 180). */
export function kosuOdulu(gecilenKat) {
  const katlar = KAT_ODULLERI.slice(0, Math.max(0, gecilenKat)).reduce((toplam, odul) => toplam + odul, 0);
  return katlar + (gecilenKat === KAT_SAYISI ? TAMAMLAMA_BONUSU : 0);
}
