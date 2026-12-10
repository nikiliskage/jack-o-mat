// istatistik.js — Oyun geçmişinden istatistik hesaplar ve geçmişi süzer.
// DOM kullanmaz; ana sayfa ve skorlar sayfası ortak kullanır.

/** Geçmişteki ellerin özet sayıları. Kazanma oranı: kazanç / toplam el (yüzde, tam sayı). */
export function istatistikHesapla(gecmis) {
  const sonuc = { toplamEl: gecmis.length, kazanc: 0, kayip: 0, berabere: 0, kazanmaOrani: 0, netKazanc: 0, toplamBilet: 0 };
  for (const kayit of gecmis) {
    if (kayit.sonuc in sonuc) sonuc[kayit.sonuc]++;
    sonuc.netKazanc += Number(kayit.net) || 0;
    sonuc.toplamBilet += Number(kayit.bilet) || 0;
  }
  if (sonuc.toplamEl > 0) sonuc.kazanmaOrani = Math.round((sonuc.kazanc / sonuc.toplamEl) * 100);
  return sonuc;
}

// Türkçe büyük/küçük harf kuralıyla küçültür (İ -> i, I -> ı)
function kucult(metin) {
  return String(metin ?? '').trim().toLocaleLowerCase('tr');
}

/** Sonuç filtresi ("tumu", "kazanc", "kayip", "berabere") ve oyuncu adı aramasını birlikte uygular. */
export function gecmisiSuz(gecmis, sonucFiltresi, arama) {
  const aranan = kucult(arama);
  return gecmis.filter((kayit) => {
    const sonucUyar = sonucFiltresi === 'tumu' || kayit.sonuc === sonucFiltresi;
    const adUyar = aranan === '' || kucult(kayit.oyuncu).includes(aranan);
    return sonucUyar && adUyar;
  });
}

/** Kazanma oranı animasyonunun seviyesi için gereken en az el sayısı. */
export const COSKU_ICIN_EN_AZ_EL = 5;

/**
 * Kazanma oranına göre animasyon seviyesi: soguk (<40), ilik (40–54), sicak (55–69), ates (≥70).
 * 5 elden az oynanmışsa oran şans eseri yüksek olabileceği için her zaman "soguk".
 */
export function oranSeviyesi(kazanmaOrani, toplamEl) {
  if (toplamEl < COSKU_ICIN_EN_AZ_EL || kazanmaOrani < 40) return 'soguk';
  if (kazanmaOrani < 55) return 'ilik';
  if (kazanmaOrani < 70) return 'sicak';
  return 'ates';
}
