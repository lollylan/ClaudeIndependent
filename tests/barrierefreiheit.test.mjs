// Barrierefreiheit im Markup der Übersicht: Knöpfe, die in jeder Pflichtzeile gleich heißen,
// müssen für Screenreader und Sprachsteuerung die Pflicht nennen. app.js greift auf das DOM zu
// und lässt sich nicht im Node-Testrunner laden; geprüft wird deshalb der Quelltext.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const quelle = readFileSync(new URL('../assets/js/app.js', import.meta.url), 'utf8');

// Alle Knöpfe, die je Pflicht einmal vorkommen.
const JE_PFLICHT = ['data-erledigt', 'data-neuekarte', 'data-details', 'data-unbekannt', 'data-exemplar', 'data-entfernen', 'data-nachtragen', 'data-verlauf', 'data-neuesexemplar'];

function knoepfeMit(attribut) {
  const muster = new RegExp(`<button[^>]*\\s${attribut}=[^>]*>[\\s\\S]*?</button>`, 'g');
  return quelle.match(muster) ?? [];
}

for (const attribut of JE_PFLICHT) {
  test(`Knopf mit ${attribut} nennt die Pflicht für Screenreader`, () => {
    const knoepfe = knoepfeMit(attribut);
    assert.ok(knoepfe.length > 0, `kein Knopf mit ${attribut} gefunden`);
    for (const k of knoepfe) {
      assert.match(k, /\$\{fuer\}|nur-vorlesen/, `ohne Titel der Pflicht: ${k}`);
      // Die sichtbare Aufschrift bleibt vorn (WCAG 2.5.3): kein aria-label, das sie ersetzt.
      assert.doesNotMatch(k, /aria-label=/, `aria-label überdeckt die Aufschrift: ${k}`);
    }
  });
}

test('„Streichen“ im Verlauf nennt Datum und Pflicht hinter der Aufschrift', () => {
  const [k] = knoepfeMit('data-verlauf');
  assert.match(k, />Streichen<span class="nur-vorlesen">: Erledigung vom \$\{datum\}, \$\{esc\(p\.titel\)\}<\/span>/);
});

test('Datumsfelder in der Zeile heißen erst nach ihrer Beschriftung, dann nach der Pflicht', () => {
  const felder = quelle.match(/<input type="date"[^>]*data-ort="zeile"[^>]*>/g) ?? [];
  assert.equal(felder.length, 2, 'erwartet: „Zuletzt erledigt am“ und „Gültig bis“/„Fällig am“');
  for (const f of felder) {
    assert.match(f, /aria-labelledby="z-\$\{esc\(p\.id\)\} t-\$\{esc\(p\.id\)\}"/, f);
    assert.doesNotMatch(f, /aria-label=/, f);
  }
  // Die sichtbare Beschriftung trägt die Kennung und ist nicht vor dem Screenreader versteckt.
  assert.equal((quelle.match(/<span id="z-\$\{esc\(p\.id\)\}">/g) ?? []).length, 2);
});

test('Gruppenüberschriften lesen die Zahl mit Wort vor', () => {
  assert.match(quelle, /<span aria-hidden="true">\$\{liste\.length\}<\/span><span class="nur-vorlesen">, \$\{liste\.length === 1 \? 'eine Pflicht' : `\$\{liste\.length\} Pflichten`\}<\/span>/);
});

test('Details-Bereich ist als Gruppe nach dem Titel der Pflicht benannt', () => {
  assert.match(quelle, /<h3 id="t-\$\{esc\(p\.id\)\}">/);
  assert.match(quelle, /class="pflicht__details" id="d-\$\{esc\(p\.id\)\}" role="group" aria-labelledby="t-\$\{esc\(p\.id\)\}"/);
});

test('Katalogschalter heißen nach dem Titel, Quelle und Takt sind Beschreibung', () => {
  assert.match(quelle, /data-umschalten="\$\{k\.id\}"[^>]*aria-labelledby="k-\$\{k\.id\}" aria-describedby="kt-\$\{k\.id\} kx-\$\{k\.id\}"/);
  for (const id of ['k-', 'kt-', 'kx-']) assert.ok(quelle.includes(`id="${id}\${k.id}"`), `id ${id} fehlt`);
});

test('Die Klasse nur-vorlesen ist im Stil definiert', () => {
  const css = readFileSync(new URL('../assets/css/app.css', import.meta.url), 'utf8');
  assert.match(css, /\.nur-vorlesen\s*\{[^}]*clip-path/);
});
