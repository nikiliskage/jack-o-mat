// oyun-motoru.js — Bir elin akışını yöneten durum makinesi. DOM'a dokunmaz.
// Durumlar: BAHIS -> DAGITIM -> OYUNCU -> KRUPIYE -> SONUC -> BAHIS
// Kart çekme fonksiyonu dışarıdan verilir (sayfada api.js, testlerde sahte kuyruk).
// Arayüz, dinle() ile olaylara abone olur ve ekranı günceller.
//
// Krupiyenin blackjack'ine dağıtımda bakılmaz: oyuncu elini oynar, krupiye kapalı kartını sonda açar.
// Krupiye blackjack yaptıysa ikiye katlama ve split için eklenen jetonlar iade edilir; yalnızca ilk bahis gider.
// Split: ilk iki kart aynı değerdeyse el bir kez ikiye bölünür, eller sırayla oynanır.
import {
  elDegeri, blackjackMi, krupiyeCekmeli, sonucBelirle, bolunebilirMi,
  odemeHesapla, bahisiSinirla, doubleYapilabilirMi, kazanilanBilet,
} from './kurallar.js';
import {
  bakiyeAl, bakiyeYaz, biletAl, biletYaz, gecmiseEkle, sonBahisYaz,
  aktifElAl, aktifElYaz, aktifElSil, oyuncuAdiAl,
} from './depo.js';

export function oyunMotoruOlustur({ kartCek, gerekirseKaristir, simdi = () => new Date() }) {
  let durum = 'BAHIS';
  let mesgul = false; // bir hamle sürerken (kart beklenirken) yeni hamle kabul edilmez
  let eller = []; // oyuncunun elleri: { kartlar, bahis }; split olunca iki el
  let aktif = 0; // sırası gelen elin numarası
  let ilkBahis = 0; // dağıtımdaki bahis (katlama ve split eklemeden önce)
  let krupiye = [];
  let krupiyeKapali = true;
  const dinleyiciler = [];

  const aktifEl = () => eller[aktif];
  const toplamBahis = () => eller.reduce((toplam, el) => toplam + el.bahis, 0);
  const bolunduMu = () => eller.length > 1;
  const elToplami = (el) => elDegeri(el.kartlar).toplam;

  function yay(olay) {
    for (const dinleyici of dinleyiciler) dinleyici(olay);
  }

  function durumuAyarla(yeniDurum) {
    durum = yeniDurum;
    yay({ tur: 'durum', durum });
  }

  function oyuncuAdi() {
    return oyuncuAdiAl() || 'Oyuncu';
  }

  function oyuncuyaKartVer(kart, el = aktif) {
    eller[el].kartlar.push(kart);
    yay({ tur: 'kart', kime: 'oyuncu', el, kart, kapaliMi: false });
  }

  function krupiyeyeKartVer(kart, kapaliMi = false) {
    krupiye.push(kart);
    yay({ tur: 'kart', kime: 'krupiye', kart, kapaliMi });
  }

  function kapaliKartiAc() {
    if (!krupiyeKapali) return;
    krupiyeKapali = false;
    yay({ tur: 'krupiyeAcildi', kart: krupiye[1] });
  }

  // Masadaki bahis değişti: arayüz, bakiyeden düşen jetonu (eklenen) ve kalan bakiyeyi gösterir
  function bahsiKaydet(eklenen) {
    aktifElYaz({ bahis: toplamBahis(), tarih: simdi().toISOString() });
    yay({ tur: 'bahis', bahis: toplamBahis(), eklenen, bakiye: bakiyeAl() });
  }

  // Bir elin ödemesi. Krupiye blackjack'inde batmamış ellerde yalnızca ilk bahis kaybedilir:
  // ilk elin katlama farkı ve split ile açılan elin bahsi geri verilir (berabere sayılır).
  function eliHesapla(el, sira, krupiyeBJ) {
    const { sonuc, blackjackMi: bjMi } = sonucBelirle(el.kartlar, krupiye, { bolunmusMu: bolunduMu() });
    if (krupiyeBJ && sonuc === 'kayip' && elToplami(el) <= 21) {
      if (sira > 0) return { sonuc: 'berabere', bjMi: false, odeme: el.bahis };
      return { sonuc, bjMi: false, odeme: el.bahis - ilkBahis };
    }
    return { sonuc, bjMi, odeme: odemeHesapla(el.bahis, sonuc, bjMi) };
  }

  // El biter: ödeme, bilet ve geçmiş depoya HEMEN yazılır (animasyonu beklemez).
  // Split olduysa her el geçmişe ayrı bir satır olarak yazılır.
  function bitir() {
    kapaliKartiAc();
    const krupiyeBJ = blackjackMi(krupiye);
    let bakiye = bakiyeAl();
    let toplamOdeme = 0;
    let toplamBilet = 0;
    const kayitlar = eller.map((el, sira) => {
      const { sonuc, bjMi, odeme } = eliHesapla(el, sira, krupiyeBJ);
      const bilet = kazanilanBilet(el.bahis, sonuc, bjMi);
      bakiye += odeme;
      toplamOdeme += odeme;
      toplamBilet += bilet;
      return {
        id: `${simdi().getTime()}-${Math.random().toString(36).slice(2, 7)}`,
        tarih: simdi().toISOString(),
        oyuncu: oyuncuAdi(),
        bahis: el.bahis,
        sonuc,
        blackjackMi: bjMi,
        bolunduMu: bolunduMu(),
        bilet,
        oyuncuToplam: elToplami(el),
        krupiyeToplam: elDegeri(krupiye).toplam,
        net: odeme - el.bahis,
        bakiyeSonra: bakiye,
      };
    });
    bakiyeYaz(bakiye);
    biletYaz(biletAl() + toplamBilet);
    for (const kayit of kayitlar) gecmiseEkle(kayit);
    aktifElSil();
    durumuAyarla('SONUC');

    const net = toplamOdeme - toplamBahis();
    const sonuc = kayitlar.length === 1 ? kayitlar[0].sonuc : net > 0 ? 'kazanc' : net < 0 ? 'kayip' : 'berabere';
    yay({
      tur: 'sonuc',
      sonuc,
      blackjackMi: kayitlar.length === 1 && kayitlar[0].blackjackMi,
      odeme: toplamOdeme,
      net,
      bilet: toplamBilet,
      kayitlar,
      kayit: kayitlar[kayitlar.length - 1],
      battiMi: kayitlar.every((kayit) => kayit.oyuncuToplam > 21),
    });
  }

  // Krupiye kapalı kartını açar, 17'ye ulaşana kadar çeker ve eli bitirir.
  // Bütün eller battıysa krupiye kart çekmez.
  async function krupiyeOyna() {
    durumuAyarla('KRUPIYE');
    kapaliKartiAc();
    const herkesBatti = eller.every((el) => elToplami(el) > 21);
    while (!herkesBatti && krupiyeCekmeli(krupiye)) {
      const [kart] = await kartCek(1);
      krupiyeyeKartVer(kart);
    }
    bitir();
  }

  // Sıradaki ele geçer. Split'in ikinci eli tek kartla bekler; sırası gelince ikinci kartı alır.
  // As bölündüyse her el tek kart alır ve kendiliğinden biter. Eller bitince krupiye oynar.
  async function sonrakiEl() {
    while (aktif < eller.length - 1) {
      aktif += 1;
      yay({ tur: 'aktifEl', sira: aktif });
      const el = aktifEl();
      if (el.kartlar.length < 2) {
        const [kart] = await kartCek(1);
        oyuncuyaKartVer(kart);
      }
      if (!el.aslarBolundu && elToplami(el) < 21) return;
    }
    if (eller.length === 1 && elToplami(eller[0]) > 21) {
      bitir(); // tek el battı: krupiye oynamaz
      return;
    }
    await krupiyeOyna();
  }

  // Her hamle bu sarmalayıcıdan geçer: meşgulken ikinci çağrı yok sayılır, hata olay olur.
  async function hamle(izinliDurumlar, is, hataDurumu) {
    if (!izinliDurumlar.includes(durum) || mesgul) return;
    mesgul = true;
    try {
      await is();
    } catch (hata) {
      if (hataDurumu) hataDurumu();
      yay({ tur: 'hata', hata });
    } finally {
      mesgul = false;
      yay({ tur: 'mesgul', mesgul: false });
    }
  }

  async function yeniEl(istenenBahis) {
    const bakiye = bakiyeAl();
    const bahis = bahisiSinirla(istenenBahis, bakiye);
    if (bahis <= 0) return; // bakiye en küçük bahse (50) yetmiyor
    await hamle(
      ['BAHIS'],
      async () => {
        yay({ tur: 'mesgul', mesgul: true });
        bakiyeYaz(bakiye - bahis);
        eller = [{ kartlar: [], bahis }];
        ilkBahis = bahis;
        aktif = 0;
        aktifElYaz({ bahis, tarih: simdi().toISOString() });
        sonBahisYaz(bahis);
        krupiye = [];
        krupiyeKapali = true;
        durumuAyarla('DAGITIM');
        yay({ tur: 'bahis', bahis, eklenen: bahis, bakiye: bakiyeAl() });

        const [o1, k1, o2, k2] = await kartCek(4);
        oyuncuyaKartVer(o1);
        krupiyeyeKartVer(k1);
        oyuncuyaKartVer(o2);
        krupiyeyeKartVer(k2, true);

        // Yalnızca oyuncunun blackjack'i eli hemen bitirir; krupiyeninki sonda açılır
        if (blackjackMi(eller[0].kartlar)) {
          bitir();
          return;
        }
        durumuAyarla('OYUNCU');
      },
      () => {
        // Dağıtım başarısız: hiç kart gelmedi, bahis iade edilir
        bakiyeYaz(bakiyeAl() + bahis);
        aktifElSil();
        eller = [];
        krupiye = [];
        durumuAyarla('BAHIS');
      },
    );
  }

  async function kartAl() {
    await hamle(['OYUNCU'], async () => {
      yay({ tur: 'mesgul', mesgul: true });
      const [kart] = await kartCek(1);
      oyuncuyaKartVer(kart);
      if (elToplami(aktifEl()) >= 21) await sonrakiEl(); // battı ya da tam 21: el kendiliğinden biter
    });
  }

  // KRUPIYE durumunda da çağrılabilir: krupiye çekerken hata olduysa kaldığı yerden devam eder.
  async function dur() {
    await hamle(['OYUNCU', 'KRUPIYE'], async () => {
      yay({ tur: 'mesgul', mesgul: true });
      if (durum === 'KRUPIYE') await krupiyeOyna();
      else await sonrakiEl();
    });
  }

  /** Kart çekilemediği için yarım kalan adımı sürdürür (Tekrar dene düğmesi). */
  async function devamEt() {
    if (durum === 'KRUPIYE') {
      await dur();
      return;
    }
    if (durum !== 'OYUNCU' || aktifEl().kartlar.length >= 2) return;
    await hamle(['OYUNCU'], async () => {
      yay({ tur: 'mesgul', mesgul: true });
      const [kart] = await kartCek(1);
      oyuncuyaKartVer(kart);
      if (aktifEl().aslarBolundu || elToplami(aktifEl()) >= 21) await sonrakiEl();
    });
  }

  function katlanabilirMi() {
    const el = aktifEl();
    return durum === 'OYUNCU' && !el.aslarBolundu && doubleYapilabilirMi(el.kartlar.length, el.bahis, bakiyeAl());
  }

  function bolunebilir() {
    return durum === 'OYUNCU' && eller.length === 1 && bolunebilirMi(eller[0].kartlar) && bakiyeAl() >= eller[0].bahis;
  }

  async function ikiyeKatla() {
    if (!katlanabilirMi()) return;
    await hamle(['OYUNCU'], async () => {
      yay({ tur: 'mesgul', mesgul: true });
      const el = aktifEl();
      const [kart] = await kartCek(1); // önce kart; çekilemezse bahis değişmez
      const eklenen = el.bahis;
      bakiyeYaz(bakiyeAl() - eklenen);
      el.bahis *= 2;
      bahsiKaydet(eklenen);
      oyuncuyaKartVer(kart);
      await sonrakiEl();
    });
  }

  async function bol() {
    if (!bolunebilir()) return;
    await hamle(['OYUNCU'], async () => {
      yay({ tur: 'mesgul', mesgul: true });
      const [ilk, ikinci] = eller[0].kartlar;
      const aslar = ilk.deger === 'ACE';
      bakiyeYaz(bakiyeAl() - eller[0].bahis);
      eller = [
        { kartlar: [ilk], bahis: eller[0].bahis, aslarBolundu: aslar },
        { kartlar: [ikinci], bahis: eller[0].bahis, aslarBolundu: aslar },
      ];
      aktif = 0;
      bahsiKaydet(eller[1].bahis);
      yay({ tur: 'bolundu' });
      const [kart] = await kartCek(1);
      oyuncuyaKartVer(kart, 0);
      if (aslar || elToplami(eller[0]) >= 21) await sonrakiEl();
    });
  }

  async function siradakiEl() {
    await hamle(['SONUC'], async () => {
      try {
        await gerekirseKaristir();
      } catch {
        /* karıştırılamadıysa mevcut desteyle devam */
      }
      eller = [];
      aktif = 0;
      krupiye = [];
      krupiyeKapali = true;
      durumuAyarla('BAHIS');
    });
  }

  /** Sayfa açılışında: önceki oturumda yarım kalan el varsa kayıp olarak kaydeder. */
  function yarimKalanEliKapat() {
    const el = aktifElAl();
    if (!el) return null;
    const kayit = {
      id: `${simdi().getTime()}-yarim`,
      tarih: el.tarih || simdi().toISOString(),
      oyuncu: oyuncuAdi(),
      bahis: el.bahis,
      sonuc: 'kayip',
      blackjackMi: false,
      bilet: 0,
      oyuncuToplam: null,
      krupiyeToplam: null,
      net: -el.bahis,
      bakiyeSonra: bakiyeAl(),
    };
    gecmiseEkle(kayit);
    aktifElSil();
    return kayit;
  }

  return {
    get durum() { return durum; },
    get mesgulMu() { return mesgul; },
    get oyuncuKartlari() { return eller.length ? [...aktifEl().kartlar] : []; },
    get eller() { return eller.map((el) => ({ kartlar: [...el.kartlar], bahis: el.bahis })); },
    get aktifElSirasi() { return aktif; },
    get krupiyeKartlari() { return [...krupiye]; },
    get krupiyeKapaliMi() { return krupiyeKapali; },
    get bahis() { return toplamBahis(); },
    get katlanabilirMi() { return katlanabilirMi(); },
    get bolunebilirMi() { return bolunebilir(); },
    dinle(fonksiyon) { dinleyiciler.push(fonksiyon); },
    yeniEl,
    kartAl,
    dur,
    ikiyeKatla,
    bol,
    devamEt,
    siradakiEl,
    yarimKalanEliKapat,
  };
}
