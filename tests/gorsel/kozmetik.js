// Geliştirme önizlemesi: bütün kart yüzlerini, arkalarını ve çuhaları yan yana gösterir.
import { kartElemaniOlustur } from '../../js/kart-cizim.js';

const katalog = await (await fetch('../../data/magaza.json')).json();
const kartlar = [
  { kod: 'AS', deger: 'ACE', renk: 'SPADES', gorsel: null },
  { kod: 'KH', deger: 'KING', renk: 'HEARTS', gorsel: null },
];
function kutu(sinif, baslik, icerik) {
  const k = document.createElement('div');
  k.className = `urun-onizleme ${sinif}`;
  k.append(...icerik);
  const ad = document.createElement('p');
  ad.textContent = baslik;
  const sar = document.createElement('div');
  sar.append(k, ad);
  return sar;
}
for (const u of katalog) {
  if (u.kategori === 'kartYuzu' && u.id !== 'yuz-klasik') {
    const sinif = 'onizleme-kartlar kart-yuzu-' + u.id.replace('yuz-', '');
    document.getElementById('yuzler').append(kutu(sinif, u.ad, kartlar.map((k) => kartElemaniOlustur(k, { kartYuzu: u.id }))));
  } else if (u.kategori === 'kartArkasi') {
    const kart = kartElemaniOlustur(kartlar[0], { kapaliMi: true });
    document.getElementById('arkalar').append(kutu('onizleme-kartlar kart-arkasi-' + u.id.replace('arka-', ''), u.ad, [kart]));
  } else if (u.kategori === 'cuha') {
    const el = document.createElement('div');
    el.className = 'el-kartlari';
    el.append(...kartlar.map((k) => kartElemaniOlustur(k, { kartYuzu: 'yuz-piksel' })));
    document.getElementById('cuhalar').append(kutu('mini-masa ' + u.id, u.ad, [el]));
  } else if (u.kategori === 'salon') {
    document.getElementById('salonlar').append(kutu('mini-salon ' + u.id, u.ad, []));
  }
}
