// tema-erken.js — Sayfa çizilmeden önce tema sınıfını <html>'e ekler (renk yanıp sönmesini önler).
// Modül değil, <head>'de normal script olarak yüklenir. Kayıtlı tercih yoksa sistem temasına bakar.
(function temayiErkenUygula() {
  var tema = null;
  try {
    tema = JSON.parse(localStorage.getItem('bj_tema'));
  } catch (hata) {
    tema = null;
  }
  if (tema !== 'acik' && tema !== 'koyu') {
    var acikMi = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    tema = acikMi ? 'acik' : 'koyu';
  }
  document.documentElement.classList.add(tema === 'acik' ? 'tema-acik' : 'tema-koyu');
  // JavaScript çalışıyor: logo yazısı harf harf düşene kadar gizli kalır (sayfa açılırken yanıp sönmesin)
  document.documentElement.classList.add('js');
})();
