// README için ekran görüntüleri alır: 8 sayfa × (masaüstü 1280×800, telefon 390×844).
// Edge'i görünmez (headless) modda başlatır ve Chrome DevTools Protocol ile yönetir.
// Bağımlılık yok: Node 24'ün yerleşik fetch ve WebSocket'i kullanılır.
// Geçici bir tarayıcı profili kullanılır; kullanıcının Edge verisine dokunulmaz.
//
// Kullanım: node araclar/ekran-goruntusu.mjs [http://localhost:8080/]
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const KOK = process.argv[2] || 'http://localhost:8080/';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9333;
const CIKTI = 'img/ekran';
const bekle = (ms) => new Promise((coz) => setTimeout(coz, ms));

const CIHAZLAR = {
  masaustu: { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false },
  telefon: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
};

// Ekran görüntüsü için örnek veriler (yalnızca geçici profilde)
const ORNEK_VERI = `
  sessionStorage.setItem('bj_acilisGoruldu', '1'); // açılış animasyonu atlanır
  localStorage.setItem('bj_oyuncu', JSON.stringify('Demo'));
  localStorage.setItem('bj_bakiye', '1240');
  localStorage.setItem('bj_enYuksekBakiye', '1310');
  localStorage.setItem('bj_bilet', '24');
  localStorage.setItem('bj_tema', JSON.stringify('koyu'));
  const sonuclar = ['kazanc','kayip','kazanc','berabere','kazanc','kayip','kazanc','kazanc'];
  localStorage.setItem('bj_gecmis', JSON.stringify(sonuclar.map((s, i) => ({
    id: 'ornek' + i, tarih: new Date(Date.UTC(2026, 11, 10, 18, 50 - i * 4)).toISOString(), oyuncu: 'Demo',
    bahis: [50, 20, 100, 30, 40, 60, 10, 50][i], sonuc: s, blackjackMi: i === 2, bilet: s === 'kazanc' ? (i === 2 ? 20 : 5) : 0,
    oyuncuToplam: [20, 22, 21, 18, 19, 17, 20, 19][i], krupiyeToplam: [18, 20, 19, 18, 25, 19, 17, 18][i],
    net: s === 'kazanc' ? (i === 2 ? 150 : 50) : s === 'kayip' ? -40 : 0, bakiyeSonra: 1240 }))));
`;

const SAYFALAR = [
  { ad: 'anasayfa', yol: 'index.html', bekleme: 3200 },
  // Kartlar dağıtılıp sıra oyuncuya geçtiği an (sonuç ve kutlama henüz yok)
  { ad: 'oyun', yol: 'oyun.html', bekleme: 2500, islem: "document.getElementById('dagitDugmesi').click()", islemSonrasi: 1500 },
  { ad: 'hijack', yol: 'hijack.html', bekleme: 1500, islem: "document.querySelector('#hjBaslangicSecimi button').click(); setTimeout(() => document.getElementById('hjDagit').click(), 300)", islemSonrasi: 2500 },
  { ad: 'ogretici', yol: 'ogretici.html#hijack', bekleme: 800 },
  { ad: 'magaza', yol: 'magaza.html', bekleme: 1500 },
  { ad: 'skorlar', yol: 'skorlar.html', bekleme: 1000 },
  { ad: 'iletisim', yol: 'iletisim.html', bekleme: 800 },
  { ad: '404', yol: '404.html', bekleme: 800 },
];

async function devtoolsBekle() {
  for (let i = 0; i < 50; i++) {
    try {
      const yanit = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (yanit.ok) return;
    } catch {
      /* tarayıcı henüz açılmadı */
    }
    await bekle(200);
  }
  throw new Error('Edge DevTools açılmadı');
}

function baglan(adres) {
  const soket = new WebSocket(adres);
  let sayac = 0;
  const bekleyenler = new Map();
  const olayBekleyenler = [];
  soket.addEventListener('message', (olay) => {
    const veri = JSON.parse(olay.data);
    if (veri.id && bekleyenler.has(veri.id)) {
      bekleyenler.get(veri.id)(veri);
      bekleyenler.delete(veri.id);
    } else if (veri.method) {
      for (const b of olayBekleyenler.filter((x) => x.ad === veri.method)) {
        olayBekleyenler.splice(olayBekleyenler.indexOf(b), 1);
        b.coz(veri.params);
      }
    }
  });
  const gonder = (method, params = {}) =>
    new Promise((coz) => {
      const id = ++sayac;
      bekleyenler.set(id, coz);
      soket.send(JSON.stringify({ id, method, params }));
    });
  const olayBekle = (ad) => new Promise((coz) => olayBekleyenler.push({ ad, coz }));
  return new Promise((coz) => soket.addEventListener('open', () => coz({ gonder, olayBekle, soket })));
}

async function main() {
  mkdirSync(CIKTI, { recursive: true });
  const profil = mkdtempSync(join(tmpdir(), 'bj-ekran-'));
  const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profil}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  try {
    await devtoolsBekle();
    const hedef = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
    const { gonder, olayBekle, soket } = await baglan(hedef.webSocketDebuggerUrl);
    await gonder('Page.enable');

    async function git(adres) {
      const yuklendi = olayBekle('Page.loadEventFired');
      await gonder('Page.navigate', { url: adres });
      await yuklendi;
    }

    await git(KOK + 'index.html');
    await gonder('Runtime.evaluate', { expression: ORNEK_VERI });

    for (const [cihazAdi, olcu] of Object.entries(CIHAZLAR)) {
      await gonder('Emulation.setDeviceMetricsOverride', olcu);
      for (const sayfa of SAYFALAR) {
        await git(KOK + sayfa.yol);
        await bekle(sayfa.bekleme);
        // Sunucu kapalıysa tarayıcının hata sayfası README'ye girmesin
        const baslik = (await gonder('Runtime.evaluate', { expression: 'document.title', returnByValue: true })).result.result.value;
        if (!String(baslik).includes('JACK-O-MAT')) {
          throw new Error(`${KOK + sayfa.yol} açılmadı ("${baslik}"). Yerel sunucu çalışıyor mu? (python araclar/sunucu.py)`);
        }
        if (sayfa.islem) {
          await gonder('Runtime.evaluate', { expression: sayfa.islem });
          await bekle(sayfa.islemSonrasi);
        }
        const { result } = await gonder('Page.captureScreenshot', { format: 'png' });
        const dosya = `${CIKTI}/${sayfa.ad}-${cihazAdi}.png`;
        writeFileSync(dosya, Buffer.from(result.data, 'base64'));
        console.log(dosya);
      }
    }
    soket.close();
  } finally {
    // Edge başlatıcısı tarayıcıyı ayrı süreç olarak bıraktığı için tarayıcı DevTools ile kapatılır
    try {
      const surum = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
      const { gonder } = await baglan(surum.webSocketDebuggerUrl);
      gonder('Browser.close');
    } catch {
      edge.kill();
    }
    await bekle(2000);
    // Edge profili kapanırken bir süre kilitli kalabilir; silme birkaç kez denenir
    try {
      rmSync(profil, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 });
    } catch {
      console.warn(`Geçici profil silinemedi: ${profil}`);
    }
  }
}

main().catch((hata) => {
  console.error(hata);
  process.exit(1);
});
