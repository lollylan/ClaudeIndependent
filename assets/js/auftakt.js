// Überschrift und Lückensatz am Kopf der Übersicht. Ohne DOM, damit die Aussagen prüfbar bleiben:
// „Alles im Takt.“ darf nur dort stehen, wo Stichtag wirklich jede Pflicht der Liste beurteilen kann.

import { BALD_TAGE } from './datum.js';

const ZAHLWORT = ['Keine', 'Eine', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs', 'Sieben', 'Acht', 'Neun', 'Zehn', 'Elf', 'Zwölf'];
export const zahlwort = (n) => ZAHLWORT[n] ?? String(n);

// Mit Vorlaufzeit kann eine Pflicht schon Monate vorher „bald“ sein; dann stimmt „30 Tage“ nicht mehr.
export function baldWeiter(liste) {
  return liste.some((p) => p.status === 'bald' && p.tage > BALD_TAGE);
}

// `liste`: Einträge mit `status` und `tage`, wie aus `ordnen` in datum.js.
export function auftaktTitel(liste) {
  const zahl = (s) => liste.filter((p) => p.status === s).length;
  const ueberfaellig = zahl('ueberfaellig');
  const bald = zahl('bald');
  const offen = zahl('offen');
  if (ueberfaellig) return ueberfaellig === 1 ? 'Eine Pflicht ist überfällig.' : `${zahlwort(ueberfaellig)} Pflichten sind überfällig.`;
  if (bald && baldWeiter(liste)) return bald === 1 ? 'Ein Stichtag rückt näher.' : `${zahlwort(bald)} Stichtage rücken näher.`;
  if (bald) return bald === 1 ? 'Ein Stichtag in den nächsten 30 Tagen.' : `${zahlwort(bald)} Stichtage in den nächsten 30 Tagen.`;
  if (offen === liste.length) return 'Wann war es zuletzt so weit?';
  if (offen) return offen === 1 ? 'Bei einer Pflicht fehlt das Datum.' : `Bei ${zahlwort(offen).toLowerCase()} Pflichten fehlt das Datum.`;
  return 'Alles im Takt.';
}

// Was Stichtag nicht weiß, solange Daten fehlen. Leer, wenn nichts oder noch alles fehlt.
export function lueckenSatz(liste) {
  const offen = liste.filter((p) => p.status === 'offen').length;
  if (!offen || offen === liste.length) return '';
  const mitDatum = liste.length - offen;
  // Nichts überfällig, nichts bald: Dann steht die Lücke schon in der Überschrift.
  if (liste.every((p) => p.status === 'offen' || p.status === 'geplant')) {
    const bekannt = mitDatum === 1 ? 'Die eine Pflicht mit Datum ist im Takt' : `Die ${mitDatum <= 12 ? zahlwort(mitDatum).toLowerCase() : mitDatum} Pflichten mit Datum sind im Takt`;
    return `${bekannt}, vor ${offen === 1 ? 'der anderen' : 'den anderen'} kann Stichtag noch nicht warnen.`;
  }
  return offen === 1
    ? 'Bei einer Pflicht fehlt noch das Datum; vor ihr kann Stichtag nicht warnen.'
    : `Bei ${zahlwort(offen).toLowerCase()} Pflichten fehlt noch das Datum; vor ihnen kann Stichtag nicht warnen.`;
}
