// kurallar.js — Oyunun saf (DOM'a dokunmayan) kuralları. Bütün fonksiyonlar
// girdi alıp sonuç döndürür; bu sayede node --test ile test edilebilirler.

// ---------------------------------------------------------------------------
// Deste yardımcıları
// ---------------------------------------------------------------------------

/**
 * Fisher-Yates karıştırma: dizinin karıştırılmış bir KOPYASINI döndürür.
 * Sondan başa doğru her elemanı, kendisi dahil öndeki rastgele bir elemanla yer değiştirir.
 * rastgele parametresi testlerde sabit sonuç almak için verilebilir.
 */
export function karistir(dizi, rastgele = Math.random) {
  const kopya = [...dizi];
  for (let i = kopya.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [kopya[i], kopya[j]] = [kopya[j], kopya[i]];
  }
  return kopya;
}

/** 52 kartlık desteden desteSayisi kadar kopya içeren tek bir "ayakkabı" oluşturur (kart resmi varsa korunur). */
export function cokluDesteOlustur(kartlar, desteSayisi) {
  const ayakkabi = [];
  for (let i = 0; i < desteSayisi; i++) {
    for (const kart of kartlar) ayakkabi.push({ ...kart, gorsel: kart.gorsel ?? null });
  }
  return ayakkabi;
}

// ---------------------------------------------------------------------------
// El ve sonuç kuralları
// ---------------------------------------------------------------------------

/** Tek kartın puanı: As 11, J/Q/K 10, diğerleri üzerindeki sayı. */
export function kartDegeri(deger) {
  if (deger === 'ACE') return 11;
  if (deger === 'KING' || deger === 'QUEEN' || deger === 'JACK') return 10;
  return Number(deger);
}

/**
 * Elin toplamı. Aslar önce 11 sayılır; toplam 21'i geçtikçe bir as 1'e düşürülür.
 * yumusakMi: hâlâ 11 sayılan bir as var mı (ör. A+6 = "yumuşak 17").
 * asDegeri: 1 verilirse As her zaman 1 sayılır (HiJack'in "Tek As" patron katı).
 */
export function elDegeri(kartlar, { asDegeri = 11 } = {}) {
  let toplam = 0;
  let onBirSayilanAs = 0;
  for (const kart of kartlar) {
    if (kart.deger === 'ACE' && asDegeri === 1) {
      toplam += 1;
      continue;
    }
    toplam += kartDegeri(kart.deger);
    if (kart.deger === 'ACE') onBirSayilanAs++;
  }
  while (toplam > 21 && onBirSayilanAs > 0) {
    toplam -= 10;
    onBirSayilanAs--;
  }
  return { toplam, yumusakMi: onBirSayilanAs > 0 };
}

/** Blackjack: ilk iki kartla tam 21. */
export function blackjackMi(kartlar) {
  return kartlar.length === 2 && elDegeri(kartlar).toplam === 21;
}

/**
 * Krupiye 17'nin altında kart çeker; 17 ve üstünde (yumuşak 17 dahil) durur.
 * HiJack farklı bir eşik (16, 18) ve As değeri verebilir.
 */
export function krupiyeCekmeli(kartlar, esik = 17, secenek = {}) {
  return elDegeri(kartlar, secenek).toplam < esik;
}

/** Split: ilk iki kartın değeri aynıysa (8-8, K-10) el ikiye bölünebilir. */
export function bolunebilirMi(kartlar) {
  return kartlar.length === 2 && kartDegeri(kartlar[0].deger) === kartDegeri(kartlar[1].deger);
}

/**
 * Elin sonucu oyuncunun gözünden: kazanc / kayip / berabere.
 * Bölünmüş (split) elde As + 10 blackjack sayılmaz, düz 21'dir.
 */
export function sonucBelirle(oyuncuKartlari, krupiyeKartlari, { bolunmusMu = false } = {}) {
  const oyuncuBJ = !bolunmusMu && blackjackMi(oyuncuKartlari);
  const krupiyeBJ = blackjackMi(krupiyeKartlari);
  if (oyuncuBJ && krupiyeBJ) return { sonuc: 'berabere', blackjackMi: false };
  if (oyuncuBJ) return { sonuc: 'kazanc', blackjackMi: true };
  if (krupiyeBJ) return { sonuc: 'kayip', blackjackMi: false };

  const oyuncu = elDegeri(oyuncuKartlari).toplam;
  const krupiye = elDegeri(krupiyeKartlari).toplam;
  if (oyuncu > 21) return { sonuc: 'kayip', blackjackMi: false }; // oyuncu batarsa krupiyeye bakılmaz
  if (krupiye > 21 || oyuncu > krupiye) return { sonuc: 'kazanc', blackjackMi: false };
  if (oyuncu === krupiye) return { sonuc: 'berabere', blackjackMi: false };
  return { sonuc: 'kayip', blackjackMi: false };
}

/**
 * Oyuncuya geri ödenen TOPLAM tutar (bahis dağıtımda düşüldüğü için bahis dahil):
 * blackjack 3:2, normal kazanç 1:1, berabere iade, kayıp 0.
 */
export function odemeHesapla(bahis, sonuc, blackjackMi) {
  if (sonuc === 'kazanc') return blackjackMi ? bahis + Math.floor(bahis * 1.5) : bahis * 2;
  if (sonuc === 'berabere') return bahis;
  return 0;
}

// ---------------------------------------------------------------------------
// Bahis, double, bilet ve mağaza
// ---------------------------------------------------------------------------

/** Bahisler 50'nin katlarıdır; en küçük bahis 50 jetondur. */
export const BAHIS_ADIMI = 50;

/**
 * Kullanıcının yazdığı bahsi kurala oturtur: 50'nin katına aşağı yuvarlanır, en az 50,
 * en çok bakiyenin sığdığı en büyük 50'nin katı. Bakiye 50'den azsa bahis yapılamaz (0).
 */
export function bahisiSinirla(girdi, bakiye) {
  const enBuyuk = Math.floor(bakiye / BAHIS_ADIMI) * BAHIS_ADIMI;
  if (enBuyuk < BAHIS_ADIMI) return 0;
  const sayi = Math.floor(Number(girdi) / BAHIS_ADIMI) * BAHIS_ADIMI;
  if (!Number.isFinite(sayi) || sayi < BAHIS_ADIMI) return BAHIS_ADIMI;
  return Math.min(sayi, enBuyuk);
}

/** İkiye katlama yalnızca ilk iki kartta ve kalan bakiye bahsi karşılıyorsa yapılabilir. */
export function doubleYapilabilirMi(oyuncuKartSayisi, bahis, bakiye) {
  return oyuncuKartSayisi === 2 && bakiye >= bahis;
}

/** Her kaç jetonluk bahis için 1 bilet verildiği. */
export const BILET_BASINA_JETON = 50;

/** Bir elden en fazla bu kadar bilet düşer (blackjack'te iki katı); all-in bilet için avantaj sağlamaz. */
export const EL_BASINA_EN_COK_BILET = 5;

/**
 * Kazanılan elden düşen bilet: her 50 jetonluk bahis için 1 (en az 1, en çok 5), blackjack ise iki katı.
 * Kayıp ve beraberlikte bilet yoktur.
 */
export function kazanilanBilet(bahis, sonuc, blackjackMi) {
  if (sonuc !== 'kazanc') return 0;
  const bilet = Math.min(EL_BASINA_EN_COK_BILET, Math.max(1, Math.floor(bahis / BILET_BASINA_JETON)));
  return blackjackMi ? bilet * 2 : bilet;
}

/**
 * Bakiye sıfırlamanın bedeli: biletlerin yarısı (yukarı yuvarlanır).
 * "Hep all-in at, kaybedince sıfırla" stratejisini cezalandırır.
 */
export function sifirlamaCezasi(bilet) {
  return Math.ceil(Math.max(0, bilet) / 2);
}

/** Mağazada bir ürünü almaya çalışır; depoya yazmaz, yeni değerleri döndürür. */
export function satinAlmaSonucu(urun, bilet, envanter) {
  if (envanter.includes(urun.id)) {
    return { basarili: false, yeniBilet: bilet, yeniEnvanter: envanter, hata: 'zaten-sahip' };
  }
  if (bilet < urun.fiyat) {
    return { basarili: false, yeniBilet: bilet, yeniEnvanter: envanter, hata: 'yetersiz-bilet' };
  }
  return { basarili: true, yeniBilet: bilet - urun.fiyat, yeniEnvanter: [...envanter, urun.id], hata: '' };
}

/** Set alınınca eksik parçaların toplam fiyatından düşülen yüzde. */
export const SET_INDIRIMI_YUZDE = 10;

/**
 * Bir setin oyuncuya göre durumu: eksik parçalar, onların normal ve indirimli fiyatı (yukarı yuvarlanır)
 * ve dört parçanın da kuşanılı olup olmadığı. Sahip olunan parçalar fiyata girmez. Setin hediyesi varsa
 * (ör. Matrix'te dağıtım stili) fiyatı değiştirmez; oyuncuda yoksa hediyeBekliyorMu true olur.
 */
export function setDurumu(set, katalog, envanter, kusanilan) {
  const urunler = set.urunler.map((id) => katalog.find((urun) => urun.id === id));
  const eksikler = urunler.filter((urun) => !envanter.includes(urun.id));
  const normalFiyat = eksikler.reduce((toplam, urun) => toplam + urun.fiyat, 0);
  const fiyat = Math.ceil((normalFiyat * (100 - SET_INDIRIMI_YUZDE)) / 100);
  const kusanildiMi = urunler.every((urun) => kusanilan[urun.kategori] === urun.id);
  const hediye = katalog.find((urun) => urun.id === set.hediye) ?? null;
  const hediyeBekliyorMu = hediye !== null && !envanter.includes(hediye.id);
  return { urunler, eksikler, normalFiyat, fiyat, kusanildiMi, hediye, hediyeBekliyorMu };
}

/**
 * Setin eksik parçalarını (ve varsa hediyesini) birlikte almaya çalışır: ya hepsi alınır ya hiçbiri.
 * Parçaları tek tek toplamış oyuncu da bekleyen hediyeyi 0 bilete alabilir. Depoya yazmaz.
 */
export function setAlmaSonucu(durum, bilet, envanter) {
  if (durum.eksikler.length === 0 && !durum.hediyeBekliyorMu) {
    return { basarili: false, yeniBilet: bilet, yeniEnvanter: envanter, hata: 'zaten-sahip' };
  }
  if (bilet < durum.fiyat) {
    return { basarili: false, yeniBilet: bilet, yeniEnvanter: envanter, hata: 'yetersiz-bilet' };
  }
  const alinanlar = durum.hediyeBekliyorMu ? [...durum.eksikler, durum.hediye] : durum.eksikler;
  return {
    basarili: true,
    yeniBilet: bilet - durum.fiyat,
    yeniEnvanter: [...envanter, ...alinanlar.map((urun) => urun.id)],
    hata: '',
  };
}
