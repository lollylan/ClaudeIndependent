import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { reihenSchritt } from '../assets/js/tasten.js';

test('reihenSchritt: Pfeile gehen einen Punkt weiter oder zurück', () => {
  assert.equal(reihenSchritt('ArrowRight', 2, 5), 3);
  assert.equal(reihenSchritt('ArrowDown', 2, 5), 3);
  assert.equal(reihenSchritt('ArrowLeft', 2, 5), 1);
  assert.equal(reihenSchritt('ArrowUp', 2, 5), 1);
});

test('reihenSchritt: am Rand bleibt der Fokus stehen', () => {
  assert.equal(reihenSchritt('ArrowRight', 4, 5), 4);
  assert.equal(reihenSchritt('ArrowLeft', 0, 5), 0);
  assert.equal(reihenSchritt('ArrowRight', 0, 1), 0);
});

test('reihenSchritt: Pos1 und Ende springen an den Anfang und ans Ende', () => {
  assert.equal(reihenSchritt('Home', 3, 5), 0);
  assert.equal(reihenSchritt('End', 1, 5), 4);
});

test('reihenSchritt: andere Tasten und leere Reihen bewirken nichts', () => {
  assert.equal(reihenSchritt('Enter', 1, 5), null);
  assert.equal(reihenSchritt('Tab', 1, 5), null);
  assert.equal(reihenSchritt('ArrowRight', 0, 0), null);
  assert.equal(reihenSchritt('ArrowRight', undefined, 3), 1);
  assert.equal(reihenSchritt('ArrowLeft', 9, 3), 1);
});

test('Jahresband: nur der erste Punkt ist ein Tab-Halt, die Reihe sagt, wie es weitergeht', () => {
  const quelle = readFileSync(new URL('../assets/js/app.js', import.meta.url), 'utf8');
  const marke = quelle.match(/<button type="button" class="band__marke[^>]*>/)?.[0] ?? '';
  assert.match(marke, /tabindex="\$\{i === 0 \? 0 : -1\}"/, marke);
  assert.match(quelle, /class="band__spur" role="group" aria-label="Stichtage[^"]*Pfeiltasten[^"]*"/);
});
