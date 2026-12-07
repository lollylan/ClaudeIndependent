// Regeln für die Meldung unten auf der Seite: wie lange sie steht und welche Taste „Rückgängig“
// auslöst. Ohne DOM-Zugriff, damit es sich testen lässt.

export const MELDUNG_MIN_MS = 9000;
export const MELDUNG_MAX_MS = 20000;
// Nachdem Maus oder Fokus die Meldung verlassen haben, bleibt sie noch so lange stehen.
export const MELDUNG_NACHLAUF_MS = 5000;

// Längere Meldungen (etwa mit neuem Stichtag und Verlaufshinweis) brauchen mehr Lesezeit:
// rund 60 ms je Zeichen, mindestens 9, höchstens 20 Sekunden.
export function meldungDauer(text) {
  const n = String(text ?? '').length;
  return Math.min(MELDUNG_MAX_MS, Math.max(MELDUNG_MIN_MS, 3000 + n * 60));
}

// Felder, in denen Strg+Z dem Browser gehört: Dort nimmt es den letzten Tippfehler zurück.
// Datumsfelder gehören nicht dazu; sie kennen kein eigenes Rückgängig, und nach einer Eingabe
// in der Zeile steht der Fokus schon im Datumsfeld der nächsten Zeile.
const TEXTFELDER = new Set(['text', 'number', 'search', 'email', 'url', 'tel', 'password']);

export function istTextfeld(ziel) {
  if (!ziel) return false;
  if (ziel.isContentEditable) return true;
  const tag = String(ziel.tagName ?? '').toUpperCase();
  if (tag === 'TEXTAREA') return true;
  return tag === 'INPUT' && TEXTFELDER.has(String(ziel.type ?? 'text').toLowerCase());
}

// Strg+Z, am Mac ⌘Z, ohne weitere Umschalttasten (Strg+Umschalt+Z heißt anderswo „Wiederholen“).
export function istRueckgaengigTaste(e, ziel) {
  if (!e || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return false;
  if (String(e.key ?? '').toLowerCase() !== 'z') return false;
  return !istTextfeld(ziel);
}

export function istApple(plattform) {
  return /mac|iphone|ipad/i.test(String(plattform ?? ''));
}

export function kuerzelText(plattform) {
  return istApple(plattform) ? '⌘Z' : 'Strg+Z';
}
