// kart-cizim.js — Bir kart nesnesinden ekrandaki kart elemanını oluşturur.
// "Klasik" kart yüzünde API'nin görseli kullanılır. Görsel yüklenene kadar (yavaş internet) ve
// hiç yüklenemezse kart CSS ile çizilir (değer + ♠♥♦♣): kart hiçbir an boş görünmez.
// Bütün metinler textContent ile yazılır.

const RENK_ADLARI = { SPADES: 'Maça', HEARTS: 'Kupa', DIAMONDS: 'Karo', CLUBS: 'Sinek' };
const RENK_SEMBOLLERI = { SPADES: '♠', HEARTS: '♥', DIAMONDS: '♦', CLUBS: '♣' };
const RESIM_ADLARI = { ACE: 'Ası', KING: 'Papazı', QUEEN: 'Kızı', JACK: 'Valesi' };
const RESIM_ETIKETLERI = { ACE: 'A', KING: 'K', QUEEN: 'Q', JACK: 'J' };

/** Kartın Türkçe adı: "Maça Ası", "Kupa 10", "Karo Papazı". */
export function kartAdi(kart) {
  return `${RENK_ADLARI[kart.renk]} ${RESIM_ADLARI[kart.deger] ?? kart.deger}`;
}

export function kartSembolu(renk) {
  return RENK_SEMBOLLERI[renk];
}

export function kartEtiketi(deger) {
  return RESIM_ETIKETLERI[deger] ?? deger;
}

function kirmiziMi(kart) {
  return kart.renk === 'HEARTS' || kart.renk === 'DIAMONDS';
}

function yaziElemani(sinif, metin) {
  const eleman = document.createElement('span');
  eleman.className = sinif;
  eleman.textContent = metin;
  return eleman;
}

// CSS ile çizilen ön yüz: köşelerde değer + sembol, ortada büyük sembol
function cssYuzunuDoldur(onYuz, kart) {
  const etiket = kartEtiketi(kart.deger);
  const sembol = kartSembolu(kart.renk);
  const ustKose = yaziElemani('kose kose-ust', '');
  ustKose.append(yaziElemani('kose-deger', etiket), yaziElemani('kose-sembol', sembol));
  const altKose = yaziElemani('kose kose-alt', '');
  altKose.append(yaziElemani('kose-deger', etiket), yaziElemani('kose-sembol', sembol));
  onYuz.replaceChildren(ustKose, yaziElemani('orta', sembol), altKose);
  onYuz.classList.remove('gorsel-yuz');
  onYuz.classList.add('css-yuz');
}

// Kart görselleri önceden istenir: kart çekildiği anda indirme başlar, masaya gelince çoğu zaman hazırdır
const onYuklenenler = new Map();

/** Kartın görselini (varsa) arka planda indirmeye başlar. */
export function gorseliOnYukle(kart) {
  if (!kart?.gorsel || onYuklenenler.has(kart.gorsel) || typeof Image === 'undefined') return;
  const gorsel = new Image();
  gorsel.src = kart.gorsel;
  onYuklenenler.set(kart.gorsel, gorsel);
}

// Ön yüzü kart yüzü tercihine göre doldurur. Klasik yüzde görsel hazır değilse kart önce CSS ile
// çizilir, görsel yüklenince yerine geçer; yüklenemezse CSS çizimi kalır.
function onYuzuDoldur(onYuz, kart, kartYuzu) {
  if (kartYuzu !== 'yuz-klasik' || !kart.gorsel) {
    cssYuzunuDoldur(onYuz, kart);
    return;
  }
  const gorsel = document.createElement('img');
  gorsel.alt = kartAdi(kart);
  gorsel.draggable = false;
  const gorseliKoy = () => {
    onYuz.replaceChildren(gorsel);
    onYuz.classList.remove('css-yuz');
    onYuz.classList.add('gorsel-yuz');
  };
  gorsel.src = kart.gorsel;
  if (gorsel.complete && gorsel.naturalWidth) {
    gorseliKoy();
  } else {
    cssYuzunuDoldur(onYuz, kart);
    gorsel.addEventListener('load', gorseliKoy, { once: true });
  }
}

/**
 * Kart elemanı: div.kart > div.kart-ic > (div.yuz.on + div.yuz.arka).
 * Dış katman dağıtma animasyonunu, iç katman çevrilmeyi taşır.
 * Kapalı kartın ön yüzü kartiAc çağrılana kadar boş kalır.
 */
export function kartElemaniOlustur(kart, { kapaliMi = false, kartYuzu = 'yuz-klasik' } = {}) {
  const kartEl = document.createElement('div');
  kartEl.className = 'kart';
  kartEl.setAttribute('role', 'img');
  kartEl.dataset.kartYuzu = kartYuzu;

  const ic = document.createElement('div');
  ic.className = 'kart-ic';
  const onYuz = document.createElement('div');
  onYuz.className = 'yuz on';
  const arkaYuz = document.createElement('div');
  arkaYuz.className = 'yuz arka';
  ic.append(onYuz, arkaYuz);
  kartEl.append(ic);

  if (kapaliMi) {
    kartEl.classList.add('kapali');
    kartEl.setAttribute('aria-label', 'Kapalı kart');
  } else {
    kartiAc(kartEl, kart);
  }
  return kartEl;
}

/** Kapalı kartın ön yüzünü doldurur ve çevirir. */
export function kartiAc(kartEl, kart) {
  const onYuz = kartEl.querySelector('.on');
  onYuzuDoldur(onYuz, kart, kartEl.dataset.kartYuzu);
  kartEl.classList.toggle('kirmizi', kirmiziMi(kart));
  kartEl.classList.remove('kapali');
  kartEl.setAttribute('aria-label', kartAdi(kart));
}
