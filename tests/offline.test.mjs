// Offline-Kopie (sw.js): Die Liste der abgelegten Dateien muss zum Projektordner passen, und der
// Service Worker darf nur lesende Anfragen an die eigene Seite anfassen. sw.js läuft im Browser
// als klassisches Skript; hier wird es in einer leeren Umgebung ausgeführt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const wurzel = new URL('../', import.meta.url);
const quelle = readFileSync(new URL('sw.js', wurzel), 'utf8');

function ausfuehren() {
  const ereignisse = {};
  const umgebung = { self: { addEventListener: (name, f) => { ereignisse[name] = f; } } };
  vm.createContext(umgebung);
  vm.runInContext(`${quelle}\n;self.__DATEIEN = DATEIEN; self.__zustaendig = zustaendig;`, umgebung);
  return { ereignisse, DATEIEN: umgebung.self.__DATEIEN, zustaendig: umgebung.self.__zustaendig };
}

const { ereignisse, DATEIEN, zustaendig } = ausfuehren();

test('sw.js meldet sich für install, activate und fetch an', () => {
  for (const name of ['install', 'activate', 'fetch']) assert.equal(typeof ereignisse[name], 'function', name);
});

test('jede abgelegte Datei gibt es im Projektordner', () => {
  for (const d of DATEIEN) {
    if (d === './') continue;
    assert.ok(existsSync(new URL(d, wurzel)), `fehlt: ${d}`);
  }
});

test('alle Module, Stile und Schriften der Seite sind abgelegt', () => {
  const erwartet = [
    './index.html',
    ...readdirSync(new URL('assets/js/', wurzel)).filter((f) => f.endsWith('.js')).map((f) => `./assets/js/${f}`),
    ...readdirSync(new URL('assets/css/', wurzel)).filter((f) => f.endsWith('.css')).map((f) => `./assets/css/${f}`),
    ...readdirSync(new URL('assets/fonts/', wurzel)).filter((f) => f.endsWith('.woff2')).map((f) => `./assets/fonts/${f}`),
    './assets/favicon.svg',
  ];
  for (const d of erwartet) assert.ok(DATEIEN.includes(d), `nicht in sw.js eingetragen: ${d}`);
});

test('index.html lädt nur Dateien, die abgelegt sind', () => {
  const html = readFileSync(new URL('index.html', wurzel), 'utf8');
  const verweise = [...html.matchAll(/(?:href|src)="(assets\/[^"#?]+)"/g)].map((m) => `./${m[1]}`);
  assert.ok(verweise.length > 0);
  for (const v of verweise) assert.ok(DATEIEN.includes(v), `nicht abgelegt: ${v}`);
});

test('zuständig nur für GET an die eigene Seite', () => {
  const bereich = 'https://lollylan.github.io/ClaudeIndependent/';
  assert.equal(zustaendig('GET', `${bereich}assets/js/app.js`, bereich), true);
  assert.equal(zustaendig('GET', bereich, bereich), true);
  assert.equal(zustaendig('POST', `${bereich}assets/js/app.js`, bereich), false);
  assert.equal(zustaendig('GET', 'https://lollylan.github.io/anderes-projekt/', bereich), false);
  assert.equal(zustaendig('GET', 'https://example.org/ClaudeIndependent/', bereich), false);
});

test('sw.js fragt nichts außerhalb der eigenen Herkunft an', () => {
  assert.doesNotMatch(quelle, /https?:\/\//, 'keine festen Adressen im Service Worker');
  assert.doesNotMatch(quelle, /localStorage\s*[.[]|indexedDB/, 'der Service Worker fasst keine Eingaben an');
});
