// skorlar.js — skorlar.html: localStorage'daki el geçmişini tablo olarak listeler.
// Satırlar createElement ile oluşturulur; sonuç filtresi (change) ve oyuncu araması (input) birlikte uygulanır.
import { gecmisAl, gecmisiTemizle, enYuksekBakiyeAl, oyuncuAdiAl } from './depo.js';
import { istatistikHesapla, gecmisiSuz, oranSeviyesi } from './istatistik.js';
import { oranGoster } from './efektler.js';
import { bildirimGoster } from './ortak.js';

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
  rozet.textContent = (SONUC_ADLARI[kayit.sonuc] ?? '—') + (kayit.blackjackMi ? ' · BJ' : '');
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
  $('istBilet').textContent = sayiBicimi.format(ist.toplamBilet);
}

function tabloyuCiz() {
  const gecmis = gecmisAl();
  const suzulmus = gecmisiSuz(gecmis, $('sonucFiltresi').value, $('oyuncuArama').value);
  $('gecmisGovdesi').replaceChildren(...suzulmus.map(satirOlustur));

  const bosMu = suzulmus.length === 0;
  $('bosDurum').hidden = !bosMu;
  document.querySelector('.tablo-kapsayici').hidden = bosMu;
  $('bosDurumMetni').textContent = gecmis.length === 0 ? 'Henüz el oynanmadı — masaya otur!' : 'Eşleşen kayıt yok.';
  $('bosDurumBaglantisi').hidden = gecmis.length !== 0;
  $('sonucSayisi').textContent = gecmis.length ? `${suzulmus.length} / ${gecmis.length} el gösteriliyor` : '';
  $('gecmisiTemizleDugmesi').disabled = gecmis.length === 0;
  istatistikleriYaz(gecmis);
}

// Arama kutusundaki örnek, oyuncunun kayıtlı adıdır (yoksa genel bir örnek)
$('oyuncuArama').placeholder = `ör. ${oyuncuAdiAl() || 'Ayşe'}`;

$('sonucFiltresi').addEventListener('change', tabloyuCiz);
$('oyuncuArama').addEventListener('input', tabloyuCiz);
$('gecmisiTemizleDugmesi').addEventListener('click', () => {
  const onay = window.confirm('Tüm el geçmişi silinecek. Bakiye ve biletler korunur. Emin misin?');
  if (!onay) return;
  gecmisiTemizle();
  tabloyuCiz();
  bildirimGoster('El geçmişi temizlendi', 'basari');
});

tabloyuCiz();
