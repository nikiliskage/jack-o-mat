// Kart adları ve semboller (saf fonksiyonlar) için testler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kartAdi, kartSembolu, kartEtiketi } from '../js/kart-cizim.js';

test('kart_adlari', () => {
  assert.equal(kartAdi({ deger: 'ACE', renk: 'SPADES' }), 'Maça Ası');
  assert.equal(kartAdi({ deger: '10', renk: 'HEARTS' }), 'Kupa 10');
  assert.equal(kartAdi({ deger: 'KING', renk: 'DIAMONDS' }), 'Karo Papazı');
  assert.equal(kartAdi({ deger: 'QUEEN', renk: 'CLUBS' }), 'Sinek Kızı');
  assert.equal(kartAdi({ deger: 'JACK', renk: 'SPADES' }), 'Maça Valesi');
  assert.equal(kartAdi({ deger: '7', renk: 'CLUBS' }), 'Sinek 7');
});

test('semboller_ve_etiketler', () => {
  assert.equal(kartSembolu('SPADES'), '♠');
  assert.equal(kartSembolu('HEARTS'), '♥');
  assert.equal(kartSembolu('DIAMONDS'), '♦');
  assert.equal(kartSembolu('CLUBS'), '♣');
  assert.equal(kartEtiketi('ACE'), 'A');
  assert.equal(kartEtiketi('10'), '10');
  assert.equal(kartEtiketi('KING'), 'K');
  assert.equal(kartEtiketi('QUEEN'), 'Q');
  assert.equal(kartEtiketi('JACK'), 'J');
});
