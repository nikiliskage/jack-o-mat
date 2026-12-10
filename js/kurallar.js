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
