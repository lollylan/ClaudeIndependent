import test from 'node:test';
import assert from 'node:assert/strict';

import { vereinfachen, suchWoerter, passtZurSuche, suchStand, SUCHE_AB } from '../assets/js/suche.js';
import { katalogEintrag } from '../assets/js/katalog.js';

test('vereinfachen: klein, ohne Akzente, ß als ss', () => {
  assert.equal(vereinfachen('Feuerlöscher'), 'feuerloscher');
  assert.equal(vereinfachen('FEUERLÖSCHER'), 'feuerloscher');
  assert.equal(vereinfachen('Größe'), 'grosse');
  assert.equal(vereinfachen(null), '');
});

test('suchWoerter zerlegt an Leerzeichen und Kommas', () => {
  assert.deepEqual(suchWoerter('  MTK,  Raum 2 '), ['mtk', 'raum', '2']);
  assert.deepEqual(suchWoerter('   '), []);
});

test('passtZurSuche: Bezeichnung, Notiz, Katalogtitel und Quelle; alle Wörter müssen passen', () => {
  const k = katalogEintrag('feuerloescher');
  assert.ok(k, 'Katalogeintrag Feuerlöscher fehlt');
  const p = { titel: 'Löscher Flur', notiz: 'Firma Brandschutz', katalogId: k.id };
  assert.equal(passtZurSuche(p, k, []), true);
  assert.equal(passtZurSuche(p, k, suchWoerter('flur')), true);
  assert.equal(passtZurSuche(p, k, suchWoerter('brandschutz')), true);
  assert.equal(passtZurSuche(p, k, suchWoerter('feuerloscher')), true, 'ursprünglicher Katalogtitel');
  assert.equal(passtZurSuche(p, k, suchWoerter('asr')), true, 'Quelle');
  assert.equal(passtZurSuche(p, k, suchWoerter('flur keller')), false);
  const eigene = { titel: 'Wartungsvertrag Klimaanlage', notiz: '' };
  assert.equal(passtZurSuche(eigene, null, suchWoerter('klima')), true);
  assert.equal(passtZurSuche(eigene, null, suchWoerter('asr')), false);
});

test('passtZurSuche kennt MTK und STK', () => {
  const p = { titel: 'Blutdruck Sprechzimmer 2', notiz: '' };
  assert.equal(passtZurSuche(p, { titel: 'Messtechnische Kontrolle (z. B. Blutdruckmessgeräte)', grundlage: 'MPBetreibV' }, suchWoerter('mtk sprechzimmer')), true);
  assert.equal(passtZurSuche({ titel: 'Sicherheitstechnische Kontrolle Defi', notiz: '' }, null, suchWoerter('STK')), true);
  assert.equal(passtZurSuche({ titel: 'Feuerlöscher', notiz: '' }, null, suchWoerter('mtk')), false);
});

test('suchStand nennt Treffer, ohne Suchtext nichts', () => {
  assert.equal(suchStand(18, 18, ''), '');
  assert.equal(suchStand(18, 18, '  '), '');
  assert.equal(suchStand(0, 18, ' xyz '), 'Keine Pflicht passt zu „xyz“.');
  assert.equal(suchStand(1, 18, 'mtk'), '1 von 18 Pflichten passt.');
  assert.equal(suchStand(3, 18, 'mtk'), '3 von 18 Pflichten passen.');
  assert.equal(suchStand(18, 18, 'a'), 'Alle 18 Pflichten passen.');
  assert.ok(SUCHE_AB > 1);
});
