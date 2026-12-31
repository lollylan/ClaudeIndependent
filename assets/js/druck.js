// Druckblatt für den QM-Ordner: alle Pflichten als Tabelle, nach Stichtag sortiert.
// Reine Logik ohne DOM-Zugriff, damit sie mit `npm test` prüfbar bleibt.

import * as D from './datum.js';
import { BEREICHE, katalogEintrag } from './katalog.js';

const STAND = {
  ueberfaellig: 'überfällig',
  bald: 'bald fällig',
  geplant: 'geplant',
  offen: 'ohne Datum',
};

// Liefert eine Zeile je Pflicht, in derselben Reihenfolge wie die Übersicht (D.ordnen):
// unbekanntes Datum zuerst, dann Pflichten mit Stichtag (früheste oben), danach die ohne Datum alphabetisch.
export function druckZeilen(pflichten, stichtag = D.heute()) {
  return D.ordnen(pflichten, stichtag)
    .map(({ pflicht: p, faellig, status }) => {
      const k = p.katalogId ? katalogEintrag(p.katalogId) : null;
      // Bei einer Karte mit eingetragenem Ablaufdatum gibt es keine „letzte Erledigung“.
      const mitAblauf = D.istAblauf(p) && Boolean(p.gueltigBis);
      return {
        id: p.id,
        titel: p.titel,
        bereich: k ? k.bereich : 'eigen',
        grundlage: k ? k.grundlage : 'Eigene Pflicht',
        takt: D.taktText(p),
        vorlauf: D.hatVorlauf(p) ? D.vorlaufText(p.vorlaufWochen) : '',
        richtwert: Boolean(k && k.richtwert && k.intervallMonate === p.intervallMonate),
        notiz: p.notiz || '',
        zuletzt: p.zuletzt && !mitAblauf ? D.formatDatum(D.parseISO(p.zuletzt)) : D.istUnbekannt(p) ? 'unbekannt' : '',
        // Die Erledigung davor, damit das Blatt auch den letzten Abstand zeigt.
        zuvor: p.zuletzt && !mitAblauf && p.verlauf?.length ? D.formatDatum(D.parseISO(p.verlauf[0])) : '',
        faellig: faellig ? D.formatDatum(faellig) : '',
        status,
        stand: STAND[status],
        // Ein vereinbarter Termin, etwa mit dem Prüfdienst; ändert den Stand nicht.
        termin: D.istISO(p.termin) ? D.formatDatum(D.parseISO(p.termin)) : '',
      };
    });
}

// Das Druckblatt wahlweise nach Bereichen des Katalogs, wie viele Praxen ihren QM-Ordner gliedern.
// Reihenfolge der Bereiche wie im Katalog, eigene Pflichten zuletzt; leere Bereiche entfallen.
// Innerhalb eines Bereichs bleibt die Reihenfolge der Zeilen erhalten: auf dem Druckblatt nach Dringlichkeit,
// auf dem Nachweisblatt alphabetisch.
export const EIGENE = { id: 'eigen', titel: 'Eigene Pflichten' };

export function druckGruppen(zeilen) {
  const bekannt = new Set(BEREICHE.map((b) => b.id));
  return [...BEREICHE, EIGENE]
    .map((b) => ({
      id: b.id,
      titel: b.titel,
      zeilen: zeilen.filter((z) => (b.id === 'eigen' ? !bekannt.has(z.bereich) : z.bereich === b.id)),
    }))
    .filter((g) => g.zeilen.length > 0);
}

// Kurze Zusammenfassung für den Kopf des Blattes.
export function druckZusammenfassung(zeilen) {
  const zaehle = (s) => zeilen.filter((z) => z.status === s).length;
  const teile = [`${zeilen.length} ${zeilen.length === 1 ? 'Pflicht' : 'Pflichten'}`];
  const ue = zaehle('ueberfaellig');
  const bald = zaehle('bald');
  const offen = zaehle('offen');
  if (ue) teile.push(`${ue} überfällig`);
  if (bald) teile.push(`${bald} bald fällig`);
  if (offen) teile.push(`${offen} ohne Datum`);
  return teile.join(', ');
}

// Nachweisblatt für Begehungen und den QM-Ordner: je Pflicht alle in Stichtag eingetragenen
// Erledigungen, neueste zuerst. Alphabetisch nach Titel, damit man eine Pflicht schnell findet.
// Karten und eigene Pflichten mit festem Datum haben keine Erledigungen, nur ein Datum;
// für sie steht ein Satz statt einer Datumsreihe.
export function nachweisZeilen(pflichten) {
  return [...pflichten]
    .sort((a, b) => String(a.titel ?? '').localeCompare(String(b.titel ?? ''), 'de') || String(a.id).localeCompare(String(b.id)))
    .map((p) => {
      const k = p.katalogId ? katalogEintrag(p.katalogId) : null;
      const fest = D.istAblauf(p);
      const daten = fest ? [] : [...new Set([p.zuletzt, ...(p.verlauf ?? [])].filter(D.istISO))].sort().reverse();
      let hinweis = '';
      if (fest) {
        const worte = D.ablaufWorte(p);
        if (D.istISO(p.gueltigBis)) hinweis = `${worte.feld} ${D.formatDatum(D.parseISO(p.gueltigBis))}`;
        else if (D.istISO(p.zuletzt)) hinweis = `Ausgestellt am ${D.formatDatum(D.parseISO(p.zuletzt))}, Ablaufdatum nicht eingetragen`;
        else hinweis = p.katalogId ? 'Ablaufdatum nicht eingetragen' : 'Datum nicht eingetragen';
      } else if (daten.length === 0) {
        hinweis = D.istUnbekannt(p) ? 'Datum unbekannt, keine Erledigung eingetragen' : 'Noch keine Erledigung eingetragen';
      }
      return {
        id: p.id,
        titel: p.titel,
        // Für die Wahl „Nach Bereich“ (druckGruppen); unbekannte Katalogeinträge zählen als eigene.
        bereich: k ? k.bereich : 'eigen',
        grundlage: k ? k.grundlage : 'Eigene Pflicht',
        takt: D.taktText(p),
        fest,
        daten: daten.map((d) => D.formatDatum(D.parseISO(d))),
        hinweis,
      };
    });
}

// Kopfzeile des Nachweisblatts, etwa „12 Pflichten, 31 Erledigungen eingetragen, bei 3 noch keine“.
export function nachweisZusammenfassung(zeilen) {
  const erledigungen = zeilen.reduce((n, z) => n + z.daten.length, 0);
  const ohne = zeilen.filter((z) => !z.fest && z.daten.length === 0).length;
  const teile = [
    `${zeilen.length} ${zeilen.length === 1 ? 'Pflicht' : 'Pflichten'}`,
    `${erledigungen === 0 ? 'keine' : erledigungen} ${erledigungen === 1 ? 'Erledigung' : 'Erledigungen'} eingetragen`,
  ];
  if (ohne && erledigungen) teile.push(`bei ${ohne} noch keine`);
  return teile.join(', ');
}
