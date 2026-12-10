// kozmetik.js — Mağazadan kuşanılan kozmetikleri <body> sınıfları olarak uygular.
// Görünümün kendisi css/style.css'te bu sınıflara bağlıdır (ör. body.cuha-galaksi).
import { kusanilanAl } from './depo.js';

const SINIF_ONEKLERI = ['kart-yuzu-', 'kart-arkasi-', 'cuha-', 'efekt-', 'salon-', 'dagitim-'];

// Ürün kimliğini body sınıfına çevirir: "yuz-neon" -> "kart-yuzu-neon", "arka-ejderha" -> "kart-arkasi-ejderha"
function sinifAdi(kategori, urunId) {
  if (kategori === 'kartYuzu') return 'kart-yuzu-' + urunId.replace(/^yuz-/, '');
  if (kategori === 'kartArkasi') return 'kart-arkasi-' + urunId.replace(/^arka-/, '');
  return urunId; // cuha-*, efekt-*, salon-*, dagitim-* zaten sınıf adıdır
}

export function kozmetikleriUygula() {
  const govde = document.body;
  const eskiSiniflar = [...govde.classList].filter((sinif) =>
    SINIF_ONEKLERI.some((onek) => sinif.startsWith(onek)),
  );
  govde.classList.remove(...eskiSiniflar);
  const kusanilan = kusanilanAl();
  for (const [kategori, urunId] of Object.entries(kusanilan)) {
    govde.classList.add(sinifAdi(kategori, urunId));
  }
}

export function kusanilanKartYuzu() {
  return kusanilanAl().kartYuzu;
}

export function kusanilanEfekt() {
  return kusanilanAl().efekt;
}
