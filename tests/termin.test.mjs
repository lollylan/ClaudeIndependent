import test from 'node:test';
import assert from 'node:assert/strict';

import * as D from '../assets/js/datum.js';
import { normalisieren, erledigungEintragen, terminNachNeuemDatum, mehrereEintragen, zusammenfuehren, ausKatalog, eigenePflicht, weiteresExemplar, VERSION } from '../assets/js/store.js';
import { katalogEintrag } from '../assets/js/katalog.js';
import { druckZeilen } from '../assets/js/druck.js';

const tag = (s) => D.parseISO(s);
const pflicht = (extra = {}) => ({ ...ausKatalog(katalogEintrag('feuerloescher')), zuletzt: '2024-12-01', ...extra });

test('Speicherformat 9: ältere Stände bekommen termin null, ungültige Werte fallen weg', () => {
  assert.equal(VERSION, 9);
  const alt = normalisieren({ version: 8, pflichten: [{ id: 'a', titel: 'A', intervallMonate: 12, zuletzt: '2025-01-01' }] });
  assert.equal(alt.pflichten[0].termin, null);
  assert.equal(alt.pflichten[0].zuletzt, '2025-01-01');
  const roh = (termin) => normalisieren({ pflichten: [{ id: 'a', titel: 'A', intervallMonate: 12, termin }] }).pflichten[0].termin;
  assert.equal(roh('2027-01-14'), '2027-01-14');
  assert.equal(roh('2027-02-30'), null);
  assert.equal(roh('0027-01-14'), null);
  assert.equal(roh('<script>'), null);
  assert.equal(roh(42), null);
});

test('Neue Pflichten und Exemplare beginnen ohne Termin', () => {
  assert.equal(ausKatalog(katalogEintrag('stk')).termin, null);
  assert.equal(eigenePflicht('Wartung', 12).termin, null);
  const p = { ...ausKatalog(katalogEintrag('stk')), termin: '2027-01-14' };
  assert.equal(weiteresExemplar([p], p.id).termin, null);
});

test('terminSatz: kommend, heute, morgen, vorbei', () => {
  const heute = tag('2026-12-29');
  assert.equal(D.terminSatz(null, heute), null);
  assert.equal(D.terminSatz('quatsch', heute), null);
  assert.deepEqual(D.terminSatz('2027-01-14', heute), { text: 'Termin vereinbart am 14.01.2027, in 16 Tagen', vorbei: false });
  assert.deepEqual(D.terminSatz('2026-12-29', heute), { text: 'Termin vereinbart für heute', vorbei: false });
  assert.deepEqual(D.terminSatz('2026-12-30', heute), { text: 'Termin vereinbart für morgen, 30.12.2026', vorbei: false });
  const vorbei = D.terminSatz('2026-12-20', heute);
  assert.equal(vorbei.vorbei, true);
  assert.equal(vorbei.text, 'Termin am 20.12.2026 vorbei, noch keine Erledigung eingetragen');
});

test('Termin ändert weder Stichtag noch Status', () => {
  const heute = tag('2026-12-29');
  const ohne = pflicht();
  const mit = pflicht({ termin: '2027-01-14' });
  assert.equal(D.toISO(D.faelligAm(mit)), D.toISO(D.faelligAm(ohne)));
  assert.equal(D.status(mit, heute), D.status(ohne, heute));
  assert.equal(D.status(mit, heute), 'ueberfaellig');
});

test('Eine neue letzte Erledigung räumt den Termin ab, ein Nachtrag nicht', () => {
  const p = pflicht({ termin: '2027-01-14' });
  assert.equal(erledigungEintragen(p, '2026-12-29').termin, null);
  assert.equal(erledigungEintragen({ ...p, zuletzt: null }, '2026-12-29').termin, null);
  assert.equal(erledigungEintragen(p, '2022-12-01').art, 'nachgetragen');
  assert.equal(erledigungEintragen(p, '2022-12-01').termin, '2027-01-14');
  assert.equal(erledigungEintragen(p, '2024-12-01').termin, '2027-01-14');
  assert.equal(erledigungEintragen(pflicht(), '2026-12-29').termin, null);
});

test('Sammeleingabe räumt Termine nur bei eingetragenen Pflichten ab', () => {
  const a = pflicht({ id: 'a', termin: '2027-01-14' });
  const b = pflicht({ id: 'b', termin: '2027-01-20', zuletzt: '2026-12-29' });
  const c = pflicht({ id: 'c', termin: '2027-02-01' });
  const { pflichten } = mehrereEintragen([a, b, c], ['a', 'b'], '2026-12-29');
  assert.deepEqual(pflichten.map((p) => p.termin), [null, '2027-01-20', '2027-02-01']);
});

test('Karten und feste Daten: Termin entfällt erst, wenn das Datum nach hinten rückt', () => {
  const karte = { ...ausKatalog(katalogEintrag('ehba')), gueltigBis: '2027-03-31', termin: '2027-01-14' };
  assert.equal(terminNachNeuemDatum(karte, '2032-03-31'), null);
  assert.equal(terminNachNeuemDatum(karte, '2027-02-28'), '2027-01-14');
  assert.equal(terminNachNeuemDatum(karte, null), '2027-01-14');
  assert.equal(terminNachNeuemDatum({ ...karte, gueltigBis: null }, '2032-03-31'), null);
  assert.equal(terminNachNeuemDatum({ ...karte, termin: null }, '2032-03-31'), null);
});

test('Zusammenführen: Der Termin gehört zur Seite mit der aktuellen Erledigung', () => {
  const basis = { ...pflicht({ id: 'x' }), verlauf: [] };
  const z = (hier, datei) => zusammenfuehren([{ ...basis, ...hier }], [{ ...basis, ...datei }]).pflichten[0].termin;
  // Gleicher Stand: hier zuerst, sonst aus der Datei.
  assert.equal(z({ termin: '2027-01-14' }, { termin: '2027-02-01' }), '2027-01-14');
  assert.equal(z({ termin: null }, { termin: '2027-02-01' }), '2027-02-01');
  // Die Datei kennt eine spätere Erledigung: Der Termin von hier war dort schon erledigt.
  assert.equal(z({ termin: '2027-01-14' }, { zuletzt: '2026-12-20' }), null);
  // Hier steht die spätere Erledigung: Ein Termin aus der älteren Datei kommt nicht zurück.
  assert.equal(z({ zuletzt: '2026-12-20' }, { termin: '2027-01-14' }), null);
  const r = zusammenfuehren([{ ...basis, termin: '2027-01-14' }], [{ ...basis }]);
  assert.deepEqual(r.namen.hierMehr, [basis.titel]);
  const r2 = zusammenfuehren([{ ...basis }], [{ ...basis, termin: '2027-01-14' }]);
  assert.deepEqual(r2.namen.aktualisiert, [basis.titel]);
});

test('Druckblatt nennt den Termin, ohne den Stand zu ändern', () => {
  const heute = tag('2026-12-29');
  const [zeile] = druckZeilen([pflicht({ termin: '2027-01-14' })], heute);
  assert.equal(zeile.termin, '14.01.2027');
  assert.equal(zeile.stand, 'überfällig');
  assert.equal(druckZeilen([pflicht()], heute)[0].termin, '');
});
