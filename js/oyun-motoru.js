// oyun-motoru.js — Bir elin akışını yöneten durum makinesi. DOM'a dokunmaz.
// Durumlar: BAHIS -> DAGITIM -> OYUNCU -> KRUPIYE -> SONUC -> BAHIS
// Kart çekme fonksiyonu dışarıdan verilir (sayfada api.js, testlerde sahte kuyruk).
// Arayüz, dinle() ile olaylara abone olur ve ekranı günceller.
import {
  elDegeri, blackjackMi, krupiyeCekmeli, krupiyeKontrolEtmeli, sonucBelirle,
  odemeHesapla, bahisiSinirla, doubleYapilabilirMi, kazanilanBilet,
} from './kurallar.js';
import {
  bakiyeAl, bakiyeYaz, biletAl, biletYaz, gecmiseEkle, sonBahisYaz,
  aktifElAl, aktifElYaz, aktifElSil, oyuncuAdiAl,
} from './depo.js';

export function oyunMotoruOlustur({ kartCek, gerekirseKaristir, simdi = () => new Date() }) {
  let durum = 'BAHIS';
  let mesgul = false; // bir hamle sürerken (kart beklenirken) yeni hamle kabul edilmez
  let oyuncu = [];
  let krupiye = [];
  let krupiyeKapali = true;
  let toplamBahis = 0;
  const dinleyiciler = [];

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

  function kartEkle(kime, kart, kapaliMi = false) {
    (kime === 'oyuncu' ? oyuncu : krupiye).push(kart);
    yay({ tur: 'kart', kime, kart, kapaliMi });
  }

  function kapaliKartiAc() {
    if (!krupiyeKapali) return;
    krupiyeKapali = false;
    yay({ tur: 'krupiyeAcildi', kart: krupiye[1] });
  }

  // El biter: ödeme, bilet ve geçmiş depoya HEMEN yazılır (animasyonu beklemez).
  function bitir() {
    kapaliKartiAc();
    const { sonuc, blackjackMi: bjMi } = sonucBelirle(oyuncu, krupiye);
    const odeme = odemeHesapla(toplamBahis, sonuc, bjMi);
    const bilet = kazanilanBilet(toplamBahis, sonuc, bjMi);
    const yeniBakiye = bakiyeAl() + odeme;
    bakiyeYaz(yeniBakiye);
    biletYaz(biletAl() + bilet);
    const kayit = {
      id: `${simdi().getTime()}-${Math.random().toString(36).slice(2, 7)}`,
      tarih: simdi().toISOString(),
      oyuncu: oyuncuAdi(),
      bahis: toplamBahis,
      sonuc,
      blackjackMi: bjMi,
      bilet,
      oyuncuToplam: elDegeri(oyuncu).toplam,
      krupiyeToplam: elDegeri(krupiye).toplam,
      net: odeme - toplamBahis,
      bakiyeSonra: yeniBakiye,
    };
    gecmiseEkle(kayit);
    aktifElSil();
    durumuAyarla('SONUC');
    yay({ tur: 'sonuc', sonuc, blackjackMi: bjMi, odeme, net: kayit.net, bilet, kayit });
  }

  // Krupiye kapalı kartını açar, 17'ye ulaşana kadar çeker ve eli bitirir.
  async function krupiyeOyna() {
    durumuAyarla('KRUPIYE');
    kapaliKartiAc();
    while (krupiyeCekmeli(krupiye)) {
      const [kart] = await kartCek(1);
      kartEkle('krupiye', kart);
    }
    bitir();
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
    if (bahis <= 0) return; // bakiye en küçük bahse (10) yetmiyor
    await hamle(
      ['BAHIS'],
      async () => {
        yay({ tur: 'mesgul', mesgul: true });
        bakiyeYaz(bakiye - bahis);
        toplamBahis = bahis;
        aktifElYaz({ bahis, tarih: simdi().toISOString() });
        sonBahisYaz(bahis);
        oyuncu = [];
        krupiye = [];
        krupiyeKapali = true;
        durumuAyarla('DAGITIM');

        const [o1, k1, o2, k2] = await kartCek(4);
        kartEkle('oyuncu', o1);
        kartEkle('krupiye', k1);
        kartEkle('oyuncu', o2);
        kartEkle('krupiye', k2, true);

        // Krupiyenin açık kartı As/10 ise blackjack kontrolü; oyuncu blackjack'i de eli bitirir
        if ((krupiyeKontrolEtmeli(k1) && blackjackMi(krupiye)) || blackjackMi(oyuncu)) {
          bitir();
          return;
        }
        durumuAyarla('OYUNCU');
      },
      () => {
        // Dağıtım başarısız: hiç kart gelmedi, bahis iade edilir
        bakiyeYaz(bakiyeAl() + toplamBahis);
        aktifElSil();
        oyuncu = [];
        krupiye = [];
        durumuAyarla('BAHIS');
      },
    );
  }

  async function kartAl() {
    await hamle(['OYUNCU'], async () => {
      yay({ tur: 'mesgul', mesgul: true });
      const [kart] = await kartCek(1);
      kartEkle('oyuncu', kart);
      const toplam = elDegeri(oyuncu).toplam;
      if (toplam > 21) bitir();
      else if (toplam === 21) await krupiyeOyna();
    });
  }

  // KRUPIYE durumunda da çağrılabilir: krupiye çekerken hata olduysa kaldığı yerden devam eder.
  async function dur() {
    await hamle(['OYUNCU', 'KRUPIYE'], async () => {
      yay({ tur: 'mesgul', mesgul: true });
      await krupiyeOyna();
    });
  }

  async function ikiyeKatla() {
    if (!doubleYapilabilirMi(oyuncu.length, toplamBahis, bakiyeAl())) return;
    await hamle(['OYUNCU'], async () => {
      yay({ tur: 'mesgul', mesgul: true });
      const [kart] = await kartCek(1); // önce kart; çekilemezse bahis değişmez
      bakiyeYaz(bakiyeAl() - toplamBahis);
      toplamBahis *= 2;
      aktifElYaz({ bahis: toplamBahis, tarih: simdi().toISOString() });
      yay({ tur: 'bahis', bahis: toplamBahis });
      kartEkle('oyuncu', kart);
      if (elDegeri(oyuncu).toplam > 21) bitir();
      else await krupiyeOyna();
    });
  }

  async function siradakiEl() {
    await hamle(['SONUC'], async () => {
      try {
        await gerekirseKaristir();
      } catch {
        /* karıştırılamadıysa mevcut desteyle devam */
      }
      oyuncu = [];
      krupiye = [];
      krupiyeKapali = true;
      toplamBahis = 0;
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
    get oyuncuKartlari() { return [...oyuncu]; },
    get krupiyeKartlari() { return [...krupiye]; },
    get krupiyeKapaliMi() { return krupiyeKapali; },
    get bahis() { return toplamBahis; },
    dinle(fonksiyon) { dinleyiciler.push(fonksiyon); },
    yeniEl,
    kartAl,
    dur,
    ikiyeKatla,
    siradakiEl,
    yarimKalanEliKapat,
  };
}
