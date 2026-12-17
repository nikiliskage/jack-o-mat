// HiJack denge benzetimi: oyunun gerçek koşu motoruyla (js/hijack-kosu.js) binlerce koşuyu bir botla
// oynatır; katların geçilme oranını, tam koşu oranını ve ortalama bilet ödülünü raporlar.
// Hedefler (HEDEFLER) ve ödüller (KAT_ODULLERI) bu çıktıya bakılarak ayarlandı.
//
// İki bot var:
//   basit: Blackjack temel stratejisiyle oynar, hack'lerden habersizdir (rastgele hack alır).
//   iyi:   Sızıntı'da krupiyenin kartına, Önsezi'de sıradaki karta bakar; Yumuşak 22'yi bilir;
//          hack'leri bir öncelik sırasıyla seçer. İyi oynayan bir oyuncuya yakındır.
//
// Kullanım: node araclar/hijack-benzetim.mjs [koşu sayısı, varsayılan 20000]
import { readFileSync } from 'node:fs';
import { kosuOlustur } from '../js/hijack-kosu.js';
import { oyuncuToplami, KAT_SAYISI, YUVA_SAYISI, HEDEFLER, KAT_ODULLERI, TAMAMLAMA_BONUSU } from '../js/hijack-kurallar.js';
import { elDegeri, karistir, kartDegeri } from '../js/kurallar.js';
import { _testIcinSifirla } from '../js/depo.js';

const KOSU = Number(process.argv[2]) || 20000;
const TEK_DESTE = JSON.parse(readFileSync(new URL('../data/deste.json', import.meta.url), 'utf8'));
const desteOlustur = () => karistir(Array.from({ length: 6 }, () => TEK_DESTE).flat());

// İyi botun hack önceliği (soldaki daha değerli)
const ONCELIK = ['ekstraEl', 'onsezi', 'seri', 'yumusak22', 'sizinti', 'ikinciSans', 'yorgunKrupiye',
  'cokenKrupiye', 'karaPara', 'asFabrikasi', 'resimGucu', 'kirmiziAlarm'];
const sira = (id) => ONCELIK.indexOf(id);

// Temel strateji: oyuncu toplamı ve krupiyenin açık kartına göre (iki eldeki yumuşaklık sade tutuldu)
function temelKarar(oyuncu, acik, kurallar) {
  const { toplam, yumusakMi } = elDegeri(oyuncu, { asDegeri: kurallar.asDegeri });
  const k = kartDegeri(acik.deger) === 11 ? 11 : kartDegeri(acik.deger);
  if (oyuncu.length === 2 && (toplam === 11 || (toplam === 10 && k < 10) || (toplam === 9 && k >= 3 && k <= 6))) return 'katla';
  if (yumusakMi) return toplam >= 19 || (toplam === 18 && k <= 8) ? 'dur' : 'cek';
  if (toplam >= 17) return 'dur';
  if (toplam >= 13 && k <= 6) return 'dur';
  if (toplam === 12 && k >= 4 && k <= 6) return 'dur';
  return 'cek';
}

function iyiKarar(kosu) {
  const kurallar = kosu.kurallar;
  const oyuncu = kosu.oyuncuKartlari;
  const krupiye = kosu.krupiyeKartlari;
  const toplam = oyuncuToplami(oyuncu, kurallar);
  const sinir = 21;
  // Önsezi: sıradaki kartı bilerek karar ver
  const sonraki = kosu.sonrakiKart;
  if (sonraki) {
    const yeni = oyuncuToplami([...oyuncu, sonraki], kurallar);
    if (yeni > sinir) return 'dur';
    if (oyuncu.length === 2 && yeni >= 19 && toplam <= 11) return 'katla';
    // Sızıntı da varsa krupiyenin toplamını geçmeye yetiyorsa dur
    if (kosu.kapaliKartGorunurMu) {
      const krupiyeToplam = elDegeri(krupiye, { asDegeri: kurallar.asDegeri }).toplam;
      if (toplam > krupiyeToplam && krupiyeToplam >= kurallar.krupiyeEsigi) return 'dur';
    }
    return yeni > toplam ? 'cek' : 'dur';
  }
  // Sızıntı: krupiyenin gerçek toplamına göre
  if (kosu.kapaliKartGorunurMu) {
    const krupiyeToplam = elDegeri(krupiye, { asDegeri: kurallar.asDegeri }).toplam;
    if (krupiyeToplam >= kurallar.krupiyeEsigi) return toplam > krupiyeToplam ? 'dur' : 'cek';
    // Krupiye çekecek: batma riski yüksekse (12–16) dur
    if (toplam >= 12 && krupiyeToplam <= 16 && krupiyeToplam >= 12) return 'dur';
  }
  return temelKarar(oyuncu, krupiye[0], kurallar);
}

function eliOyna(kosu, bot) {
  kosu.elDagit();
  let guvenlik = 0;
  while (kosu.durum === 'OYUNCU' && guvenlik++ < 20) {
    const karar = bot === 'iyi' ? iyiKarar(kosu) : temelKarar(kosu.oyuncuKartlari, kosu.krupiyeKartlari[0], kosu.kurallar);
    if (karar === 'katla' && kosu.ikiyeKatlanabilirMi) kosu.ikiyeKatla();
    else if (karar === 'cek') kosu.kartAl();
    else kosu.dur();
  }
}

function marketteAl(kosu, bot) {
  for (let deneme = 0; deneme < 6; deneme++) {
    const sunulan = kosu.market.filter((hack) => hack.fiyat <= kosu.kredi);
    if (!sunulan.length) return;
    const hack = bot === 'iyi'
      ? sunulan.sort((a, b) => sira(a.id) - sira(b.id))[0]
      : sunulan[Math.floor(Math.random() * sunulan.length)];
    if (kosu.hackler.length >= YUVA_SAYISI) {
      // Yuva dolu: iyi bot yalnızca daha değerli bir hack için en zayıfını bırakır
      const enZayif = [...kosu.hackler].sort((a, b) => sira(b) - sira(a))[0];
      if (bot !== 'iyi' || sira(hack.id) >= sira(enZayif)) return;
      kosu.marketKaldir(enZayif);
    }
    if (!kosu.marketAl(hack.id).basarili) return;
  }
}

function kosuOyna(bot) {
  _testIcinSifirla();
  const secenekler = karistir(ONCELIK).slice(0, 3);
  const baslangic = bot === 'iyi' ? [...secenekler].sort((a, b) => sira(a) - sira(b))[0] : secenekler[0];
  const kosu = kosuOlustur({ desteOlustur, baslangicHackleri: [baslangic] });
  let el = 0;
  while (!['BITTI', 'KAZANDI'].includes(kosu.durum) && el < 200) {
    if (kosu.durum === 'MARKET') {
      marketteAl(kosu, bot);
      kosu.marketDevam();
    } else {
      eliOyna(kosu, bot);
      el++;
    }
  }
  return { gecilen: kosu.gecilenKat, odul: kosu.odul, el };
}

console.log(`Hedefler: ${HEDEFLER.join(', ')} · kat ödülleri: ${KAT_ODULLERI.join(', ')} · tam koşu bonusu: ${TAMAMLAMA_BONUSU}`);
console.log(`${KOSU} koşu, her bot için\n`);
for (const bot of ['basit', 'iyi']) {
  const sonuclar = Array.from({ length: KOSU }, () => kosuOyna(bot));
  const oran = (n) => `%${Math.round((sonuclar.filter((s) => s.gecilen >= n).length / KOSU) * 100)}`;
  const ortalama = (alan) => (sonuclar.reduce((t, s) => t + s[alan], 0) / KOSU).toFixed(1);
  const katlar = Array.from({ length: KAT_SAYISI }, (_, i) => `${i + 1}.kat ${oran(i + 1)}`).join('  ');
  console.log(`${bot.padEnd(6)} geçme: ${katlar}`);
  console.log(`       ortalama: ${ortalama('gecilen')} kat geçilir, ${ortalama('el')} el, ${ortalama('odul')} bilet\n`);
}
