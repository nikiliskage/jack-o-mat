// dogrulama.js — İletişim formunun ve oyuncu adının doğrulama kuralları. DOM kullanmaz; test edilebilir.
// Hata metinleri kullanıcıya gösterildiği gibidir.

const EPOSTA_BICIMI = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Form verisini doğrular; her hatalı alan için bir Türkçe mesaj döndürür. */
export function formuDogrula({ ad = '', eposta = '', mesaj = '' }) {
  const temizAd = ad.trim();
  const temizEposta = eposta.trim();
  const temizMesaj = mesaj.trim();
  const hatalar = {};

  if (!temizAd) hatalar.ad = 'Adını yaz.';
  else if (temizAd.length < 2) hatalar.ad = 'Ad en az 2 karakter olmalı.';

  if (!temizEposta) hatalar.eposta = 'E-posta adresini yaz.';
  else if (!EPOSTA_BICIMI.test(temizEposta)) hatalar.eposta = 'Geçerli bir e-posta adresi yaz (ör. ad@ornek.com).';

  if (!temizMesaj) hatalar.mesaj = 'Mesajını yaz.';
  else if (temizMesaj.length < 10) hatalar.mesaj = 'Mesaj en az 10 karakter olmalı.';

  return { gecerliMi: Object.keys(hatalar).length === 0, hatalar };
}

export const OYUNCU_ADI_SINIRI = 20;

/** Oyuncu adının hatasını döndürür; geçerliyse boş metin. */
export function oyuncuAdiHatasi(ad) {
  const temiz = String(ad ?? '').trim();
  if (!temiz) return 'Bir ad yaz.';
  if (temiz.length > OYUNCU_ADI_SINIRI) return `Ad en fazla ${OYUNCU_ADI_SINIRI} karakter olabilir.`;
  return '';
}
