// muzik.js — oyun modlarının özgün 8-bit müzikleri. Ses dosyası yoktur: notalar Web Audio API ile
// anında çalınır. Küçük bir adım sıralayıcı (step sequencer) parçayı 16'lık notalar hâlinde döngüde çalar.
// Parçalar bu proje için bestelendi: Blackjack "Neon Salon" ve HiJack "Kara Market".
//
// Parça biçimi: her kanal 16'lık adımlardan oluşur. 'A4' gibi bir nota o adımda çalar,
// '-' önceki notayı uzatır, '.' sessizliktir. Davul satırında k = kick, s = trampet, h = zil.
// Müzik, üst bardaki ana ses (♪) açıkken ve müzik tercihi açıkken çalar; ilk tıklamadan önce
// tarayıcı ses motorunu başlatmaya izin vermediği için o ana kadar sessiz bekler.
import { oku, yaz } from './depo.js';
import { sesAcikMi, sesMotoru, sesSeviyesi, seviyeKazanci } from './ses.js';

const MUZIK_ORANI = 0.36; // müzik, seçili ses kademesinde efektlerin altında kalsın
const ONDEN_ZAMANLA = 0.12; // saniye: notalar bu kadar önceden zamanlanır (ritim kaymasın)
const DONGU_ARALIGI = 25; // ms

/** Boşlukla ayrılmış adım metnini diziye çevirir. */
const adimlaraAyir = (metin) => metin.trim().split(/\s+/);

/** 'A4', 'F#2' gibi nota adının frekansı (Hz); '.' ve '-' için null. */
export function notaFrekansi(nota) {
  const eslesme = /^([A-G])(#?)(\d)$/.exec(nota);
  if (!eslesme) return null;
  const yarimSes = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[eslesme[1]] + (eslesme[2] ? 1 : 0);
  const midi = (Number(eslesme[3]) + 1) * 12 + yarimSes;
  return 440 * 2 ** ((midi - 69) / 12);
}

// --- Blackjack: "Neon Salon" — rahat bir salon havası, La minör (Am–F–C–G), 8 ölçü ---
const NEON_SALON_BAS = adimlaraAyir(`
  A2 . A3 . E3 . A3 . A2 . A3 . E3 . A3 .
  F2 . F3 . C3 . F3 . F2 . F3 . C3 . F3 .
  C3 . C4 . G3 . C4 . C3 . C4 . G3 . C4 .
  G2 . G3 . D3 . G3 . G2 . G3 . D3 . B2 .`);
const NEON_SALON_MELODI = adimlaraAyir(`
  E5 - - . C5 . D5 . E5 - . G5 - - E5 .
  F5 - - . E5 . C5 . A4 - - - . . C5 .
  G5 - . E5 . G5 . A5 - - G5 . E5 - D5 .
  D5 - - . B4 . D5 . G5 - - - - . . .
  A5 - . G5 . E5 . C5 - . D5 . E5 - - .
  F5 . E5 . F5 . A5 - - . G5 . F5 - E5 .
  E5 - - . G5 - . C6 - - - . B5 . G5 .
  B5 - A5 . G5 . D5 . B4 - - - . . . .`);

// --- HiJack: "Kara Market" — gergin ve sürükleyici, Mi minör (Em–C–D–B), 8 ölçü ---
const KARA_MARKET_BAS = adimlaraAyir(`
  E2 . E2 E3 E2 . E2 E3 E2 . E2 E3 B2 . D3 E3
  C2 . C2 C3 C2 . C2 C3 C2 . C2 C3 G2 . B2 C3
  D2 . D2 D3 D2 . D2 D3 D2 . D2 D3 A2 . C3 D3
  B1 . B1 B2 B1 . B1 B2 B1 . B1 B2 F#2 . A2 B2`);
const KARA_MARKET_ARPEJ = adimlaraAyir(`
  E4 G4 B4 E5 B4 G4 E4 G4 B4 E5 G5 E5 B4 G4 E4 G4
  C4 E4 G4 C5 G4 E4 C4 E4 G4 C5 E5 C5 G4 E4 C4 E4
  D4 F#4 A4 D5 A4 F#4 D4 F#4 A4 D5 F#5 D5 A4 F#4 D4 F#4
  B3 D#4 F#4 B4 F#4 D#4 B3 D#4 F#4 B4 D#5 B4 F#4 D#4 B3 D#4`);
const KARA_MARKET_MELODI = adimlaraAyir(`
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . . . . .
  . . . . . . . . . . . . . . . .
  B4 - - . E5 - . G5 . F#5 . E5 - - D5 .
  E5 - - . C5 - . E5 . G5 - - . . . .
  F#5 - . A5 - . D6 - - - C6 . A5 . F#5 .
  D#5 - - - F#5 - - - B5 - - - - . . .`);
const KARA_MARKET_DAVUL = adimlaraAyir('k . h . s . h . k k h . s . h h '.repeat(8));

const iki = (dizi) => [...dizi, ...dizi]; // 4 ölçülük kalıbı 8 ölçüye tamamlar

export const PARCALAR = {
  blackjack: {
    ad: 'Neon Salon',
    bpm: 104,
    kanallar: [
      { dalga: 'triangle', seviye: 1, adimlar: iki(NEON_SALON_BAS) },
      { dalga: 'square', seviye: 0.35, adimlar: NEON_SALON_MELODI },
    ],
    davul: adimlaraAyir('k . h . s . h . k . h . s . h h '.repeat(8)),
  },
  hijack: {
    ad: 'Kara Market',
    bpm: 138,
    kanallar: [
      { dalga: 'sawtooth', seviye: 0.45, adimlar: iki(KARA_MARKET_BAS) },
      { dalga: 'square', seviye: 0.18, adimlar: iki(KARA_MARKET_ARPEJ) },
      { dalga: 'square', seviye: 0.4, adimlar: KARA_MARKET_MELODI },
    ],
    davul: KARA_MARKET_DAVUL,
  },
};

// --- Tercih ---

export function muzikAcikMi() {
  return oku('bj_muzik', true) !== false;
}

export function muzigiAyarla(acik) {
  yaz('bj_muzik', Boolean(acik));
}

// --- Çalma ---

let caliyor = null; // { parca, adim, sonrakiZaman, zamanlayici, kazanc }

// Bir notayı (sürüsüyle) zamanlar: kısa atak, adım sonuna doğru sönüm
function notaCal(baglam, hedef, frekans, zaman, sure, dalga, seviye) {
  const osilator = baglam.createOscillator();
  const kazanc = baglam.createGain();
  osilator.type = dalga;
  osilator.frequency.setValueAtTime(frekans, zaman);
  kazanc.gain.setValueAtTime(0.0001, zaman);
  kazanc.gain.exponentialRampToValueAtTime(seviye, zaman + 0.01);
  kazanc.gain.exponentialRampToValueAtTime(0.0001, zaman + sure * 0.95);
  osilator.connect(kazanc).connect(hedef);
  osilator.start(zaman);
  osilator.stop(zaman + sure);
}

function davulCal(baglam, hedef, vurus, zaman) {
  if (vurus === 'k') {
    // Kick: hızla düşen alçak bir ton
    const osilator = baglam.createOscillator();
    const kazanc = baglam.createGain();
    osilator.frequency.setValueAtTime(150, zaman);
    osilator.frequency.exponentialRampToValueAtTime(40, zaman + 0.12);
    kazanc.gain.setValueAtTime(1, zaman);
    kazanc.gain.exponentialRampToValueAtTime(0.0001, zaman + 0.15);
    osilator.connect(kazanc).connect(hedef);
    osilator.start(zaman);
    osilator.stop(zaman + 0.16);
    return;
  }
  // Trampet ve zil: süzülmüş kısa gürültü
  const sure = vurus === 's' ? 0.12 : 0.04;
  const ornek = Math.floor(baglam.sampleRate * sure);
  const tampon = baglam.createBuffer(1, ornek, baglam.sampleRate);
  const veri = tampon.getChannelData(0);
  for (let i = 0; i < ornek; i++) veri[i] = (Math.random() * 2 - 1) * (1 - i / ornek);
  const kaynak = baglam.createBufferSource();
  kaynak.buffer = tampon;
  const suzgec = baglam.createBiquadFilter();
  suzgec.type = vurus === 's' ? 'bandpass' : 'highpass';
  suzgec.frequency.value = vurus === 's' ? 1800 : 7000;
  const kazanc = baglam.createGain();
  kazanc.gain.value = vurus === 's' ? 0.6 : 0.3;
  kaynak.connect(suzgec).connect(kazanc).connect(hedef);
  kaynak.start(zaman);
}

// Bir adımı zamanlar: her kanalda o adımda başlayan notayı, '-' ile uzatılan süresiyle çalar
function adimiZamanla(baglam, durum, zaman, adimSuresi) {
  const { parca, adim } = durum;
  for (const kanal of parca.kanallar) {
    const nota = kanal.adimlar[adim];
    const frekans = notaFrekansi(nota);
    if (!frekans) continue;
    let uzunluk = 1;
    while (kanal.adimlar[(adim + uzunluk) % kanal.adimlar.length] === '-' && uzunluk < kanal.adimlar.length) uzunluk++;
    notaCal(baglam, durum.kazanc, frekans, zaman, uzunluk * adimSuresi, kanal.dalga, kanal.seviye);
  }
  const vurus = parca.davul[adim];
  if (vurus !== '.') davulCal(baglam, durum.kazanc, vurus, zaman);
}

/**
 * Şu an nota zamanlanabilir mi? Ses motoru başlamadıysa (ilk tıklama yok), ses ya da müzik kapalıysa
 * ve sayfa görünmüyorsa (başka sekme, telefonda başka uygulama) müzik bekler; dönünce kaldığı yerden sürer.
 */
export function calinabilirMi(motorDurumu) {
  return motorDurumu === 'running' && !globalThis.document?.hidden && sesAcikMi() && muzikAcikMi();
}

function donguAdimi() {
  const durum = caliyor;
  const baglam = sesMotoru();
  if (!durum || !baglam) return;
  if (!calinabilirMi(baglam.state)) {
    durum.sonrakiZaman = 0;
    return;
  }
  if (!durum.kazanc) {
    durum.kazanc = baglam.createGain();
    durum.kazanc.connect(baglam.destination);
  }
  // Ses kademesi değişince çalan müzik de hemen kısılır ya da açılır
  durum.kazanc.gain.value = seviyeKazanci(sesSeviyesi()) * MUZIK_ORANI;
  const adimSuresi = 60 / durum.parca.bpm / 4; // 16'lık nota
  if (durum.sonrakiZaman < baglam.currentTime) durum.sonrakiZaman = baglam.currentTime + 0.05;
  while (durum.sonrakiZaman < baglam.currentTime + ONDEN_ZAMANLA) {
    adimiZamanla(baglam, durum, durum.sonrakiZaman, adimSuresi);
    durum.adim = (durum.adim + 1) % durum.parca.davul.length;
    durum.sonrakiZaman += adimSuresi;
  }
}

/** Parçayı döngüde çalmaya başlar (ilk tıklamaya kadar sessiz bekler). Ses motoru yoksa hiçbir şey yapmaz. */
export function muzikCal(parcaAdi) {
  const parca = PARCALAR[parcaAdi];
  if (!parca || !(globalThis.AudioContext || globalThis.webkitAudioContext)) return;
  muzikDurdur();
  caliyor = { parca, adim: 0, sonrakiZaman: 0, zamanlayici: setInterval(donguAdimi, DONGU_ARALIGI), kazanc: null };
}

export function muzikDurdur() {
  if (!caliyor) return;
  clearInterval(caliyor.zamanlayici);
  caliyor.kazanc?.disconnect();
  caliyor = null;
}

/** Oyun sayfasındaki "♫ Müzik" düğmesi: tercihi değiştirir; kapatınca o an çalan notalar da susar. */
export function muzikDugmesiniKur(dugme, parcaAdi) {
  if (!dugme) return;
  function guncelle() {
    const acik = muzikAcikMi();
    dugme.setAttribute('aria-pressed', String(acik));
    dugme.textContent = acik ? '♫ Müzik: açık' : '♫ Müzik: kapalı';
  }
  dugme.addEventListener('click', () => {
    muzigiAyarla(!muzikAcikMi());
    if (muzikAcikMi()) muzikCal(parcaAdi);
    else muzikDurdur();
    guncelle();
  });
  guncelle();
}
