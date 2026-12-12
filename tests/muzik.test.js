// Müzik modülü: nota çözümleme, parçaların yapısı, tercih ve ses motoru yokken sessiz çalışma.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { notaFrekansi, PARCALAR, muzikAcikMi, muzigiAyarla, muzikCal, muzikDurdur, calinabilirMi } from '../js/muzik.js';
import { _testIcinSifirla } from '../js/depo.js';

beforeEach(() => _testIcinSifirla());

test('nota_frekansi', () => {
  assert.equal(notaFrekansi('A4'), 440);
  assert.equal(Math.round(notaFrekansi('C4')), 262);
  assert.equal(Math.round(notaFrekansi('F#2')), 92);
  assert.equal(Math.round(notaFrekansi('E2')), 82);
  assert.equal(notaFrekansi('.'), null);
});

test('iki_ozgun_parca_var', () => {
  assert.deepEqual(Object.keys(PARCALAR).sort(), ['blackjack', 'hijack']);
  for (const parca of Object.values(PARCALAR)) {
    assert.ok(parca.ad && parca.bpm > 60);
  }
});

test('parcalarin_kanallari_ayni_uzunlukta_ve_notalari_gecerli', () => {
  for (const [ad, parca] of Object.entries(PARCALAR)) {
    const uzunluklar = parca.kanallar.map((kanal) => kanal.adimlar.length);
    uzunluklar.push(parca.davul.length);
    assert.equal(new Set(uzunluklar).size, 1, `${ad}: kanal uzunlukları farklı ${uzunluklar}`);
    assert.equal(uzunluklar[0] % 16, 0, `${ad}: ölçü 16 adımın katı değil`);
    for (const kanal of parca.kanallar) {
      for (const adim of kanal.adimlar) {
        if (adim !== '.' && adim !== '-') assert.ok(notaFrekansi(adim) > 20, `${ad}: geçersiz nota ${adim}`);
      }
    }
    for (const vurus of parca.davul) assert.ok(['.', 'k', 's', 'h'].includes(vurus), `${ad}: geçersiz davul ${vurus}`);
  }
});

test('muzik_tercihi_saklanir', () => {
  assert.equal(muzikAcikMi(), true);
  muzigiAyarla(false);
  assert.equal(muzikAcikMi(), false);
});

test('ses_motoru_yokken_muzik_hata_vermez', () => {
  assert.doesNotThrow(() => muzikCal('blackjack'));
  assert.doesNotThrow(() => muzikCal('olmayan'));
  assert.doesNotThrow(() => muzikDurdur());
});

test('muzik_sayfa_gizliyken_calmaz', () => {
  assert.equal(calinabilirMi('running'), true);
  assert.equal(calinabilirMi('suspended'), false); // ilk tıklama henüz yok
  globalThis.document = { hidden: true };
  try {
    assert.equal(calinabilirMi('running'), false);
    globalThis.document.hidden = false;
    assert.equal(calinabilirMi('running'), true);
  } finally {
    delete globalThis.document;
  }
  muzigiAyarla(false);
  assert.equal(calinabilirMi('running'), false);
});
