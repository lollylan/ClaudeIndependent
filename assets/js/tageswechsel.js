// Bleibt Stichtag am Praxisrechner über Nacht offen, muss die Seite am Morgen mit dem neuen Tag
// rechnen: Plaketten, Gruppen, Jahresband, Quartalsanzeige und das späteste wählbare Datum.
// Hier stehen die Regeln dafür, ohne DOM-Zugriff, damit sie sich testen lassen.

import { heute, toISO, quartal } from './datum.js';

// Hat der Tag gewechselt, seit die Seite zuletzt gezeichnet wurde?
export function tagGewechselt(angezeigtISO, jetzt = heute()) {
  return toISO(jetzt) !== angezeigtISO;
}

// Die Quartalsanzeige oben rechts, etwa { kurz: 'Q4 2026', rest: 'noch 11 Tage' }.
export function quartalZeile(d = heute()) {
  const q = quartal(d);
  const rest = q.tageRest === 0 ? 'endet heute' : `noch ${q.tageRest} ${q.tageRest === 1 ? 'Tag' : 'Tage'}`;
  return { kurz: `Q${q.q} ${q.jahr}`, rest };
}

// Steht in einem Feld etwas, das noch nicht gespeichert ist? Dann wartet das Neuzeichnen, denn es
// würde die Eingabe verwerfen, etwa die halb getippte Bezeichnung einer eigenen Pflicht. Ein Feld
// ist hier ein schlichtes Objekt: { typ, wert, vorgabe, an, vorgabeAn, unfertig }. „unfertig“ heißt,
// der Browser hält eine halbe Eingabe fest, die er (noch) nicht als Wert meldet, etwa „12.03.“
// in einem Datumsfeld.
export function ungespeichert(felder) {
  return felder.some((f) => {
    if (f.unfertig) return true;
    if (f.typ === 'checkbox' || f.typ === 'radio') return Boolean(f.an) !== Boolean(f.vorgabeAn);
    if (f.typ === 'file') return Boolean(f.wert);
    return (f.wert ?? '') !== (f.vorgabe ?? '');
  });
}
