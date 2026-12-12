// efektler.js — El sonucunu kutlayan animasyonlar: ekran flaşı ve sarsıntı, dönen ışık
// hüzmeleri, harf harf düşen yazı, para yağmuru, piksel yıldızlar ve sayaç.
// Bakiye ve bilet depoya animasyondan ÖNCE yazılır; buradaki her şey yalnızca görseldir.
// Hareket azaltma tercihi açıksa hiçbir hareketli öğe üretilmez.

const sayiBicimi = new Intl.NumberFormat('tr-TR');
const EFEKT_SURESI_MS = 2800;

export function hareketAzMi() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Her sayacın son sayma işlemi: yenisi başlayınca ya da değer doğrudan yazılınca eskisi durur
const suranSayma = new WeakMap();

/** Süren saymayı durdurur; değeri doğrudan yazmadan önce çağrılır (yoksa eski sayı üstüne yazardı). */
export function sayaciDurdur(eleman) {
  suranSayma.delete(eleman);
}

/**
 * Sayıyı baslangic'tan bitis'e sayarak yazar. requestAnimationFrame sekme gizliyken durduğu için
 * süre dolunca son değer setTimeout ile kesin olarak yazılır.
 */
export function sayacArtir(eleman, baslangic, bitis, sureMs, bicimle = (n) => sayiBicimi.format(n)) {
  if (!eleman) return;
  const basZamani = performance.now();
  const bu = {};
  suranSayma.set(eleman, bu);
  function adim(simdi) {
    if (suranSayma.get(eleman) !== bu) return;
    // Zaman damgası başlangıçtan önce gelebilir; oran 0–1 arasında tutulur
    const oran = Math.min(1, Math.max(0, (simdi - basZamani) / sureMs));
    eleman.textContent = bicimle(Math.round(baslangic + (bitis - baslangic) * oran));
    if (oran < 1) requestAnimationFrame(adim);
  }
  if (hareketAzMi()) {
    eleman.textContent = bicimle(bitis);
    return;
  }
  requestAnimationFrame(adim);
  setTimeout(() => {
    if (suranSayma.get(eleman) === bu) eleman.textContent = bicimle(bitis);
  }, sureMs + 50);
}

function olustur(etiket, sinif, metin) {
  const eleman = document.createElement(etiket);
  eleman.className = sinif;
  if (metin !== undefined) eleman.textContent = metin;
  return eleman;
}

// Animasyon katmanı: sahnenin üstünde, tıklamaları engellemeyen tek bir kap
function katmanHazirla(sahne) {
  sahne.querySelector('.efekt-katmani')?.remove();
  const katman = olustur('div', 'efekt-katmani');
  katman.setAttribute('aria-hidden', 'true');
  sahne.append(katman);
  return katman;
}

// Yazıyı harflere bölüp her harfi sırayla yukarıdan düşürür
function afisEkle(katman, metin, tur) {
  const afis = olustur('p', `efekt-afis efekt-afis-${tur}`);
  [...metin].forEach((harf, sira) => {
    const span = olustur('span', 'efekt-harf', harf);
    span.style.setProperty('--sira', String(sira));
    afis.append(span);
  });
  katman.append(afis);
}

function paraYagdir(katman, adet) {
  for (let i = 0; i < adet; i++) {
    const para = olustur('span', 'efekt-para');
    para.style.left = `${Math.random() * 96}%`;
    para.style.setProperty('--sure', `${1.1 + Math.random() * 1.1}s`);
    para.style.setProperty('--gecikme', `${Math.random() * 0.8}s`);
    para.style.setProperty('--kay', `${Math.round((Math.random() - 0.5) * 140)}px`);
    katman.append(para);
  }
}

function yildizSac(katman, adet) {
  for (let i = 0; i < adet; i++) {
    const yildiz = olustur('span', 'efekt-yildiz');
    yildiz.style.left = `${15 + Math.random() * 70}%`;
    yildiz.style.top = `${15 + Math.random() * 50}%`;
    yildiz.style.setProperty('--gecikme', `${Math.random() * 1.4}s`);
    katman.append(yildiz);
  }
}

// Mağazadan alınan efektler: yükselip patlayan piksel parçacık halkaları
function havaiFisekPatlat(katman, adet) {
  const renkler = ['#ffe600', '#ff3df2', '#00e5ff', '#4ade80'];
  for (let i = 0; i < adet; i++) {
    const merkezX = 15 + Math.random() * 70;
    const merkezY = 15 + Math.random() * 35;
    const renk = renkler[i % renkler.length];
    for (let p = 0; p < 12; p++) {
      const parca = olustur('span', 'efekt-fisek');
      const aci = (p / 12) * Math.PI * 2;
      parca.style.left = `${merkezX}%`;
      parca.style.top = `${merkezY}%`;
      parca.style.setProperty('--dx', `${Math.round(Math.cos(aci) * 70)}px`);
      parca.style.setProperty('--dy', `${Math.round(Math.sin(aci) * 70)}px`);
      parca.style.setProperty('--gecikme', `${i * 0.35}s`);
      parca.style.setProperty('--renk', renk);
      katman.append(parca);
    }
  }
}

function jackpotYazisi(katman) {
  katman.append(olustur('p', 'jackpot-yazisi', 'JACKPOT'));
}

// Piksel konfeti: renkli küçük dikdörtgenler sallanarak ve dönerek yağar
function konfetiSac(katman, adet) {
  const renkler = ['#ffe600', '#ff3df2', '#00e5ff', '#4ade80', '#ff8a00', '#fffaf0'];
  for (let i = 0; i < adet; i++) {
    const parca = olustur('span', 'konfeti-parcasi');
    parca.style.left = `${Math.random() * 98}%`;
    parca.style.setProperty('--renk', renkler[i % renkler.length]);
    parca.style.setProperty('--sure', `${1.4 + Math.random() * 1.2}s`);
    parca.style.setProperty('--gecikme', `${Math.random() * 0.7}s`);
    parca.style.setProperty('--kay', `${Math.round((Math.random() - 0.5) * 160)}px`);
    parca.style.setProperty('--don', `${Math.round(360 + Math.random() * 720)}deg`);
    katman.append(parca);
  }
}

// 8-bit patlama: masanın ortasından sırayla genişleyen kesik çizgili halkalar
function patlamaHalkalari(katman, adet) {
  const renkler = ['#ffe600', '#ff8a00', '#ff3df2', '#00e5ff', '#fffaf0'];
  for (let i = 0; i < adet; i++) {
    const halka = olustur('span', 'efekt-halka');
    halka.style.setProperty('--renk', renkler[i % renkler.length]);
    halka.style.setProperty('--gecikme', `${i * 0.18}s`);
    katman.append(halka);
  }
}

// Rastgele konum/gecikme verilen parçaları üreten ortak yardımcı
function parcaSac(katman, sinif, adet, ayarla) {
  for (let i = 0; i < adet; i++) {
    const parca = olustur('span', sinif);
    ayarla(parca, i);
    katman.append(parca);
  }
}

// Kalpler: masadan piksel kalpler sallanarak yükselir
function kalplerUcur(katman, adet) {
  parcaSac(katman, 'kalp-parcasi', adet, (parca, i) => {
    parca.textContent = '♥';
    parca.style.left = `${5 + Math.random() * 90}%`;
    parca.style.setProperty('--renk', ['#ff3df2', '#fb7185', '#ff0040'][i % 3]);
    parca.style.setProperty('--sure', `${1.4 + Math.random() * 1.2}s`);
    parca.style.setProperty('--gecikme', `${Math.random() * 0.8}s`);
    parca.style.setProperty('--kay', `${Math.round((Math.random() - 0.5) * 60)}px`);
  });
}

// Yıldız kayması: kuyruklu yıldızlar ekranı çaprazlama geçer
function yildizlarKaydir(katman, adet) {
  parcaSac(katman, 'kayan-yildiz', adet, (parca) => {
    parca.style.top = `${Math.random() * 45}%`;
    parca.style.left = `${-20 + Math.random() * 50}%`;
    parca.style.setProperty('--gecikme', `${Math.random() * 1.2}s`);
  });
}

// Baloncuklar: renkli baloncuklar yükselir ve en üstte patlar
function baloncuklarSal(katman, adet) {
  parcaSac(katman, 'baloncuk-parcasi', adet, (parca, i) => {
    parca.style.left = `${5 + Math.random() * 90}%`;
    parca.style.setProperty('--boyut', `${10 + Math.round(Math.random() * 18)}px`);
    parca.style.setProperty('--renk', ['#00e5ff', '#ff3df2', '#4ade80', '#ffe600'][i % 4]);
    parca.style.setProperty('--sure', `${1.3 + Math.random() * 1.2}s`);
    parca.style.setProperty('--gecikme', `${Math.random() * 0.9}s`);
  });
}

// Gökkuşağı: masanın üstünde soldan sağa çizilen piksel bir yay
function gokkusagiCiz(katman) {
  katman.append(olustur('span', 'piksel-gokkusagi'));
}

// Elmas patlaması: iri bir elmas düşer ve parlar, ardından renkli kırıklara dağılıp yer çekimiyle düşer;
// etrafta dört köşeli yıldızlar parlar
function elmasPatlat(katman, blackjackMi) {
  katman.append(olustur('span', 'elmas-tasi'));
  const kirikSayisi = blackjackMi ? 26 : 16;
  // Mesafe sahnenin boyutuna göre: büyük masada da mağazanın küçük önizlemesinde de oranlı dağılır
  const genislik = katman.clientWidth || 400;
  katman.style.setProperty('--dusus', `${Math.round((katman.clientHeight || 300) * 0.45)}px`);
  parcaSac(katman, 'elmas-kirigi', kirikSayisi, (parca, i) => {
    const aci = (i / kirikSayisi) * Math.PI * 2 + Math.random() * 0.3;
    const uzaklik = genislik * (0.12 + Math.random() * 0.22);
    parca.style.setProperty('--dx', `${Math.round(Math.cos(aci) * uzaklik)}px`);
    parca.style.setProperty('--dy', `${Math.round(Math.sin(aci) * uzaklik * 0.7)}px`);
    parca.style.setProperty('--don', `${Math.round(Math.random() * 360 - 180)}deg`);
    parca.style.setProperty('--boy', `${Math.max(6, Math.round(genislik * (0.015 + Math.random() * 0.02)))}px`);
    parca.style.setProperty('--renk', ['#00e5ff', '#4cd6ff', '#ff3df2', '#b8f4ff', '#ffe600'][i % 5]);
  });
  parcaSac(katman, 'elmas-isilti', blackjackMi ? 14 : 8, (parca) => {
    parca.style.left = `${8 + Math.random() * 84}%`;
    parca.style.top = `${8 + Math.random() * 70}%`;
    parca.style.setProperty('--gecikme', `${0.5 + Math.random() * 1.6}s`);
  });
}

// Lazer şovu: masanın altından yükselen renkli ışınlar iki yana süpürür
function lazerSovu(katman, adet) {
  parcaSac(katman, 'lazer-isini', adet, (parca, i) => {
    parca.style.left = `${15 + (i / Math.max(1, adet - 1)) * 70}%`;
    parca.style.setProperty('--renk', ['#ff0040', '#4ade80', '#00e5ff', '#ff3df2', '#ffe600'][i % 5]);
    parca.style.setProperty('--gecikme', `${i * 0.08}s`);
    parca.style.setProperty('--yon', i % 2 === 0 ? '1' : '-1');
  });
}

// Yıldırım: ekran aydınlanır, zikzak bir şimşek düşer, çarptığı yerden cam çatlar
function yildirimCak(katman) {
  const x = 30 + Math.random() * 40;
  katman.append(olustur('div', 'efekt-flas efekt-flas-uzun'));
  const simsek = olustur('span', 'efekt-simsek');
  simsek.style.left = `${x}%`;
  katman.append(simsek);
  for (let i = 0; i < 7; i++) {
    const catlak = olustur('span', 'efekt-catlak');
    catlak.style.left = `${x}%`;
    catlak.style.setProperty('--aci', `${Math.round(i * (360 / 7) + Math.random() * 20)}deg`);
    catlak.style.setProperty('--boy', `${60 + Math.round(Math.random() * 90)}px`);
    katman.append(catlak);
  }
}

/**
 * Sonuca göre efekt oynatır. Şiddet: blackjack tam sahne, kazanç orta, kayıp kısa kırmızı
 * titreme, berabere sade yazı. En geç EFEKT_SURESI_MS sonra çözülür (animationend beklenmez).
 * sayacMetni ve afis: HiJack sayacı "PUAN" diye yazar ve kat afişini değiştirir.
 */
export function sonucEfektiOynat(sahne, {
  sonuc, blackjackMi = false, net = 0, bilet = 0, efekt = 'efekt-jeton', yaziGoster = true,
  sayacMetni = (n) => `+${sayiBicimi.format(n)} JETON · +${bilet} BİLET`, afis = null,
}) {
  if (!sahne || hareketAzMi()) return Promise.resolve();
  const katman = katmanHazirla(sahne);
  sahne.classList.remove('efekt-sars', 'efekt-neon', 'efekt-kayip');
  void sahne.offsetWidth; // aynı sınıfla animasyonu yeniden başlatmak için

  if (sonuc === 'kazanc') {
    katman.append(olustur('div', 'efekt-huzme'));
    if (yaziGoster) afisEkle(katman, afis ?? (blackjackMi ? 'BLACKJACK!' : 'KAZANDIN!'), 'kazanc');
    const sayac = olustur('p', 'efekt-sayac', sayacMetni(0));
    katman.append(sayac);
    setTimeout(() => sayacArtir(sayac, 0, net, 900, sayacMetni), 500);

    // Mağazadan kuşanılan kazanma efekti
    if (efekt === 'efekt-havaifisek') havaiFisekPatlat(katman, blackjackMi ? 5 : 3);
    else if (efekt === 'efekt-jackpot') {
      jackpotYazisi(katman);
      paraYagdir(katman, blackjackMi ? 30 : 12);
    } else if (efekt === 'efekt-konfeti') konfetiSac(katman, blackjackMi ? 90 : 45);
    else if (efekt === 'efekt-patlama') patlamaHalkalari(katman, blackjackMi ? 6 : 3);
    else if (efekt === 'efekt-yildirim') {
      yildirimCak(katman);
      sahne.classList.add('efekt-sars');
    } else if (efekt === 'efekt-kalpler') kalplerUcur(katman, blackjackMi ? 40 : 20);
    else if (efekt === 'efekt-yildizkaymasi') yildizlarKaydir(katman, blackjackMi ? 10 : 5);
    else if (efekt === 'efekt-baloncuk') baloncuklarSal(katman, blackjackMi ? 40 : 20);
    else if (efekt === 'efekt-gokkusagi') {
      gokkusagiCiz(katman);
      if (blackjackMi) paraYagdir(katman, 20);
    } else if (efekt === 'efekt-elmas') elmasPatlat(katman, blackjackMi);
    else if (efekt === 'efekt-lazer') lazerSovu(katman, blackjackMi ? 9 : 5);
    else paraYagdir(katman, blackjackMi ? 45 : 15);

    if (blackjackMi) {
      katman.append(olustur('div', 'efekt-flas'));
      sahne.classList.add('efekt-sars', 'efekt-neon');
      yildizSac(katman, 14);
    }
  } else if (sonuc === 'kayip') {
    sahne.classList.add('efekt-kayip');
    if (yaziGoster) afisEkle(katman, afis ?? 'KAYBETTİN', 'kayip');
  } else if (yaziGoster) {
    afisEkle(katman, 'BERABERE', 'berabere');
  }

  return new Promise((coz) => {
    setTimeout(() => {
      katman.classList.add('efekt-bitti');
      sahne.classList.remove('efekt-sars', 'efekt-neon');
      coz();
    }, EFEKT_SURESI_MS);
    setTimeout(() => katman.remove(), EFEKT_SURESI_MS + 600);
  });
}

/** Üst bardaki sayacı (bakiye ya da bilet) eski değerden yeniye sayarak günceller. */
export function ustSayaciCanlandir(elemanId, eskiDeger, yeniDeger) {
  const eleman = document.getElementById(elemanId);
  if (!eleman || eskiDeger === yeniDeger) return;
  const kap = eleman.closest('.sayac');
  sayacArtir(eleman, eskiDeger, yeniDeger, 900);
  if (kap && !hareketAzMi()) {
    kap.classList.remove('sayac-artti', 'sayac-azaldi');
    void kap.offsetWidth;
    kap.classList.add(yeniDeger > eskiDeger ? 'sayac-artti' : 'sayac-azaldi');
  }
}

/**
 * Kazanma oranını seviyesine göre canlandırır (bkz. istatistik.js oranSeviyesi):
 * önce 0'dan sayarak yükselir, sonra "pat" diye büyüyüp harfleri dalgalanmaya başlar.
 * "ates" seviyesinde sayının altında piksel alevler yanar ve kıvılcımlar yükselir.
 * Ekran okuyucu yalnızca gizli metni ("%60") okur; hareketli harfler aria-hidden'dır.
 */
export function oranGoster(eleman, oran, seviye) {
  if (!eleman) return;
  const metin = `%${oran}`;
  const okunan = olustur('span', 'gorsel-gizli', metin);
  const gorunen = olustur('span', 'oran-sayi');
  gorunen.setAttribute('aria-hidden', 'true');
  eleman.replaceChildren(okunan, gorunen);
  eleman.classList.add('oran-alani');
  eleman.dataset.seviye = seviye;
  eleman.closest('.istatistik-karti')?.setAttribute('data-seviye', seviye);

  const harfleriYaz = () => {
    gorunen.replaceChildren(
      ...[...metin].map((harf, sira) => {
        const span = olustur('span', 'oran-harf', harf);
        span.style.setProperty('--sira', String(sira));
        return span;
      }),
    );
  };

  if (hareketAzMi()) {
    harfleriYaz();
    return;
  }

  if (seviye === 'ates') {
    for (let i = 0; i < 7; i++) {
      const alev = olustur('span', 'alev');
      alev.setAttribute('aria-hidden', 'true');
      alev.style.setProperty('--sira', String(i));
      eleman.append(alev);
    }
    for (let i = 0; i < 6; i++) {
      const kivilcim = olustur('span', 'kivilcim');
      kivilcim.setAttribute('aria-hidden', 'true');
      kivilcim.style.left = `${10 + Math.random() * 80}%`;
      kivilcim.style.setProperty('--gecikme', `${Math.random() * 1.2}s`);
      eleman.append(kivilcim);
    }
  }

  sayacArtir(gorunen, 0, oran, 900, (n) => `%${n}`);
  setTimeout(() => {
    harfleriYaz();
    gorunen.classList.add('oran-pat');
  }, 1000);
}
