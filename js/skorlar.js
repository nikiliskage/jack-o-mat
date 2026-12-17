// skorlar.js — skorlar.html: Blackjack el geçmişi ve HiJack koşu geçmişi, iki sekmede.
// Satırlar createElement ile oluşturulur; sonuç filtresi (change) ve oyuncu araması (input) birlikte uygulanır.
import {
  gecmisAl, gecmisiTemizle, enYuksekBakiyeAl, oyuncuAdiAl, sifirlamaSayisiAl, hijackGecmisAl, hijackGecmisiTemizle, hijackEnIyiAl,
} from './depo.js';
import { istatistikHesapla, gecmisiSuz, oranSeviyesi, hijackIstatistik, hijackGecmisiSuz } from './istatistik.js';
import { oranGoster } from './efektler.js';
import { bildirimGoster } from './ortak.js';
import { sekmeleriKur } from './sekmeler.js';
import { HACKLER } from './hijack-kurallar.js';

const sayiBicimi = new Intl.NumberFormat('tr-TR');
const tarihBicimi = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
const $ = (id) => document.getElementById(id);
const SONUC_ADLARI = { kazanc: 'Kazanç', kayip: 'Kayıp', berabere: 'Berabere' };
let gosterilenOran = null; // aynı oran her aramada yeniden canlandırılmasın

function hucre(metin, sinif) {
  const td = document.createElement('td');
  td.textContent = metin;
  if (sinif) td.className = sinif;
  return td;
}

function isaretli(sayi) {
  if (sayi > 0) return `+${sayiBicimi.format(sayi)}`;
  // Piksel yazı tipinde uzun eksi (−) yok; düz tire kullanılır
  if (sayi < 0) return `-${sayiBicimi.format(-sayi)}`;
  return '0';
}

function satirOlustur(kayit) {
  const satir = document.createElement('tr');
  const tarih = new Date(kayit.tarih);
  satir.append(
    hucre(Number.isNaN(tarih.getTime()) ? '—' : tarihBicimi.format(tarih)),
    hucre(kayit.oyuncu || 'Oyuncu'),
    hucre(sayiBicimi.format(kayit.bahis ?? 0), 'sayi'),
  );
  // Sonuç rozeti: renk + metin (yalnızca renge dayanmaz)
  const sonucHucresi = document.createElement('td');
  const rozet = document.createElement('span');
  rozet.className = `rozet rozet-${kayit.sonuc}`;
  rozet.textContent = (SONUC_ADLARI[kayit.sonuc] ?? '—') + (kayit.blackjackMi ? ' · BJ' : '') + (kayit.bolunduMu ? ' · Bölünmüş' : '');
  sonucHucresi.append(rozet);
  satir.append(
    sonucHucresi,
    hucre(kayit.oyuncuToplam ?? '—', 'sayi'),
    hucre(kayit.krupiyeToplam ?? '—', 'sayi'),
    hucre(isaretli(Number(kayit.net) || 0), `sayi ${kayit.net > 0 ? 'artida' : kayit.net < 0 ? 'ekside' : ''}`),
  );
  return satir;
}

function istatistikleriYaz(gecmis) {
  const ist = istatistikHesapla(gecmis);
  $('istToplamEl').textContent = sayiBicimi.format(ist.toplamEl);
  const oranAnahtari = `${ist.kazanmaOrani}/${ist.toplamEl}`;
  if (oranAnahtari !== gosterilenOran) {
    gosterilenOran = oranAnahtari;
    oranGoster($('istOran'), ist.kazanmaOrani, oranSeviyesi(ist.kazanmaOrani, ist.toplamEl));
  }
  $('istEnYuksek').textContent = sayiBicimi.format(enYuksekBakiyeAl());
  $('istNet').textContent = isaretli(ist.netKazanc);
  $('istSifirlama').textContent = `${sayiBicimi.format(sifirlamaSayisiAl())} kez`;
}

function tabloyuCiz() {
  const gecmis = gecmisAl();
  const suzulmus = gecmisiSuz(gecmis, $('sonucFiltresi').value, $('oyuncuArama').value);
  $('gecmisGovdesi').replaceChildren(...suzulmus.map(satirOlustur));

  const bosMu = suzulmus.length === 0;
  $('bosDurum').hidden = !bosMu;
  $('gecmisTablosu').hidden = bosMu;
  $('bosDurumMetni').textContent = gecmis.length === 0 ? 'Henüz el oynanmadı — masaya otur!' : 'Eşleşen kayıt yok.';
  $('bosDurumBaglantisi').hidden = gecmis.length !== 0;
  $('sonucSayisi').textContent = gecmis.length ? `${suzulmus.length} / ${gecmis.length} el gösteriliyor` : '';
  $('gecmisiTemizleDugmesi').disabled = gecmis.length === 0;
  istatistikleriYaz(gecmis);
}

// --- HiJack koşu geçmişi ---

const hackAdi = (id) => HACKLER.find((hack) => hack.id === id)?.ad ?? id;

function hijackSatiriOlustur(kayit) {
  const satir = document.createElement('tr');
  const tarih = new Date(kayit.tarih);
  const sonucHucresi = document.createElement('td');
  const rozet = document.createElement('span');
  rozet.className = `rozet ${kayit.kazandiMi ? 'rozet-kazanc' : kayit.yarida ? 'rozet-berabere' : 'rozet-kayip'}`;
  rozet.textContent = kayit.kazandiMi ? 'Tamamlandı' : kayit.yarida ? `Yarıda bırakıldı (${kayit.ulasilanKat}. kat)` : `${kayit.ulasilanKat}. katta bitti`;
  sonucHucresi.append(rozet);
  satir.append(
    hucre(Number.isNaN(tarih.getTime()) ? '—' : tarihBicimi.format(tarih)),
    hucre(kayit.oyuncu || 'Oyuncu'),
    sonucHucresi,
    hucre(`${kayit.gecilenKat ?? 0}/6`, 'sayi'),
    hucre(sayiBicimi.format(kayit.puan ?? 0), 'sayi'),
    hucre(kayit.odul > 0 ? `+${kayit.odul}` : '0', `sayi ${kayit.odul > 0 ? 'artida' : ''}`),
    hucre((kayit.hackler ?? []).map(hackAdi).join(', ') || '—', 'hack-hucresi'),
  );
  return satir;
}

function hijackTablosunuCiz() {
  const gecmis = hijackGecmisAl();
  const suzulmus = hijackGecmisiSuz(gecmis, $('hjSonucFiltresi').value, $('hjOyuncuArama').value);
  $('hjGecmisGovdesi').replaceChildren(...suzulmus.map(hijackSatiriOlustur));

  const bosMu = suzulmus.length === 0;
  $('hjBosDurum').hidden = !bosMu;
  $('hjGecmisTablosu').hidden = bosMu;
  $('hjBosDurumMetni').textContent = gecmis.length === 0 ? 'Henüz koşu yok — ilk katı tırman!' : 'Eşleşen koşu yok.';
  $('hjBosDurumBaglantisi').hidden = gecmis.length !== 0;
  $('hjSonucSayisi').textContent = gecmis.length ? `${suzulmus.length} / ${gecmis.length} koşu gösteriliyor` : '';
  $('hjGecmisiTemizleDugmesi').disabled = gecmis.length === 0;

  const ist = hijackIstatistik(gecmis);
  const enIyi = hijackEnIyiAl();
  $('hjIstKosu').textContent = sayiBicimi.format(ist.kosu);
  // En iyi koşu: büyük yazıyla kat, altında küçük yazıyla puan (tek satıra sığsın)
  const enIyiAlani = $('hjIstEnIyi');
  enIyiAlani.textContent = enIyi ? `${enIyi.kat}/6 kat` : '—';
  if (enIyi) {
    const alt = document.createElement('span');
    alt.className = 'istatistik-alt';
    alt.textContent = `${sayiBicimi.format(enIyi.puan)} puan`;
    enIyiAlani.append(alt);
  }
  $('hjIstTamam').textContent = sayiBicimi.format(ist.tamamlanan);
  $('hjIstOrtalama').textContent = sayiBicimi.format(ist.ortalamaKat);
  $('hjIstBilet').textContent = sayiBicimi.format(ist.toplamOdul);
}

// Arama kutularındaki örnek, oyuncunun kayıtlı adıdır (yoksa genel bir örnek)
$('oyuncuArama').placeholder = `ör. ${oyuncuAdiAl() || 'Ayşe'}`;
$('hjOyuncuArama').placeholder = $('oyuncuArama').placeholder;

$('sonucFiltresi').addEventListener('change', tabloyuCiz);
$('oyuncuArama').addEventListener('input', tabloyuCiz);
$('gecmisiTemizleDugmesi').addEventListener('click', () => {
  const onay = window.confirm('Tüm el geçmişi silinecek. Bakiye ve biletler korunur. Emin misin?');
  if (!onay) return;
  gecmisiTemizle();
  tabloyuCiz();
  bildirimGoster('El geçmişi temizlendi', 'basari');
});

$('hjSonucFiltresi').addEventListener('change', hijackTablosunuCiz);
$('hjOyuncuArama').addEventListener('input', hijackTablosunuCiz);
$('hjGecmisiTemizleDugmesi').addEventListener('click', () => {
  const onay = window.confirm('Tüm HiJack koşu geçmişi silinecek. En iyi koşu ve biletler korunur. Emin misin?');
  if (!onay) return;
  hijackGecmisiTemizle();
  hijackTablosunuCiz();
  bildirimGoster('Koşu geçmişi temizlendi', 'basari');
});

tabloyuCiz();
hijackTablosunuCiz();
sekmeleriKur(document.querySelector('.mod-sekmeleri'));
