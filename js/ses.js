// ses.js — 8-bit ses efektleri. Ses dosyası ya da kütüphane yoktur: bütün sesler tarayıcının
// Web Audio API'siyle anında üretilir (kare/üçgen dalga tonları ve kısa bir hışırtı).
// Tarayıcılar kullanıcı bir şeye tıklamadan ses çalmaya izin vermediği için ses motoru
// ilk tıklama ya da tuş basışında başlatılır (sesKilidiniAc). Ses seviyesi 5 kademelidir
// (0 = kapalı, başlangıç 2) ve localStorage'da tutulur; efektler ve müzik birlikte etkilenir.
import { oku, yaz } from './depo.js';

export const SES_KADEMESI = 5;
const VARSAYILAN_SEVIYE = 2;
const KADEME_KAZANCLARI = [0, 0.05, 0.1, 0.16, 0.23, 0.3]; // kulak logaritmik duyar: aralıklar büyüyerek artar
let baglam = null; // AudioContext
let anaKazanc = null;

const sinirla = (seviye) => (Number.isFinite(seviye) ? Math.min(SES_KADEMESI, Math.max(0, Math.round(seviye))) : VARSAYILAN_SEVIYE);

/** Kademenin ses kazancı (0–1). */
export function seviyeKazanci(seviye) {
  return KADEME_KAZANCLARI[sinirla(seviye)];
}

/** Geçerli ses kademesi (0–5). Eski "ses kapalı" tercihi olan oyuncu 0'dan başlar. */
export function sesSeviyesi() {
  const kayitli = oku('bj_sesSeviyesi', null);
  if (typeof kayitli === 'number') return sinirla(kayitli);
  return oku('bj_ses', true) === false ? 0 : VARSAYILAN_SEVIYE;
}

export function sesSeviyesiniAyarla(seviye) {
  const yeni = sinirla(seviye);
  yaz('bj_sesSeviyesi', yeni);
  if (yeni > 0) yaz('bj_sonSesSeviyesi', yeni);
  if (anaKazanc) anaKazanc.gain.value = seviyeKazanci(yeni);
}

export function sesAcikMi() {
  return sesSeviyesi() > 0;
}

/** Açınca kapatılmadan önceki kademeye döner. */
export function sesiAyarla(acik) {
  sesSeviyesiniAyarla(acik ? oku('bj_sonSesSeviyesi', VARSAYILAN_SEVIYE) : 0);
}

function motoruHazirla() {
  if (baglam) return baglam;
  const Motor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Motor) return null; // Node testleri ya da eski tarayıcı
  baglam = new Motor();
  anaKazanc = baglam.createGain();
  anaKazanc.gain.value = seviyeKazanci(sesSeviyesi());
  anaKazanc.connect(baglam.destination);
  return baglam;
}

/** Müzik modülü aynı ses motorunu kullanır; motor yoksa (Node, eski tarayıcı) null döner. */
export function sesMotoru() {
  return motoruHazirla();
}

/** İlk kullanıcı etkileşiminde çağrılır: ses motorunu oluşturur ya da uyandırır. */
export function sesKilidiniAc() {
  const motor = motoruHazirla();
  if (motor && motor.state === 'suspended') motor.resume();
}

// Tek bir ton: frekans (Hz), süre (sn), dalga tipi; bitisFrekansi verilirse ton kayar.
function ton(frekans, sure, { tip = 'square', baslangic = 0, bitisFrekansi = null, seviye = 1 } = {}) {
  const zaman = baglam.currentTime + baslangic;
  const osilator = baglam.createOscillator();
  const kazanc = baglam.createGain();
  osilator.type = tip;
  osilator.frequency.setValueAtTime(frekans, zaman);
  if (bitisFrekansi) osilator.frequency.exponentialRampToValueAtTime(bitisFrekansi, zaman + sure);
  // Kısa atak ve sönüm: tıkırtısız, "bip" gibi bir zarf
  kazanc.gain.setValueAtTime(0.0001, zaman);
  kazanc.gain.exponentialRampToValueAtTime(seviye, zaman + 0.008);
  kazanc.gain.exponentialRampToValueAtTime(0.0001, zaman + sure);
  osilator.connect(kazanc).connect(anaKazanc);
  osilator.start(zaman);
  osilator.stop(zaman + sure + 0.02);
}

// Kısa beyaz gürültü (kartın keçe üstünde kayma sesi)
function hisirti(sure, { baslangic = 0, seviye = 0.6 } = {}) {
  const zaman = baglam.currentTime + baslangic;
  const ornek = Math.floor(baglam.sampleRate * sure);
  const tampon = baglam.createBuffer(1, ornek, baglam.sampleRate);
  const veri = tampon.getChannelData(0);
  for (let i = 0; i < ornek; i++) veri[i] = (Math.random() * 2 - 1) * (1 - i / ornek);
  const kaynak = baglam.createBufferSource();
  kaynak.buffer = tampon;
  const suzgec = baglam.createBiquadFilter();
  suzgec.type = 'highpass';
  suzgec.frequency.value = 1800;
  const kazanc = baglam.createGain();
  kazanc.gain.value = seviye;
  kaynak.connect(suzgec).connect(kazanc).connect(anaKazanc);
  kaynak.start(zaman);
}

// Notalar arka arkaya: [frekans, süre] listesi
function melodi(notalar, { tip = 'square', aralik = null } = {}) {
  let baslangic = 0;
  for (const [frekans, sure] of notalar) {
    if (frekans > 0) ton(frekans, sure, { tip, baslangic });
    baslangic += aralik ?? sure;
  }
}

const N = {
  C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494,
  C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, B5: 988, C6: 1047, E6: 1319, G6: 1568,
};

const SESLER = {
  kart: () => {
    hisirti(0.06, { seviye: 0.5 });
    ton(1800, 0.02, { tip: 'square', baslangic: 0.04, seviye: 0.25 });
  },
  cevir: () => {
    ton(600, 0.04, { tip: 'triangle' });
    ton(900, 0.05, { tip: 'triangle', baslangic: 0.045 });
  },
  jeton: () => {
    ton(1200, 0.05, { seviye: 0.5 });
    ton(1800, 0.08, { baslangic: 0.05, seviye: 0.5 });
  },
  kazan: () => melodi([[N.C5, 0.08], [N.E5, 0.08], [N.G5, 0.08], [N.C6, 0.18]]),
  blackjack: () => {
    melodi([[N.G4, 0.08], [N.C5, 0.08], [N.E5, 0.08], [N.G5, 0.14], [0, 0.06], [N.E5, 0.08], [N.G5, 0.08], [N.C6, 0.3]]);
    melodi([[N.C4, 0.3], [N.G4, 0.3], [N.C5, 0.3]], { tip: 'triangle', aralik: 0.3 });
  },
  kaybet: () => melodi([[N.G4, 0.14], [N.E4, 0.14], [N.C4, 0.14], [196, 0.3]], { tip: 'sawtooth' }),
  berabere: () => melodi([[N.A4, 0.1], [0, 0.05], [N.A4, 0.14]], { tip: 'triangle' }),
  satinAl: () => {
    ton(1200, 0.05);
    ton(1800, 0.06, { baslangic: 0.05 });
    ton(300, 0.3, { tip: 'triangle', baslangic: 0.12, bitisFrekansi: 1400 });
  },
  kusan: () => {
    ton(N.E5, 0.06, { tip: 'triangle' });
    ton(N.A5, 0.1, { tip: 'triangle', baslangic: 0.06 });
  },
  hata: () => ton(150, 0.15, { tip: 'square', seviye: 0.6 }),
  jetonAt: () => {
    ton(1200, 0.05);
    ton(1800, 0.06, { baslangic: 0.05 });
    ton(800, 0.35, { tip: 'triangle', baslangic: 0.15, bitisFrekansi: 120 });
  },
  basla: () => melodi([[N.C5, 0.06], [N.E5, 0.06], [N.G5, 0.06], [N.C6, 0.06], [N.E6, 0.2]]),

  // --- Blackjack ---
  // Batma: 21'i geçen el düşer gibi kayan bir ton ve boğuk bir çarpma
  bat: () => {
    ton(700, 0.35, { tip: 'sawtooth', bitisFrekansi: 90, seviye: 0.7 });
    hisirti(0.12, { baslangic: 0.3, seviye: 0.5 });
    ton(70, 0.18, { tip: 'square', baslangic: 0.3, seviye: 0.8 });
  },
  // İkiye katla: üst üste konan iki jeton
  ikiyeKatla: () => {
    ton(1200, 0.05, { seviye: 0.5 });
    ton(1800, 0.06, { baslangic: 0.05, seviye: 0.5 });
    ton(1350, 0.05, { baslangic: 0.14, seviye: 0.5 });
    ton(2000, 0.08, { baslangic: 0.19, seviye: 0.5 });
  },

  // --- HiJack ---
  katGecildi: () => {
    melodi([[N.E5, 0.07], [N.G5, 0.07], [N.B5, 0.07], [N.E6, 0.25]]);
    melodi([[N.E4, 0.21], [N.B4, 0.25]], { tip: 'triangle', aralik: 0.21 });
  },
  // Patron katı: iki tonlu, dalgalanan uyarı sireni
  patron: () => {
    for (let i = 0; i < 3; i++) {
      ton(440, 0.16, { tip: 'sawtooth', baslangic: i * 0.32, bitisFrekansi: 880, seviye: 0.6 });
      ton(880, 0.16, { tip: 'sawtooth', baslangic: i * 0.32 + 0.16, bitisFrekansi: 440, seviye: 0.6 });
    }
  },
  // Hack alındı: yükselen güçlenme arpeji
  hackAl: () => {
    melodi([[N.C5, 0.04], [N.E5, 0.04], [N.G5, 0.04], [N.C6, 0.04], [N.E6, 0.04], [N.G6, 0.12]], { tip: 'square' });
    ton(200, 0.3, { tip: 'triangle', bitisFrekansi: 1600, seviye: 0.5 });
  },
  kosuBitti: () => {
    melodi([[N.B4, 0.16], [N.G4, 0.16], [N.E4, 0.16], [N.D4, 0.16], [N.E4, 0.45]], { tip: 'square' });
    melodi([[N.E4 / 2, 0.64], [N.E4 / 4, 0.45]], { tip: 'triangle', aralik: 0.64 });
  },
  kosuTamam: () => {
    melodi([[N.E5, 0.1], [N.E5, 0.1], [N.E5, 0.1], [N.C5, 0.1], [N.E5, 0.1], [N.G5, 0.2], [0, 0.05],
      [N.A5, 0.1], [N.B5, 0.1], [N.C6, 0.1], [N.E6, 0.4]]);
    melodi([[N.C4, 0.4], [N.G4, 0.4], [N.A4, 0.3], [N.C5, 0.5]], { tip: 'triangle', aralik: 0.4 });
  },

  // --- Arayüz ---
  menuSec: () => ton(1500, 0.03, { tip: 'square', seviye: 0.35 }),
  geriSayim: () => ton(N.A5, 0.08, { tip: 'square', seviye: 0.4 }),
  gameOver: () => melodi([[N.C5, 0.18], [N.G4, 0.18], [N.E4, 0.18], [N.A4, 0.14], [N.B4, 0.14], [N.A4, 0.14], [262 * 0.8909, 0.14], [N.C4 * 0.9439, 0.5]], { tip: 'square' }),
};

export const SES_ADLARI = Object.keys(SESLER);

/** Adı verilen sesi çalar. Ses kapalıysa, motor yoksa ya da ad bilinmiyorsa hiçbir şey yapmaz. */
export function sesCal(ad) {
  if (!sesAcikMi() || !SESLER[ad]) return;
  const motor = motoruHazirla();
  if (!motor || motor.state !== 'running') return;
  try {
    SESLER[ad]();
  } catch {
    /* ses çalınamazsa oyun etkilenmesin */
  }
}
