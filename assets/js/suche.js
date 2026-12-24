// Suche in der Übersicht: Wer gerade vom Feuerlöscher-Service kommt, soll die Zeile finden, ohne
// die Gruppen durchzusehen. Hier stehen die Regeln dafür, ohne DOM-Zugriff, damit sie sich testen lassen.

// Ab so vielen Pflichten steht das Suchfeld über der Liste; bei kürzeren Listen genügt der Blick.
export const SUCHE_AB = 8;

// Klein, ohne Akzente, ß als ss: „Feuerloscher“ und „FEUERLÖSCHER“ finden „Feuerlöscher“.
export function vereinfachen(text) {
  return String(text ?? '')
    .toLocaleLowerCase('de-DE')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

// Suchtext in Wörter zerlegt; jedes Wort muss vorkommen, die Reihenfolge ist gleich.
export function suchWoerter(text) {
  return vereinfachen(text).split(/[\s,;]+/).filter(Boolean);
}

// In der Praxis sagt man „MTK“ und „STK“, im Titel steht es ausgeschrieben; beides soll finden.
const KUERZEL = [
  ['messtechnische kontrolle', 'mtk'],
  ['sicherheitstechnische kontrolle', 'stk'],
];

// Durchsucht werden Bezeichnung, Notiz und beim Katalogeintrag dessen ursprünglicher Titel und die
// Quelle: Ein in „MTK Sprechzimmer 2“ umbenanntes Exemplar findet man so auch unter „Blutdruck“
// oder „MPBetreibV“. Der lange Hinweistext bleibt draußen, er brächte zu viele Zufallstreffer.
export function passtZurSuche(pflicht, katalog, woerter) {
  if (!woerter.length) return true;
  let heuhaufen = vereinfachen([pflicht.titel, pflicht.notiz, katalog?.titel, katalog?.grundlage].filter(Boolean).join(' '));
  for (const [lang, kurz] of KUERZEL) if (heuhaufen.includes(lang)) heuhaufen += ` ${kurz}`;
  return woerter.every((w) => heuhaufen.includes(w));
}

// Zeile unter dem Suchfeld; ohne Suchtext leer, damit der Screenreader nichts ansagt.
export function suchStand(treffer, gesamt, text) {
  if (!suchWoerter(text).length) return '';
  if (treffer === 0) return `Keine Pflicht passt zu „${text.trim()}“.`;
  if (treffer === gesamt) return gesamt === 1 ? 'Die eine Pflicht passt.' : `Alle ${gesamt} Pflichten passen.`;
  return `${treffer} von ${gesamt} Pflichten ${treffer === 1 ? 'passt' : 'passen'}.`;
}
