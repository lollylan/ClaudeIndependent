import test from 'node:test';
import assert from 'node:assert/strict';

import * as D from '../assets/js/datum.js';
import { KATALOG, BEREICHE } from '../assets/js/katalog.js';
import { normalisieren, ausKatalog } from '../assets/js/store.js';
import { alsICS } from '../assets/js/ics.js';
import { druckZeilen } from '../assets/js/druck.js';

const tag = (s) => D.parseISO(s);

test('addMonate kappt am Monatsende', () => {
  assert.equal(D.toISO(D.addMonate(tag('2026-01-31'), 1)), '2026-02-28');
  assert.equal(D.toISO(D.addMonate(tag('2024-01-31'), 1)), '2024-02-29');
  assert.equal(D.toISO(D.addMonate(tag('2026-11-22'), 12)), '2027-11-22');
  assert.equal(D.toISO(D.addMonate(tag('2026-11-30'), 3)), '2027-02-28');
});

test('Status richtet sich nach Tagen bis zur Fälligkeit', () => {
  const heute = tag('2026-11-22');
  const p = (zuletzt, intervallMonate = 12) => ({ zuletzt, intervallMonate });
  assert.equal(D.status(p(null), heute), 'offen');
  assert.equal(D.status(p('2025-11-21'), heute), 'ueberfaellig');
  assert.equal(D.status(p('2025-11-22'), heute), 'bald');
  assert.equal(D.status(p('2025-12-22'), heute), 'bald');
  assert.equal(D.status(p('2025-12-23'), heute), 'geplant');
});

test('relativ formuliert Abstände', () => {
  assert.equal(D.relativ(0), 'heute');
  assert.equal(D.relativ(1), 'morgen');
  assert.equal(D.relativ(12), 'in 12 Tagen');
  assert.equal(D.relativ(-5), 'seit 5 Tagen überfällig');
  assert.equal(D.relativ(365), 'in 12 Monaten');
  assert.equal(D.relativ(1826), 'in 5 Jahren');
});

test('Quartal und ISO-Prüfung', () => {
  const q = D.quartal(tag('2026-11-22'));
  assert.deepEqual([q.q, q.jahr, D.toISO(q.ende), q.tageRest], [4, 2026, '2026-12-31', 39]);
  assert.equal(D.istISO('2026-02-30'), false);
  assert.equal(D.istISO('2026-02-28'), true);
  assert.equal(D.istISO('22.11.2026'), false);
});

test('Katalog ist vollständig und eindeutig', () => {
  const ids = new Set();
  const bereiche = new Set(BEREICHE.map((b) => b.id));
  for (const k of KATALOG) {
    assert.ok(!ids.has(k.id), `doppelte id ${k.id}`);
    ids.add(k.id);
    assert.ok(bereiche.has(k.bereich), `unbekannter Bereich bei ${k.id}`);
    assert.ok(k.titel && k.grundlage && k.hinweis, `Pflichtangaben fehlen bei ${k.id}`);
    assert.ok(Number.isInteger(k.intervallMonate) && k.intervallMonate >= 1 && k.intervallMonate <= 240, `Intervall bei ${k.id}`);
  }
});

test('Katalog: Prüfdaten der Quellen sind gültig und nicht in der Zukunft', () => {
  const geprueft = KATALOG.filter((k) => k.geprueft !== undefined);
  assert.ok(geprueft.length > 0);
  for (const k of geprueft) {
    assert.ok(D.istISO(k.geprueft), `ungültiges Prüfdatum bei ${k.id}`);
    assert.ok(D.parseISO(k.geprueft) <= D.heute(), `Prüfdatum in der Zukunft bei ${k.id}`);
  }
});

test('Katalog folgt der MPBetreibV von 2025 und der ASR A2.2', () => {
  const k = (id) => KATALOG.find((x) => x.id === id);
  assert.match(k('stk').grundlage, /MPBetreibV § 12/);
  assert.match(k('mtk').grundlage, /MPBetreibV § 15/);
  assert.equal(k('mtk-infrarot').intervallMonate, 12);
  // Die ASR A2.2 nennt für die Brandschutz-Unterweisung ein festes Intervall: kein Richtwert.
  assert.ok(!k('brandschutz-unterweisung').richtwert);
  assert.ok(k('brandschutzhelfer').richtwert);
});

test('Katalog: am 06.12.2026 nachgelesene Fundstellen', () => {
  const k = (id) => KATALOG.find((x) => x.id === id);
  // DGUV Vorschrift 1 nennt feste Intervalle: jährliche Unterweisung, Ersthelfer alle zwei Jahre.
  assert.match(k('arbeitsschutz-unterweisung').grundlage, /DGUV Vorschrift 1 § 4 Abs\. 1/);
  assert.ok(!k('arbeitsschutz-unterweisung').richtwert);
  assert.match(k('ersthelfer').grundlage, /§ 26 Abs\. 3/);
  assert.equal(k('ersthelfer').intervallMonate, 24);
  // Ohne festes Intervall in der Quelle bleibt es ein Richtwert.
  for (const id of ['gefaehrdungsbeurteilung', 'notfalltraining', 'dguv-v3', 'notfallausruestung', 'qm-selbstbewertung', 'ruecksicherung', 'hygieneplan']) {
    assert.ok(k(id).richtwert, `${id} sollte Richtwert sein`);
  }
  assert.match(k('hygieneplan').grundlage, /IfSG § 23 Abs\. 5/);
});

test('Katalog: am 11.12.2026 nachgelesene Fundstellen', () => {
  const k = (id) => KATALOG.find((x) => x.id === id);
  // BioStoffV § 4 Abs. 2: Gefährdungsbeurteilung mindestens jedes zweite Jahr überprüfen, ein festes Intervall.
  const bio = k('gefaehrdungsbeurteilung-biostoffe');
  assert.equal(bio.intervallMonate, 24);
  assert.ok(!bio.richtwert);
  assert.ok(bio.starter);
  assert.match(bio.grundlage, /BioStoffV § 4 Abs\. 2/);
  // Die allgemeine Gefährdungsbeurteilung nach ArbSchG bleibt ein Richtwert.
  assert.ok(k('gefaehrdungsbeurteilung').richtwert);
  // TRBA 250, IfSG und DSGVO nennen kein Intervall: Richtwert, aber nachgelesen.
  for (const id of ['hygieneplan', 'datenschutz-schulung']) {
    assert.ok(k(id).richtwert, `${id} sollte Richtwert sein`);
    assert.equal(k(id).geprueft, '2026-12-11');
  }
  assert.match(k('hygieneplan').grundlage, /TRBA 250 Nr\. 4\.1\.6/);
  assert.match(k('datenschutz-schulung').grundlage, /Art\. 32 Abs\. 4/);
});

test('Katalog: Audiometer und Fahrradergometer nach MPBetreibV Anlage 2 (15.12.2026)', () => {
  const k = (id) => KATALOG.find((x) => x.id === id);
  // Anlage 2 Nr. 1.1: Ton- und Sprachaudiometer 1 Jahr; Nr. 1.7: Tretkurbelergometer 2 Jahre.
  assert.equal(k('mtk-audiometer').intervallMonate, 12);
  assert.equal(k('mtk-ergometer').intervallMonate, 24);
  for (const id of ['mtk-audiometer', 'mtk-ergometer']) {
    assert.equal(k(id).fristende, 'jahr', `${id}: Frist beginnt mit Ablauf des Jahres`);
    assert.ok(!k(id).richtwert && !k(id).starter);
    assert.match(k(id).grundlage, /MPBetreibV § 15, Anlage 2 Nr\. 1\./);
    assert.equal(k(id).geprueft, '2026-12-15');
  }
  // Kontrolle im März 2026: Audiometer bis Ende 2027, Ergometer bis Ende 2028.
  const pflicht = (id) => ({ katalogId: id, intervallMonate: k(id).intervallMonate, zuletzt: '2026-03-10' });
  assert.equal(D.toISO(D.faelligAm(pflicht('mtk-audiometer'))), '2027-12-31');
  assert.equal(D.toISO(D.faelligAm(pflicht('mtk-ergometer'))), '2028-12-31');
});

test('Katalog: Betreuung nach DGUV Vorschrift 2 der BGW (30.12.2026)', () => {
  const k = KATALOG.find((x) => x.id === 'dguv-v2-betreuung');
  // Anlage 1 Abschnitt I: spätestens nach 5 Jahren in Gruppe III (Arztpraxen, WZ 86.2);
  // Anlage 3 Abschnitt II: Fortbildung im Abstand von höchstens 5 Jahren. Feste Frist, kein Richtwert.
  assert.equal(k.intervallMonate, 60);
  assert.equal(k.bereich, 'team');
  assert.ok(k.starter && !k.richtwert && k.fristende === undefined && !k.ablauf);
  assert.equal(k.starterSeit, '2026-12-30');
  assert.equal(k.neuSeit, '2026-12-30');
  assert.equal(k.geprueft, '2026-12-30');
  assert.match(k.grundlage, /DGUV Vorschrift 2.*Anlage 1 Abschnitt I.*Anlage 3 Abschnitt II/);
  assert.match(k.hinweis, /Betreuungsgruppe III/);
  const p = { katalogId: k.id, intervallMonate: k.intervallMonate, zuletzt: '2026-03-10' };
  assert.equal(D.toISO(D.faelligAm(p)), '2031-03-10');
});

test('Katalog: Fristen der arbeitsmedizinischen Vorsorge nach AMR 2.1 (01.01.2027)', () => {
  const k = KATALOG.find((x) => x.id === 'arbmed-vorsorge');
  // AMR 2.1 Nr. 3 Abs. 3: jede weitere Vorsorge spätestens 36 Monate nach der vorangegangenen;
  // Abs. 4: Maximalfristen. Damit eine feste Höchstfrist, kein Richtwert mehr.
  assert.equal(k.intervallMonate, 36);
  assert.ok(!k.richtwert && k.fristende === undefined && !k.ablauf && !k.mehrfach);
  assert.match(k.grundlage, /ArbMedVV §§ 4, 5 mit Anhang, AMR 2\.1 Nr\. 3/);
  // ArbMedVV Anhang Teil 2 Abs. 1 Nr. 3 Buchstabe c: Pflichtvorsorge in Einrichtungen zur medizinischen
  // Untersuchung und Behandlung (Hepatitis B und C). Das trifft die typische Hausarztpraxis: Startpaket.
  assert.ok(k.starter);
  assert.equal(k.starterSeit, '2027-01-01');
  assert.equal(k.neuSeit, undefined, 'kein neuer Katalogeintrag, nur neu im Startpaket');
  assert.equal(k.geprueft, '2027-01-01');
  assert.match(k.hinweis, /spätestens 36 Monate/);
  assert.match(k.hinweis, /drei Monaten vor Aufnahme/);
  assert.match(k.hinweis, /zwölf Monate/);
  assert.match(k.hinweis, /Namen gehören nicht hierher/);
  // Die Richtwert-Marke verschwindet damit auch bei gespeicherten Pflichten mit 36 Monaten.
  const p = { ...ausKatalog(k), zuletzt: '2026-05-20' };
  assert.equal(D.toISO(D.faelligAm(p)), '2029-05-20');
  assert.equal(druckZeilen([p], D.parseISO('2027-01-01'))[0].richtwert, false);
});

test('Katalog: Elektroanlage und FI-Schutzschalter nach DGUV Vorschrift 3 (22.12.2026)', () => {
  const k = (id) => KATALOG.find((x) => x.id === id);
  // Durchführungsanweisungen Tabelle 1A: Anlage und ortsfeste Betriebsmittel 4 Jahre,
  // FI-Schutzschalter in stationären Anlagen 6 Monate (Prüftaste, Benutzer).
  assert.equal(k('dguv-v3-anlage').intervallMonate, 48);
  assert.equal(k('fi-prueftaste').intervallMonate, 6);
  for (const id of ['dguv-v3-anlage', 'fi-prueftaste']) {
    assert.equal(k(id).bereich, 'geraete');
    // Die Vorschrift selbst nennt keine Frist: Richtwert, nicht im Startpaket, auf den Tag genau.
    assert.ok(k(id).richtwert && !k(id).starter && k(id).fristende === undefined);
    assert.match(k(id).grundlage, /DGUV Vorschrift 3 § 5, Durchführungsanweisungen Tabelle 1A/);
    assert.equal(k(id).geprueft, '2026-12-22');
    assert.equal(k(id).neuSeit, '2026-12-22');
  }
  assert.match(k('dguv-v3').grundlage, /Tabelle 1B/);
  const pflicht = (id) => ({ katalogId: id, intervallMonate: k(id).intervallMonate, zuletzt: '2026-03-10' });
  assert.equal(D.toISO(D.faelligAm(pflicht('dguv-v3-anlage'))), '2030-03-10');
  assert.equal(D.toISO(D.faelligAm(pflicht('fi-prueftaste'))), '2026-09-10');
  // Kennungen bleiben eindeutig.
  assert.equal(new Set(KATALOG.map((x) => x.id)).size, KATALOG.length);
});

test('Katalog: „Neu seit“ gilt 60 Tage ab Aufnahme', () => {
  const e = { neuSeit: '2026-12-15' };
  assert.equal(D.neuImKatalog(e, tag('2026-12-14')), false);
  assert.equal(D.neuImKatalog(e, tag('2026-12-15')), true);
  assert.equal(D.neuImKatalog(e, tag('2027-02-12')), true);
  assert.equal(D.neuImKatalog(e, tag('2027-02-13')), false);
  assert.equal(D.neuImKatalog({}, tag('2026-12-15')), false);
  assert.equal(D.neuImKatalog({ neuSeit: '2026-02-30' }, tag('2026-03-01')), false);
  assert.equal(D.neuImKatalog(null), false);
  for (const k of KATALOG.filter((x) => x.neuSeit !== undefined)) {
    assert.ok(D.istISO(k.neuSeit), `ungültiges neuSeit bei ${k.id}`);
    assert.ok(D.parseISO(k.neuSeit) <= D.heute(), `neuSeit in der Zukunft bei ${k.id}`);
  }
});

test('normalisieren verwirft Unbrauchbares und behält Gültiges', () => {
  const z = normalisieren({
    pflichten: [
      { ...ausKatalog(KATALOG[0]), zuletzt: '2026-01-15' },
      { id: 'x', titel: '', intervallMonate: 12 },
      { id: 'y', titel: 'Ohne Intervall' },
      { id: 'z', titel: 'Falsches Datum', intervallMonate: 6, zuletzt: '2026-13-01', katalogId: 'gibt-es-nicht' },
      { ...ausKatalog(KATALOG[0]) },
      null,
    ],
  });
  assert.equal(z.pflichten.length, 2);
  assert.equal(z.pflichten[0].zuletzt, '2026-01-15');
  assert.equal(z.pflichten[1].zuletzt, null);
  assert.equal(z.pflichten[1].katalogId, null);
  assert.deepEqual(normalisieren('Unsinn').pflichten, []);
});

test('ICS enthält nur Pflichten mit Datum', () => {
  const ics = alsICS([
    { id: 'a', titel: 'Feuerlöscher; Prüfung', intervallMonate: 24, zuletzt: '2025-03-10', notiz: '' },
    { id: 'b', titel: 'Ohne Datum', intervallMonate: 12, zuletzt: null, notiz: '' },
  ], new Date(Date.UTC(2026, 10, 22, 20, 0, 0)));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 1);
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20270310'));
  assert.ok(ics.includes('DTEND;VALUE=DATE:20270311'));
  assert.ok(ics.includes('SUMMARY:Stichtag: Feuerlöscher\\; Prüfung'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
});

test('Druckblatt sortiert nach Stichtag und benennt den Stand', async () => {
  const { druckZusammenfassung } = await import('../assets/js/druck.js');
  const heute = tag('2026-11-22');
  const katalog = KATALOG.find((k) => !k.richtwert);
  const zeilen = druckZeilen([
    { id: 'c', katalogId: null, titel: 'Ohne Datum B', intervallMonate: 12, zuletzt: null, notiz: '' },
    { id: 'a', katalogId: null, titel: 'Später', intervallMonate: 24, zuletzt: '2026-01-10', notiz: 'Raum 2' },
    { id: 'b', katalogId: katalog.id, titel: katalog.titel, intervallMonate: 12, zuletzt: '2025-10-01', notiz: '' },
    { id: 'd', katalogId: null, titel: 'Ohne Datum A', intervallMonate: 6, zuletzt: null, notiz: '' },
  ], heute);
  assert.deepEqual(zeilen.map((z) => z.id), ['b', 'a', 'd', 'c']);
  assert.equal(zeilen[0].stand, 'überfällig');
  assert.equal(zeilen[0].grundlage, katalog.grundlage);
  assert.equal(zeilen[0].faellig, '01.10.2026');
  assert.equal(zeilen[1].zuletzt, '10.01.2026');
  assert.equal(zeilen[1].takt, 'alle 2 Jahre');
  assert.equal(zeilen[1].grundlage, 'Eigene Pflicht');
  assert.equal(zeilen[1].notiz, 'Raum 2');
  assert.equal(zeilen[2].faellig, '');
  assert.equal(zeilen[2].stand, 'ohne Datum');
  assert.equal(druckZusammenfassung(zeilen), '4 Pflichten, 1 überfällig, 2 ohne Datum');
  assert.equal(druckZusammenfassung([]), '0 Pflichten');
});

test('normalisieren übernimmt Stände der Version 1 und die Sicherungsdaten', async () => {
  const { VERSION } = await import('../assets/js/store.js');
  const alt = normalisieren({ version: 1, pflichten: [{ ...ausKatalog(KATALOG[0]), zuletzt: '2026-01-15' }] });
  assert.equal(alt.version, VERSION);
  assert.equal(alt.pflichten.length, 1);
  assert.equal(alt.pflichten[0].zuletzt, '2026-01-15');
  assert.equal(alt.gesichertAm, null);
  assert.equal(alt.geaendertAm, null);
  const neu = normalisieren({ pflichten: [], gesichertAm: '2026-11-01', geaendertAm: 'gestern' });
  assert.equal(neu.gesichertAm, '2026-11-01');
  assert.equal(neu.geaendertAm, null);
});

test('Sicherungshinweis nur, wenn es etwas zu verlieren gibt', async () => {
  const { sicherungsHinweis, SICHERUNG_TAGE } = await import('../assets/js/store.js');
  const heute = tag('2026-11-23');
  const mitDatum = [{ id: 'a', titel: 'A', intervallMonate: 12, zuletzt: '2026-03-01', notiz: '' }];
  const ohneDatum = [{ id: 'a', titel: 'A', intervallMonate: 12, zuletzt: null, notiz: '' }];
  const z = (pflichten, gesichertAm = null, geaendertAm = null) => ({ pflichten, gesichertAm, geaendertAm });

  assert.equal(sicherungsHinweis(z([]), heute), null);
  assert.equal(sicherungsHinweis(z(ohneDatum), heute), null);
  assert.deepEqual(sicherungsHinweis(z(mitDatum), heute), { art: 'nie' });
  // Frisch gesichert: kein Hinweis, auch wenn danach geändert wurde.
  assert.equal(sicherungsHinweis(z(mitDatum, '2026-11-20', '2026-11-22'), heute), null);
  // Alt, aber seitdem unverändert: kein Hinweis.
  assert.equal(sicherungsHinweis(z(mitDatum, '2026-06-01', '2026-06-01'), heute), null);
  // Alt und seitdem geändert.
  assert.deepEqual(sicherungsHinweis(z(mitDatum, '2026-06-01', '2026-11-22'), heute), { art: 'alt', seit: '2026-06-01', tage: 175 });
  // Genau an der Schwelle.
  const grenze = D.toISO(new Date(2026, 10, 23 - SICHERUNG_TAGE));
  assert.equal(sicherungsHinweis(z(mitDatum, grenze, '2026-11-22'), heute).art, 'alt');
  // Ohne Änderungsdatum (älterer Stand) zählt eine alte Sicherung als veraltet.
  assert.equal(sicherungsHinweis(z(mitDatum, '2026-06-01', null), heute).art, 'alt');
});

test('Datumseingabe: Zwischenstände beim Tippen sind unfertig, kein Fehler', () => {
  const heute = tag('2026-11-24');
  // So meldet Chrome die Jahreszahl 2025 Ziffer für Ziffer.
  for (const zwischen of ['0002-03-15', '0020-03-15', '0202-03-15', '1899-12-31']) {
    assert.equal(D.pruefeErledigtAm(zwischen, heute).art, 'unfertig', zwischen);
  }
  assert.deepEqual(D.pruefeErledigtAm('2025-03-15', heute), { art: 'ok', wert: '2025-03-15' });
  assert.deepEqual(D.pruefeErledigtAm('2026-11-24', heute), { art: 'ok', wert: '2026-11-24' });
  assert.equal(D.pruefeErledigtAm('1900-01-01', heute).art, 'ok');
  assert.equal(D.pruefeErledigtAm('2026-11-25', heute).art, 'zukunft');
  assert.equal(D.pruefeErledigtAm('20251-03-15', heute).art, 'ungueltig');
  assert.equal(D.pruefeErledigtAm('2025-02-30', heute).art, 'ungueltig');
  assert.equal(D.pruefeErledigtAm('15.03.2025', heute).art, 'ungueltig');
  assert.equal(D.pruefeErledigtAm('', heute).art, 'leer');
  assert.equal(D.pruefeErledigtAm(null, heute).art, 'leer');
});

test('Eingabe in der Zeile: Meldungssatz und nächste Zeile ohne Datum', () => {
  const heute = tag('2026-11-25');
  assert.equal(D.stichtagSatz({ zuletzt: '2026-03-15', intervallMonate: 12 }, heute), 'Nächster Stichtag: 15.03.2027, in 4 Monaten.');
  assert.equal(D.stichtagSatz({ zuletzt: '2025-01-10', intervallMonate: 12 }, heute), 'Nächster Stichtag: 10.01.2026, seit 10 Monaten überfällig.');
  assert.equal(D.stichtagSatz({ zuletzt: null, intervallMonate: 12 }, heute), '');
  assert.equal(D.nachfolger(['a', 'b', 'c'], 'a'), 'b');
  assert.equal(D.nachfolger(['a', 'b', 'c'], 'c'), 'b');
  assert.equal(D.nachfolger(['a'], 'a'), null);
  assert.equal(D.nachfolger(['a', 'b'], 'x'), null);
});

test('Weiteres Exemplar: eigene id, laufende Nummer, kein Datum, Format bleibt gültig', async () => {
  const { weiteresExemplar } = await import('../assets/js/store.js');
  const mtk = { ...ausKatalog(KATALOG.find((k) => k.id === 'mtk')), zuletzt: '2025-03-15', notiz: 'Sprechzimmer 1', intervallMonate: 12 };
  const eigen = { id: 'eigen-x', katalogId: null, titel: 'Wartung Klimaanlage', intervallMonate: 6, zuletzt: null, notiz: '' };
  const liste = [mtk, eigen];

  const zwei = weiteresExemplar(liste, 'mtk');
  assert.notEqual(zwei.id, 'mtk');
  assert.equal(zwei.katalogId, 'mtk');
  assert.equal(zwei.titel, `${mtk.titel} (2)`);
  assert.equal(zwei.intervallMonate, 12);
  assert.equal(zwei.zuletzt, null);
  assert.equal(zwei.notiz, '');
  liste.push(zwei);

  // Vom zweiten Exemplar aus geht es mit (3) weiter, nicht mit „(2) (2)“.
  const drei = weiteresExemplar(liste, zwei.id);
  assert.equal(drei.titel, `${mtk.titel} (3)`);
  liste.push(drei);
  assert.equal(new Set(liste.map((p) => p.id)).size, liste.length);

  assert.equal(weiteresExemplar(liste, 'eigen-x').titel, 'Wartung Klimaanlage (2)');
  assert.equal(weiteresExemplar(liste, 'eigen-x').katalogId, null);
  assert.equal(weiteresExemplar(liste, 'gibt-es-nicht'), null);

  // Lange Bezeichnungen bleiben innerhalb von 120 Zeichen.
  const lang = { ...eigen, id: 'eigen-lang', titel: 'x'.repeat(120) };
  assert.ok(weiteresExemplar([lang], 'eigen-lang').titel.length <= 120);

  // Gespeichert und wieder geladen bleiben alle Exemplare erhalten.
  const z = normalisieren({ version: 2, pflichten: liste });
  assert.equal(z.pflichten.filter((p) => p.katalogId === 'mtk').length, 3);
  assert.equal(z.pflichten.find((p) => p.id === zwei.id).titel, zwei.titel);
});

test('Vorlaufzeit: verlängert die Warnzeit, nie kürzer als 30 Tage', () => {
  const heute = tag('2026-11-27');
  // Fällig am 27.01.2027, also in 61 Tagen.
  const p = (vorlaufWochen) => ({ zuletzt: '2022-01-27', intervallMonate: 60, vorlaufWochen });
  assert.equal(D.status(p(0), heute), 'geplant');
  assert.equal(D.status(p(undefined), heute), 'geplant');
  assert.equal(D.status(p(8), heute), 'geplant'); // 56 Tage Vorlauf, 61 Tage Abstand
  assert.equal(D.status(p(9), heute), 'bald'); // 63 Tage Vorlauf
  assert.equal(D.vorwarnTage(p(2)), D.BALD_TAGE);
  assert.equal(D.hatVorlauf(p(4)), false);
  assert.equal(D.hatVorlauf(p(5)), true);
  assert.equal(D.vorlaufText(1), '1 Woche Vorlauf');
  assert.equal(D.vorlaufText(8), '8 Wochen Vorlauf');
});

test('Vorlaufzeit: Speicherformat Version 3, alte Stände bleiben erhalten', async () => {
  const { VERSION, weiteresExemplar, eigenePflicht } = await import('../assets/js/store.js');
  assert.ok(VERSION >= 3);
  const alt = normalisieren({ version: 2, gesichertAm: '2026-11-01', pflichten: [{ ...ausKatalog(KATALOG[0]), zuletzt: '2026-01-15', vorlaufWochen: undefined }] });
  assert.equal(alt.pflichten[0].vorlaufWochen, 0);
  assert.equal(alt.pflichten[0].zuletzt, '2026-01-15');
  assert.equal(alt.gesichertAm, '2026-11-01');
  const z = normalisieren({ pflichten: [
    { id: 'a', titel: 'A', intervallMonate: 12, vorlaufWochen: 8 },
    { id: 'b', titel: 'B', intervallMonate: 12, vorlaufWochen: 99 },
    { id: 'c', titel: 'C', intervallMonate: 12, vorlaufWochen: 'acht' },
    { id: 'd', titel: 'D', intervallMonate: 12, vorlaufWochen: -3 },
  ] });
  assert.deepEqual(z.pflichten.map((p) => p.vorlaufWochen), [8, 0, 0, 0]);
  assert.equal(ausKatalog(KATALOG[0]).vorlaufWochen, 0);
  assert.equal(eigenePflicht('X', 12).vorlaufWochen, 0);
  // Ein weiteres Exemplar braucht denselben Vorlauf wie das Gerät, von dem es kopiert wurde.
  assert.equal(weiteresExemplar([{ ...ausKatalog(KATALOG[0]), vorlaufWochen: 6 }], KATALOG[0].id).vorlaufWochen, 6);
});

test('Vorlaufzeit in Druckblatt und Kalenderdatei', async () => {
  const { druckZusammenfassung } = await import('../assets/js/druck.js');
  const heute = tag('2026-11-27');
  const zeilen = druckZeilen([
    { id: 'a', katalogId: null, titel: 'Karte', intervallMonate: 60, zuletzt: '2022-01-27', notiz: '', vorlaufWochen: 10 },
    { id: 'b', katalogId: null, titel: 'Ohne', intervallMonate: 12, zuletzt: '2026-01-10', notiz: '', vorlaufWochen: 0 },
  ], heute);
  const karte = zeilen.find((z) => z.id === 'a');
  assert.equal(karte.stand, 'bald fällig');
  assert.equal(karte.vorlauf, '10 Wochen Vorlauf');
  assert.equal(zeilen.find((z) => z.id === 'b').vorlauf, '');
  assert.equal(druckZusammenfassung(zeilen), '2 Pflichten, 1 bald fällig');

  const ics = alsICS([
    { id: 'a', titel: 'Karte', intervallMonate: 60, zuletzt: '2022-01-27', notiz: '', vorlaufWochen: 10 },
    { id: 'b', titel: 'Kurz', intervallMonate: 12, zuletzt: '2026-01-10', notiz: '', vorlaufWochen: 3 },
  ], new Date(Date.UTC(2026, 10, 27)));
  assert.ok(ics.includes('TRIGGER:-P10W'));
  assert.ok(ics.includes('TRIGGER:-P14D'));
});

test('Verlauf: Speicherformat Version 4, alte Stände bekommen eine leere Liste', async () => {
  const { VERSION, VERLAUF_MAX, weiteresExemplar, eigenePflicht } = await import('../assets/js/store.js');
  assert.ok(VERSION >= 4);
  const alt = normalisieren({ version: 3, pflichten: [{ ...ausKatalog(KATALOG[0]), zuletzt: '2026-01-15', verlauf: undefined, vorlaufWochen: 4 }] });
  assert.deepEqual(alt.pflichten[0].verlauf, []);
  assert.equal(alt.pflichten[0].zuletzt, '2026-01-15');
  assert.equal(alt.pflichten[0].vorlaufWochen, 4);
  // Unbrauchbares fällt heraus, Doppel und das aktuelle Datum auch, neueste zuerst.
  const z = normalisieren({ pflichten: [{ id: 'a', titel: 'A', intervallMonate: 12, zuletzt: '2026-01-15',
    verlauf: ['2024-01-10', 'Quatsch', '2025-02-30', '2025-01-12', '2024-01-10', '2026-01-15', 7] }] });
  assert.deepEqual(z.pflichten[0].verlauf, ['2025-01-12', '2024-01-10']);
  const viele = Array.from({ length: 40 }, (_, i) => `${1980 + i}-06-01`);
  assert.equal(normalisieren({ pflichten: [{ id: 'b', titel: 'B', intervallMonate: 12, verlauf: viele }] }).pflichten[0].verlauf.length, VERLAUF_MAX);
  assert.deepEqual(ausKatalog(KATALOG[0]).verlauf, []);
  assert.deepEqual(eigenePflicht('X', 12).verlauf, []);
  assert.deepEqual(weiteresExemplar([{ ...ausKatalog(KATALOG[0]), verlauf: ['2024-01-01'] }], KATALOG[0].id).verlauf, []);
});

test('Erledigung eintragen: neu, nachgetragen, schon vorhanden', async () => {
  const { erledigungEintragen, VERLAUF_MAX } = await import('../assets/js/store.js');
  const p = { intervallMonate: 12, zuletzt: '2025-11-20', verlauf: ['2024-11-18'] };
  // Später als bisher: neue Erledigung, das bisherige Datum wandert in den Verlauf, auch wenige Tage später.
  assert.deepEqual(erledigungEintragen(p, '2025-12-01'),
    { art: 'neu', zuletzt: '2025-12-01', verlauf: ['2025-11-20', '2024-11-18'], archiviert: '2025-11-20', termin: null });
  // Am selben Tag zweimal, oder ein Datum aus dem Verlauf: nichts doppelt.
  assert.equal(erledigungEintragen(p, '2025-11-20').art, 'vorhanden');
  assert.deepEqual(erledigungEintragen(p, '2024-11-18'), { art: 'vorhanden', zuletzt: '2025-11-20', verlauf: ['2024-11-18'], archiviert: null, termin: null });
  // Früher als bisher: nachgetragen, einsortiert, der Stichtag bleibt.
  assert.deepEqual(erledigungEintragen(p, '2025-05-02'),
    { art: 'nachgetragen', zuletzt: '2025-11-20', verlauf: ['2025-05-02', '2024-11-18'], archiviert: null, termin: null });
  assert.deepEqual(erledigungEintragen(p, '2023-11-10').verlauf, ['2024-11-18', '2023-11-10']);
  // Erstes Datum: nichts zu archivieren.
  const erst = erledigungEintragen({ intervallMonate: 12, zuletzt: null, verlauf: ['2023-01-01'] }, '2025-01-01');
  assert.deepEqual(erst, { art: 'erst', zuletzt: '2025-01-01', verlauf: ['2023-01-01'], archiviert: null, termin: null });
  // Unsinn ändert nichts.
  assert.equal(erledigungEintragen(p, '2025-13-01').art, 'vorhanden');
  // Älter als ein voller Verlauf: würde sofort wieder herausfallen.
  const voll = { intervallMonate: 12, zuletzt: '2026-01-01', verlauf: Array.from({ length: VERLAUF_MAX }, (_, i) => `${2025 - i}-01-01`) };
  assert.equal(erledigungEintragen(voll, '1990-01-01').art, 'zuAlt');
  assert.equal(erledigungEintragen(voll, '2025-06-01').verlauf.length, VERLAUF_MAX);
});

test('Datum korrigieren: ersetzt, ohne den Verlauf zu verlängern', async () => {
  const { datumKorrigieren } = await import('../assets/js/store.js');
  const p = { intervallMonate: 12, zuletzt: '2025-11-20', verlauf: ['2024-11-18'] };
  // Auch ein Jahr später ist im Korrekturfeld nur eine Korrektur.
  assert.deepEqual(datumKorrigieren(p, '2026-11-18'), { zuletzt: '2026-11-18', verlauf: ['2024-11-18'] });
  // Trifft es einen Verlaufseintrag, steht der nicht doppelt da.
  assert.deepEqual(datumKorrigieren(p, '2024-11-18'), { zuletzt: '2024-11-18', verlauf: [] });
  // Datum entfernt: Der Verlauf bleibt.
  assert.deepEqual(datumKorrigieren(p, null), { zuletzt: null, verlauf: ['2024-11-18'] });
});

test('Verlauf im Druckblatt: die Erledigung davor', async () => {
  const { druckZeilen } = await import('../assets/js/druck.js');
  const zeilen = druckZeilen([
    { id: 'a', katalogId: null, titel: 'A', intervallMonate: 12, zuletzt: '2026-03-01', notiz: '', vorlaufWochen: 0, verlauf: ['2025-02-27', '2024-03-04'] },
    { id: 'b', katalogId: null, titel: 'B', intervallMonate: 12, zuletzt: null, notiz: '', vorlaufWochen: 0, verlauf: ['2025-02-27'] },
  ], tag('2026-11-29'));
  assert.equal(zeilen.find((z) => z.id === 'a').zuvor, '27.02.2025');
  assert.equal(zeilen.find((z) => z.id === 'b').zuvor, '');
});

test('Sicherung zusammenführen: nichts von hier geht verloren, Erledigungen werden vereinigt', async () => {
  const { zusammenfuehren } = await import('../assets/js/store.js');
  const hier = normalisieren({
    pflichten: [
      { id: 'a', titel: 'Unterweisung Praxis', intervallMonate: 12, zuletzt: '2026-03-01', verlauf: ['2025-03-01'], notiz: '', vorlaufWochen: 6 },
      { id: 'b', titel: 'Nur hier', intervallMonate: 24, zuletzt: null },
      { id: 'c', titel: 'Gleich', intervallMonate: 12, zuletzt: '2026-01-10', notiz: 'hier' },
    ],
  }).pflichten;
  const datei = normalisieren({
    pflichten: [
      { id: 'a', titel: 'Anderer Titel', intervallMonate: 6, zuletzt: '2026-09-15', verlauf: ['2024-03-01'], notiz: 'aus der Datei' },
      { id: 'c', titel: 'Gleich', intervallMonate: 12, zuletzt: '2026-01-10', notiz: 'dort' },
      { id: 'd', titel: 'Nur in der Datei', intervallMonate: 12, zuletzt: '2026-05-05' },
    ],
  }).pflichten;
  const vorher = structuredClone(hier);
  const m = zusammenfuehren(hier, datei);
  assert.deepEqual(hier, vorher, 'Eingaben bleiben unverändert');
  assert.equal(m.hinzu, 1);
  assert.equal(m.aktualisiert, 1);
  assert.equal(m.nurHier, 1);
  assert.deepEqual(m.pflichten.map((p) => p.id), ['a', 'b', 'c', 'd']);
  const a = m.pflichten[0];
  assert.equal(a.zuletzt, '2026-09-15', 'späteste Erledigung gewinnt');
  assert.deepEqual(a.verlauf, ['2026-03-01', '2025-03-01', '2024-03-01']);
  assert.equal(a.titel, 'Unterweisung Praxis', 'Bezeichnung bleibt wie hier');
  assert.equal(a.intervallMonate, 12);
  assert.equal(a.vorlaufWochen, 6);
  assert.equal(a.notiz, 'aus der Datei', 'leere Notiz übernimmt die aus der Datei');
  assert.equal(m.pflichten[2].notiz, 'hier', 'vorhandene Notiz bleibt');
  // Das Ergebnis ist ein gültiger Stand im aktuellen Format.
  assert.deepEqual(normalisieren({ pflichten: m.pflichten }).pflichten, m.pflichten);
});

test('Sicherung zusammenführen: dieselbe Datei zweimal ändert nichts', async () => {
  const { zusammenfuehren } = await import('../assets/js/store.js');
  const stand = normalisieren({ pflichten: [{ id: 'a', titel: 'A', intervallMonate: 12, zuletzt: '2026-02-02', verlauf: ['2025-02-02'] }] }).pflichten;
  const m = zusammenfuehren(stand, stand);
  assert.equal(m.hinzu + m.aktualisiert + m.nurHier, 0);
  assert.deepEqual(m.pflichten, stand);
  // Ein Datum nur in der Datei, das früher liegt, landet im Verlauf.
  const alt = normalisieren({ pflichten: [{ id: 'a', titel: 'A', intervallMonate: 12, zuletzt: '2023-02-02' }] }).pflichten;
  const n = zusammenfuehren(stand, alt);
  assert.equal(n.pflichten[0].zuletzt, '2026-02-02');
  assert.deepEqual(n.pflichten[0].verlauf, ['2025-02-02', '2023-02-02']);
  assert.equal(n.aktualisiert, 1);
});

test('Fristende laut MPBetreibV: STK bis Monatsende, MTK ab Jahresende', async () => {
  const { druckZeilen } = await import('../assets/js/druck.js');
  const p = (katalogId, zuletzt, intervallMonate = 24) => ({ id: katalogId || 'eigen-x', katalogId, titel: 'x', zuletzt, intervallMonate, verlauf: [] });
  // § 12 Abs. 1: spätestens alle zwei Jahre mit Ablauf des Monats der letzten Kontrolle.
  assert.equal(D.toISO(D.faelligAm(p('stk', '2025-03-15'))), '2027-03-31');
  assert.equal(D.toISO(D.faelligAm(p('stk', '2024-02-29', 12))), '2025-02-28');
  // § 15 Abs. 5: Die Frist beginnt mit Ablauf des Jahres der letzten Kontrolle.
  assert.equal(D.toISO(D.faelligAm(p('mtk', '2025-03-15'))), '2027-12-31');
  assert.equal(D.toISO(D.faelligAm(p('mtk', '2025-12-31'))), '2027-12-31');
  assert.equal(D.toISO(D.faelligAm(p('mtk-infrarot', '2026-01-02', 12))), '2027-12-31');
  // Ein geändertes Intervall rechnet weiter ab Jahresende.
  assert.equal(D.toISO(D.faelligAm(p('mtk', '2025-03-15', 18))), '2027-06-30');
  // Eigene Pflichten und andere Katalogeinträge bleiben auf den Tag genau.
  assert.equal(D.toISO(D.faelligAm(p(null, '2025-03-15'))), '2027-03-15');
  assert.equal(D.toISO(D.faelligAm(p('dguv-v3', '2025-03-15'))), '2027-03-15');
  assert.equal(D.faelligAm(p('mtk', null)), null);
  // Status, Takt und Druckblatt folgen derselben Rechnung.
  assert.equal(D.status(p('mtk', '2024-06-01'), tag('2026-12-02')), 'bald');
  assert.equal(D.status(p(null, '2024-06-01'), tag('2026-12-02')), 'ueberfaellig');
  assert.equal(D.taktText(p('mtk', null)), 'alle 2 Jahre, ab Jahresende');
  assert.equal(D.taktText(p('stk', null)), 'alle 2 Jahre, zum Monatsende');
  assert.equal(D.taktText(p(null, null, 12)), 'jährlich');
  const [z] = druckZeilen([p('mtk', '2025-03-15')], tag('2026-12-02'));
  assert.equal(z.faellig, '31.12.2027');
  assert.equal(z.takt, 'alle 2 Jahre, ab Jahresende');
  // Nur bekannte Regeln zählen.
  for (const k of KATALOG) assert.ok(k.fristende === undefined || D.FRISTENDEN.includes(k.fristende), `fristende bei ${k.id}`);
});

test('Karten mit Ablaufdatum: Stichtag ist „gültig bis“, ältere Stände schätzen weiter', async () => {
  const { druckZeilen } = await import('../assets/js/druck.js');
  const heute = tag('2026-12-03');
  const karte = { id: 'ehba', katalogId: 'ehba', titel: 'eHBA läuft ab', intervallMonate: 60, zuletzt: null, gueltigBis: null, notiz: '', vorlaufWochen: 0, verlauf: [] };
  assert.equal(D.istAblauf(karte), true);
  assert.equal(D.istAblauf({ katalogId: 'stk' }), false);
  assert.equal(D.istAblauf({ katalogId: null }), false);
  // Ohne Datum: offen.
  assert.equal(D.status(karte, heute), 'offen');
  assert.equal(D.taktText(karte), 'Ablaufdatum laut Karte');
  // Ablaufdatum in der Zukunft ist der Stichtag, auf den Tag genau.
  const mit = { ...karte, gueltigBis: '2029-03-31' };
  assert.equal(D.toISO(D.faelligAm(mit)), '2029-03-31');
  assert.equal(D.status(mit, heute), 'geplant');
  assert.equal(D.status(mit, tag('2029-03-15')), 'bald');
  assert.equal(D.status(mit, tag('2029-04-01')), 'ueberfaellig');
  // Ein Vorlauf wirkt wie bei jeder Pflicht.
  assert.equal(D.status({ ...mit, vorlaufWochen: 12 }, tag('2029-01-10')), 'bald');
  // Älterer Stand mit Ausstellungsdatum: Schätzung über das Intervall, als solche benannt.
  const alt = { ...karte, zuletzt: '2024-05-10' };
  assert.equal(D.toISO(D.faelligAm(alt)), '2029-05-10');
  assert.equal(D.ablaufGeschaetzt(alt), true);
  assert.equal(D.taktText(alt), 'alle 5 Jahre ab Ausstellung, geschätzt');
  // Sobald das Ablaufdatum steht, gilt es; das Ausstellungsdatum spielt keine Rolle mehr.
  const beides = { ...alt, gueltigBis: '2029-02-28' };
  assert.equal(D.toISO(D.faelligAm(beides)), '2029-02-28');
  assert.equal(D.ablaufGeschaetzt(beides), false);
  // Andere Pflichten ignorieren ein Ablaufdatum.
  assert.equal(D.toISO(D.faelligAm({ katalogId: 'stk', intervallMonate: 24, zuletzt: '2025-03-15', gueltigBis: '2025-04-01' })), '2027-03-31');
  // Druckblatt: Ablaufdatum als nächster Stichtag, keine „letzte Erledigung“.
  const [z] = druckZeilen([{ ...beides, verlauf: ['2019-05-10'] }], heute);
  assert.deepEqual([z.takt, z.zuletzt, z.zuvor, z.faellig, z.status], ['Ablaufdatum laut Karte', '', '', '28.02.2029', 'geplant']);
  assert.ok(alsICS([mit]).includes('DTSTART;VALUE=DATE:20290331'));
});

test('Gültig bis: Eingabeprüfung erlaubt Daten in der Zukunft', () => {
  assert.equal(D.pruefeGueltigBis('').art, 'leer');
  assert.equal(D.pruefeGueltigBis('0002-03-31').art, 'unfertig');
  assert.equal(D.pruefeGueltigBis('0202-03-31').art, 'unfertig');
  assert.deepEqual(D.pruefeGueltigBis('2031-03-31'), { art: 'ok', wert: '2031-03-31' });
  assert.equal(D.pruefeGueltigBis('2020-01-01').art, 'ok');
  assert.equal(D.pruefeGueltigBis('2029-02-30').art, 'ungueltig');
  assert.equal(D.pruefeGueltigBis('20290-01-01').art, 'ungueltig');
  assert.equal(D.pruefeGueltigBis('morgen').art, 'ungueltig');
});

test('Ablaufdatum: Speicherformat Version 5, alte Stände bleiben erhalten', async () => {
  const { VERSION, weiteresExemplar, eigenePflicht, zusammenfuehren, sicherungsHinweis } = await import('../assets/js/store.js');
  assert.ok(VERSION >= 5);
  const alt = normalisieren({ version: 4, pflichten: [
    { id: 'ehba', katalogId: 'ehba', titel: 'eHBA läuft ab', intervallMonate: 60, zuletzt: '2024-05-10', vorlaufWochen: 8, verlauf: [] },
    { id: 'stk', katalogId: 'stk', titel: 'STK', intervallMonate: 24, zuletzt: '2025-03-15', gueltigBis: '2030-01-01' },
    { id: 'smcb', katalogId: 'smcb', titel: 'SMC-B', intervallMonate: 60, gueltigBis: '2028-13-01' },
  ] });
  const [ehba, stk, smcb] = alt.pflichten;
  // Das Ausstellungsdatum bleibt stehen, das Ablaufdatum fehlt noch.
  assert.deepEqual([ehba.zuletzt, ehba.gueltigBis, ehba.vorlaufWochen], ['2024-05-10', null, 8]);
  // Ablaufdatum nur bei Karten, nur gültige Daten.
  assert.equal(stk.gueltigBis, null);
  assert.equal(smcb.gueltigBis, null);
  const neu = normalisieren({ pflichten: [{ ...ehba, gueltigBis: '2029-02-28' }] });
  assert.equal(neu.pflichten[0].gueltigBis, '2029-02-28');
  assert.equal(ausKatalog(KATALOG.find((k) => k.id === 'smcb')).gueltigBis, null);
  assert.equal(eigenePflicht('Wartung', 12).gueltigBis, null);
  assert.equal(weiteresExemplar(neu.pflichten, 'ehba').gueltigBis, null);
  // Zusammenführen: ein fehlendes Ablaufdatum kommt aus der Datei, ein vorhandenes bleibt.
  const m = zusammenfuehren([ehba], neu.pflichten);
  assert.equal(m.pflichten[0].gueltigBis, '2029-02-28');
  assert.equal(m.aktualisiert, 1);
  assert.equal(zusammenfuehren(neu.pflichten, [{ ...ehba, gueltigBis: '2027-01-01' }]).pflichten[0].gueltigBis, '2029-02-28');
  // Ein Ablaufdatum allein ist schon etwas, das sich zu sichern lohnt.
  const nurKarte = normalisieren({ pflichten: [{ id: 'smcb', katalogId: 'smcb', titel: 'SMC-B', intervallMonate: 60, gueltigBis: '2028-06-30' }] });
  assert.deepEqual(sicherungsHinweis(nurKarte, tag('2026-12-03')), { art: 'nie' });
});

test('Katalog: Ablaufdatum nur bei Karten, dort ohne Richtwert', () => {
  const mit = KATALOG.filter((k) => k.ablauf).map((k) => k.id).sort();
  assert.deepEqual(mit, ['ehba', 'smcb']);
  for (const k of KATALOG.filter((x) => x.ablauf)) {
    assert.ok(!k.richtwert && !k.fristende, k.id);
    assert.equal(D.taktText({ katalogId: k.id, intervallMonate: k.intervallMonate }), 'Ablaufdatum laut Karte');
  }
});

test('Eigene Pflicht mit festem Datum: Speicherformat Version 6', async () => {
  const { druckZeilen } = await import('../assets/js/druck.js');
  const { VERSION, weiteresExemplar, eigenePflicht, zusammenfuehren } = await import('../assets/js/store.js');
  assert.ok(VERSION >= 6);
  const heute = tag('2026-12-04');
  // Neu angelegt: ohne Datum offen, als festes Datum benannt.
  const fest = eigenePflicht('Wartungsvertrag Klimaanlage', 12, { ablauf: true });
  assert.equal(fest.ablauf, true);
  assert.equal(eigenePflicht('Wartung', 12).ablauf, false);
  assert.equal(D.istAblauf(fest), true);
  assert.equal(D.status(fest, heute), 'offen');
  assert.equal(D.taktText(fest), 'festes Datum');
  assert.deepEqual([D.ablaufWorte(fest).feld, D.ablaufWorte(fest).knopf], ['Fällig am', 'Neues Datum']);
  assert.deepEqual([D.ablaufWorte({ katalogId: 'ehba' }).feld, D.ablaufWorte({ katalogId: 'ehba' }).knopf], ['Gültig bis', 'Neue Karte']);
  // Das eingetragene Datum ist der Stichtag, auf den Tag genau; das Intervall wirkt nicht.
  const mit = { ...fest, gueltigBis: '2027-06-30' };
  assert.equal(D.toISO(D.faelligAm(mit)), '2027-06-30');
  assert.equal(D.status(mit, heute), 'geplant');
  assert.equal(D.status({ ...mit, vorlaufWochen: 30 }, heute), 'bald');
  assert.equal(D.ablaufGeschaetzt(mit), false);
  // Ältere Stände (bis Version 5) kennen das Feld nicht: Eigene Pflichten bleiben beim Intervall,
  // ein dort hinterlegtes gueltigBis wird wie bisher verworfen.
  const alt = normalisieren({ version: 5, pflichten: [
    { id: 'eigen-a', katalogId: null, titel: 'Wartung', intervallMonate: 12, zuletzt: '2026-01-10', gueltigBis: '2027-01-01' },
  ] });
  assert.deepEqual([alt.version, alt.pflichten[0].ablauf, alt.pflichten[0].gueltigBis, alt.pflichten[0].zuletzt], [VERSION, false, null, '2026-01-10']);
  assert.equal(D.toISO(D.faelligAm(alt.pflichten[0])), '2027-01-10');
  // Gespeichert und wieder geladen bleibt alles erhalten.
  const geladen = normalisieren(JSON.parse(JSON.stringify({ version: 6, pflichten: [mit] }))).pflichten[0];
  assert.deepEqual([geladen.ablauf, geladen.gueltigBis], [true, '2027-06-30']);
  // Nur eigene Pflichten tragen das Feld; bei Katalogpflichten entscheidet der Katalog.
  const stk = normalisieren({ pflichten: [{ id: 'stk', katalogId: 'stk', titel: 'STK', intervallMonate: 24, zuletzt: '2025-03-15', ablauf: true, gueltigBis: '2030-01-01' }] }).pflichten[0];
  assert.deepEqual([stk.ablauf, stk.gueltigBis, D.istAblauf(stk)], [false, null, false]);
  assert.equal(ausKatalog(KATALOG[0]).ablauf, false);
  // Unsinn im Feld zählt nicht als festes Datum.
  assert.equal(normalisieren({ pflichten: [{ id: 'e', titel: 'X', intervallMonate: 12, ablauf: 'ja' }] }).pflichten[0].ablauf, false);
  // Ein weiteres Exemplar übernimmt die Art, aber kein Datum.
  const ex = weiteresExemplar([mit], mit.id);
  assert.deepEqual([ex.ablauf, ex.gueltigBis, ex.titel], [true, null, 'Wartungsvertrag Klimaanlage (2)']);
  // Zusammenführen behält die Art und ergänzt ein fehlendes Datum.
  const z = zusammenfuehren([fest], [mit]).pflichten[0];
  assert.deepEqual([z.ablauf, z.gueltigBis], [true, '2027-06-30']);
  // Druckblatt und Kalender: Datum als Stichtag, keine letzte Erledigung.
  const [zeile] = druckZeilen([mit], heute);
  assert.deepEqual([zeile.grundlage, zeile.takt, zeile.zuletzt, zeile.faellig], ['Eigene Pflicht', 'festes Datum', '', '30.06.2027']);
  assert.ok(alsICS([mit]).includes('DTSTART;VALUE=DATE:20270630'));
});

test('BtM-Bestand: Stichtag am Ende jedes Kalendermonats (BtMVV § 13 Abs. 2)', async () => {
  const { druckZeilen } = await import('../assets/js/druck.js');
  const btm = (zuletzt, intervallMonate = 1) => ({ id: 'btm-bestand', katalogId: 'btm-bestand', titel: 'BtM', zuletzt, intervallMonate, vorlaufWochen: 0, verlauf: [] });
  const f = (zuletzt, n) => D.toISO(D.faelligAm(btm(zuletzt, n)));
  // Geprüft am Monatsende oder in den letzten Tagen davor: nächstes Monatsende.
  assert.equal(f('2026-11-30'), '2026-12-31');
  assert.equal(f('2026-11-27'), '2026-12-31');
  // Am Anfang des Folgemonats nachgeholt: zählt für den Vormonat, nicht für den laufenden.
  assert.equal(f('2026-12-02'), '2026-12-31');
  assert.equal(f('2026-12-15'), '2026-12-31');
  assert.equal(f('2026-12-16'), '2027-01-31');
  // Über den Jahreswechsel und in den Februar.
  assert.equal(f('2026-12-31'), '2027-01-31');
  assert.equal(f('2027-01-05'), '2027-01-31');
  assert.equal(f('2027-01-31'), '2027-02-28');
  assert.equal(f('2028-01-20'), '2028-02-29');
  // Wer das Intervall ändert, bleibt beim Monatsende.
  assert.equal(f('2026-11-30', 3), '2027-02-28');
  assert.equal(D.taktText(btm(null)), 'monatlich, zum Monatsende');
  const [z] = druckZeilen([btm('2026-12-02')], tag('2026-12-06'));
  assert.equal(z.faellig, '31.12.2026');
  assert.equal(z.takt, 'monatlich, zum Monatsende');
});

test('Kurze Takte: gelb höchstens ein Viertel des Intervalls vorher', () => {
  const p = (intervallMonate, vorlaufWochen = 0) => ({ zuletzt: '2026-11-30', intervallMonate, vorlaufWochen });
  assert.equal(D.grundWarnTage(p(1)), 7);
  assert.equal(D.grundWarnTage(p(2)), 15);
  assert.equal(D.grundWarnTage(p(3)), 22);
  assert.equal(D.grundWarnTage(p(4)), D.BALD_TAGE);
  assert.equal(D.grundWarnTage(p(12)), D.BALD_TAGE);
  // Feste Daten und unbrauchbare Intervalle bleiben bei 30 Tagen.
  assert.equal(D.grundWarnTage({ katalogId: 'ehba', intervallMonate: 60 }), D.BALD_TAGE);
  assert.equal(D.grundWarnTage({ ablauf: true, intervallMonate: 1 }), D.BALD_TAGE);
  assert.equal(D.grundWarnTage({ intervallMonate: 'x' }), D.BALD_TAGE);
  // Monatlich, fällig am 30.12.2026: am 06.12. noch geplant, ab 23.12. gelb.
  assert.equal(D.status(p(1), tag('2026-12-06')), 'geplant');
  assert.equal(D.status(p(1), tag('2026-12-22')), 'geplant');
  assert.equal(D.status(p(1), tag('2026-12-23')), 'bald');
  assert.equal(D.status(p(1), tag('2026-12-31')), 'ueberfaellig');
  // Ein Vorlauf verlängert auch hier; eine Woche ändert bei monatlich nichts.
  assert.equal(D.hatVorlauf(p(1, 1)), false);
  assert.equal(D.hatVorlauf(p(1, 2)), true);
  assert.equal(D.status(p(1, 2), tag('2026-12-16')), 'bald');
  // Ab vier Monaten wie bisher 30 Tage.
  assert.equal(D.status({ zuletzt: '2026-08-06', intervallMonate: 4 }, tag('2026-11-06')), 'bald');
  // Die Kalendererinnerung rückt mit: monatlich 7 Tage vorher, sonst 14.
  const ics = alsICS([
    { id: 'm', titel: 'Monatlich', zuletzt: '2026-11-30', intervallMonate: 1, vorlaufWochen: 0 },
    { id: 'j', titel: 'Jährlich', zuletzt: '2026-11-30', intervallMonate: 12, vorlaufWochen: 0 },
  ]);
  assert.ok(ics.includes('TRIGGER:-P7D'));
  assert.ok(ics.includes('TRIGGER:-P14D'));
});

test('Meldung: Lesezeit wächst mit der Länge, 9 bis 20 Sekunden', async () => {
  const { meldungDauer, MELDUNG_MIN_MS, MELDUNG_MAX_MS } = await import('../assets/js/meldung.js');
  assert.equal(meldungDauer('Pflicht entfernt.'), MELDUNG_MIN_MS);
  assert.equal(meldungDauer(''), MELDUNG_MIN_MS);
  assert.equal(meldungDauer(undefined), MELDUNG_MIN_MS);
  assert.equal(meldungDauer('x'.repeat(150)), 12000);
  assert.equal(meldungDauer('x'.repeat(1000)), MELDUNG_MAX_MS);
});

test('Meldung: Strg+Z nimmt zurück, außer in Textfeldern', async () => {
  const { istRueckgaengigTaste, istTextfeld, kuerzelText } = await import('../assets/js/meldung.js');
  const taste = (mehr = {}) => ({ key: 'z', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false, ...mehr });
  const knopf = { tagName: 'BUTTON' };
  assert.equal(istRueckgaengigTaste(taste(), knopf), true);
  assert.equal(istRueckgaengigTaste(taste({ key: 'Z' }), knopf), true, 'Feststelltaste');
  assert.equal(istRueckgaengigTaste(taste({ ctrlKey: false, metaKey: true }), knopf), true, '⌘Z am Mac');
  assert.equal(istRueckgaengigTaste(taste({ shiftKey: true }), knopf), false, 'Strg+Umschalt+Z ist Wiederholen');
  assert.equal(istRueckgaengigTaste(taste({ altKey: true }), knopf), false, 'AltGr');
  assert.equal(istRueckgaengigTaste(taste({ ctrlKey: false }), knopf), false);
  assert.equal(istRueckgaengigTaste(taste({ key: 'y' }), knopf), false);
  assert.equal(istRueckgaengigTaste(taste(), null), true, 'Fokus auf der Seite');
  // In Text- und Zahlenfeldern gehört Strg+Z dem Browser, im Datumsfeld nicht.
  assert.equal(istRueckgaengigTaste(taste(), { tagName: 'INPUT', type: 'text' }), false);
  assert.equal(istRueckgaengigTaste(taste(), { tagName: 'INPUT', type: 'number' }), false);
  assert.equal(istRueckgaengigTaste(taste(), { tagName: 'TEXTAREA' }), false);
  assert.equal(istRueckgaengigTaste(taste(), { tagName: 'DIV', isContentEditable: true }), false);
  assert.equal(istRueckgaengigTaste(taste(), { tagName: 'INPUT', type: 'date' }), true);
  assert.equal(istRueckgaengigTaste(taste(), { tagName: 'INPUT', type: 'checkbox' }), true);
  assert.equal(istTextfeld({ tagName: 'input' }), true, 'Eingabefeld ohne Typ ist Text');
  assert.equal(kuerzelText('Win32'), 'Strg+Z');
  assert.equal(kuerzelText('MacIntel'), '⌘Z');
  assert.equal(kuerzelText(undefined), 'Strg+Z');
});

test('Hinweis „Noch ohne Datum“ nennt das fehlende Datum je Art', () => {
  const intervall = { katalogId: null, intervallMonate: 12 };
  const fest = { katalogId: null, ablauf: true, intervallMonate: 12 };
  const karte = { katalogId: KATALOG.find((k) => k.ablauf).id, intervallMonate: 60 };
  assert.equal(D.ohneDatumHinweis([intervall]), 'Sobald das letzte Datum eingetragen ist, erscheint die Pflicht im Kalender.');
  assert.equal(D.ohneDatumHinweis([]), 'Sobald das letzte Datum eingetragen ist, erscheint die Pflicht im Kalender.');
  assert.equal(D.ohneDatumHinweis([karte, karte]), 'Sobald das Ablaufdatum der Karte eingetragen ist, erscheint sie im Kalender.');
  assert.equal(D.ohneDatumHinweis([fest]), 'Sobald das Datum eingetragen ist, erscheint die Pflicht im Kalender.');
  assert.equal(D.ohneDatumHinweis([intervall, karte]), 'Tragen Sie ein, wann die Pflicht zuletzt erledigt wurde, bei Karten das Ablaufdatum. Dann erscheint sie im Kalender.');
  assert.equal(D.ohneDatumHinweis([karte, fest]), 'Tragen Sie bei Karten das Ablaufdatum ein, bei festen Terminen den Tag selbst. Dann erscheint die Pflicht im Kalender.');
  assert.equal(D.ohneDatumHinweis([fest, karte, intervall]), 'Tragen Sie ein, wann die Pflicht zuletzt erledigt wurde, bei Karten das Ablaufdatum, bei festen Terminen den Tag selbst. Dann erscheint sie im Kalender.');
});

test('Übersicht und Druckblatt ordnen gleich: Stichtag, dann Titel, ohne Datum zuletzt', async () => {
  const { druckZeilen } = await import('../assets/js/druck.js');
  const heute = tag('2026-12-09');
  const pflichten = [
    { id: 'o2', katalogId: null, titel: 'Zeta ohne Datum', intervallMonate: 12, zuletzt: null, notiz: '' },
    { id: 's2', katalogId: null, titel: 'Beta', intervallMonate: 12, zuletzt: '2026-03-01', notiz: '' },
    { id: 'o1', katalogId: null, titel: 'Äpfel ohne Datum', intervallMonate: 12, zuletzt: null, notiz: '' },
    { id: 's1', katalogId: null, titel: 'Alpha', intervallMonate: 12, zuletzt: '2026-03-01', notiz: '' },
    { id: 'ue', katalogId: null, titel: 'Überfällig', intervallMonate: 12, zuletzt: '2025-12-01', notiz: '' },
    { id: 'fest', katalogId: null, titel: 'Vertrag', intervallMonate: 0, ablauf: true, gueltigBis: '2026-12-20', zuletzt: null, notiz: '' },
  ];
  const geordnet = D.ordnen(pflichten, heute);
  assert.deepEqual(geordnet.map((e) => e.pflicht.id), ['ue', 'fest', 's1', 's2', 'o1', 'o2']);
  assert.equal(geordnet[0].status, 'ueberfaellig');
  assert.equal(geordnet[0].tage, -8);
  assert.equal(geordnet[1].tage, 11);
  assert.equal(geordnet[4].faellig, null);
  assert.equal(geordnet[4].tage, null);
  assert.equal(geordnet[4].status, 'offen');
  // Das Druckblatt nimmt dieselbe Reihenfolge und denselben Status.
  const zeilen = druckZeilen(pflichten, heute);
  assert.deepEqual(zeilen.map((z) => z.id), geordnet.map((e) => e.pflicht.id));
  assert.deepEqual(zeilen.map((z) => z.status), geordnet.map((e) => e.status));
  // Die Eingabe bleibt unverändert.
  assert.deepEqual(pflichten.map((p) => p.id), ['o2', 's2', 'o1', 's1', 'ue', 'fest']);
  assert.deepEqual(D.ordnen([], heute), []);
});

test('Datum unbekannt: gilt als fällig, ohne Stichtag, ganz oben (Speicherformat 7)', async () => {
  const { druckZusammenfassung } = await import('../assets/js/druck.js');
  const { VERSION, eigenePflicht, weiteresExemplar, zusammenfuehren, sicherungsHinweis } = await import('../assets/js/store.js');
  assert.ok(VERSION >= 7);
  const heute = tag('2026-12-10');
  const unbekannt = { id: 'u', katalogId: null, titel: 'Gefährdungsbeurteilung', intervallMonate: 24, zuletzt: null, notiz: '', unbekannt: true };
  const datiert = { id: 'd', katalogId: null, titel: 'Alpha', intervallMonate: 12, zuletzt: '2025-11-01', notiz: '' };
  const offen = { id: 'o', katalogId: null, titel: 'Aaa ohne Datum', intervallMonate: 12, zuletzt: null, notiz: '' };
  assert.equal(D.istUnbekannt(unbekannt), true);
  assert.equal(D.status(unbekannt, heute), 'ueberfaellig');
  assert.equal(D.faelligAm(unbekannt), null);
  // Sobald ein Datum da ist, zählt nur noch das Datum.
  assert.equal(D.istUnbekannt({ ...unbekannt, zuletzt: '2026-12-10' }), false);
  assert.equal(D.status({ ...unbekannt, zuletzt: '2026-12-10' }, heute), 'geplant');
  // Karten und feste Daten lassen sich nachsehen: dort wirkt das Feld nicht.
  assert.equal(D.istUnbekannt({ ...unbekannt, katalogId: 'ehba' }), false);
  assert.equal(D.istUnbekannt({ ...unbekannt, ablauf: true }), false);
  assert.equal(D.status({ ...unbekannt, ablauf: true }, heute), 'offen');

  const geordnet = D.ordnen([offen, datiert, unbekannt], heute);
  assert.deepEqual(geordnet.map((e) => e.pflicht.id), ['u', 'd', 'o']);
  assert.equal(geordnet[0].tage, null);
  const zeilen = druckZeilen([offen, datiert, unbekannt], heute);
  assert.deepEqual(zeilen.map((z) => z.id), ['u', 'd', 'o']);
  assert.equal(zeilen[0].zuletzt, 'unbekannt');
  assert.equal(zeilen[0].faellig, '');
  assert.equal(zeilen[0].stand, 'überfällig');
  assert.equal(zeilen[2].zuletzt, '');
  assert.equal(druckZusammenfassung(zeilen), '3 Pflichten, 2 überfällig, 1 ohne Datum');
  // Im Kalender gibt es dafür keinen Termin.
  assert.ok(!alsICS([unbekannt]).includes('BEGIN:VEVENT'));

  // Speicherformat: Ältere Stände bekommen false; mit Datum oder bei Karten wird es false.
  const z = normalisieren({ version: 6, pflichten: [
    { id: 'a', katalogId: null, titel: 'A', intervallMonate: 12 },
    { id: 'b', katalogId: null, titel: 'B', intervallMonate: 12, unbekannt: true },
    { id: 'c', katalogId: null, titel: 'C', intervallMonate: 12, unbekannt: true, zuletzt: '2026-01-01' },
    { id: 'ehba', katalogId: 'ehba', titel: 'eHBA', intervallMonate: 60, unbekannt: true },
    { id: 'e', katalogId: null, titel: 'E', intervallMonate: 12, unbekannt: 'ja' },
  ] });
  assert.equal(z.version, VERSION);
  assert.deepEqual(z.pflichten.map((p) => p.unbekannt), [false, true, false, false, false]);
  assert.equal(ausKatalog(KATALOG[0]).unbekannt, false);
  assert.equal(eigenePflicht('X', 12).unbekannt, false);
  assert.equal(weiteresExemplar(z.pflichten, 'b').unbekannt, false);
  // Auch „Datum unbekannt“ ist eine Angabe, die eine Sicherung wert ist.
  assert.deepEqual(sicherungsHinweis({ pflichten: [z.pflichten[1]], gesichertAm: null }, heute), { art: 'nie' });

  // Zusammenführen: unbekannt bleibt, solange keine Seite ein Datum kennt.
  const hier = normalisieren({ pflichten: [{ id: 'b', titel: 'B', intervallMonate: 12, unbekannt: true }, { id: 'f', titel: 'F', intervallMonate: 12 }] }).pflichten;
  const datei = normalisieren({ pflichten: [{ id: 'b', titel: 'B', intervallMonate: 12, zuletzt: '2026-05-01' }, { id: 'f', titel: 'F', intervallMonate: 12, unbekannt: true }] }).pflichten;
  const m = zusammenfuehren(hier, datei);
  assert.deepEqual(m.pflichten.map((p) => [p.id, p.zuletzt, p.unbekannt]), [['b', '2026-05-01', false], ['f', null, true]]);
  assert.equal(m.aktualisiert, 2);
});

test('Neu im Startpaket: Hinweis nur auf nachträgliche Startpflichten, die fehlen (Speicherformat 8)', async () => {
  const { VERSION, neueStartpflichten, leererZustand } = await import('../assets/js/store.js');
  assert.ok(VERSION >= 8);
  const katalog = [
    { id: 'a', starter: true, titel: 'A', intervallMonate: 12 },
    { id: 'b', starter: true, titel: 'B', intervallMonate: 12 },
    { id: 'neu1', starter: true, starterSeit: '2026-12-11', titel: 'Neu 1', intervallMonate: 24 },
    { id: 'neu2', starter: true, starterSeit: '2027-03-01', titel: 'Neu 2', intervallMonate: 12 },
    { id: 'x', titel: 'Nicht im Startpaket', starterSeit: '2027-01-01', intervallMonate: 12 },
  ];
  const mit = (ids, startpaketStand = null) => ({ ...leererZustand(), startpaketStand, pflichten: ids.map((id) => ({ id, katalogId: id })) });
  const ids = (liste) => liste.map((k) => k.id);
  // Nie geladen: kein Hinweis, die leere Übersicht bietet ohnehin das Startpaket an.
  assert.deepEqual(neueStartpflichten(mit([]), katalog), []);
  assert.deepEqual(neueStartpflichten(mit(['x']), katalog), []);
  // Stand vor Version 8: alle nachträglichen Einträge, ältester zuerst; nie Einträge außerhalb des Startpakets.
  assert.deepEqual(ids(neueStartpflichten(mit(['a']), katalog)), ['neu1', 'neu2']);
  // Mit Stand: nur, was danach dazukam.
  assert.deepEqual(ids(neueStartpflichten(mit(['a', 'b'], '2026-12-11'), katalog)), ['neu2']);
  assert.deepEqual(ids(neueStartpflichten(mit(['a', 'b'], '2027-03-01'), katalog)), []);
  // Schon in der Liste (auch nur als weiteres Exemplar): kein Hinweis.
  const exemplar = { ...mit(['a']), pflichten: [{ id: 'a', katalogId: 'a' }, { id: 'neu1-xyz', katalogId: 'neu1' }] };
  assert.deepEqual(ids(neueStartpflichten(exemplar, katalog)), ['neu2']);

  // Im echten Katalog: Die Gefährdungsbeurteilung Biostoffe kam am 11.12.2026 dazu.
  const vorher = KATALOG.filter((k) => k.starter && !k.starterSeit).map(ausKatalog);
  // Am 30.12.2026 kam die Betreuung nach DGUV Vorschrift 2 dazu; ältester Zugang zuerst.
  // Am 01.01.2027 kam die arbeitsmedizinische Vorsorge dazu.
  assert.deepEqual(ids(neueStartpflichten({ ...leererZustand(), pflichten: vorher })), ['gefaehrdungsbeurteilung-biostoffe', 'dguv-v2-betreuung', 'arbmed-vorsorge']);
  // Wer das Startpaket am 11.12.2026 geladen hat, bekommt nur die späteren Einträge angeboten.
  assert.deepEqual(ids(neueStartpflichten({ ...leererZustand(), startpaketStand: '2026-12-11', pflichten: vorher })), ['dguv-v2-betreuung', 'arbmed-vorsorge']);
  // Wer den Hinweis auf die DGUV Vorschrift 2 am 31.12.2026 beantwortet hat, sieht nur die Vorsorge.
  assert.deepEqual(ids(neueStartpflichten({ ...leererZustand(), startpaketStand: '2026-12-31', pflichten: vorher })), ['arbmed-vorsorge']);
  // Wer die Vorsorge schon selbst im Katalog eingeschaltet hatte, bekommt keinen Hinweis darauf.
  const mitVorsorge = [...vorher, ausKatalog(KATALOG.find((k) => k.id === 'arbmed-vorsorge'))];
  assert.deepEqual(ids(neueStartpflichten({ ...leererZustand(), startpaketStand: '2026-12-31', pflichten: mitVorsorge })), []);
  for (const k of KATALOG) if (k.starterSeit !== undefined) assert.ok(k.starter && D.istISO(k.starterSeit), k.id);

  // Migration: Stände der Version 7 behalten ihre Pflichten und bekommen startpaketStand null.
  const alt = normalisieren({ version: 7, gesichertAm: '2026-12-01', pflichten: [{ ...ausKatalog(KATALOG[0]), zuletzt: '2026-01-15' }] });
  assert.equal(alt.version, VERSION);
  assert.equal(alt.startpaketStand, null);
  assert.equal(alt.pflichten[0].zuletzt, '2026-01-15');
  assert.equal(normalisieren({ pflichten: [], startpaketStand: '2026-12-12' }).startpaketStand, '2026-12-12');
  assert.equal(normalisieren({ pflichten: [], startpaketStand: 'gestern' }).startpaketStand, null);
});

test('Nachweisblatt: alle Erledigungen je Pflicht, neueste zuerst, alphabetisch', async () => {
  const { nachweisZeilen, nachweisZusammenfassung } = await import('../assets/js/druck.js');
  const stk = KATALOG.find((k) => k.id === 'stk');
  const zeilen = nachweisZeilen([
    { id: 'z', katalogId: null, titel: 'Zahnrad', intervallMonate: 12, zuletzt: null, notiz: '' },
    { id: 's', katalogId: 'stk', titel: stk.titel, intervallMonate: 24, zuletzt: '2026-03-02', verlauf: ['2022-02-15', '2024-02-20', '2026-03-02'], notiz: '' },
    { id: 'e', katalogId: 'ehba', titel: 'eHBA läuft ab', intervallMonate: 60, zuletzt: null, gueltigBis: '2028-06-30', verlauf: [], notiz: '' },
    { id: 'u', katalogId: null, titel: 'Ablage', intervallMonate: 12, zuletzt: null, unbekannt: true, notiz: '' },
    { id: 'v', katalogId: null, titel: 'Vertrag', intervallMonate: 12, ablauf: true, zuletzt: null, gueltigBis: null, notiz: '' },
  ]);
  assert.deepEqual(zeilen.map((z) => z.id), ['u', 'e', 's', 'v', 'z']);
  const s = zeilen.find((z) => z.id === 's');
  // Doppeltes Datum nur einmal, neueste zuerst; Quelle und Takt wie auf dem Druckblatt.
  assert.deepEqual(s.daten, ['02.03.2026', '20.02.2024', '15.02.2022']);
  assert.equal(s.grundlage, stk.grundlage);
  assert.equal(s.takt, 'alle 2 Jahre, zum Monatsende');
  assert.equal(s.hinweis, '');
  assert.equal(zeilen[0].hinweis, 'Datum unbekannt, keine Erledigung eingetragen');
  assert.equal(zeilen[1].hinweis, 'Gültig bis 30.06.2028');
  assert.deepEqual(zeilen[1].daten, []);
  assert.equal(zeilen[3].hinweis, 'Datum nicht eingetragen');
  assert.equal(zeilen[4].hinweis, 'Noch keine Erledigung eingetragen');
  // Ein Ausstellungsdatum aus älteren Ständen ist keine Erledigung.
  const alt = nachweisZeilen([{ id: 'a', katalogId: 'ehba', titel: 'eHBA', intervallMonate: 60, zuletzt: '2023-05-01', gueltigBis: null }]);
  assert.equal(alt[0].hinweis, 'Ausgestellt am 01.05.2023, Ablaufdatum nicht eingetragen');
  assert.deepEqual(alt[0].daten, []);

  // Karten und feste Daten zählen nicht als „noch keine“.
  assert.equal(nachweisZusammenfassung(zeilen), '5 Pflichten, 3 Erledigungen eingetragen, bei 2 noch keine');
  assert.equal(nachweisZusammenfassung(zeilen.slice(0, 1)), '1 Pflicht, keine Erledigungen eingetragen');
  assert.equal(nachweisZusammenfassung([]), '0 Pflichten, keine Erledigungen eingetragen');
});

test('Aufzählung nennt Titel in Anführungszeichen und kürzt lange Listen', () => {
  assert.equal(D.aufzaehlung([]), '');
  assert.equal(D.aufzaehlung(['A']), '„A“');
  assert.equal(D.aufzaehlung(['A', 'B']), '„A“ und „B“');
  assert.equal(D.aufzaehlung(['A', 'B', 'C']), '„A“, „B“ und „C“');
  // Eine einzelne übrige wird noch genannt statt „und 1 weitere“.
  assert.equal(D.aufzaehlung(['A', 'B', 'C', 'D', 'E', 'F']), '„A“, „B“, „C“, „D“, „E“ und „F“');
  assert.equal(D.aufzaehlung(['A', 'B', 'C', 'D', 'E', 'F', 'G']), '„A“, „B“, „C“, „D“, „E“ und 2 weitere');
  assert.equal(D.aufzaehlung(['A', 'B', 'C', 'D'], 2), '„A“, „B“ und 2 weitere');
});

test('Sicherung zusammenführen: die Vorschau kennt die betroffenen Pflichten beim Namen', async () => {
  const { zusammenfuehren } = await import('../assets/js/store.js');
  const hier = normalisieren({
    pflichten: [
      { id: 'a', titel: 'Unterweisung', intervallMonate: 12, zuletzt: '2026-03-01', verlauf: ['2025-03-01'] },
      { id: 'b', titel: 'Nur hier', intervallMonate: 24, zuletzt: null },
      { id: 'c', titel: 'Gleich', intervallMonate: 12, zuletzt: '2026-01-10' },
      { id: 'e', titel: 'Datei weiß mehr', intervallMonate: 12, zuletzt: '2025-06-01' },
      { id: 'k', katalogId: 'ehba', titel: 'eHBA', intervallMonate: 60, gueltigBis: '2030-01-31' },
    ],
  }).pflichten;
  const datei = normalisieren({
    pflichten: [
      // Hier steht die Erledigung vom 01.03.2026 zusätzlich: Ersetzen verlöre sie.
      { id: 'a', titel: 'Unterweisung', intervallMonate: 12, zuletzt: '2025-03-01' },
      { id: 'c', titel: 'Gleich', intervallMonate: 12, zuletzt: '2026-01-10' },
      { id: 'e', titel: 'Datei weiß mehr', intervallMonate: 12, zuletzt: '2026-06-01', verlauf: ['2025-06-01'] },
      // Ältere Karte in der Datei: Das Ablaufdatum von hier ginge verloren.
      { id: 'k', katalogId: 'ehba', titel: 'eHBA', intervallMonate: 60, gueltigBis: '2025-01-31' },
      { id: 'z', titel: 'Zuletzt dazu', intervallMonate: 12 },
      { id: 'd', titel: 'Dazu', intervallMonate: 12 },
    ],
  }).pflichten;
  const m = zusammenfuehren(hier, datei);
  assert.deepEqual(m.namen, {
    hinzu: ['Dazu', 'Zuletzt dazu'],
    aktualisiert: ['Datei weiß mehr'],
    nurHier: ['Nur hier'],
    hierMehr: ['eHBA', 'Unterweisung'],
  });
  assert.deepEqual([m.hinzu, m.aktualisiert, m.nurHier], [2, 1, 1]);
  // Ein identischer Stand: nichts zu nennen.
  const gleich = zusammenfuehren(hier, hier);
  assert.deepEqual(gleich.namen, { hinzu: [], aktualisiert: [], nurHier: [], hierMehr: [] });
});

test('Mehrere auf einmal eintragen: je Pflicht die übliche Regel, der Rest bleibt unberührt', async () => {
  const { mehrereEintragen, sammelbar, eigenePflicht } = await import('../assets/js/store.js');
  const p = (titel, mehr = {}) => ({ ...eigenePflicht(titel, 12), ...mehr });
  const liste = [
    p('Ohne Datum'), p('Unbekannt', { unbekannt: true }), p('Älter', { zuletzt: '2025-12-01' }),
    p('Später', { zuletzt: '2026-12-10' }), p('Gleich', { zuletzt: '2026-12-05' }), p('Nicht gewählt'),
    { ...eigenePflicht('Vertrag', 12, { ablauf: true }) },
  ];
  const stand = structuredClone(liste);
  const ids = liste.filter((x) => x.titel !== 'Nicht gewählt').map((x) => x.id);
  const e = mehrereEintragen(liste, ids, '2026-12-05');
  assert.deepEqual(e.eingetragen, ['Ohne Datum', 'Unbekannt', 'Älter']);
  assert.deepEqual(e.nachgetragen, ['Später']);
  assert.deepEqual(e.vorhanden, ['Gleich']);
  assert.deepEqual(e.pflichten.map((x) => x.zuletzt), ['2026-12-05', '2026-12-05', '2026-12-05', '2026-12-10', '2026-12-05', null, null]);
  assert.equal(e.pflichten[1].unbekannt, false);
  assert.deepEqual(e.pflichten[2].verlauf, ['2025-12-01']);
  assert.deepEqual(e.pflichten[3].verlauf, ['2026-12-05']);
  // Der alte Stand bleibt für „Rückgängig“ unverändert, und das Ergebnis übersteht das Laden.
  assert.deepEqual(liste, stand);
  assert.deepEqual(normalisieren({ pflichten: e.pflichten }).pflichten, e.pflichten);
  // Pflichten mit festem Datum stehen gar nicht erst zur Wahl.
  assert.deepEqual(sammelbar(liste).map((x) => x.titel).includes('Vertrag'), false);
});

test('Mehrere auf einmal eintragen: Meldung nennt, wo etwas anders lief', async () => {
  const { sammelText } = await import('../assets/js/store.js');
  const leer = { eingetragen: [], nachgetragen: [], vorhanden: [], zuAlt: [] };
  assert.equal(sammelText({ ...leer, eingetragen: ['A'] }, '2026-12-05'), 'Eine Erledigung vom 05.12.2026 eingetragen.');
  assert.equal(sammelText({ ...leer, eingetragen: ['A', 'B'], nachgetragen: ['C'], vorhanden: ['D'] }, '2026-12-05'),
    '3 Erledigungen vom 05.12.2026 eingetragen. Nur im Verlauf, weil dort schon ein späteres Datum steht: „C“. Schon vorher eingetragen: „D“.');
  assert.equal(sammelText({ ...leer, vorhanden: ['D', 'E'] }, '2026-12-05'), 'Der 05.12.2026 ist bereits eingetragen: „D“ und „E“.');
});

test('Auftakt: „Alles im Takt.“ nur, wenn keine Pflicht ohne Datum ist', async () => {
  const { auftaktTitel, lueckenSatz } = await import('../assets/js/auftakt.js');
  const l = (zahlen) => Object.entries(zahlen).flatMap(([status, n]) => Array.from({ length: n }, () => ({ status, tage: status === 'bald' ? 10 : 200 })));
  assert.equal(auftaktTitel(l({ geplant: 3 })), 'Alles im Takt.');
  assert.equal(lueckenSatz(l({ geplant: 3 })), '');
  assert.equal(auftaktTitel(l({ geplant: 4, offen: 14 })), 'Bei 14 Pflichten fehlt das Datum.');
  assert.equal(lueckenSatz(l({ geplant: 4, offen: 14 })), 'Die vier Pflichten mit Datum sind im Takt, vor den anderen kann Stichtag noch nicht warnen.');
  assert.equal(auftaktTitel(l({ geplant: 1, offen: 1 })), 'Bei einer Pflicht fehlt das Datum.');
  assert.equal(lueckenSatz(l({ geplant: 1, offen: 1 })), 'Die eine Pflicht mit Datum ist im Takt, vor der anderen kann Stichtag noch nicht warnen.');
  // Noch gar kein Datum: Frage statt Aussage.
  assert.equal(auftaktTitel(l({ offen: 18 })), 'Wann war es zuletzt so weit?');
  assert.equal(lueckenSatz(l({ offen: 18 })), '');
});

test('Auftakt: Dringendes geht vor, die Lücken stehen dann im Satz darunter', async () => {
  const { auftaktTitel, lueckenSatz, baldWeiter } = await import('../assets/js/auftakt.js');
  const p = (status, tage = null) => ({ status, tage });
  assert.equal(auftaktTitel([p('ueberfaellig', -3), p('bald', 5), p('offen')]), 'Eine Pflicht ist überfällig.');
  assert.equal(lueckenSatz([p('ueberfaellig', -3), p('offen')]), 'Bei einer Pflicht fehlt noch das Datum; vor ihr kann Stichtag nicht warnen.');
  assert.equal(auftaktTitel([p('bald', 5), p('bald', 30), p('offen')]), 'Zwei Stichtage in den nächsten 30 Tagen.');
  assert.equal(lueckenSatz([p('bald', 5), p('offen'), p('offen')]), 'Bei zwei Pflichten fehlt noch das Datum; vor ihnen kann Stichtag nicht warnen.');
  assert.equal(auftaktTitel([p('bald', 60), p('geplant', 200)]), 'Ein Stichtag rückt näher.');
  // Nur gelbe Pflichten zählen: Ein ferner Termin ohne Vorlauf macht „30 Tage“ nicht falsch.
  assert.equal(baldWeiter([p('bald', 5), p('geplant', 200)]), false);
});

test('Tageswechsel: erkennt den neuen Tag und schreibt die Quartalsanzeige', async () => {
  const W = await import('../assets/js/tageswechsel.js');
  assert.equal(W.tagGewechselt('2026-12-20', tag('2026-12-20')), false);
  assert.equal(W.tagGewechselt('2026-12-20', tag('2026-12-21')), true);
  assert.equal(W.tagGewechselt('2026-12-31', tag('2027-01-01')), true);
  assert.deepEqual(W.quartalZeile(tag('2026-12-20')), { kurz: 'Q4 2026', rest: 'noch 11 Tage' });
  assert.deepEqual(W.quartalZeile(tag('2026-12-30')), { kurz: 'Q4 2026', rest: 'noch 1 Tag' });
  assert.deepEqual(W.quartalZeile(tag('2026-12-31')), { kurz: 'Q4 2026', rest: 'endet heute' });
  assert.deepEqual(W.quartalZeile(tag('2027-01-01')), { kurz: 'Q1 2027', rest: 'noch 89 Tage' });
});

test('Tageswechsel: Neuzeichnen wartet, solange etwas Ungespeichertes in einem Feld steht', async () => {
  const { ungespeichert } = await import('../assets/js/tageswechsel.js');
  assert.equal(ungespeichert([]), false);
  // Gespeicherte Werte: Wert gleich Vorgabe, Schalter wie gezeichnet.
  assert.equal(ungespeichert([
    { typ: 'date', wert: '2026-03-01', vorgabe: '2026-03-01' },
    { typ: 'text', wert: '', vorgabe: '' },
    { typ: 'checkbox', an: true, vorgabeAn: true },
    { typ: 'radio', an: false, vorgabeAn: false },
    { typ: 'file', wert: '' },
  ]), false);
  assert.equal(ungespeichert([{ typ: 'text', wert: 'Wartung Klima', vorgabe: '' }]), true);
  assert.equal(ungespeichert([{ typ: 'number', wert: '12', vorgabe: '24' }]), true);
  assert.equal(ungespeichert([{ typ: 'radio', an: true, vorgabeAn: false }]), true);
  // Halb getipptes Datum: Der Browser meldet noch keinen Wert.
  assert.equal(ungespeichert([{ typ: 'date', wert: '', vorgabe: '', unfertig: true }]), true);
  assert.equal(ungespeichert([{ typ: 'file', wert: 'C:\\fakepath\\sicherung.json' }]), true);
});

test('Weiteres Exemplar aus dem Katalog: Vorbild ist das letzte Exemplar, gezählt wird vom Katalogtitel', async () => {
  const { exemplarAusKatalog } = await import('../assets/js/store.js');
  const k = KATALOG.find((x) => x.id === 'mtk');
  // Nicht eingeschaltet: kein Vorbild, kein Exemplar.
  assert.equal(exemplarAusKatalog([], k), null);

  const erstes = { ...ausKatalog(k), zuletzt: '2025-03-15', notiz: 'Empfang', verlauf: ['2023-03-01'] };
  const liste = [erstes];
  const zwei = exemplarAusKatalog(liste, k);
  assert.equal(zwei.katalogId, 'mtk');
  assert.equal(zwei.titel, `${k.titel} (2)`);
  assert.notEqual(zwei.id, erstes.id);
  assert.equal(zwei.zuletzt, null);
  assert.equal(zwei.notiz, '');
  assert.deepEqual(zwei.verlauf, []);
  liste.push(zwei);

  // Das zweite wurde umbenannt und hat einen eigenen Takt: Das dritte übernimmt den Takt,
  // zählt aber vom Katalogtitel weiter, nicht vom neuen Namen.
  zwei.titel = 'Blutdruckmessgerät Sprechzimmer 2';
  zwei.intervallMonate = 12;
  zwei.vorlaufWochen = 4;
  const drei = exemplarAusKatalog(liste, k);
  assert.equal(drei.titel, `${k.titel} (2)`);
  assert.equal(drei.intervallMonate, 12);
  assert.equal(drei.vorlaufWochen, 4);
  liste.push(drei);
  assert.equal(exemplarAusKatalog(liste, k).titel, `${k.titel} (3)`);

  // Keine Hilfskennung gelangt in die Liste, alle Kennungen bleiben eindeutig.
  assert.ok(liste.every((p) => !p.id.includes('\u0000')));
  assert.equal(new Set(liste.map((p) => p.id)).size, liste.length);

  // Karten bleiben Karten.
  const ehba = KATALOG.find((x) => x.id === 'ehba');
  const karte = exemplarAusKatalog([{ ...ausKatalog(ehba), ablauf: true, gueltigBis: '2028-05-31' }], ehba);
  assert.equal(karte.ablauf, true);
  assert.equal(karte.gueltigBis, null);

  // Gespeichert und wieder geladen bleiben alle Exemplare erhalten.
  const z = normalisieren({ version: 8, pflichten: liste });
  assert.equal(z.pflichten.filter((p) => p.katalogId === 'mtk').length, 3);
});

test('Katalog: mehrfach nur als true und nur bei Geräten und Karten', () => {
  const mehrfach = KATALOG.filter((k) => k.mehrfach !== undefined);
  assert.ok(mehrfach.length > 0);
  for (const k of mehrfach) {
    assert.equal(k.mehrfach, true, k.id);
    assert.ok(k.bereich === 'geraete' || k.ablauf === true, `mehrfach bei ${k.id}?`);
  }
});

test('Eigene Pflicht nachträglich zwischen Intervall und festem Datum umstellen', async () => {
  const { eigenePflicht, stichtagArtWechseln, artWechselText, normalisieren } = await import('../assets/js/store.js');
  const basis = { ...eigenePflicht('Wartung Klimaanlage', 12), zuletzt: '2026-03-10', verlauf: ['2025-03-01'] };

  // Intervall → fest: bisheriger Stichtag wird „Fällig am“, letzte Erledigung kommt in den Verlauf.
  const fest = stichtagArtWechseln(basis, true);
  assert.equal(fest.ablauf, true);
  assert.equal(fest.gueltigBis, '2027-03-10');
  assert.equal(fest.zuletzt, null);
  assert.deepEqual(fest.verlauf, ['2026-03-10', '2025-03-01']);
  assert.equal(D.toISO(D.faelligAm(fest)), '2027-03-10');
  assert.equal(D.ablaufGeschaetzt(fest), false);
  assert.equal(D.taktText(fest), 'festes Datum');
  assert.match(artWechselText(fest), /Fällig am 10\.03\.2027/);
  // Übersteht Speichern und Laden.
  assert.deepEqual(normalisieren({ pflichten: [fest] }).pflichten[0], fest);

  // Und zurück: „Fällig am“ entfällt, die jüngste Erledigung ist wieder die letzte, Intervall wie vorher.
  const zurueck = stichtagArtWechseln(fest, false);
  assert.deepEqual(zurueck, basis);
  assert.match(artWechselText(zurueck), /Erledigung vom 10\.03\.2026/);

  // Ohne Datum: fest ohne „Fällig am“; „Datum unbekannt“ entfällt, weil es nur mit Intervall gilt.
  const leer = stichtagArtWechseln({ ...eigenePflicht('Konnektor-Zertifikat', 60), unbekannt: true }, true);
  assert.equal(leer.gueltigBis, null);
  assert.equal(leer.unbekannt, false);
  assert.equal(D.status(leer), 'offen');
  assert.match(artWechselText(leer), /Tragen Sie das Datum/);
  const leerZurueck = stichtagArtWechseln({ ...leer, gueltigBis: '2028-01-31' }, false);
  assert.equal(leerZurueck.zuletzt, null);
  assert.equal(leerZurueck.gueltigBis, null);
  assert.match(artWechselText(leerZurueck), /zuletzt erledigt/);

  // Katalogpflichten und Pflichten, die schon so stehen, bleiben unberührt.
  const katalog = { ...ausKatalog(KATALOG[0]), zuletzt: '2026-01-01' };
  assert.equal(stichtagArtWechseln(katalog, true), katalog);
  assert.equal(stichtagArtWechseln(basis, false), basis);
});

test('Druckblatt nach Bereich: Reihenfolge des Katalogs, eigene Pflichten zuletzt, leere Bereiche entfallen', async () => {
  const { druckZeilen, druckGruppen } = await import('../assets/js/druck.js');
  const heute = tag('2026-12-27');
  const aus = (id, zuletzt, extra = {}) => ({ ...ausKatalog(KATALOG.find((k) => k.id === id)), zuletzt, ...extra });
  const zeilen = druckZeilen([
    { id: 'e1', katalogId: null, titel: 'Wartung Klimaanlage', intervallMonate: 12, zuletzt: '2026-03-01', notiz: '' },
    aus('feuerloescher', '2025-06-01', { id: 'g1' }),
    aus('arbeitsschutz-unterweisung', '2026-02-01', { id: 't1' }),
    aus('stk', '2026-11-15', { id: 'g2' }),
    aus('gefaehrdungsbeurteilung', null, { id: 't2' }),
    // Ein Eintrag, den der Katalog nicht mehr kennt, zählt wie eine eigene Pflicht.
    { id: 'x1', katalogId: 'gibt-es-nicht', titel: 'Alter Eintrag', intervallMonate: 12, zuletzt: '2026-05-01', notiz: '' },
  ], heute);
  const gruppen = druckGruppen(zeilen);
  assert.deepEqual(gruppen.map((g) => g.id), ['team', 'geraete', 'eigen']);
  assert.equal(gruppen[0].titel, BEREICHE.find((b) => b.id === 'team').titel);
  assert.equal(gruppen.at(-1).titel, 'Eigene Pflichten');
  // Innerhalb des Bereichs bleibt die Reihenfolge der Übersicht: früherer Stichtag oben, ohne Datum zuletzt.
  assert.deepEqual(gruppen[0].zeilen.map((z) => z.id), ['t1', 't2']);
  assert.deepEqual(gruppen[1].zeilen.map((z) => z.id), ['g1', 'g2']);
  assert.deepEqual(gruppen[2].zeilen.map((z) => z.id), ['e1', 'x1']);
  // Keine Zeile geht verloren, keine steht doppelt.
  assert.equal(gruppen.reduce((n, g) => n + g.zeilen.length, 0), zeilen.length);
  assert.deepEqual(druckGruppen([]), []);
});

test('Nachweisblatt nach Bereich: Gruppen wie im Katalog, innerhalb alphabetisch', async () => {
  const { nachweisZeilen, druckGruppen } = await import('../assets/js/druck.js');
  const aus = (id, extra = {}) => ({ ...ausKatalog(KATALOG.find((k) => k.id === id)), ...extra });
  const zeilen = nachweisZeilen([
    { id: 'e1', katalogId: null, titel: 'Wartung Klimaanlage', intervallMonate: 12, zuletzt: '2026-03-01', notiz: '' },
    aus('stk', { id: 'g2', titel: 'STK Defibrillator', zuletzt: '2026-11-15' }),
    aus('feuerloescher', { id: 'g1', titel: 'Feuerlöscher', zuletzt: '2025-06-01' }),
    aus('gefaehrdungsbeurteilung', { id: 't2', titel: 'Gefährdungsbeurteilung' }),
    aus('arbeitsschutz-unterweisung', { id: 't1', titel: 'Arbeitsschutz-Unterweisung', zuletzt: '2026-02-01' }),
    { id: 'x1', katalogId: 'gibt-es-nicht', titel: 'Alter Eintrag', intervallMonate: 12, zuletzt: '2026-05-01', notiz: '' },
  ]);
  assert.equal(zeilen.find((z) => z.id === 'g1').bereich, KATALOG.find((k) => k.id === 'feuerloescher').bereich);
  assert.equal(zeilen.find((z) => z.id === 'x1').bereich, 'eigen');
  const gruppen = druckGruppen(zeilen);
  assert.deepEqual(gruppen.map((g) => g.id), ['team', 'geraete', 'eigen']);
  // Die alphabetische Reihenfolge des Nachweisblatts bleibt in jedem Bereich erhalten.
  assert.deepEqual(gruppen[0].zeilen.map((z) => z.id), ['t1', 't2']);
  assert.deepEqual(gruppen[1].zeilen.map((z) => z.id), ['g1', 'g2']);
  assert.deepEqual(gruppen[2].zeilen.map((z) => z.id), ['x1', 'e1']);
  assert.equal(gruppen.reduce((n, g) => n + g.zeilen.length, 0), zeilen.length);
});
