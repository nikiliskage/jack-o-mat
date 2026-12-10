// Geliştirme önizlemesi: bütün dağıtım stillerini aynı anda oynatır (?tekrar=ms ile döngü).
import { kartElemaniOlustur } from '../../js/kart-cizim.js';

const katalog = await (await fetch('../../data/magaza.json')).json();
const kartlar = [
  { kod: 'AS', deger: 'ACE', renk: 'SPADES', gorsel: null },
  { kod: 'KH', deger: 'KING', renk: 'HEARTS', gorsel: null },
];
const alan = document.getElementById('stiller');
for (const urun of katalog.filter((u) => u.kategori === 'dagitim')) {
  const kutu = document.createElement('div');
  kutu.className = `urun-onizleme mini-masa cuha-yesil ${urun.id}`;
  const el = document.createElement('div');
  el.className = 'el-kartlari';
  el.append(...kartlar.map((kart, sira) => {
    const k = kartElemaniOlustur(kart, { kartYuzu: 'yuz-piksel' });
    k.classList.add('dagit');
    k.style.setProperty('--gecikme', `${sira * 150}ms`);
    return k;
  }));
  kutu.append(el);
  const ad = document.createElement('p');
  ad.textContent = urun.ad;
  const sar = document.createElement('div');
  sar.append(kutu, ad);
  alan.append(sar);
}

// ?an=300 ile bütün animasyonlar durdurulup o ana (ms) sarılır; ekran görüntüsü almak için
const an = new URLSearchParams(location.search).get('an');
if (an !== null) {
  for (const animasyon of document.getAnimations()) {
    animasyon.pause();
    animasyon.currentTime = Number(an);
  }
}
