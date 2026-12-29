// Speicherung ausschließlich im localStorage dieses Browsers.
// Es gibt keinen Server und keine Netzwerkübertragung der Nutzerdaten.

import { istISO, parseISO, toISO, tageBis, heute, VORLAUF_MAX_WOCHEN, istAblauf, pruefeGueltigBis, istUnbekannt, formatDatum, aufzaehlung, faelligAm } from './datum.js';
import { KATALOG, katalogEintrag } from './katalog.js';

const SCHLUESSEL = 'stichtag.v1';
// Version 2: gesichertAm und geaendertAm für den Hinweis auf eine fällige Sicherung.
// Ältere Stände haben beides nicht und bekommen null; die Pflichten bleiben unverändert.
// Version 3: vorlaufWochen je Pflicht. Ältere Pflichten bekommen 0, also die bisherige 30-Tage-Grenze.
// Version 4: verlauf je Pflicht, die früheren Erledigungsdaten. Ältere Pflichten bekommen eine leere Liste.
// Version 5: gueltigBis je Pflicht, das Ablaufdatum bei Katalogeinträgen mit `ablauf` (eHBA, SMC-B).
// Ältere Pflichten bekommen null; ein dort eingetragenes Ausstellungsdatum bleibt stehen und dient
// weiter als Schätzung, bis das Ablaufdatum eingetragen ist.
// Version 6: ablauf je eigener Pflicht. true heißt: Stichtag ist ein fest eingetragenes Datum
// (gueltigBis), kein Intervall ab der letzten Erledigung. Ältere Pflichten bekommen false und rechnen
// wie bisher; bei Katalogpflichten bleibt das Feld false, dort entscheidet der Katalog.
// Version 7: unbekannt je Pflicht. true heißt: Das letzte Datum ist unbekannt oder die Pflicht wurde
// nie erledigt; sie gilt als fällig, bis ein Datum eingetragen ist. Ältere Pflichten bekommen false.
// Das Feld gilt nur ohne letztes Datum und nur bei Pflichten mit Intervall; sonst wird es false.
// Version 8: startpaketStand, der Tag, an dem das Startpaket zuletzt geladen oder ein Hinweis auf neue
// Startpflichten erledigt wurde. Ältere Stände bekommen null (siehe neueStartpflichten); die Pflichten bleiben unverändert.
// Version 9: termin je Pflicht, ein vereinbarter Termin (etwa mit dem Prüfdienst). Er ändert keinen Stichtag
// und entfällt mit der nächsten Erledigung. Ältere Pflichten bekommen null.
export const VERSION = 9;

// So viele frühere Erledigungen behält Stichtag je Pflicht; die ältesten fallen heraus.
export const VERLAUF_MAX = 30;

// Frühere Erledigungen: gültige Daten, ohne Doppel, ohne das aktuelle Datum, neueste zuerst.
export function verlaufListe(roh, zuletzt = null) {
  if (!Array.isArray(roh)) return [];
  const daten = new Set(roh.filter((d) => istISO(d) && d !== zuletzt));
  return [...daten].sort().reverse().slice(0, VERLAUF_MAX);
}

// Trägt eine Erledigung an einem bestimmten Tag ein, für „Heute erledigt“ und für
// „Erledigung eintragen“ unter „Details“. Je nach Lage des Datums:
// - 'erst': Es gab noch kein Datum; es wird das letzte Datum.
// - 'neu': später als das bisherige; das bisherige wandert in den Verlauf (archiviert).
// - 'nachgetragen': früher als das bisherige; es kommt in den Verlauf, der Stichtag bleibt.
// - 'vorhanden': steht schon als letztes Datum oder im Verlauf; nichts ändert sich.
// - 'zuAlt': älter als alle VERLAUF_MAX früheren Erledigungen; es fiele sofort wieder heraus.
// Ergebnis: { art, zuletzt, verlauf, archiviert, termin } mit archiviert = das in den Verlauf gewanderte
// Datum oder null. Ein vereinbarter Termin entfällt, sobald eine neue letzte Erledigung dasteht ('erst',
// 'neu'): Er war für genau diese Erledigung vereinbart. Ein Nachtrag in den Verlauf lässt ihn stehen.
export function erledigungEintragen(pflicht, datum) {
  const alt = pflicht.zuletzt;
  const verlauf = verlaufListe(pflicht.verlauf, alt);
  const termin = pflicht.termin ?? null;
  const unveraendert = (art) => ({ art, zuletzt: alt, verlauf, archiviert: null, termin });
  if (!istISO(datum)) return unveraendert('vorhanden');
  if (!alt) return { art: 'erst', zuletzt: datum, verlauf: verlaufListe(verlauf, datum), archiviert: null, termin: null };
  if (datum === alt || verlauf.includes(datum)) return unveraendert('vorhanden');
  if (datum > alt) return { art: 'neu', zuletzt: datum, verlauf: verlaufListe([alt, ...verlauf], datum), archiviert: alt, termin: null };
  const mit = verlaufListe([datum, ...verlauf], alt);
  if (!mit.includes(datum)) return unveraendert('zuAlt');
  return { art: 'nachgetragen', zuletzt: alt, verlauf: mit, archiviert: null, termin };
}

// Bei Karten und festen Daten gibt es keine Erledigung, sondern ein neues Datum „Gültig bis“ bzw.
// „Fällig am“. Rückt es nach hinten (neue Karte, verlängerter Vertrag), ist ein vereinbarter Termin
// erledigt; eine Korrektur nach vorn oder das Leeren lässt ihn stehen.
export function terminNachNeuemDatum(pflicht, neuesDatum) {
  const termin = pflicht.termin ?? null;
  if (!termin || !istISO(neuesDatum)) return termin;
  const alt = faelligAm(pflicht);
  return !alt || neuesDatum > toISO(alt) ? null : termin;
}

// Pflichten, die sich gesammelt eintragen lassen: alle mit einer Erledigung. Karten und feste Daten
// haben stattdessen je ein eigenes Ablaufdatum.
export function sammelbar(pflichten) {
  return pflichten.filter((p) => !istAblauf(p));
}

// Dieselbe Erledigung für mehrere Pflichten auf einmal, etwa wenn der Prüfdienst im Haus war oder
// alle Unterweisungen an einem Tag liefen. Je Pflicht gilt dieselbe Regel wie bei erledigungEintragen.
// Der übergebene Stand bleibt unverändert. Ergebnis: { pflichten, eingetragen, nachgetragen, vorhanden,
// zuAlt }, die letzten vier als Titel, damit die Meldung sagen kann, wo etwas anders lief.
export function mehrereEintragen(pflichten, ids, datum) {
  const gewaehlt = new Set(ids);
  const ergebnis = { eingetragen: [], nachgetragen: [], vorhanden: [], zuAlt: [] };
  const neu = pflichten.map((p) => {
    if (!gewaehlt.has(p.id) || istAblauf(p)) return p;
    const e = erledigungEintragen(p, datum);
    ergebnis[e.art === 'erst' || e.art === 'neu' ? 'eingetragen' : e.art].push(p.titel);
    if (e.art === 'vorhanden' || e.art === 'zuAlt') return p;
    return { ...p, zuletzt: e.zuletzt, verlauf: e.verlauf, termin: e.termin, unbekannt: false };
  });
  return { pflichten: neu, ...ergebnis };
}

// Meldung dazu. Was nicht einfach die neue letzte Erledigung wurde, steht beim Namen da.
export function sammelText({ eingetragen, nachgetragen, vorhanden, zuAlt }, datum) {
  const tag = formatDatum(parseISO(datum));
  const n = eingetragen.length + nachgetragen.length;
  const teile = [];
  if (n) teile.push(`${n === 1 ? 'Eine Erledigung' : `${n} Erledigungen`} vom ${tag} eingetragen.`);
  if (nachgetragen.length) teile.push(`Nur im Verlauf, weil dort schon ein späteres Datum steht: ${aufzaehlung(nachgetragen, 2)}.`);
  if (vorhanden.length) teile.push(`${n ? 'Schon vorher' : `Der ${tag} ist bereits`} eingetragen: ${aufzaehlung(vorhanden, 2)}.`);
  if (zuAlt.length) teile.push(`Nicht eingetragen, weil älter als die letzten ${VERLAUF_MAX} Erledigungen: ${aufzaehlung(zuAlt, 2)}.`);
  return teile.join(' ');
}

// Das Feld „Zuletzt erledigt“ unter „Details“ korrigiert nur: Es ersetzt das Datum, ohne den
// Verlauf zu verlängern. Eine weitere Erledigung kommt über erledigungEintragen hinzu.
// Trifft die Korrektur ein Verlaufsdatum, steht es danach nicht doppelt da.
export function datumKorrigieren(pflicht, datum) {
  const zuletzt = istISO(datum) ? datum : null;
  return { zuletzt, verlauf: verlaufListe(pflicht.verlauf, zuletzt) };
}

// Führt eine eingespielte Sicherung mit dem Stand in diesem Browser zusammen, etwa wenn am
// Empfang und im Sprechzimmer je ein Browser geführt wird. Nichts, was hier steht, geht verloren:
// - Pflichten gleicher id: Alle Erledigungsdaten beider Seiten werden vereinigt, das späteste ist
//   die letzte Erledigung; „Datum unbekannt“ bleibt nur, solange keine Seite ein Datum kennt.
//   Bezeichnung, Intervall, Vorlauf, Notiz und Ablaufdatum bleiben wie hier;
//   nur eine leere Notiz und ein fehlendes Ablaufdatum übernehmen den Wert aus der Datei.
// - Pflichten nur in der Datei kommen hinzu, Pflichten nur hier bleiben.
// Beide Stände müssen bereits normalisiert sein. Das Speicherformat ändert sich nicht.
// Ergebnis: { pflichten, hinzu, aktualisiert, nurHier } mit den Anzahlen für die Vorschau, dazu in
// `namen` die Titel, alphabetisch: hinzu, aktualisiert, nurHier und hierMehr. hierMehr sind Pflichten, die
// in beiden Ständen stehen, bei denen hier aber Erledigungen, ein Ablaufdatum oder ein vereinbarter Termin
// stehen, die der Datei fehlen; beim Ersetzen gingen genau diese Angaben verloren.
export function zusammenfuehren(hier, datei) {
  const ausDatei = new Map(datei.map((p) => [p.id, p]));
  const hierIds = new Set(hier.map((p) => p.id));
  const namen = { hinzu: [], aktualisiert: [], nurHier: [], hierMehr: [] };
  const pflichten = hier.map((p) => {
    const d = ausDatei.get(p.id);
    if (!d) { namen.nurHier.push(p.titel); return structuredClone(p); }
    const dortDaten = new Set([d.zuletzt, ...d.verlauf].filter(istISO));
    if ([p.zuletzt, ...p.verlauf].some((t) => istISO(t) && !dortDaten.has(t)) || (p.gueltigBis && p.gueltigBis !== d.gueltigBis) || (p.termin && p.termin !== d.termin)) namen.hierMehr.push(p.titel);
    const daten = [p.zuletzt, ...p.verlauf, d.zuletzt, ...d.verlauf].filter(istISO).sort();
    const zuletzt = daten.length ? daten[daten.length - 1] : null;
    const verlauf = verlaufListe(daten, zuletzt);
    // „Datum unbekannt“ aus einem der beiden Stände bleibt, solange keiner ein Datum kennt.
    const unbekannt = !zuletzt && (p.unbekannt === true || d.unbekannt === true);
    // Ein vereinbarter Termin gehört zur Seite, deren letzte Erledigung die gemeinsame ist; kennt die
    // andere Seite eine spätere, war er dort schon erledigt. Bei Gleichstand gilt der von hier.
    const hierAktuell = (p.zuletzt ?? null) === zuletzt;
    const dortAktuell = (d.zuletzt ?? null) === zuletzt;
    const termin = (hierAktuell ? p.termin : null) || (dortAktuell ? d.termin : null) || null;
    const neu = { ...structuredClone(p), zuletzt, verlauf, notiz: p.notiz || d.notiz, gueltigBis: p.gueltigBis || d.gueltigBis, unbekannt, termin };
    if (zuletzt !== p.zuletzt || verlauf.join() !== p.verlauf.join() || neu.notiz !== p.notiz || neu.gueltigBis !== p.gueltigBis || unbekannt !== (p.unbekannt === true) || termin !== (p.termin ?? null)) namen.aktualisiert.push(p.titel);
    return neu;
  });
  const dazu = datei.filter((p) => !hierIds.has(p.id)).map((p) => structuredClone(p));
  namen.hinzu = dazu.map((p) => p.titel);
  for (const liste of Object.values(namen)) liste.sort((a, b) => a.localeCompare(b, 'de'));
  return { pflichten: [...pflichten, ...dazu], hinzu: dazu.length, aktualisiert: namen.aktualisiert.length, nurHier: namen.nurHier.length, namen };
}

function vorlauf(wert) {
  const n = Math.round(Number(wert));
  return n >= 0 && n <= VORLAUF_MAX_WOCHEN ? n : 0;
}

// Ab so vielen Tagen seit der letzten Sicherung erinnert Stichtag, sofern sich seitdem etwas geändert hat.
export const SICHERUNG_TAGE = 30;

export function leererZustand() {
  return { version: VERSION, pflichten: [], gesichertAm: null, geaendertAm: null, startpaketStand: null };
}

// Pflichten, die nach dem Laden des Startpakets neu hineingekommen sind (Katalogfeld `starterSeit`) und
// in der Liste fehlen. Ohne startpaketStand (Stände vor Version 8) zählt jeder nachträgliche Eintrag als
// neu, sofern überhaupt etwas aus dem Startpaket in der Liste steht; wer es nie geladen hat, bekommt
// keinen Hinweis. Ergebnis: Katalogeinträge, ältester Zugang zuerst.
export function neueStartpflichten(zustand, katalog = KATALOG) {
  const vorhanden = new Set(zustand.pflichten.map((p) => p.katalogId).filter(Boolean));
  const starter = katalog.filter((k) => k.starter);
  if (!starter.some((k) => vorhanden.has(k.id))) return [];
  const stand = istISO(zustand.startpaketStand) ? zustand.startpaketStand : '';
  return starter
    .filter((k) => istISO(k.starterSeit) && k.starterSeit > stand && !vorhanden.has(k.id))
    .sort((a, b) => a.starterSeit.localeCompare(b.starterSeit));
}

// Bringt beliebige Eingaben (alter Speicherstand, importierte Datei) in die
// aktuelle Form. Unbekanntes wird verworfen, nie ausgeführt.
export function normalisieren(roh) {
  const z = leererZustand();
  if (!roh || typeof roh !== 'object' || !Array.isArray(roh.pflichten)) return z;
  z.gesichertAm = istISO(roh.gesichertAm) ? roh.gesichertAm : null;
  z.geaendertAm = istISO(roh.geaendertAm) ? roh.geaendertAm : null;
  z.startpaketStand = istISO(roh.startpaketStand) ? roh.startpaketStand : null;
  const gesehen = new Set();
  for (const p of roh.pflichten) {
    if (!p || typeof p !== 'object') continue;
    const id = typeof p.id === 'string' && p.id ? p.id.slice(0, 80) : null;
    if (!id || gesehen.has(id)) continue;
    const intervall = Math.round(Number(p.intervallMonate));
    if (!(intervall >= 1 && intervall <= 240)) continue;
    const titel = typeof p.titel === 'string' ? p.titel.trim().slice(0, 120) : '';
    if (!titel) continue;
    gesehen.add(id);
    const katalogId = typeof p.katalogId === 'string' && katalogEintrag(p.katalogId) ? p.katalogId : null;
    const ablauf = katalogId === null && p.ablauf === true;
    const zuletzt = istISO(p.zuletzt) ? p.zuletzt : null;
    z.pflichten.push({
      id,
      katalogId,
      titel,
      intervallMonate: intervall,
      zuletzt: istISO(p.zuletzt) ? p.zuletzt : null,
      notiz: typeof p.notiz === 'string' ? p.notiz.slice(0, 500) : '',
      vorlaufWochen: vorlauf(p.vorlaufWochen),
      verlauf: verlaufListe(p.verlauf, istISO(p.zuletzt) ? p.zuletzt : null),
      // Nur bei Pflichten mit Ablaufdatum; sonst hätte das Feld keine Wirkung.
      gueltigBis: istAblauf({ katalogId, ablauf }) && pruefeGueltigBis(p.gueltigBis).art === 'ok' ? p.gueltigBis : null,
      ablauf,
      unbekannt: istUnbekannt({ katalogId, ablauf, zuletzt, unbekannt: p.unbekannt }),
      termin: pruefeGueltigBis(p.termin).art === 'ok' ? p.termin : null,
    });
  }
  return z;
}

// Soll Stichtag an eine Sicherungsdatei erinnern? Nur wenn es etwas zu verlieren gibt,
// also mindestens ein eingetragenes Datum oder ein „Datum unbekannt“. Ergebnis: null, { art: 'nie' } oder
// { art: 'alt', seit: 'JJJJ-MM-TT', tage: n }.
export function sicherungsHinweis(zustand, stichtag = heute()) {
  if (!zustand.pflichten.some((p) => p.zuletzt || p.gueltigBis || p.unbekannt)) return null;
  if (!zustand.gesichertAm) return { art: 'nie' };
  const tage = tageBis(parseISO(zustand.gesichertAm), stichtag);
  const geaendert = !zustand.geaendertAm || zustand.geaendertAm > zustand.gesichertAm;
  if (geaendert && tage >= SICHERUNG_TAGE) return { art: 'alt', seit: zustand.gesichertAm, tage };
  return null;
}

export function laden() {
  try {
    const text = localStorage.getItem(SCHLUESSEL);
    return text ? normalisieren(JSON.parse(text)) : leererZustand();
  } catch {
    return leererZustand();
  }
}

// Gibt false zurück, wenn der Browser das Speichern verweigert (z. B. privater Modus).
export function speichern(zustand) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify(zustand));
    return true;
  } catch {
    return false;
  }
}

export function ausKatalog(eintrag) {
  return {
    id: eintrag.id,
    katalogId: eintrag.id,
    titel: eintrag.titel,
    intervallMonate: eintrag.intervallMonate,
    zuletzt: null,
    notiz: '',
    vorlaufWochen: 0,
    verlauf: [],
    gueltigBis: null,
    ablauf: false,
    unbekannt: false,
    termin: null,
  };
}

// Zweites, drittes … Exemplar einer vorhandenen Pflicht, etwa für mehrere Blutdruckmessgeräte
// mit eigenen Prüfdaten. Übernimmt Katalogbezug, Intervall und Vorlauf, aber kein Datum, keine Notiz und keinen Verlauf.
// Die Bezeichnung bekommt eine laufende Nummer, die der Nutzer überschreiben kann.
// Das Speicherformat ändert sich dadurch nicht: katalogId durfte schon immer mehrfach vorkommen.
export function weiteresExemplar(pflichten, quelleId) {
  const quelle = pflichten.find((p) => p.id === quelleId);
  if (!quelle) return null;
  const titel = new Set(pflichten.map((p) => p.titel));
  const basis = quelle.titel.replace(/ \(\d+\)$/, '');
  let n = 2;
  const mitNummer = (k) => `${basis.slice(0, 120 - ` (${k})`.length)} (${k})`;
  while (titel.has(mitNummer(n))) n++;
  const ids = new Set(pflichten.map((p) => p.id));
  let id;
  do {
    id = `${quelle.katalogId || 'eigen'}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  } while (ids.has(id));
  return {
    id,
    katalogId: quelle.katalogId,
    titel: mitNummer(n),
    intervallMonate: quelle.intervallMonate,
    zuletzt: null,
    notiz: '',
    vorlaufWochen: vorlauf(quelle.vorlaufWochen),
    verlauf: [],
    gueltigBis: null,
    ablauf: quelle.ablauf === true,
    unbekannt: false,
    termin: null,
  };
}

// Weiteres Exemplar aus dem Katalog heraus: Vorbild ist das zuletzt angelegte Exemplar dieses
// Eintrags (Intervall und Vorlauf, wie der Nutzer sie eingestellt hat), die Bezeichnung zählt aber
// vom Katalogtitel aus weiter, auch wenn das Vorbild inzwischen anders heißt.
// Ohne eingeschalteten Eintrag gibt es kein Vorbild; dann ist der Schalter im Katalog der Weg.
export function exemplarAusKatalog(pflichten, eintrag) {
  const vorhanden = pflichten.filter((p) => p.katalogId === eintrag.id);
  if (!vorhanden.length) return null;
  const vorbild = { ...vorhanden[vorhanden.length - 1], id: '\u0000vorbild', titel: eintrag.titel };
  return weiteresExemplar([...pflichten, vorbild], vorbild.id);
}

// Eigene Pflicht. Mit { ablauf: true } hat sie ein festes Datum statt eines Intervalls, etwa ein
// Vertragsende; das Intervall bleibt dann gespeichert, wirkt aber nicht.
export function eigenePflicht(titel, intervallMonate, { ablauf = false } = {}) {
  return {
    id: `eigen-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    katalogId: null,
    titel,
    intervallMonate,
    zuletzt: null,
    notiz: '',
    vorlaufWochen: 0,
    verlauf: [],
    gueltigBis: null,
    ablauf: ablauf === true,
    unbekannt: false,
    termin: null,
  };
}

// Eine vorhandene eigene Pflicht nachträglich zwischen Intervall und festem Datum umstellen, etwa wenn
// ein Wartungsvertrag erst als wiederkehrend angelegt wurde und sich dann als Vertrag mit Enddatum zeigt.
// Nur eigene Pflichten; bei Katalogpflichten entscheidet der Katalog. Das Speicherformat bleibt (Version 6
// kennt `ablauf` schon). Nichts geht dabei verloren, was sich nicht über „Rückgängig“ holen ließe:
// - Intervall → festes Datum: Der bisherige Stichtag wird das Datum „Fällig am“, damit die Pflicht nicht
//   aus dem Kalender fällt. Die letzte Erledigung wandert unter die früheren Erledigungen (sonst sähe
//   Stichtag darin ein Ausstellungsdatum und schätzte). „Datum unbekannt“ entfällt, es gilt nur mit Intervall.
// - Festes Datum → Intervall: Das Datum „Fällig am“ entfällt (es ist keine Erledigung). Die jüngste frühere
//   Erledigung wird wieder die letzte, das Intervall von damals gilt wieder.
// Ergebnis: die geänderte Pflicht, oder dieselbe, wenn es nichts umzustellen gibt.
export function stichtagArtWechseln(pflicht, fest) {
  if (!pflicht || pflicht.katalogId || (pflicht.ablauf === true) === (fest === true)) return pflicht;
  if (fest) {
    const f = faelligAm(pflicht);
    const bis = f && pruefeGueltigBis(toISO(f)).art === 'ok' ? toISO(f) : null;
    const verlauf = pflicht.zuletzt ? verlaufListe([pflicht.zuletzt, ...pflicht.verlauf]) : pflicht.verlauf;
    return { ...pflicht, ablauf: true, gueltigBis: bis, zuletzt: null, verlauf, unbekannt: false };
  }
  const [juengste = null, ...rest] = verlaufListe(pflicht.verlauf);
  return { ...pflicht, ablauf: false, gueltigBis: null, zuletzt: juengste, verlauf: rest, unbekannt: false };
}

// Meldung nach dem Umstellen, sagt, woran Stichtag jetzt rechnet und was noch fehlt.
export function artWechselText(nachher) {
  if (nachher.ablauf) {
    return nachher.gueltigBis
      ? `Auf festes Datum umgestellt. Fällig am ${formatDatum(parseISO(nachher.gueltigBis))}, wie bisher berechnet; bei Bedarf unter „Fällig am“ ändern.`
      : 'Auf festes Datum umgestellt. Tragen Sie das Datum bei „Fällig am“ ein.';
  }
  return nachher.zuletzt
    ? `Auf Intervall umgestellt. Stichtag rechnet ab der Erledigung vom ${formatDatum(parseISO(nachher.zuletzt))}.`
    : 'Auf Intervall umgestellt. Tragen Sie ein, wann die Pflicht zuletzt erledigt wurde.';
}
