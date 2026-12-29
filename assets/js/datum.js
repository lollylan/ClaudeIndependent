// Reine Datumslogik. Keine DOM-Zugriffe, damit sie mit `npm test` prüfbar bleibt.

import { katalogEintrag } from './katalog.js';

export const BALD_TAGE = 30;

const MONATE_KURZ = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const MONATE_LANG = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];

export function heute() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function istISO(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseISO(s);
  return toISO(d) === s;
}

export function parseISO(s) {
  const [j, m, t] = s.split('-').map(Number);
  return new Date(j, m - 1, t);
}

export function toISO(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const t = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${t}`;
}

// Monatsende wird gekappt: 31.01. + 1 Monat = 28./29.02.
export function addMonate(d, n) {
  const ziel = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const letzterTag = new Date(ziel.getFullYear(), ziel.getMonth() + 1, 0).getDate();
  ziel.setDate(Math.min(d.getDate(), letzterTag));
  return ziel;
}

export function tageBis(von, bis) {
  const a = Date.UTC(von.getFullYear(), von.getMonth(), von.getDate());
  const b = Date.UTC(bis.getFullYear(), bis.getMonth(), bis.getDate());
  return Math.round((b - a) / 86400000);
}

// Jahre davor gelten als noch nicht fertig getippt (siehe pruefeErledigtAm).
export const FRUEHESTES_JAHR = 1900;

// Prüft den Wert eines Datumsfelds für „zuletzt erledigt“.
// Chrome und Edge melden beim Tippen schon nach der ersten Jahresziffer ein
// vollständiges Datum („0002-03-15“), dann „0020-…“, „0202-…“ und erst zuletzt
// „2025-…“. Solche Zwischenstände sind 'unfertig' und dürfen weder gespeichert
// noch als Fehler gemeldet werden.
// Ergebnis: { art: 'leer' | 'ok' | 'unfertig' | 'zukunft' | 'ungueltig', wert? }
export function pruefeErledigtAm(wert, stichtag = heute()) {
  if (wert === '' || wert === null || wert === undefined) return { art: 'leer' };
  const m = /^(\d{4,6})-\d{2}-\d{2}$/.exec(String(wert));
  if (!m) return { art: 'ungueltig' };
  if (Number(m[1]) < FRUEHESTES_JAHR) return { art: 'unfertig' };
  if (!istISO(wert)) return { art: 'ungueltig' };
  if (parseISO(wert) > stichtag) return { art: 'zukunft' };
  return { art: 'ok', wert };
}

// Prüft den Wert eines Datumsfelds für „gültig bis“ (Ablaufdatum einer Karte). Anders als bei
// einer Erledigung liegt das Datum meist in der Zukunft; nur Zwischenstände beim Tippen und
// Unsinn werden abgefangen. Ergebnis wie bei pruefeErledigtAm, ohne 'zukunft'.
export const SPAETESTES_JAHR = 2199;

export function pruefeGueltigBis(wert) {
  if (wert === '' || wert === null || wert === undefined) return { art: 'leer' };
  const m = /^(\d{4,6})-\d{2}-\d{2}$/.exec(String(wert));
  if (!m) return { art: 'ungueltig' };
  if (Number(m[1]) < FRUEHESTES_JAHR) return { art: 'unfertig' };
  if (Number(m[1]) > SPAETESTES_JAHR || !istISO(wert)) return { art: 'ungueltig' };
  return { art: 'ok', wert };
}

// Pflichten mit festem Ablaufdatum (Katalogfeld `ablauf`, etwa eHBA und SMC-B): Der Stichtag ist
// das eingetragene „gültig bis“. Fehlt es, aber ein älterer Stand kennt noch das Ausstellungsdatum
// (`zuletzt`), schätzt Stichtag wie bisher mit dem Intervall; taktText sagt dann „geschätzt“.
// Eigene Pflichten (ohne katalogId) können seit Speicherformat 6 ebenfalls ein festes Datum haben
// (Feld `ablauf: true` an der Pflicht), etwa ein Vertragsende oder den Ablauf eines Zertifikats.
export function istAblauf(pflicht) {
  if (!pflicht) return false;
  if (!pflicht.katalogId) return pflicht.ablauf === true;
  const k = katalogEintrag(pflicht.katalogId);
  return Boolean(k && k.ablauf);
}

// Beschriftungen für Pflichten mit festem Datum: Bei Karten aus dem Katalog geht es um das
// Ablaufdatum der Karte, bei eigenen Pflichten um irgendein festes Datum (Vertragsende,
// Kündigungsfrist, Zertifikat). Ergebnis: { feld, knopf, takt, meldung }.
export function ablaufWorte(pflicht) {
  if (pflicht && pflicht.katalogId) {
    return { feld: 'Gültig bis', knopf: 'Neue Karte', takt: 'Ablaufdatum laut Karte', meldung: 'Tragen Sie das Ablaufdatum der neuen Karte bei „Gültig bis“ ein.' };
  }
  return { feld: 'Fällig am', knopf: 'Neues Datum', takt: 'festes Datum', meldung: 'Tragen Sie das nächste Datum bei „Fällig am“ ein.' };
}

// Hinweis über der Gruppe „Noch ohne Datum“: sagt, welches Datum fehlt. Bei Pflichten mit Intervall
// ist das die letzte Erledigung, bei Karten das Ablaufdatum, bei eigenen festen Daten der Tag selbst.
export function ohneDatumHinweis(pflichten) {
  const arten = new Set((pflichten ?? []).map((p) => (!istAblauf(p) ? 'intervall' : p.katalogId ? 'karte' : 'fest')));
  const nur = arten.size === 1 ? [...arten][0] : null;
  if (nur === 'karte') return 'Sobald das Ablaufdatum der Karte eingetragen ist, erscheint sie im Kalender.';
  if (nur === 'fest') return 'Sobald das Datum eingetragen ist, erscheint die Pflicht im Kalender.';
  if (arten.size <= 1) return 'Sobald das letzte Datum eingetragen ist, erscheint die Pflicht im Kalender.';
  if (!arten.has('intervall')) return 'Tragen Sie bei Karten das Ablaufdatum ein, bei festen Terminen den Tag selbst. Dann erscheint die Pflicht im Kalender.';
  const rest = [arten.has('karte') ? 'bei Karten das Ablaufdatum' : '', arten.has('fest') ? 'bei festen Terminen den Tag selbst' : ''].filter(Boolean);
  return `Tragen Sie ein, wann die Pflicht zuletzt erledigt wurde, ${rest.join(', ')}. Dann erscheint sie im Kalender.`;
}

export function ablaufGeschaetzt(pflicht) {
  return istAblauf(pflicht) && !pflicht.gueltigBis && Boolean(pflicht.zuletzt);
}

// Fristende laut Quelle, aus dem Katalogeintrag (Feld `fristende`):
// - 'monat': Die Frist läuft bis zum Ablauf des Monats (MPBetreibV § 12 Abs. 1, STK).
// - 'jahr': Die Frist beginnt erst mit Ablauf des Jahres der letzten Erledigung (MPBetreibV § 15 Abs. 5, MTK).
// - 'kalendermonat': Pflicht am Ende jedes Kalendermonats (BtMVV § 13 Abs. 2, BtM-Bestand). Der
//   Stichtag ist immer ein Monatsende. Eine Prüfung bis zum 15. zählt für den Vormonat, denn wer das
//   Monatsende am 2. nachholt, hat den Vormonat geprüft, nicht den laufenden.
// - null: auf den Tag genau, wie bei allen eigenen Pflichten.
// Die Regel hängt am Katalog, nicht an der gespeicherten Pflicht; das Speicherformat ändert sich nicht.
export const FRISTENDEN = ['monat', 'jahr', 'kalendermonat'];

export function fristende(pflicht) {
  const k = pflicht && pflicht.katalogId ? katalogEintrag(pflicht.katalogId) : null;
  return k && FRISTENDEN.includes(k.fristende) ? k.fristende : null;
}

export function faelligAm(pflicht) {
  if (istAblauf(pflicht) && istISO(pflicht.gueltigBis)) return parseISO(pflicht.gueltigBis);
  if (!pflicht.zuletzt) return null;
  const regel = fristende(pflicht);
  const d = parseISO(pflicht.zuletzt);
  if (regel === 'jahr') return addMonate(new Date(d.getFullYear(), 11, 31), pflicht.intervallMonate);
  if (regel === 'kalendermonat') {
    const monat = d.getDate() <= 15 ? d.getMonth() - 1 : d.getMonth();
    return new Date(d.getFullYear(), monat + pflicht.intervallMonate + 1, 0);
  }
  const f = addMonate(d, pflicht.intervallMonate);
  if (regel === 'monat') return new Date(f.getFullYear(), f.getMonth() + 1, 0);
  return f;
}

// Ohne Vorlauf wird eine Pflicht 30 Tage vor dem Stichtag gelb, bei kurzen Takten aber höchstens
// ein Viertel des Intervalls vorher: Eine monatliche Pflicht stünde sonst fast immer auf Gelb und
// würde übersehen, wenn sie wirklich drängt. Monatlich 7 Tage, alle zwei Monate 15, vierteljährlich 22.
// Feste Daten (Karten, Vertragsende) haben kein Intervall und bleiben bei 30 Tagen.
export function grundWarnTage(pflicht) {
  const m = Number(pflicht && pflicht.intervallMonate);
  if (istAblauf(pflicht) || !(m > 0)) return BALD_TAGE;
  return Math.min(BALD_TAGE, Math.floor((m * 365.25) / 12 / 4));
}

// Vorlaufzeit je Pflicht in Wochen, etwa für einen Prüftermin, der Wochen vorher gebucht
// werden muss. Sie verlängert nur: Darunter gilt weiter die Grenze aus grundWarnTage.
export const VORLAUF_MAX_WOCHEN = 52;

export function vorwarnTage(pflicht) {
  const w = Number(pflicht.vorlaufWochen) || 0;
  return Math.max(grundWarnTage(pflicht), w * 7);
}

// Wirkt die Vorlaufzeit, also länger als die Grenze ohne Vorlauf?
export function hatVorlauf(pflicht) {
  return vorwarnTage(pflicht) > grundWarnTage(pflicht);
}

export function vorlaufText(wochen) {
  return wochen === 1 ? '1 Woche Vorlauf' : `${wochen} Wochen Vorlauf`;
}

// „Datum unbekannt“: Niemand weiß, wann die Pflicht zuletzt erledigt wurde, oder sie wurde nie
// erledigt (Speicherformat 7, Feld `unbekannt` an der Pflicht). Ohne Nachweis gilt sie als fällig,
// bis sie erledigt ist; einen Stichtag erfindet Stichtag dafür nicht. Nur bei Pflichten mit Intervall:
// Ein Ablaufdatum steht auf der Karte oder im Vertrag und lässt sich nachsehen.
export function istUnbekannt(pflicht) {
  return Boolean(pflicht) && pflicht.unbekannt === true && !pflicht.zuletzt && !istAblauf(pflicht);
}

// 'offen' = noch kein Datum hinterlegt. Mit „Datum unbekannt“ 'ueberfaellig', ohne Stichtag.
export function status(pflicht, stichtag = heute()) {
  const f = faelligAm(pflicht);
  if (!f) return istUnbekannt(pflicht) ? 'ueberfaellig' : 'offen';
  const t = tageBis(stichtag, f);
  if (t < 0) return 'ueberfaellig';
  if (t <= vorwarnTage(pflicht)) return 'bald';
  return 'geplant';
}

// Gemeinsame Reihenfolge für Übersicht und Druckblatt, damit beide nie auseinanderlaufen.
// Je Pflicht: Stichtag, Status und Abstand in Tagen. Pflichten mit unbekanntem Datum ganz oben (sie
// sind am längsten offen), dann die mit Stichtag (früheste oben), zuletzt die ohne Datum; bei gleichem
// Tag und innerhalb der beiden anderen Gruppen alphabetisch.
export function ordnen(pflichten, stichtag = heute()) {
  return pflichten
    .map((pflicht) => {
      const faellig = faelligAm(pflicht);
      return { pflicht, faellig, status: status(pflicht, stichtag), tage: faellig ? tageBis(stichtag, faellig) : null };
    })
    .sort(vergleicheGeordnet);
}

function rang(e) {
  if (e.faellig) return 1;
  return istUnbekannt(e.pflicht) ? 0 : 2;
}

function vergleicheGeordnet(a, b) {
  if (rang(a) !== rang(b)) return rang(a) - rang(b);
  if (a.faellig && b.faellig && a.faellig.getTime() !== b.faellig.getTime()) return a.faellig - b.faellig;
  return String(a.pflicht.titel ?? '').localeCompare(String(b.pflicht.titel ?? ''), 'de');
}

export function relativ(tage) {
  if (tage === 0) return 'heute';
  if (tage === 1) return 'morgen';
  if (tage === -1) return 'seit gestern überfällig';
  const n = Math.abs(tage);
  let spanne;
  if (n < 60) spanne = `${n} Tagen`;
  else if (n < 730) spanne = `${Math.round(n / 30.44)} Monaten`;
  else spanne = `${Math.round(n / 365.25)} Jahren`;
  return tage > 0 ? `in ${spanne}` : `seit ${spanne} überfällig`;
}

// Satz für die Meldung nach einer Eingabe, z. B. „Nächster Stichtag: 15.03.2027, in 4 Monaten.“
export function stichtagSatz(pflicht, stichtag = heute()) {
  const f = faelligAm(pflicht);
  if (!f) return '';
  return `Nächster Stichtag: ${formatDatum(f)}, ${relativ(tageBis(stichtag, f))}.`;
}

// Ein vereinbarter Termin (etwa mit dem Prüfdienst), seit Speicherformat 9. Er ändert weder Stichtag
// noch Status: Eine überfällige Pflicht bleibt überfällig, bis sie erledigt ist. Die Zeile sagt nur,
// dass sich schon jemand gekümmert hat. Ist der Termin vorbei, ohne dass eine Erledigung eingetragen
// wurde, erinnert der Satz daran. Ergebnis: { text, vorbei } oder null ohne gültigen Termin.
export function terminSatz(termin, stichtag = heute()) {
  if (!istISO(termin)) return null;
  const t = parseISO(termin);
  const tage = tageBis(stichtag, t);
  const datum = formatDatum(t);
  if (tage < 0) return { text: `Termin am ${datum} vorbei, noch keine Erledigung eingetragen`, vorbei: true };
  if (tage === 0) return { text: 'Termin vereinbart für heute', vorbei: false };
  if (tage === 1) return { text: `Termin vereinbart für morgen, ${datum}`, vorbei: false };
  return { text: `Termin vereinbart am ${datum}, ${relativ(tage)}`, vorbei: false };
}

// In einer Folge von Kennungen die nächste nach `id`; nach der letzten die davor.
// So landet der Fokus nach einer Eingabe bei der nächsten Zeile, die noch ein Datum braucht.
export function nachfolger(ids, id) {
  const i = ids.indexOf(id);
  if (i === -1) return null;
  return ids[i + 1] ?? ids[i - 1] ?? null;
}

// Titel als Aufzählung in Anführungszeichen: „A“, „B“ und „C“. Ab `max + 2` Namen werden nur die ersten
// `max` genannt, der Rest gezählt („… und 7 weitere“), damit ein Satz lesbar bleibt.
// Katalogeinträge mit `neuSeit` gelten so viele Tage als neu (ab dem Tag der Aufnahme mitgezählt).
export const NEU_TAGE = 60;

export function neuImKatalog(eintrag, stichtag = heute()) {
  if (!eintrag || !istISO(eintrag.neuSeit)) return false;
  const tage = tageBis(parseISO(eintrag.neuSeit), stichtag);
  return tage >= 0 && tage < NEU_TAGE;
}

export function aufzaehlung(namen, max = 5) {
  const liste = namen.map((n) => `„${n}“`);
  if (liste.length > max + 1) return `${liste.slice(0, max).join(', ')} und ${liste.length - max} weitere`;
  if (liste.length < 2) return liste[0] ?? '';
  return `${liste.slice(0, -1).join(', ')} und ${liste[liste.length - 1]}`;
}

export function formatDatum(d) {
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
}

export function monatKurz(i) { return MONATE_KURZ[i]; }
export function monatLang(i) { return MONATE_LANG[i]; }

export function intervallText(monate) {
  if (monate === 1) return 'monatlich';
  if (monate === 3) return 'vierteljährlich';
  if (monate === 6) return 'halbjährlich';
  if (monate === 12) return 'jährlich';
  if (monate % 12 === 0) return `alle ${monate / 12} Jahre`;
  return `alle ${monate} Monate`;
}

// Takt mit Fristende, etwa „alle 2 Jahre, ab Jahresende“.
export function taktText(pflicht) {
  if (istAblauf(pflicht)) return ablaufGeschaetzt(pflicht) ? `${intervallText(pflicht.intervallMonate)} ab Ausstellung, geschätzt` : ablaufWorte(pflicht).takt;
  const regel = fristende(pflicht);
  const zusatz = regel === 'monat' || regel === 'kalendermonat' ? ', zum Monatsende' : regel === 'jahr' ? ', ab Jahresende' : '';
  return intervallText(pflicht.intervallMonate) + zusatz;
}

export function quartal(d = heute()) {
  const q = Math.floor(d.getMonth() / 3) + 1;
  const ende = new Date(d.getFullYear(), q * 3, 0);
  return { q, jahr: d.getFullYear(), ende, tageRest: tageBis(d, ende) };
}
