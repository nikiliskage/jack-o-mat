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

/** 52 kartlık desteden desteSayisi kadar kopya içeren tek bir "ayakkabı" oluşturur. */
export function cokluDesteOlustur(kartlar, desteSayisi) {
  const ayakkabi = [];
  for (let i = 0; i < desteSayisi; i++) {
    for (const kart of kartlar) ayakkabi.push({ ...kart, gorsel: null });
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
 */
export function elDegeri(kartlar) {
  let toplam = 0;
  let onBirSayilanAs = 0;
  for (const kart of kartlar) {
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

/** Krupiye 17'nin altında kart çeker; 17 ve üstünde (yumuşak 17 dahil) durur. */
export function krupiyeCekmeli(kartlar) {
  return elDegeri(kartlar).toplam < 17;
}

/** Krupiyenin açık kartı As ya da 10 değerliyse dağıtımdan hemen sonra blackjack kontrol edilir. */
export function krupiyeKontrolEtmeli(acikKart) {
  return kartDegeri(acikKart.deger) >= 10;
}

/** Elin sonucu oyuncunun gözünden: kazanc / kayip / berabere. */
export function sonucBelirle(oyuncuKartlari, krupiyeKartlari) {
  const oyuncuBJ = blackjackMi(oyuncuKartlari);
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
