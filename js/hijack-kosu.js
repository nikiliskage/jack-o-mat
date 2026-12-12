// hijack-kosu.js — HiJack koşusunun durum makinesi. DOM'a dokunmaz; kart destesi dışarıdan verilir.
// Durumlar: HAZIR (el bekliyor) -> OYUNCU -> (el biter) -> HAZIR | MARKET | BITTI | KAZANDI
// Kurallar ve puanlama hijack-kurallar.js'te; burada yalnızca akış ve koşunun durumu tutulur.
import { krupiyeCekmeli } from './kurallar.js';
import {
  KAT_SAYISI, YUVA_SAYISI, KARA_PARA_KREDISI, katKurallari, oyuncuToplami, elSonucu, elPuani, krediHesapla,
  marketSunumu, kosuOdulu,
} from './hijack-kurallar.js';
import {
  biletAl, biletYaz, hijackEnIyiAl, hijackEnIyiYaz, hijackGecmiseEkle, oyuncuAdiAl, hijackAktifAl, hijackAktifYaz,
  hijackAktifSil, hijackSecenekleriSil,
} from './depo.js';

/**
 * Sayfa koşu ortasında kapanmışsa o koşuyu "yarıda bırakıldı" olarak geçmişe yazar (bilet verilmez).
 * Başlangıç seçenekleri değişmez: yenileyerek daha iyi hack çekmek ya da kötü koşuyu silmek mümkün olmaz.
 * Kayıt yoksa null döner.
 */
export function yarimKalanKosuyuKapat(simdi = () => new Date()) {
  const aktif = hijackAktifAl();
  if (!aktif) return null;
  hijackAktifSil();
  const kayit = { ...aktif, tarih: simdi().toISOString(), odul: 0, kazandiMi: false, yarida: true };
  hijackGecmiseEkle(kayit);
  return kayit;
}

/**
 * Yeni bir koşu oluşturur.
 * desteOlustur: karıştırılmış kart dizisi döndüren fonksiyon (her çağrıda yeni deste).
 * yenilemeEsigi: el bitince destede bundan az kart kaldıysa deste yenilenir.
 * baslangicHackleri: koşu başında seçilen ücretsiz hack (arayüz) ya da testlerin hack'leri.
 * baslangicKati: yalnızca testlerde kullanılır.
 */
export function kosuOlustur({
  desteOlustur, rastgele = Math.random, simdi = () => new Date(), yenilemeEsigi = 30,
  baslangicKati = 1, baslangicHackleri = [],
}) {
  let deste = desteOlustur();
  let durum = 'HAZIR';
  let kat = baslangicKati;
  let hackler = [...baslangicHackleri];
  let kredi = 0;
  let puan = 0; // bu katın puanı
  let toplamPuan = 0; // bütün koşunun puanı (en iyi kayıt için)
  let elNo = 0;
  let seri = 0;
  let ikinciSansKullanildi = false;
  let gecilenKat = 0;
  let oyuncu = [];
  let krupiye = [];
  let krupiyeKapali = true;
  let ikiyeKatlandi = false;
  let market = [];
  let kaldirilanlar = []; // bu markette kaldırılan hack'ler: marketten çıkana kadar geri alınabilir
  let sonEl = null;
  let odul = null;
  const katGecmisi = []; // koşu sonu özeti için: her katın puanı, hedefi, sonucu
  const dinleyiciler = [];

  const kurallar = () => katKurallari(kat, hackler);
  const yay = (olay) => dinleyiciler.forEach((fn) => fn(olay));

  // Süren koşunun özeti saklanır; koşu normal biterse silinir (bkz. yarimKalanKosuyuKapat)
  function aktifiKaydet() {
    hijackAktifYaz({
      oyuncu: oyuncuAdiAl() || 'Oyuncu', ulasilanKat: kat, gecilenKat, puan: toplamPuan, hackler: [...hackler],
    });
  }

  function durumuAyarla(yeni) {
    durum = yeni;
    yay({ tur: 'durum', durum });
  }

  // Desteden bir kart; deste boşaldıysa yenisi oluşturulur (el kesilmez)
  function cek() {
    if (deste.length === 0) deste = desteOlustur();
    return deste.shift();
  }

  function kartVer(kime, kapaliMi = false) {
    const kart = cek();
    (kime === 'oyuncu' ? oyuncu : krupiye).push(kart);
    yay({ tur: 'kart', kime, kart, kapaliMi });
  }

  function kapaliyiAc() {
    if (!krupiyeKapali) return;
    krupiyeKapali = false;
    yay({ tur: 'krupiyeAcildi', kart: krupiye[1] });
  }

  function kosuyuBitir(son) {
    hijackAktifSil();
    hijackSecenekleriSil(); // normal bitiş: bir sonraki koşuda yeni başlangıç üçlüsü
    odul = kosuOdulu(gecilenKat);
    biletYaz(biletAl() + odul);
    const tarih = simdi().toISOString();
    const eski = hijackEnIyiAl();
    const yeniRekor = !eski || gecilenKat > eski.kat || (gecilenKat === eski.kat && toplamPuan > eski.puan);
    if (yeniRekor) hijackEnIyiYaz({ kat: gecilenKat, puan: toplamPuan, tarih });
    hijackGecmiseEkle({
      tarih, oyuncu: oyuncuAdiAl() || 'Oyuncu', ulasilanKat: kat, gecilenKat,
      puan: toplamPuan, odul, kazandiMi: son === 'KAZANDI', hackler: [...hackler],
    });
    durumuAyarla(son);
    yay({
      tur: 'kosuSonu', kazandiMi: son === 'KAZANDI', gecilenKat, odul, toplamPuan, yeniRekor,
      katlar: katGecmisi.map((kayit) => ({ ...kayit })), hackler: [...hackler],
    });
  }

  function katiBitir() {
    const { hedef, patron } = kurallar();
    katGecmisi.push({ kat, hedef, puan, gecildi: puan >= hedef, patron: Boolean(patron) });
    if (puan >= hedef) {
      gecilenKat = kat;
      yay({ tur: 'katSonu', gecildi: true, kat, puan, hedef });
      if (kat === KAT_SAYISI) {
        kosuyuBitir('KAZANDI');
        return;
      }
      kredi += krediHesapla(puan, hedef) + (hackler.includes('karaPara') ? KARA_PARA_KREDISI : 0);
      market = marketSunumu(hackler, rastgele);
      durumuAyarla('MARKET');
    } else {
      yay({ tur: 'katSonu', gecildi: false, kat, puan, hedef });
      kosuyuBitir('BITTI');
    }
  }

  // Eli bitirir: sonuç, İkinci Şans, seri, puan; katın son eliyse kat sonuna geçer
  function eliBitir() {
    kapaliyiAc();
    const sonuc = elSonucu(oyuncu, krupiye, kurallar());
    let kurtarildi = false;
    if (sonuc.sonuc === 'kayip' && hackler.includes('ikinciSans') && !ikinciSansKullanildi) {
      sonuc.sonuc = 'berabere';
      ikinciSansKullanildi = true;
      kurtarildi = true;
    }
    seri = sonuc.sonuc === 'kazanc' ? seri + 1 : 0;
    const { puan: elinPuani, dokum } = elPuani(
      { ...sonuc, oyuncuKartlari: oyuncu, ikiyeKatlandiMi: ikiyeKatlandi, seri }, hackler,
    );
    if (kurtarildi) dokum.unshift({ ad: 'İkinci Şans', deger: 'kayıp → beraberlik' });
    puan += elinPuani;
    toplamPuan += elinPuani;
    elNo++;
    sonEl = { ...sonuc, puan: elinPuani, dokum, ikinciSans: kurtarildi };
    yay({ tur: 'elSonu', ...sonEl });
    // Deste sonraki elden önce yenilenir: Önsezi'nin gösterdiği kart gerçekten gelecek karttır
    if (deste.length < yenilemeEsigi) deste = desteOlustur();
    if (elNo >= kurallar().elSayisi) katiBitir();
    else durumuAyarla('HAZIR');
    if (durum !== 'BITTI' && durum !== 'KAZANDI') aktifiKaydet();
  }

  function krupiyeOynasin() {
    kapaliyiAc();
    const { krupiyeEsigi, asDegeri } = kurallar();
    while (krupiyeCekmeli(krupiye, krupiyeEsigi, { asDegeri })) kartVer('krupiye');
    eliBitir();
  }

  function elDagit() {
    if (durum !== 'HAZIR') return;
    oyuncu = [];
    krupiye = [];
    krupiyeKapali = true;
    ikiyeKatlandi = false;
    sonEl = null;
    durumuAyarla('OYUNCU');
    kartVer('oyuncu');
    kartVer('krupiye');
    kartVer('oyuncu');
    kartVer('krupiye', true);
    // Oyuncu blackjack yaptıysa el hemen biter
    if (elSonucu(oyuncu, krupiye, kurallar()).blackjackMi) eliBitir();
  }

  function kartAl() {
    if (durum !== 'OYUNCU') return;
    kartVer('oyuncu');
    const toplam = oyuncuToplami(oyuncu, kurallar());
    if (toplam > 21) eliBitir();
    else if (toplam === 21) krupiyeOynasin();
  }

  function dur() {
    if (durum !== 'OYUNCU') return;
    krupiyeOynasin();
  }

  function ikiyeKatla() {
    if (durum !== 'OYUNCU' || oyuncu.length !== 2) return;
    ikiyeKatlandi = true;
    kartVer('oyuncu');
    if (oyuncuToplami(oyuncu, kurallar()) > 21) eliBitir();
    else krupiyeOynasin();
  }

  /** Marketten hack alır; yuvalar doluysa önce bir hack kaldırılmalıdır (marketKaldir). */
  function marketAl(hackId) {
    const hack = market.find((h) => h.id === hackId);
    if (durum !== 'MARKET' || !hack) return { basarili: false, hata: 'sunulmuyor' };
    if (kredi < hack.fiyat) return { basarili: false, hata: 'yetersiz-kredi' };
    if (hackler.length >= YUVA_SAYISI) return { basarili: false, hata: 'yuva-dolu' };
    kredi -= hack.fiyat;
    hackler.push(hack.id);
    market = market.filter((h) => h.id !== hackId);
    aktifiKaydet();
    yay({ tur: 'durum', durum });
    return { basarili: true, hata: '' };
  }

  /** Markette bir hack'i yuvadan kaldırır (kredi geri gelmez). Başarılıysa true döner. */
  function marketKaldir(hackId) {
    if (durum !== 'MARKET' || !hackler.includes(hackId)) return false;
    hackler = hackler.filter((id) => id !== hackId);
    kaldirilanlar.push(hackId);
    aktifiKaydet();
    return true;
  }

  /** Bu markette kaldırılan hack'i, boş yuva varsa geri koyar: yanlış seçim cezalandırılmaz. */
  function marketGeriAl(hackId) {
    if (durum !== 'MARKET' || !kaldirilanlar.includes(hackId) || hackler.length >= YUVA_SAYISI) return false;
    kaldirilanlar = kaldirilanlar.filter((id) => id !== hackId);
    hackler.push(hackId);
    aktifiKaydet();
    return true;
  }

  /** Marketten çıkıp sonraki kata geçer: kat puanı, el sayısı, seri ve İkinci Şans sıfırlanır. */
  function marketDevam() {
    if (durum !== 'MARKET') return;
    kat++;
    puan = 0;
    elNo = 0;
    seri = 0;
    ikinciSansKullanildi = false;
    market = [];
    kaldirilanlar = [];
    aktifiKaydet();
    durumuAyarla('HAZIR');
  }

  aktifiKaydet();

  return {
    get durum() { return durum; },
    get kat() { return kat; },
    get elNo() { return elNo; },
    get elSayisi() { return kurallar().elSayisi; },
    get hedef() { return kurallar().hedef; },
    get kurallar() { return kurallar(); },
    get puan() { return puan; },
    get toplamPuan() { return toplamPuan; },
    get kredi() { return kredi; },
    get seri() { return seri; },
    get hackler() { return [...hackler]; },
    get market() { return [...market]; },
    get oyuncuKartlari() { return [...oyuncu]; },
    get krupiyeKartlari() { return [...krupiye]; },
    get krupiyeKapaliMi() { return krupiyeKapali; },
    get kapaliKartGorunurMu() { return hackler.includes('sizinti'); },
    get sonrakiKart() { return hackler.includes('onsezi') ? deste[0] ?? null : null; },
    get ikiyeKatlanabilirMi() { return durum === 'OYUNCU' && oyuncu.length === 2; },
    get sonEl() { return sonEl; },
    get odul() { return odul; },
    get gecilenKat() { return gecilenKat; },
    get katGecmisi() { return katGecmisi.map((kayit) => ({ ...kayit })); },
    dinle(fn) { dinleyiciler.push(fn); },
    elDagit,
    kartAl,
    dur,
    ikiyeKatla,
    marketAl,
    marketKaldir,
    marketGeriAl,
    marketDevam,
  };
}
