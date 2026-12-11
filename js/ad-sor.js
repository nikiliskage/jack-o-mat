// ad-sor.js — Oyuncu adı penceresi.
// 1) adYoksaSor(): ad yoksa oyun sayfalarında (Blackjack, HiJack) bir kez sorar. Ad normalde açılış
//    ekranında girilir; açılış Esc ile geçildiyse burada sorulur. "Şimdilik geç" denirse oyuncu
//    "Oyuncu" adıyla oynar ve pencere bir sonraki açılışta yeniden sorar.
// 2) adPenceresiniAc(): üst bardaki ad rozetine tıklanınca adı değiştirmek için açılır.
// Ad her kaydedildiğinde document üzerinde "oyuncuAdiDegisti" olayı yayınlanır (rozet ve masa güncellenir).
import { oyuncuAdiAl, oyuncuAdiYaz } from './depo.js';
import { oyuncuAdiHatasi, OYUNCU_ADI_SINIRI } from './dogrulama.js';

export const AD_OLAYI = 'oyuncuAdiDegisti';

function olustur(etiket, sinif, metin) {
  const eleman = document.createElement(etiket);
  if (sinif) eleman.className = sinif;
  if (metin !== undefined) eleman.textContent = metin;
  return eleman;
}

/** Adı kaydeder ve sayfadaki her yere duyurur. */
export function adiKaydet(ad) {
  oyuncuAdiYaz(ad);
  const kayitli = oyuncuAdiAl();
  document.dispatchEvent(new CustomEvent(AD_OLAYI, { detail: { ad: kayitli } }));
  return kayitli;
}

/** Ad penceresini açar; kaydedilen adı ya da (vazgeçilirse) boş metni döndüren bir Promise. */
export function adPenceresiniAc() {
  if (typeof HTMLDialogElement === 'undefined' || document.querySelector('.ad-penceresi')) {
    return Promise.resolve('');
  }
  const mevcut = oyuncuAdiAl();
  const degistirMi = Boolean(mevcut);

  const pencere = olustur('dialog', 'ad-penceresi');
  pencere.setAttribute('aria-labelledby', 'adPenceresiBaslik');
  const baslik = olustur('h2', '', degistirMi ? 'Adını değiştir' : 'Adın ne?');
  baslik.id = 'adPenceresiBaslik';
  const aciklama = olustur('p', 'alan-ipucu', degistirMi
    ? 'Yeni ad bundan sonraki ellerde ve koşularda görünür; eski kayıtlar eski adla kalır.'
    : 'Skor tablosunda bu adla görünürsün. Bir kez sorulur.');

  const form = olustur('form', 'ad-formu');
  form.noValidate = true;
  const alan = olustur('div', 'alan');
  const etiket = olustur('label', '', 'Oyuncu adı');
  etiket.htmlFor = 'adPenceresiGiris';
  const satir = olustur('div', 'ad-satiri');
  const giris = document.createElement('input');
  giris.id = 'adPenceresiGiris';
  giris.type = 'text';
  giris.required = true;
  giris.maxLength = OYUNCU_ADI_SINIRI;
  giris.autocomplete = 'nickname';
  giris.value = mevcut;
  giris.setAttribute('aria-describedby', 'adPenceresiHata');
  const kaydet = olustur('button', 'dugme dugme-birincil', 'Kaydet');
  kaydet.type = 'submit';
  satir.append(giris, kaydet);
  const hata = olustur('p', 'alan-hatasi');
  hata.id = 'adPenceresiHata';
  alan.append(etiket, satir, hata);
  form.append(alan);

  const vazgec = olustur('button', 'dugme dugme-kucuk ad-penceresi-gec', degistirMi ? 'Vazgeç' : 'Şimdilik geç');
  vazgec.type = 'button';

  pencere.append(baslik, aciklama, form, vazgec);
  document.body.append(pencere);

  return new Promise((coz) => {
    let sonuc = '';

    form.addEventListener('submit', (olay) => {
      olay.preventDefault();
      const mesaj = oyuncuAdiHatasi(giris.value);
      if (mesaj) {
        hata.textContent = mesaj;
        giris.setAttribute('aria-invalid', 'true');
        giris.focus();
        return;
      }
      sonuc = adiKaydet(giris.value);
      pencere.close();
    });

    giris.addEventListener('input', () => {
      hata.textContent = '';
      giris.removeAttribute('aria-invalid');
    });

    vazgec.addEventListener('click', () => pencere.close());

    // Esc ya da vazgeç ile kapanınca da çözülür
    pencere.addEventListener('close', () => {
      pencere.remove();
      coz(sonuc);
    });

    pencere.showModal();
    giris.select();
  });
}

/** Ad varsa hemen onu, yoksa pencereyle sorup girilen adı (geçilirse boş metni) döndürür. */
export function adYoksaSor() {
  const kayitli = oyuncuAdiAl();
  if (kayitli) return Promise.resolve(kayitli);
  return adPenceresiniAc();
}
