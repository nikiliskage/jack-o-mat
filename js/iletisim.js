// iletisim.js — iletisim.html: form taslağını localStorage'da saklar, gönderimde
// preventDefault ile JavaScript doğrulaması yapar ve hataları ilgili alanın altına yazar.
import { formuDogrula } from './dogrulama.js';
import { taslakAl, taslakYaz, taslakSil } from './depo.js';

const form = document.getElementById('iletisimFormu');
const basariAlani = document.getElementById('formBasari');
const ALANLAR = ['ad', 'eposta', 'mesaj'];
const alan = (ad) => document.getElementById(ad);
const hataAlani = (ad) => document.getElementById(`${ad}Hata`);

function formVerisi() {
  return { ad: alan('ad').value, eposta: alan('eposta').value, mesaj: alan('mesaj').value };
}

function hatayiTemizle(ad) {
  hataAlani(ad).textContent = '';
  alan(ad).removeAttribute('aria-invalid');
}

// Sayfa açılınca yarım kalan taslak geri yüklenir
const taslak = taslakAl();
for (const ad of ALANLAR) alan(ad).value = taslak[ad] ?? '';

// Her yazışta taslak kaydedilir ve o alanın hatası kalkar
form.addEventListener('input', (olay) => {
  if (!ALANLAR.includes(olay.target.id)) return;
  taslakYaz(formVerisi());
  hatayiTemizle(olay.target.id);
  basariAlani.hidden = true;
});

form.addEventListener('submit', (olay) => {
  olay.preventDefault(); // tarayıcının kendi gönderimini durdur, doğrulamayı biz yaparız
  const { gecerliMi, hatalar } = formuDogrula(formVerisi());

  for (const ad of ALANLAR) {
    if (hatalar[ad]) {
      hataAlani(ad).textContent = hatalar[ad];
      alan(ad).setAttribute('aria-invalid', 'true');
    } else {
      hatayiTemizle(ad);
    }
  }

  if (!gecerliMi) {
    const ilkHatali = ALANLAR.find((ad) => hatalar[ad]);
    alan(ilkHatali).focus();
    return;
  }

  const ad = alan('ad').value.trim();
  basariAlani.textContent = `Teşekkürler ${ad}! Mesajın alındı.`;
  basariAlani.hidden = false;
  form.reset();
  taslakSil();
  basariAlani.setAttribute('tabindex', '-1');
  basariAlani.focus();
});
