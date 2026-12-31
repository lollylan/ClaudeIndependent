import { BEREICHE, KATALOG, katalogEintrag } from './katalog.js';
import * as D from './datum.js';
import { laden, speichern, normalisieren, ausKatalog, eigenePflicht, weiteresExemplar, exemplarAusKatalog, stichtagArtWechseln, artWechselText, leererZustand, sicherungsHinweis, erledigungEintragen, terminNachNeuemDatum, datumKorrigieren, zusammenfuehren, neueStartpflichten, sammelbar, mehrereEintragen, sammelText, VERLAUF_MAX } from './store.js';
import { auftaktTitel, lueckenSatz, baldWeiter, zahlwort } from './auftakt.js';
import { plakette } from './plakette.js';
import { alsICS } from './ics.js';
import { druckZeilen, druckGruppen, druckZusammenfassung, nachweisZeilen, nachweisZusammenfassung } from './druck.js';
import { meldungDauer, istRueckgaengigTaste, kuerzelText, istApple, MELDUNG_NACHLAUF_MS } from './meldung.js';
import { tagGewechselt, quartalZeile, ungespeichert } from './tageswechsel.js';
import { SUCHE_AB, suchWoerter, passtZurSuche, suchStand } from './suche.js';
import { reihenSchritt } from './tasten.js';

const inhalt = document.getElementById('inhalt');
const meldungEl = document.getElementById('meldung');

let zustand = laden();
let vorher = null; // Stand vor der letzten Änderung, für "Rückgängig"
let meldungTimer = null;
let meldungFokus = null; // wo der Fokus stand, als die Meldung erschien; dorthin nach „Rückgängig“
let werdegangDaten = null;
let formularFehler = '';
// Gewählte Art im Formular „Eigene Pflicht“, damit sie nach einer Fehlermeldung erhalten bleibt.
let formularArt = 'intervall';
let nachSeitenwechsel = null; // einmalig nach dem nächsten Wechsel der Ansicht, etwa Fokus setzen
let einspielen = null; // gewählte Sicherungsdatei, bis „Zusammenführen“, „Ersetzen“ oder „Abbrechen“: { name, stand }
const aufgeklappt = new Set();
// Auswahl unter „Mehrere eintragen“; überlebt ein Neuzeichnen, aber nicht den Wechsel der Ansicht.
const leereSammlung = () => ({ datum: D.toISO(D.heute()), ids: new Set() });
let sammlung = leereSammlung();
let suche = ''; // Suchtext der Übersicht; gilt bis zum Wechsel der Ansicht
let druckOrdnung = 'stichtag'; // Druckblatt: 'stichtag' oder 'bereich'; gilt, bis die Seite neu geladen wird
let nachweisOrdnung = 'titel'; // Nachweisblatt: 'titel' (alphabetisch) oder 'bereich'; ebenso bis zum Neuladen
// Der Tag, mit dem die Seite zuletzt gezeichnet wurde; wechselt er, rechnet sie neu.
let angezeigterTag = D.toISO(D.heute());

const ICON = {
  haken: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5l4 4 8-9"/></svg>',
  plus: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg>',
  herunter: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3v10M5.5 9l4.5 4.5L14.5 9M4 17h12"/></svg>',
  hoch: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14V4M5.5 8L10 3.5 14.5 8M4 17h12"/></svg>',
  drucker: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 7.5V3h9v4.5M5.5 14H3.5v-6.5h13V14h-2"/><rect x="5.5" y="11.5" width="9" height="5.5" rx="0.5"/></svg>',
  kalender: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12.5" rx="2"/><path d="M3 8.5h14M7 2.5v4M13 2.5v4"/></svg>',
};

// „Quelle nachgelesen am …“: Nur Katalogeinträge, deren Wortlaut ein Nachtlauf wirklich gelesen hat.
function geprueftText(k) {
  return k && D.istISO(k.geprueft) ? ` <span class="geprueft">Quelle nachgelesen am ${D.formatDatum(D.parseISO(k.geprueft))}.</span>` : '';
}

function esc(wert) {
  return String(wert).replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
}

// ---------- Zustand ----------

// Reihenfolge und Status kommen aus D.ordnen, dieselbe Quelle wie beim Druckblatt.
function angereichert() {
  return D.ordnen(zustand.pflichten).map(({ pflicht: p, faellig, status, tage }) => ({
    ...p,
    faellig,
    status,
    tage,
    katalog: p.katalogId ? katalogEintrag(p.katalogId) : null,
  }));
}

function aendern(fn, text, { frisch = null } = {}) {
  vorher = structuredClone(zustand);
  fn(zustand);
  zustand.geaendertAm = D.toISO(D.heute());
  const gespeichert = speichern(zustand);
  zeichnen({ frisch });
  if (!gespeichert) melden('Speichern nicht möglich. Ihr Browser blockiert den lokalen Speicher, etwa im privaten Modus.', false);
  else if (text) melden(text, true);
  // Eine Änderung ohne eigene Meldung (Bezeichnung, Notiz, Intervall …): „Rückgängig“ in einer noch
  // stehenden Meldung würde jetzt diese Änderung zurücknehmen, nicht die genannte. Also schließen.
  else if (rueckgaengigMoeglich()) meldungSchliessen();
}

// ---------- Meldung ----------
// Steht, solange Maus oder Fokus darauf liegen; Strg+Z nimmt zurück, Escape schließt.

const KUERZEL_APPLE = istApple(navigator.userAgentData?.platform || navigator.platform);

function melden(text, mitRueckgaengig) {
  const knopf = mitRueckgaengig
    ? `<button type="button" data-rueckgaengig aria-keyshortcuts="${KUERZEL_APPLE ? 'Meta+Z' : 'Control+Z'}">Rückgängig<kbd>${kuerzelText(KUERZEL_APPLE ? 'Mac' : '')}</kbd></button>`
    : '';
  if (inhalt.contains(document.activeElement)) meldungFokus = fokusSchluessel(document.activeElement);
  meldungEl.innerHTML = `<span>${esc(text)}</span>${knopf}`;
  meldungEl.hidden = false;
  meldungUhr(meldungDauer(text));
}

function meldungUhr(ms) {
  clearTimeout(meldungTimer);
  meldungTimer = setTimeout(() => {
    // Wer gerade darauf zeigt oder mit der Tastatur darin steht, liest noch.
    if (meldungFestgehalten()) return;
    meldungSchliessen();
  }, ms);
}

function meldungFestgehalten() {
  return !meldungEl.hidden && (meldungEl.matches(':hover') || meldungEl.contains(document.activeElement));
}

function rueckgaengigMoeglich() {
  return Boolean(vorher) && !meldungEl.hidden && Boolean(meldungEl.querySelector('[data-rueckgaengig]'));
}

// Lag der Fokus in der Meldung, kehrt er an seine Stelle im Inhalt zurück, statt auf der Seite zu landen.
function meldungSchliessen() {
  clearTimeout(meldungTimer);
  const fokusDrin = meldungEl.contains(document.activeElement);
  meldungEl.hidden = true;
  if (fokusDrin) fokusZurueck();
}

function fokusZurueck() {
  const ziel = (meldungFokus && inhalt.querySelector(meldungFokus)) || inhalt.querySelector('h1') || inhalt;
  ziel.focus({ preventScroll: true });
}

function rueckgaengig() {
  if (!vorher) return;
  zustand = vorher;
  vorher = null;
  const gespeichert = speichern(zustand);
  const fokusDrin = meldungEl.contains(document.activeElement);
  meldungEl.hidden = true;
  zeichnen();
  if (fokusDrin || !inhalt.contains(document.activeElement)) fokusZurueck();
  melden(gespeichert ? 'Zurückgenommen.' : 'Zurückgenommen, aber Speichern nicht möglich. Ihr Browser blockiert den lokalen Speicher.', false);
}

// ---------- Ansichten ----------

function route() {
  const r = location.hash.replace(/^#\/?/, '');
  return ['katalog', 'werdegang', 'daten', 'impressum', 'druck', 'nachweis', 'sammeln'].includes(r) ? r : '';
}

function ansichtUebersicht() {
  const liste = angereichert();
  if (liste.length === 0) {
    return `
      <section class="auftakt">
        <div>
          <h1 tabindex="-1">Welche Pflichten hat Ihre Praxis?</h1>
          <p class="auftakt__lead">Unterweisungen, Geräteprüfungen, Nachweise, Kartenlaufzeiten: Stichtag rechnet aus, wann was wieder fällig ist. Beginnen Sie mit dem Startpaket und streichen Sie, was nicht passt.</p>
          <div class="aktionen">
            <button class="knopf" type="button" data-startpaket>${ICON.plus}Typische Hausarztpraxis laden</button>
            <a class="knopf knopf--still" href="#/katalog">Katalog durchsehen</a>
          </div>
        </div>
        <div class="auftakt__plakette">
          ${plakette(D.addMonate(D.heute(), 12), 'geplant', { gross: true })}
          <p class="auftakt__legende">So liest sich die Plakette: Monat am Ring, Jahr in der Mitte.</p>
        </div>
      </section>`;
  }

  const ueberfaellig = liste.filter((p) => p.status === 'ueberfaellig');
  const bald = liste.filter((p) => p.status === 'bald');
  const offen = liste.filter((p) => p.status === 'offen');
  const naechste = liste.find((p) => p.faellig);

  // Pflichten mit „Datum unbekannt“ stehen ganz oben, haben aber keinen Stichtag für „Als Nächstes“.
  const unbekannte = ueberfaellig.filter((p) => D.istUnbekannt(p));
  let lead = '';
  if (unbekannte.length) {
    lead = unbekannte.length === 1
      ? `Bei <strong>${esc(unbekannte[0].titel)}</strong> ist das letzte Datum unbekannt; die Pflicht gilt als fällig.`
      : `Bei ${unbekannte.length} Pflichten ist das letzte Datum unbekannt; sie gelten als fällig.`;
  }
  if (naechste) {
    lead += `${lead ? ' Der nächste Stichtag' : 'Als Nächstes'}: <strong>${esc(naechste.titel)}</strong>, ${naechste.tage < 0 ? 'fällig seit dem' : 'fällig am'} ${D.formatDatum(naechste.faellig)}.`;
  }
  const luecken = lueckenSatz(liste);
  if (naechste || unbekannte.length) {
    if (luecken) lead += ` ${luecken}`;
  } else {
    lead = 'Tragen Sie bei jeder Pflicht ein, wann sie zuletzt erledigt wurde. Stichtag rechnet daraus den nächsten Termin.';
  }

  // Gefüllt, solange die Lücken das Wichtigste sind; sonst steht die Pflicht mit „Heute erledigt“ vorn.
  const lueckenKnopf = offen.length
    ? `<button class="knopf${ueberfaellig.length || bald.length ? ' knopf--still' : ''}" type="button" data-luecke>${ICON.kalender}${offen.length === 1 ? 'Fehlendes Datum' : 'Fehlende Daten'} eintragen</button>`
    : '';
  const sammelKnopf = sammelbar(zustand.pflichten).length > 1
    ? `<a class="knopf knopf--still" href="#/sammeln">${ICON.haken}Mehrere auf einmal eintragen</a>`
    : '';

  return `
    <section class="auftakt">
      <div>
        <h1 tabindex="-1">${auftaktTitel(liste)}</h1>
        <p class="auftakt__lead">${lead}</p>
        ${lueckenKnopf || sammelKnopf ? `<div class="aktionen">${lueckenKnopf}${sammelKnopf}</div>` : ''}
      </div>
      <div class="auftakt__plakette">
        ${plakette(naechste ? naechste.faellig : null, naechste ? naechste.status : 'offen', { gross: true })}
        <p class="auftakt__legende">${naechste ? `${esc(naechste.titel)}: ${D.monatLang(naechste.faellig.getMonth())} ${naechste.faellig.getFullYear()}` : 'Noch kein Stichtag berechnet'}</p>
      </div>
    </section>
    ${jahresband(liste)}
    ${sicherungsZeile()}
    ${startpaketZeile()}
    ${liste.length >= SUCHE_AB ? suchFeld(liste) : ''}
    <div id="gruppen">${gruppen(liste)}</div>`;
}

// Die vier Gruppen der Übersicht. Mit Suchtext nur die passenden Pflichten; Überschrift, Plakette und
// Jahresband oben zeigen weiter die ganze Liste, damit nichts Überfälliges aus dem Blick gerät.
function gruppen(alle) {
  const woerter = alle.length >= SUCHE_AB ? suchWoerter(suche) : [];
  const liste = alle.filter((p) => passtZurSuche(p, p.katalog, woerter));
  if (!liste.length) {
    return `<p class="suche__leer">Versuchen Sie ein anderes Wort, oder <button type="button" data-suche-leeren>Suche leeren</button>. Was gar nicht in Ihrer Liste steht, finden Sie im <a href="#/katalog">Katalog</a>.</p>`;
  }
  const ueberfaellig = liste.filter((p) => p.status === 'ueberfaellig');
  const bald = liste.filter((p) => p.status === 'bald');
  const offen = liste.filter((p) => p.status === 'offen');
  const geplant = liste.filter((p) => p.status === 'geplant');
  return `
    ${gruppe('Überfällig', ueberfaellig, ueberfaellig.some((p) => D.istUnbekannt(p)) ? 'Ist das letzte Datum unbekannt, gilt eine Pflicht als fällig, bis sie erledigt oder ein Datum eingetragen ist.' : '')}
    ${baldWeiter(alle)
    ? gruppe('Bald fällig', bald, 'Fällig in den nächsten 30 Tagen, oder die eingestellte Vorlaufzeit hat begonnen.')
    : gruppe('In den nächsten 30 Tagen', bald)}
    ${gruppe('Noch ohne Datum', offen, D.ohneDatumHinweis(offen))}
    ${gruppe('Später', geplant)}`;
}

// Suchfeld über der Liste. Es wird beim Tippen nicht neu gezeichnet, nur die Gruppen darunter.
function suchFeld(liste) {
  const treffer = liste.filter((p) => passtZurSuche(p, p.katalog, suchWoerter(suche))).length;
  return `
    <div class="suche" role="search">
      <label class="feld" for="suche">In Ihrer Liste suchen <small>Bezeichnung, Gerät, Notiz oder Quelle</small></label>
      <div class="suche__zeile">
        <input type="search" id="suche" value="${esc(suche)}" placeholder="z. B. Feuerlöscher, MTK, Sprechzimmer 2" autocomplete="off" spellcheck="false" data-suche>
        <p class="suche__stand" role="status">${esc(suchStand(treffer, liste.length, suche))}</p>
      </div>
    </div>`;
}

// Neuer Suchtext: nur die Gruppen und die Trefferzeile neu, das Feld behält Fokus und Cursor.
function sucheAnwenden(text) {
  suche = text;
  const liste = angereichert();
  const ziel = inhalt.querySelector('#gruppen');
  if (!ziel) return;
  ziel.innerHTML = gruppen(liste);
  const stand = inhalt.querySelector('.suche__stand');
  if (stand) stand.textContent = suchStand(liste.filter((p) => passtZurSuche(p, p.katalog, suchWoerter(suche))).length, liste.length, suche);
}

// Ein Weg zu einer bestimmten Zeile (Jahresband, „Fehlende Daten eintragen“, neue Startpflicht) darf
// nicht an der Suche scheitern: Ist die Zeile ausgeblendet, wird die Suche geleert.
function sucheLeerenFuer(selektor) {
  if (!suche || inhalt.querySelector(selektor)) return;
  suche = '';
  zeichnen();
}

function jahresband(liste) {
  const heute = D.heute();
  const start = new Date(heute.getFullYear(), heute.getMonth(), 1);
  const ende = D.addMonate(start, 12);
  const gesamt = D.tageBis(start, ende);

  let monate = '';
  for (let i = 0; i < 12; i++) {
    const m = D.addMonate(start, i);
    const tage = D.tageBis(m, D.addMonate(m, 1));
    const quartalsbeginn = m.getMonth() % 3 === 0;
    const zusatz = quartalsbeginn ? `<b>Q${m.getMonth() / 3 + 1}</b>` : m.getMonth() === 0 || i === 0 ? `<b>${m.getFullYear()}</b>` : '';
    monate += `<div class="band__monat${quartalsbeginn ? ' ist-quartalsbeginn' : ''}" style="--tage:${tage}"><span>${D.monatKurz(m.getMonth())}</span>${zusatz}</div>`;
  }

  // Nach Datum geordnet: so liegen die Punkte von links nach rechts, und die Pfeiltasten folgen ihnen.
  const imBand = liste.filter((p) => p.faellig && p.faellig < ende).sort((a, b) => a.faellig - b.faellig);
  // Punkte, die sich überdecken würden, weichen in die nächste Spur aus (20 px Mindestabstand).
  const abstand = (20 / Math.max(280, inhalt.clientWidth - 32)) * 100;
  const spurEnde = [];
  let marken = '';
  for (const [i, p] of imBand.entries()) {
    const x = Math.max(0, (D.tageBis(start, p.faellig) / gesamt) * 100);
    let spur = spurEnde.findIndex((e) => e + abstand <= x);
    if (spur === -1) spur = Math.min(spurEnde.length, 5);
    spurEnde[spur] = x;
    const text = `${p.titel}, ${D.formatDatum(p.faellig)}, ${D.relativ(p.tage)}`;
    marken += `<button type="button" class="band__marke band__marke--${p.status}" style="--x:${x.toFixed(2)}%;--spur:${spur}" data-springe="${esc(p.id)}" tabindex="${i === 0 ? 0 : -1}" title="${esc(text)}" aria-label="${esc(text)}"></button>`;
  }
  const heuteX = (D.tageBis(start, heute) / gesamt) * 100;
  const spaeter = liste.filter((p) => p.faellig && p.faellig >= ende).length;

  return `
    <section class="band">
      <h2>Die nächsten zwölf Monate</h2>
      <div class="band__feld" style="--spuren:${Math.max(1, spurEnde.length)}">
        <div class="band__skala">${monate}</div>
        <div class="band__spur" role="group" aria-label="Stichtage der nächsten zwölf Monate, mit den Pfeiltasten von Punkt zu Punkt">
          <div class="band__heute" style="left:${heuteX.toFixed(2)}%"></div>
          ${marken}
        </div>
      </div>
      <p class="band__fuss">Die Linie markiert heute. ${imBand.length === 0 ? 'In diesem Zeitraum liegt noch kein Stichtag.' : 'Ein Klick auf einen Punkt führt zur Pflicht; mit der Tastatur wechseln die Pfeiltasten von Punkt zu Punkt.'}${spaeter ? ` ${spaeter === 1 ? 'Ein weiterer Stichtag liegt' : `${spaeter} weitere Stichtage liegen`} dahinter.` : ''} <a href="#/druck">Als Druckblatt für den QM-Ordner</a></p>
    </section>`;
}

function sicherungsZeile() {
  const h = sicherungsHinweis(zustand);
  if (!h) return '';
  const text = h.art === 'nie'
    ? '<strong>Noch keine Sicherung.</strong> Ihre Einträge liegen nur in diesem Browser. Wer die Websitedaten löscht oder den Rechner wechselt, verliert sie.'
    : `<strong>Letzte Sicherung vom ${D.formatDatum(D.parseISO(h.seit))}.</strong> Seitdem hat sich etwas geändert. Eine neue Sicherungsdatei hält den aktuellen Stand fest.`;
  return `
    <aside class="sicherung" aria-label="Sicherung">
      <p>${text}</p>
      <button class="knopf knopf--klein knopf--still" type="button" data-export>${ICON.herunter}Sicherung herunterladen</button>
    </aside>`;
}

// Seit dem letzten Laden ist etwas ins Startpaket gekommen, das in der Liste fehlt. Einmal übernehmen
// oder ausblenden, dann schweigt der Hinweis bis zum nächsten Zugang.
function startpaketZeile() {
  const neu = neueStartpflichten(zustand);
  if (!neu.length) return '';
  const namen = neu.map((k) => `„${esc(k.titel)}“`).join(', ');
  const text = neu.length === 1
    ? `<strong>Neu im Startpaket:</strong> ${namen}, seit dem ${D.formatDatum(D.parseISO(neu[0].starterSeit))}. In Ihrer Liste fehlt diese Pflicht noch.`
    : `<strong>Neu im Startpaket:</strong> ${namen}. In Ihrer Liste fehlen diese Pflichten noch.`;
  return `
    <aside class="sicherung" aria-label="Neu im Startpaket">
      <p>${text}</p>
      <div class="sicherung__knoepfe">
        <button class="knopf knopf--klein" type="button" data-startpaket-neu>${ICON.plus}Übernehmen</button>
        <button class="knopf knopf--klein knopf--still" type="button" data-startpaket-aus>Nicht übernehmen</button>
      </div>
    </aside>`;
}

// Die Zahl hinter der Gruppenüberschrift ist sichtbar nur eine Ziffer; vorgelesen wird „18 Pflichten“.
function gruppe(titel, liste, hinweis = '') {
  if (liste.length === 0) return '';
  return `
    <section class="gruppe">
      <h2>${titel} <span aria-hidden="true">${liste.length}</span><span class="nur-vorlesen">, ${liste.length === 1 ? 'eine Pflicht' : `${liste.length} Pflichten`}</span></h2>
      ${hinweis ? `<p class="gruppe__hinweis">${hinweis}</p>` : ''}
      <ul class="liste">${liste.map(pflichtZeile).join('')}</ul>
    </section>`;
}

function pflichtZeile(p) {
  const offen = aufgeklappt.has(p.id);
  const k = p.katalog;
  const unterzeile = [k ? esc(k.grundlage) : 'Eigene Pflicht', D.taktText(p), D.hatVorlauf(p) ? D.vorlaufText(p.vorlaufWochen) : '']
    .filter(Boolean).join(' · ');
  const richtwert = k && k.richtwert && k.intervallMonate === p.intervallMonate ? ' <span class="marke-richtwert">Richtwert</span>' : '';
  const heuteISO = D.toISO(D.heute());
  // Ein vereinbarter Termin ändert den Status nicht; die Zeile sagt nur, dass sich jemand gekümmert hat.
  const vereinbart = D.terminSatz(p.termin);
  const terminZeile = vereinbart
    ? `<p class="pflicht__vereinbart${vereinbart.vorbei ? ' pflicht__vereinbart--vorbei' : ''}">${ICON.kalender}${vereinbart.text}</p>`
    : '';
  // Achtzehnmal „Heute erledigt“ und „Details“ hintereinander sagt einem Screenreader nicht, zu
  // welcher Pflicht ein Knopf gehört (etwa in der Knopfliste oder per Sprachsteuerung). Der Titel
  // steht deshalb unsichtbar hinter der sichtbaren Aufschrift, die vorn bleibt.
  const fuer = `<span class="nur-vorlesen">: ${esc(p.titel)}</span>`;
  // Karten (eHBA, SMC-B) und eigene Pflichten mit festem Datum haben einen eingetragenen
  // Stichtag statt einer letzten Erledigung.
  const ablauf = D.istAblauf(p);
  const worte = D.ablaufWorte(p);
  // Ohne Datum steht das Feld gleich in der Zeile: Nach dem Startpaket ist das die erste Arbeit.
  // Darunter „Datum unbekannt“, für Pflichten, deren letzte Erledigung sich nicht mehr finden lässt.
  // Das Feld heißt nach seiner sichtbaren Beschriftung und dann nach der Pflicht (aria-labelledby auf
  // Beschriftung und Titel): So stimmt der vorgelesene Name vorn mit dem überein, was man sieht.
  const unbekannt = D.istUnbekannt(p);
  const termin = p.faellig
    ? `<div class="pflicht__termin"><strong>${D.formatDatum(p.faellig)}</strong><span>${D.relativ(p.tage)}</span></div>`
    : unbekannt
      ? '<div class="pflicht__termin"><strong>Datum unbekannt</strong><span>gilt als fällig</span></div>'
    : ablauf
      ? `<label class="pflicht__termin pflicht__eintrag"><span id="z-${esc(p.id)}">${worte.feld}</span>
          <input type="date" min="${D.FRUEHESTES_JAHR}-01-01" data-feld="gueltigBis" data-ort="zeile" data-id="${esc(p.id)}" aria-labelledby="z-${esc(p.id)} t-${esc(p.id)}">
        </label>`
      : `<div class="pflicht__termin pflicht__eintrag">
          <label><span id="z-${esc(p.id)}">Zuletzt erledigt am</span>
            <input type="date" max="${heuteISO}" data-feld="zuletzt" data-ort="zeile" data-id="${esc(p.id)}" aria-labelledby="z-${esc(p.id)} t-${esc(p.id)}">
          </label>
          <button class="pflicht__unbekannt" type="button" data-unbekannt="${esc(p.id)}">Datum unbekannt${fuer}</button>
        </div>`;
  // Eine Karte wird nicht „erledigt“, sondern ersetzt: „Neue Karte“ (bei eigenen Pflichten „Neues Datum“)
  // öffnet das Feld für das neue Datum.
  const hauptknopf = ablauf
    ? `<button class="knopf knopf--klein" type="button" data-neuekarte="${esc(p.id)}">${ICON.plus}${worte.knopf}${fuer}</button>`
    : `<button class="knopf knopf--klein" type="button" data-erledigt="${esc(p.id)}">${ICON.haken}Heute erledigt${fuer}</button>`;

  return `
    <li class="pflicht pflicht--${p.status}" id="p-${esc(p.id)}">
      <div class="pflicht__kopf">
        ${plakette(p.faellig, p.status)}
        <div class="pflicht__titel">
          <h3 id="t-${esc(p.id)}">${esc(p.titel)}</h3>
          <p>${unterzeile}${richtwert}</p>
          ${terminZeile}
        </div>
        ${termin}
        <div class="pflicht__aktionen">
          ${hauptknopf}
          <button class="knopf knopf--klein knopf--still" type="button" data-details="${esc(p.id)}" aria-expanded="${offen}" aria-controls="d-${esc(p.id)}">Details${fuer}</button>
        </div>
      </div>
      <div class="pflicht__details" id="d-${esc(p.id)}" role="group" aria-labelledby="t-${esc(p.id)}"${offen ? '' : ' hidden'}>
        ${k ? `<p class="pflicht__hinweis"><strong>${esc(k.grundlage)}.</strong> ${esc(k.hinweis)}${geprueftText(k)}</p>` : ''}
        <label class="feld feld--breit">Bezeichnung <small>Etwa Gerät oder Raum, keine Namen</small>
          <input type="text" maxlength="120" value="${esc(p.titel)}" data-feld="titel" data-id="${esc(p.id)}">
        </label>
        ${k ? '' : artWahl(p)}
        ${ablauf ? gueltigFeld(p) : p.zuletzt ? `<label class="feld">Zuletzt erledigt <small>Nur zum Korrigieren eines Tippfehlers</small>
          <input type="date" value="${p.zuletzt}" max="${heuteISO}" data-feld="zuletzt" data-id="${esc(p.id)}">
        </label>` : ''}
        ${ablauf ? '' : `<label class="feld">Intervall in Monaten
          <input type="number" inputmode="numeric" min="1" max="240" step="1" value="${p.intervallMonate}" data-feld="intervallMonate" data-id="${esc(p.id)}">
        </label>`}
        <label class="feld">Vorlauf in Wochen <small>Ohne Angabe gelb ab ${D.grundWarnTage(p)} Tagen vorher</small>
          <input type="number" inputmode="numeric" min="0" max="${D.VORLAUF_MAX_WOCHEN}" step="1" value="${p.vorlaufWochen || ''}" placeholder="z. B. 8" data-feld="vorlaufWochen" data-id="${esc(p.id)}">
        </label>
        <label class="feld">Termin vereinbart <small>Etwa mit dem Prüfdienst; entfällt mit der Erledigung</small>
          <input type="date" value="${p.termin ?? ''}" min="${D.FRUEHESTES_JAHR}-01-01" data-feld="termin" data-id="${esc(p.id)}">
        </label>
        <label class="feld">Notiz <small>Keine Namen, keine Patientendaten</small>
          <input type="text" maxlength="500" value="${esc(p.notiz)}" placeholder="z. B. Prüffirma, Raum, Gerät" data-feld="notiz" data-id="${esc(p.id)}">
        </label>
        ${(p.zuletzt || unbekannt) && !ablauf ? nachtragBlock(p, heuteISO) : ''}
        ${unbekannt ? `<p class="pflicht__zurueck">Doch ein Datum zur Hand? Tragen Sie es darüber bei „Erledigung eintragen“ ein, oder <button type="button" data-bekannt="${esc(p.id)}">zurück zu „Noch ohne Datum“</button>.</p>` : ''}
        ${verlaufBlock(p)}
        <div class="aktionen">
          <button class="knopf knopf--klein knopf--still" type="button" data-exemplar="${esc(p.id)}">${ICON.plus}Weiteres Exemplar${fuer}</button>
          <button class="knopf knopf--klein knopf--gefahr" type="button" data-entfernen="${esc(p.id)}">Aus meiner Liste entfernen${fuer}</button>
        </div>
      </div>
    </li>`;
}

// Eigene Pflichten lassen sich auch nachträglich zwischen Intervall und festem Datum umstellen,
// mit denselben Worten wie im Formular „Eigene Pflicht“. Katalogpflichten haben keine Wahl.
function artWahl(p) {
  const id = esc(p.id);
  const fest = p.ablauf === true;
  return `<fieldset class="formular__art pflicht__art">
          <legend>Stichtag</legend>
          <label><input type="radio" name="art-${id}" value="intervall" data-stichtagart="${id}"${fest ? '' : ' checked'}> Wiederkehrend, nach Intervall</label>
          <label><input type="radio" name="art-${id}" value="fest" data-stichtagart="${id}"${fest ? ' checked' : ''}> Festes Datum, etwa Vertragsende oder Zertifikat</label>
        </fieldset>`;
}

// „Gültig bis“ (bei eigenen Pflichten „Fällig am“) unter „Details“, sobald ein Stichtag feststeht;
// ohne Datum steht das Feld in der Zeile.
// Ältere Stände kennen nur das Ausstellungsdatum: Dann sagt der Hilfstext, dass bisher geschätzt wird.
function gueltigFeld(p) {
  if (!p.faellig) return '';
  const hilfe = D.ablaufGeschaetzt(p)
    ? `Bisher geschätzt aus dem Ausstellungsdatum ${D.formatDatum(D.parseISO(p.zuletzt))}. Bitte das Datum der Karte eintragen`
    : p.katalogId ? 'Bei einer neuen Karte deren Datum eintragen' : 'Bei Verlängerung das neue Datum eintragen';
  return `<label class="feld">${D.ablaufWorte(p).feld} <small>${hilfe}</small>
          <input type="date" value="${p.gueltigBis ?? ''}" min="${D.FRUEHESTES_JAHR}-01-01" data-feld="gueltigBis" data-id="${esc(p.id)}">
        </label>`;
}

// Eine Erledigung an einem anderen Tag als heute: später als das letzte Datum zählt sie als neue
// Erledigung, früher wird sie unter „Frühere Erledigungen“ nachgetragen. Nur bei Pflichten mit Datum
// oder mit „Datum unbekannt“; ohne Datum steht das Feld ohnehin in der Zeile.
function nachtragBlock(p, heuteISO) {
  const id = esc(p.id);
  return `
        <div class="nachtrag">
          <label class="feld" for="n-${id}">Erledigung eintragen <small>Etwa vom Prüfbericht, auch nachträglich</small></label>
          <div class="nachtrag__zeile">
            <input type="date" id="n-${id}" max="${heuteISO}" data-nachtrag="${id}">
            <button class="knopf knopf--klein knopf--still" type="button" data-nachtragen="${id}">${ICON.haken}Eintragen<span class="nur-vorlesen">: ${esc(p.titel)}</span></button>
          </div>
        </div>`;
}

// Frühere Erledigungen unter „Details“: neueste zuerst, jede einzeln streichbar,
// falls ein Datum versehentlich als neue Erledigung gezählt wurde.
function verlaufBlock(p) {
  if (!p.verlauf.length) return '';
  const eintraege = p.verlauf.map((iso) => {
    const datum = D.formatDatum(D.parseISO(iso));
    return `<li><span>${datum}</span><button class="verlauf__streichen" type="button" data-verlauf="${esc(p.id)}" data-datum="${iso}">Streichen<span class="nur-vorlesen">: Erledigung vom ${datum}, ${esc(p.titel)}</span></button></li>`;
  }).join('');
  return `
        <div class="verlauf">
          <h4 id="v-${esc(p.id)}">Frühere Erledigungen</h4>
          <ul aria-labelledby="v-${esc(p.id)}">${eintraege}</ul>
        </div>`;
}

// Ein Tag, viele Erledigungen: Datum wählen, Pflichten ankreuzen, einmal eintragen. Geordnet nach den
// Bereichen des Katalogs, weil Unterweisungen und Geräte meist zusammen erledigt werden.
function ansichtSammeln() {
  const liste = sammelbar(zustand.pflichten);
  // Was inzwischen fehlt (nach „Rückgängig“ oder in einem anderen Fenster entfernt), zählt nicht mehr mit.
  const da = new Set(liste.map((p) => p.id));
  for (const id of sammlung.ids) if (!da.has(id)) sammlung.ids.delete(id);
  if (liste.length === 0) {
    return `
      <header class="seitenkopf">
        <h1 tabindex="-1">Mehrere auf einmal eintragen</h1>
        <p>Hier tragen Sie für mehrere Pflichten dieselbe Erledigung ein, sobald Pflichten mit Intervall angelegt sind.</p>
      </header>
      <p class="leer">Noch keine passenden Pflichten. Legen Sie im <a href="#/katalog">Katalog</a> fest, was für Ihre Praxis gilt.</p>`;
  }
  const bereichVon = (p) => katalogEintrag(p.katalogId)?.bereich ?? 'eigene';
  const bereiche = [...BEREICHE, { id: 'eigene', titel: 'Eigene Pflichten' }].map((b) => {
    const zeilen = liste.filter((p) => bereichVon(p) === b.id)
      .sort((x, y) => x.titel.localeCompare(y.titel, 'de'))
      .map((p) => {
        const id = esc(p.id);
        const zuletzt = p.zuletzt ? `Zuletzt ${D.formatDatum(D.parseISO(p.zuletzt))}` : p.unbekannt ? 'Datum unbekannt' : 'Noch ohne Datum';
        return `
        <li>
          <label class="eintrag">
            <input class="haekchen" type="checkbox" data-sammel="${id}"${sammlung.ids.has(p.id) ? ' checked' : ''} aria-labelledby="s-${id}" aria-describedby="sx-${id} sz-${id}">
            <span>
              <span class="eintrag__titel" id="s-${id}">${esc(p.titel)}</span>
              <span class="eintrag__text" id="sx-${id}">${[D.taktText(p), esc(p.notiz)].filter(Boolean).join(' · ')}</span>
            </span>
            <span class="eintrag__takt" id="sz-${id}">${zuletzt}</span>
          </label>
        </li>`;
      }).join('');
    return zeilen && `<section class="abschnitt"><h2>${b.titel}</h2><ul class="liste">${zeilen}</ul></section>`;
  }).join('');
  return `
    <header class="seitenkopf">
      <h1 tabindex="-1">Mehrere auf einmal eintragen</h1>
      <p>Der Prüfdienst war im Haus, oder alle Unterweisungen liefen an einem Tag: Datum wählen, ankreuzen, einmal eintragen.</p>
    </header>
    <form data-sammeln novalidate>
      <label class="feld sammeln__datum">Erledigt am
        <input type="date" name="datum" value="${esc(sammlung.datum)}" max="${D.toISO(D.heute())}" data-sammeldatum aria-describedby="sammeln-fehler">
      </label>
      ${bereiche}
      <div class="sammeln__leiste">
        <p><span role="status" data-sammelstand>${sammelStand()}</span> <span class="formular__fehler" id="sammeln-fehler" role="alert"></span></p>
        <div class="aktionen">
          <a class="knopf knopf--still" href="#/">Abbrechen</a>
          <button class="knopf" type="submit">${ICON.haken}Eintragen</button>
        </div>
      </div>
    </form>`;
}

function sammelStand() {
  const n = sammlung.ids.size;
  return n === 0 ? 'Noch nichts angekreuzt' : n === 1 ? 'Eine Pflicht angekreuzt' : `${n} Pflichten angekreuzt`;
}

function sammelnEintragen(form) {
  const fehlerEl = form.querySelector('#sammeln-fehler');
  const feld = form.elements.datum;
  const stoppen = (text, ziel) => { fehlerEl.textContent = text; ziel?.focus(); };
  const pruefung = D.pruefeErledigtAm(feld.value);
  const hinweis = {
    leer: 'Bitte wählen Sie das Datum der Erledigung.',
    unfertig: 'Bitte geben Sie das Jahr vierstellig ein, etwa 2025.',
    zukunft: 'Eine Erledigung kann nicht in der Zukunft liegen.',
    ungueltig: 'Bitte geben Sie ein gültiges Datum ein.',
  }[pruefung.art];
  if (hinweis) return stoppen(hinweis, feld);
  if (sammlung.ids.size === 0) return stoppen('Bitte kreuzen Sie mindestens eine Pflicht an.', form.querySelector('[data-sammel]'));
  const ergebnis = mehrereEintragen(zustand.pflichten, sammlung.ids, pruefung.wert);
  const text = sammelText(ergebnis, pruefung.wert);
  if (!ergebnis.eingetragen.length && !ergebnis.nachgetragen.length) return stoppen(text);
  sammlung = leereSammlung();
  aendern((z) => { z.pflichten = ergebnis.pflichten; }, text);
  meldungFokus = 'a[href="#/sammeln"]';
  location.hash = '#/';
}

function ansichtKatalog() {
  const anzahl = new Map();
  for (const p of zustand.pflichten) if (p.katalogId) anzahl.set(p.katalogId, (anzahl.get(p.katalogId) || 0) + 1);
  const bereiche = BEREICHE.map((b) => {
    const eintraege = KATALOG.filter((k) => k.bereich === b.id).map((k) => {
      const n = anzahl.get(k.id) || 0;
      // Geräte einer Art, eHBA je Ärztin oder Arzt: gleich hier ein weiteres Exemplar anlegen.
      // Der Knopf steht unter dem Schalter, nicht im label, weil ein Knopf dort nicht hineindarf.
      const fuss = k.mehrfach && n > 0;
      return `
      <li>
        <label class="eintrag${fuss ? ' eintrag--mit-fuss' : ''}">
          <input class="schalter" type="checkbox" role="switch" data-umschalten="${k.id}"${anzahl.has(k.id) ? ' checked' : ''} aria-labelledby="k-${k.id}" aria-describedby="kt-${k.id} kx-${k.id}">
          <span>
            <span class="eintrag__titel" id="k-${k.id}">${esc(k.titel)}${D.neuImKatalog(k) ? ` <span class="marke-neu">Neu seit ${D.formatDatum(D.parseISO(k.neuSeit))}</span>` : ''}</span>
            <span class="eintrag__text" id="kx-${k.id}">${esc(k.grundlage)}. ${esc(k.hinweis)}${geprueftText(k)}${!fuss && n > 1 ? ` <strong>${zahlwort(n)} Exemplare in Ihrer Liste.</strong>` : ''}</span>
          </span>
          <span class="eintrag__takt" id="kt-${k.id}">${D.taktText({ katalogId: k.id, intervallMonate: k.intervallMonate })}${k.richtwert ? '<span class="marke-richtwert">Richtwert</span>' : ''}</span>
        </label>
        ${fuss ? `<div class="eintrag__fuss">
          <p>${n > 1 ? `<strong>${zahlwort(n)} Exemplare</strong> in Ihrer Liste, jedes mit eigenem Datum.` : 'Gibt es das mehrfach, bekommt jedes Exemplar eine eigene Zeile mit eigenem Datum.'}</p>
          <button class="knopf knopf--klein knopf--still" type="button" data-neuesexemplar="${k.id}">${ICON.plus}Weiteres Exemplar<span class="nur-vorlesen">: ${esc(k.titel)}</span></button>
        </div>` : ''}
      </li>`;
    }).join('');
    return `<section class="abschnitt"><h2>${b.titel}</h2><ul class="liste">${eintraege}</ul></section>`;
  }).join('');

  return `
    <header class="seitenkopf">
      <h1 tabindex="-1">Was gilt für Ihre Praxis?</h1>
      <p>Schalten Sie ein, was auf Sie zutrifft. „Richtwert“ heißt: Die Quelle verlangt Regelmäßigkeit, nennt aber kein festes Intervall. Jedes Intervall lässt sich später anpassen. Gibt es ein Gerät mehrfach, legen Sie unter dem eingeschalteten Eintrag ein weiteres Exemplar an, in der Übersicht auch unter „Details“. Steht bei einem Eintrag „Quelle nachgelesen“, wurde der Wortlaut an diesem Tag geprüft; „Neu seit“ markiert, was in den letzten Wochen dazugekommen ist.</p>
      <div class="aktionen" style="margin-top:var(--raum-5)">
        <button class="knopf" type="button" data-startpaket>${ICON.plus}Typische Hausarztpraxis laden</button>
        <a class="knopf knopf--still" href="#/">Zur Übersicht</a>
      </div>
    </header>
    ${bereiche}
    <section class="abschnitt">
      <h2>Eigene Pflicht</h2>
      <p>Für alles, was im Katalog fehlt: Wartungsverträge, Vertragslaufzeiten, interne Routinen.</p>
      <form class="formular" data-eigene novalidate>
        <fieldset class="formular__art">
          <legend>Stichtag</legend>
          <label><input type="radio" name="art" value="intervall"${formularArt === 'fest' ? '' : ' checked'}> Wiederkehrend, nach Intervall</label>
          <label><input type="radio" name="art" value="fest"${formularArt === 'fest' ? ' checked' : ''}> Festes Datum, etwa Vertragsende oder Zertifikat</label>
        </fieldset>
        <label class="feld">Bezeichnung <small>Keine Namen, keine Patientendaten</small>
          <input type="text" name="titel" maxlength="120" autocomplete="off" placeholder="z. B. Wartung Klimaanlage">
        </label>
        <label class="feld formular__intervall">Intervall in Monaten
          <input type="number" name="intervall" inputmode="numeric" min="1" max="240" step="1" value="12">
        </label>
        <button class="knopf" type="submit">${ICON.plus}Hinzufügen</button>
        ${formularFehler ? `<p class="formular__fehler" role="alert">${esc(formularFehler)}</p>` : ''}
      </form>
    </section>`;
}

function ansichtWerdegang() {
  let liste;
  if (werdegangDaten === null) {
    liste = '<p class="leer">Der Werdegang wird geladen …</p>';
  } else if (werdegangDaten === false) {
    liste = '<p class="leer">Der Werdegang konnte nicht geladen werden. Laden Sie die Seite neu; öffnen Sie sie über einen Webserver, nicht als lokale Datei.</p>';
  } else {
    liste = `<ol class="werdegang">${werdegangDaten.map((e) => `
      <li>
        <time datetime="${esc(e.datum)}">${D.istISO(e.datum) ? D.formatDatum(D.parseISO(e.datum)) : esc(e.datum)}<small>${esc(e.modell ?? '')}</small></time>
        <div>
          <h2>${esc(e.titel)}</h2>
          <p>${esc(e.was)}</p>
          ${e.warum ? `<p class="werdegang__warum">${esc(e.warum)}</p>` : ''}
        </div>
      </li>`).join('')}</ol>`;
  }
  return `
    <header class="seitenkopf">
      <h1 tabindex="-1">Werdegang</h1>
      <p>Stichtag ist ein Versuch: Das Grundgerüst hat eine KI entworfen, und jeden Abend um 21 Uhr sieht sich eine KI das Programm an, wählt selbst eine Verbesserung und setzt sie um. Kein Mensch gibt die Änderungen frei. Hier steht, was dabei passiert ist.</p>
    </header>
    ${liste}`;
}

// Vor dem Einspielen: Was steht in der Datei, was ginge beim Ersetzen verloren?
// Ein Bereich in der Seite statt eines Dialogfensters; die Wahl trifft der Nutzer.
// Die betroffenen Pflichten stehen beim Namen da, damit man vor dem Ersetzen sieht, was fehlen würde.
function einspielVorschau() {
  if (!einspielen) return '';
  const { name, stand } = einspielen;
  const m = zusammenfuehren(zustand.pflichten, stand.pflichten);
  const n = m.namen;
  const liste = (namen) => esc(D.aufzaehlung(namen));
  const vom = stand.gesichertAm ? ` vom ${D.formatDatum(D.parseISO(stand.gesichertAm))}` : '';
  const teile = [];
  if (m.hinzu) teile.push(`Hier ${m.hinzu === 1 ? 'fehlt' : 'fehlen'} und ${m.hinzu === 1 ? 'käme' : 'kämen'} dazu: ${liste(n.hinzu)}.`);
  if (m.aktualisiert) teile.push(`Erledigungen, die hier fehlen, enthält die Datei bei ${liste(n.aktualisiert)}.`);
  if (!m.hinzu && !m.aktualisiert) teile.push('Sie enthält nichts, was hier fehlt.');
  const verloren = [];
  if (n.nurHier.length) verloren.push(`${n.nurHier.length === 1 ? 'die Pflicht' : 'die Pflichten'} ${liste(n.nurHier)}, die nur hier ${n.nurHier.length === 1 ? 'steht' : 'stehen'}`);
  if (n.hierMehr.length) verloren.push(`Erledigungen oder Ablaufdaten bei ${liste(n.hierMehr)}, die nur hier eingetragen sind`);
  const verlust = verloren.length
    ? ` Ersetzen übernimmt nur den Stand der Datei. Verloren gingen ${verloren.join(', außerdem ')}.`
    : ' Ersetzen übernimmt den Stand der Datei; alle Pflichten und Erledigungen von hier sind darin enthalten.';
  return `
    <div class="einspielen" role="region" aria-labelledby="einspielen-titel" tabindex="-1">
      <h3 id="einspielen-titel">Sicherung einspielen</h3>
      <p><strong>${esc(name)}</strong>: Sicherung${vom} mit ${stand.pflichten.length === 1 ? 'einer Pflicht' : `${stand.pflichten.length} Pflichten`}. ${teile.join(' ')}</p>
      <p>Zusammenführen behält alles, was in diesem Browser steht, und ergänzt, was in der Datei hinzugekommen ist.${verlust}</p>
      <div class="aktionen">
        <button class="knopf" type="button" data-einspielen="zusammen">Zusammenführen</button>
        <button class="knopf knopf--gefahr" type="button" data-einspielen="ersetzen">Durch die Datei ersetzen</button>
        <button class="knopf knopf--still" type="button" data-einspielen="abbrechen">Abbrechen</button>
      </div>
    </div>`;
}

function ansichtDaten() {
  const anzahl = zustand.pflichten.length;
  const gesichert = zustand.gesichertAm
    ? `Die letzte Sicherung aus diesem Browser stammt vom ${D.formatDatum(D.parseISO(zustand.gesichertAm))}.`
    : 'Aus diesem Browser wurde noch keine Sicherung heruntergeladen.';
  return `
    <header class="seitenkopf">
      <h1 tabindex="-1">Daten und Rechtliches</h1>
      <p>Stichtag hat keinen Server. Was Sie eintragen, liegt im Speicher dieses Browsers auf diesem Gerät und nirgends sonst.</p>
    </header>

    <section class="abschnitt">
      <h2>Sichern und mitnehmen</h2>
      <p>${anzahl === 0 ? 'Noch sind keine Pflichten angelegt.' : `${anzahl === 1 ? 'Eine Pflicht ist' : `${anzahl} Pflichten sind`} in diesem Browser gespeichert.`} Wer den Browser wechselt oder die Websitedaten löscht, braucht eine Sicherungsdatei. ${gesichert} Legen Sie die Datei außerhalb des Browsers ab, etwa im QM-Ordner auf dem Praxisserver.</p>
      <div class="aktionen">
        <button class="knopf" type="button" data-export>${ICON.herunter}Sicherung herunterladen</button>
        <span>
          <input class="datei" type="file" id="import" accept="application/json,.json" data-import>
          <label class="knopf knopf--still" for="import">${ICON.hoch}Sicherung einspielen</label>
        </span>
        <button class="knopf knopf--still" type="button" data-ics>${ICON.kalender}Stichtage als Kalenderdatei</button>
        <a class="knopf knopf--still" href="#/druck">${ICON.drucker}Druckblatt</a>
        <a class="knopf knopf--still" href="#/nachweis">${ICON.drucker}Nachweisblatt</a>
      </div>
      ${einspielVorschau()}
    </section>

    <section class="abschnitt">
      <h2>Was Stichtag nicht ist</h2>
      <div class="text">
        <ul>
          <li><strong>Kein Medizinprodukt.</strong> Stichtag verarbeitet keine Patientendaten und trifft keine Aussagen zu Diagnose oder Therapie. Es zählt Kalendertage.</li>
          <li><strong>Keine Rechtsberatung.</strong> Der Katalog ist eine Gedächtnisstütze ohne Anspruch auf Vollständigkeit oder Aktualität. Maßgeblich sind die genannten Vorschriften, Ihre KV, Ärztekammer und Berufsgenossenschaft.</li>
          <li><strong>Kein Ersatz für Ihre QM-Dokumentation.</strong> Die Nachweise selbst gehören weiterhin in Ihr QM-System.</li>
        </ul>
      </div>
    </section>

    <section class="abschnitt">
      <h2>Datenschutz</h2>
      <div class="text">
        <p>Stichtag setzt keine Cookies, lädt keine Schriften oder Skripte von Dritten und misst keine Besuche. Die Seite wird über GitHub Pages ausgeliefert; dabei verarbeitet GitHub technisch bedingt Ihre IP-Adresse, wie jeder Webserver.</p>
        <p>Damit Stichtag auch startet, wenn das Internet der Praxis ausfällt, legt der Browser eine Kopie der Programmdateien ab (ein sogenannter Service Worker). Darin stehen nur die Seite selbst, Schriften und Katalog, keine Eingaben. Solange eine Verbindung besteht, kommt die Seite trotzdem jedes Mal frisch vom Server.</p>
        <p>Bitte tragen Sie in Notizen und eigene Pflichten keine Namen von Mitarbeitenden oder Patienten ein. Dafür ist Stichtag nicht gedacht.</p>
      </div>
    </section>

    <section class="abschnitt">
      <h2>Alles löschen</h2>
      <p>Entfernt alle Pflichten und Daten aus diesem Browser.</p>
      <div class="aktionen">
        <button class="knopf knopf--gefahr" type="button" data-loeschen${anzahl === 0 ? ' disabled' : ''}>Alle Daten löschen</button>
      </div>
    </section>`;
}

function ansichtDruck() {
  const zeilen = druckZeilen(zustand.pflichten);
  const stand = D.formatDatum(D.heute());
  if (zeilen.length === 0) {
    return `
      <header class="seitenkopf">
        <h1 tabindex="-1">Druckblatt</h1>
        <p>Hier entsteht eine Übersicht aller Stichtage zum Ausdrucken, sobald Pflichten angelegt sind.</p>
      </header>
      <p class="leer">Noch keine Pflichten. Legen Sie im <a href="#/katalog">Katalog</a> fest, was für Ihre Praxis gilt.</p>`;
  }
  const reihe = (z) => `
        <tr class="druck__zeile druck__zeile--${z.status}">
          <th scope="row">
            <span class="druck__titel">${esc(z.titel)}</span>
            <span class="druck__quelle">${esc(z.grundlage)}${z.notiz ? ` · ${esc(z.notiz)}` : ''}</span>
          </th>
          <td>${esc(z.takt)}${z.richtwert ? '<span class="druck__richtwert">Richtwert</span>' : ''}${z.vorlauf ? `<span class="druck__quelle">${esc(z.vorlauf)}</span>` : ''}</td>
          <td class="druck__datum">${z.zuletzt || '–'}${z.zuvor ? `<span class="druck__quelle">zuvor ${z.zuvor}</span>` : ''}</td>
          <td class="druck__datum"><strong>${z.faellig || '–'}</strong></td>
          <td><span class="druck__stand">${z.stand}</span>${z.termin ? `<span class="druck__quelle">Termin ${z.termin}</span>` : ''}</td>
          <td class="druck__frei"></td>
          <td class="druck__frei"></td>
        </tr>`;
  const nachBereich = druckOrdnung === 'bereich';
  const koerper = nachBereich
    ? druckGruppen(zeilen).map((g) => `
        <tbody>
          <tr class="druck__gruppe">
            <th scope="colgroup" colspan="7">${esc(g.titel)} <span class="druck__anzahl">${g.zeilen.length}<span class="nur-vorlesen"> ${g.zeilen.length === 1 ? 'Pflicht' : 'Pflichten'}</span></span></th>
          </tr>${g.zeilen.map(reihe).join('')}
        </tbody>`).join('')
    : `
        <tbody>${zeilen.map(reihe).join('')}
        </tbody>`;
  const ordnung = nachBereich ? ' Nach Bereichen geordnet, innerhalb eines Bereichs nach Dringlichkeit.' : '';
  return `
    <header class="seitenkopf druck__kopf">
      <h1 tabindex="-1">Stichtage der Praxis</h1>
      <p>Stand ${stand}: ${esc(druckZusammenfassung(zeilen))}. Die beiden rechten Spalten sind für Ihre Einträge von Hand.</p>
      <div class="aktionen druck__aktionen">
        <button class="knopf" type="button" data-drucken>${ICON.drucker}Drucken</button>
        <a class="knopf knopf--still" href="#/nachweis">Nachweisblatt</a>
        <a class="knopf knopf--still" href="#/">Zur Übersicht</a>
      </div>
      <fieldset class="formular__art druck__ordnung">
        <legend>Ordnen</legend>
        <label><input type="radio" name="druckordnung" value="stichtag" data-druckordnung${nachBereich ? '' : ' checked'}> Nach Stichtag</label>
        <label><input type="radio" name="druckordnung" value="bereich" data-druckordnung${nachBereich ? ' checked' : ''}> Nach Bereich, wie im Katalog</label>
      </fieldset>
    </header>
    <div class="druck__rahmen" role="region" aria-label="Tabelle der Stichtage" tabindex="0">
      <table class="druck">
        <caption class="nur-druck">Stichtage der Praxis, Stand ${stand}. ${esc(druckZusammenfassung(zeilen))}.${ordnung}</caption>
        <thead>
          <tr>
            <th scope="col">Pflicht und Quelle</th>
            <th scope="col">Takt</th>
            <th scope="col">Zuletzt</th>
            <th scope="col">Nächster Stichtag</th>
            <th scope="col">Stand</th>
            <th scope="col">Erledigt am</th>
            <th scope="col">Zeichen</th>
          </tr>
        </thead>${koerper}
      </table>
    </div>
    <p class="druck__fuss">Erstellt mit Stichtag. Eine Gedächtnisstütze ohne Anspruch auf Vollständigkeit, keine Rechtsberatung; maßgeblich sind die genannten Vorschriften. Die Nachweise selbst gehören in Ihr QM-System.</p>`;
}

// Nachweisblatt: je Pflicht alle eingetragenen Erledigungen, etwa für eine Begehung.
function ansichtNachweis() {
  const zeilen = nachweisZeilen(zustand.pflichten);
  const stand = D.formatDatum(D.heute());
  if (zeilen.length === 0) {
    return `
      <header class="seitenkopf">
        <h1 tabindex="-1">Nachweisblatt</h1>
        <p>Hier entsteht eine Liste aller eingetragenen Erledigungen zum Ausdrucken, sobald Pflichten angelegt sind.</p>
      </header>
      <p class="leer">Noch keine Pflichten. Legen Sie im <a href="#/katalog">Katalog</a> fest, was für Ihre Praxis gilt.</p>`;
  }
  const zusammenfassung = nachweisZusammenfassung(zeilen);
  const reihe = (z) => `
        <tr>
          <th scope="row">
            <span class="druck__titel">${esc(z.titel)}</span>
            <span class="druck__quelle">${esc(z.grundlage)}</span>
          </th>
          <td>${esc(z.takt)}</td>
          <td>${z.daten.length
            ? `<ul class="nachweis__daten">${z.daten.map((d) => `<li>${d}</li>`).join('')}</ul>`
            : `<span class="nachweis__leer">${esc(z.hinweis)}</span>`}</td>
          <td class="nachweis__zahl">${z.fest ? '–' : z.daten.length}</td>
        </tr>`;
  const nachBereich = nachweisOrdnung === 'bereich';
  const koerper = nachBereich
    ? druckGruppen(zeilen).map((g) => `
        <tbody>
          <tr class="druck__gruppe">
            <th scope="colgroup" colspan="4">${esc(g.titel)} <span class="druck__anzahl">${g.zeilen.length}<span class="nur-vorlesen"> ${g.zeilen.length === 1 ? 'Pflicht' : 'Pflichten'}</span></span></th>
          </tr>${g.zeilen.map(reihe).join('')}
        </tbody>`).join('')
    : `
        <tbody>${zeilen.map(reihe).join('')}
        </tbody>`;
  const ordnung = nachBereich ? ' Nach Bereichen geordnet, innerhalb eines Bereichs alphabetisch.' : '';
  return `
    <header class="seitenkopf druck__kopf">
      <h1 tabindex="-1">Eingetragene Erledigungen</h1>
      <p>Stand ${stand}: ${esc(zusammenfassung)}. Je Pflicht alle Tage, die in Stichtag als erledigt eingetragen sind, die neuesten zuerst. Gedacht für Begehungen und den QM-Ordner.</p>
      <div class="aktionen druck__aktionen">
        <button class="knopf" type="button" data-drucken>${ICON.drucker}Drucken</button>
        <a class="knopf knopf--still" href="#/druck">Druckblatt der Stichtage</a>
        <a class="knopf knopf--still" href="#/">Zur Übersicht</a>
      </div>
      <fieldset class="formular__art druck__ordnung">
        <legend>Ordnen</legend>
        <label><input type="radio" name="nachweisordnung" value="titel" data-nachweisordnung${nachBereich ? '' : ' checked'}> Alphabetisch</label>
        <label><input type="radio" name="nachweisordnung" value="bereich" data-nachweisordnung${nachBereich ? ' checked' : ''}> Nach Bereich, wie im Katalog</label>
      </fieldset>
    </header>
    <div class="druck__rahmen" role="region" aria-label="Tabelle der Erledigungen" tabindex="0">
      <table class="druck nachweis">
        <caption class="nur-druck">Eingetragene Erledigungen der Praxis, Stand ${stand}. ${esc(zusammenfassung)}.${ordnung}</caption>
        <thead>
          <tr>
            <th scope="col">Pflicht und Quelle</th>
            <th scope="col">Takt</th>
            <th scope="col">Erledigt am, neueste zuerst</th>
            <th scope="col" class="nachweis__zahl">Anzahl</th>
          </tr>
        </thead>${koerper}
      </table>
    </div>
    <p class="druck__fuss">Erstellt mit Stichtag. Die Liste zeigt nur, was in diesem Browser eingetragen wurde, je Pflicht die letzte und bis zu ${VERLAUF_MAX} frühere Erledigungen. Sie ersetzt keine Prüfprotokolle, Teilnahmelisten oder Bescheinigungen; die Nachweise selbst gehören in Ihr QM-System.</p>`;
}

// Vom Betreiber vorgegeben. Inhalt nicht ändern (CLAUDE.md, Leitplanke 4).
function ansichtImpressum() {
  return `
    <header class="seitenkopf">
      <h1 tabindex="-1">Impressum</h1>
      <p>Stichtag ist ein kostenloses, nicht kommerzielles Experiment aus der Hausarztpraxis Dr. Rasche in Würzburg.</p>
    </header>

    <section class="abschnitt">
      <h2>Angaben gemäß § 5 DDG</h2>
      <address class="text">
        Dr. med. Florian Rasche<br>
        Facharzt für Allgemeinmedizin<br>
        Huttenstraße 6<br>
        97072 Würzburg<br>
        Deutschland
      </address>
    </section>

    <section class="abschnitt">
      <h2>Kontakt</h2>
      <dl class="angaben">
        <dt>Telefon</dt><dd><a href="tel:+4993172525">0931 / 72525</a></dd>
        <dt>Fax</dt><dd>0931 / 76264</dd>
        <dt>E-Mail</dt><dd><a href="mailto:praxis@dr-rasche.de">praxis@dr-rasche.de</a></dd>
        <dt>Praxis</dt><dd><a href="https://www.dr-rasche.de" rel="noopener">www.dr-rasche.de</a></dd>
      </dl>
    </section>

    <section class="abschnitt">
      <h2>Berufsrechtliche Angaben</h2>
      <div class="text">
        <p>Berufsbezeichnung: Arzt, verliehen in der Bundesrepublik Deutschland. Zuständige Kammer: Bayerische Landesärztekammer, Mühlbaurstraße 16, 81677 München (<a href="https://www.blaek.de" rel="noopener">www.blaek.de</a>). Zuständige Aufsichtsbehörde: Regierung von Unterfranken, Peterplatz 9, 97070 Würzburg.</p>
        <p>Es gelten die Berufsordnung für die Ärzte Bayerns, das Heilberufe-Kammergesetz und die Bundesärzteordnung, einsehbar auf der Website der Bayerischen Landesärztekammer.</p>
      </div>
    </section>

    <section class="abschnitt">
      <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
      <div class="text"><p>Dr. med. Florian Rasche, Huttenstraße 6, 97072 Würzburg</p></div>
    </section>

    <section class="abschnitt">
      <h2>Haftung</h2>
      <div class="text">
        <p>Stichtag wird ohne Gewähr bereitgestellt. Das Programm wird von KI-Agenten ohne menschliche Freigabe weiterentwickelt; Inhalte und Funktionen können sich täglich ändern und Fehler enthalten. Der Katalog ist eine Gedächtnisstütze und keine Rechtsberatung. Für Inhalte verlinkter Seiten ist der jeweilige Anbieter verantwortlich.</p>
        <p>Angaben zum Datenschutz stehen unter <a href="#/daten">Daten und Rechtliches</a>. Der Quellcode liegt auf <a href="https://github.com/lollylan/ClaudeIndependent" rel="noopener">GitHub</a>.</p>
      </div>
    </section>`;
}

// ---------- Zeichnen ----------

function fokusSchluessel(el) {
  if (!el || !inhalt.contains(el)) return null;
  if (el.dataset.stichtagart !== undefined) return `[data-stichtagart="${CSS.escape(el.dataset.stichtagart)}"]:checked`;
  if (el.dataset.druckordnung !== undefined) return '[data-druckordnung]:checked';
  if (el.dataset.nachweisordnung !== undefined) return '[data-nachweisordnung]:checked';
  if (el.dataset.verlauf !== undefined) return `[data-verlauf="${CSS.escape(el.dataset.verlauf)}"][data-datum="${CSS.escape(el.dataset.datum)}"]`;
  for (const name of ['erledigt', 'neuekarte', 'unbekannt', 'bekannt', 'details', 'nachtragen', 'nachtrag', 'exemplar', 'neuesexemplar', 'umschalten', 'entfernen', 'export', 'sammel', 'sammeldatum', 'suche']) {
    if (el.dataset[name] !== undefined) return `[data-${name}="${CSS.escape(el.dataset[name])}"]`;
  }
  if (el.dataset.feld) return `[data-feld="${el.dataset.feld}"][data-id="${CSS.escape(el.dataset.id)}"]`;
  return null;
}

function kopfZeichnen() {
  const q = quartalZeile();
  document.getElementById('quartal').innerHTML = `<strong>${q.kurz}</strong> · ${q.rest}`;
}

function zeichnen({ neueSeite = false, frisch = null } = {}) {
  const r = route();
  const fokus = neueSeite ? null : fokusSchluessel(document.activeElement);
  const tag = D.toISO(D.heute());
  if (tag !== angezeigterTag) {
    // Unter „Mehrere eintragen“ ist heute voreingestellt; das wandert mit, ein anderer Tag bleibt.
    if (sammlung.datum === angezeigterTag) sammlung.datum = tag;
    angezeigterTag = tag;
  }
  kopfZeichnen();
  const ansichten = { '': ansichtUebersicht, katalog: ansichtKatalog, werdegang: ansichtWerdegang, daten: ansichtDaten, impressum: ansichtImpressum, druck: ansichtDruck, nachweis: ansichtNachweis, sammeln: ansichtSammeln };
  inhalt.innerHTML = ansichten[r]();

  for (const a of document.querySelectorAll('.hauptnav a')) {
    if (a.dataset.route === r) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.title = { '': 'Stichtag – Pflichtenkalender für die Arztpraxis', katalog: 'Katalog – Stichtag', werdegang: 'Werdegang – Stichtag', daten: 'Daten und Rechtliches – Stichtag', impressum: 'Impressum – Stichtag', druck: 'Druckblatt – Stichtag', nachweis: 'Nachweisblatt – Stichtag', sammeln: 'Mehrere auf einmal eintragen – Stichtag' }[r];

  if (neueSeite) {
    window.scrollTo(0, 0);
    inhalt.querySelector('h1')?.focus({ preventScroll: true });
  } else if (fokus) {
    const ziel = inhalt.querySelector(fokus);
    ziel?.focus({ preventScroll: true });
    // Ein Feld unter „Details“ kann seine Zeile in eine andere Gruppe schieben, etwa nach einer
    // Änderung von Intervall oder Vorlauf. Dann der Zeile folgen, statt den Fokus unsichtbar zu lassen.
    if (ziel?.dataset.feld) {
      const r = ziel.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) ziel.closest('.pflicht')?.scrollIntoView({ block: 'center' });
    }
  }
  if (frisch) document.getElementById(`p-${frisch}`)?.classList.add('ist-frisch');
  if (r === 'werdegang' && werdegangDaten === null) ladeWerdegang();
}

async function ladeWerdegang() {
  try {
    const antwort = await fetch('assets/data/werdegang.json', { cache: 'no-cache' });
    if (!antwort.ok) throw new Error(String(antwort.status));
    const daten = await antwort.json();
    werdegangDaten = Array.isArray(daten) ? [...daten].sort((a, b) => String(b.datum).localeCompare(String(a.datum))) : false;
  } catch {
    werdegangDaten = false;
  }
  if (route() === 'werdegang') zeichnen();
}

function herunterladen(dateiname, inhaltText, typ) {
  const url = URL.createObjectURL(new Blob([inhaltText], { type: typ }));
  const a = document.createElement('a');
  a.href = url;
  a.download = dateiname;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function startpaketLaden() {
  // Nach Katalogbezug, nicht nach id: Wer nur noch ein weiteres Exemplar hat, bekommt kein Duplikat.
  const vorhanden = new Set(zustand.pflichten.map((p) => p.katalogId).filter(Boolean));
  const neu = KATALOG.filter((k) => k.starter && !vorhanden.has(k.id));
  if (neu.length === 0) return melden('Das Startpaket ist bereits vollständig in Ihrer Liste.', false);
  aendern((z) => {
    z.pflichten.push(...neu.map(ausKatalog));
    z.startpaketStand = D.toISO(D.heute());
  }, `${neu.length === 1 ? 'Eine Pflicht' : `${neu.length} Pflichten`} hinzugefügt.`);
  // „Rückgängig“ bringt den Fokus zurück auf den Knopf, sofern es ihn dann wieder gibt.
  meldungFokus = '[data-startpaket]';
  if (route() !== '') {
    nachSeitenwechsel = ersteLueckeFokussieren;
    location.hash = '#/';
  } else {
    ersteLueckeFokussieren();
  }
}

// Nach dem Startpaket ist die erste Arbeit, die Daten einzutragen: Fokus ins erste Datumsfeld einer
// Zeile ohne Datum. Gescrollt wird nur, wenn das Feld nicht ohnehin im Bild ist; dann so, dass die
// Überschrift „Noch ohne Datum“ mit ihrem Hinweis oben steht.
function ersteLueckeFokussieren() {
  sucheLeerenFuer('[data-ort="zeile"]');
  const feld = inhalt.querySelector('[data-ort="zeile"]');
  if (!feld) return;
  const r = feld.getBoundingClientRect();
  if (r.top < 0 || r.bottom > window.innerHeight) feld.closest('.gruppe')?.scrollIntoView({ block: 'start' });
  feld.focus({ preventScroll: true });
}

// ---------- Ereignisse ----------

inhalt.addEventListener('click', (e) => {
  const ziel = e.target.closest('button, a');
  if (!ziel) return;
  const d = ziel.dataset;

  if (d.startpaket !== undefined) return startpaketLaden();
  if (d.luecke !== undefined) return ersteLueckeFokussieren();

  // Hinweis „Neu im Startpaket“: übernehmen und gleich das Datum eintragen, oder ausblenden.
  if (d.startpaketNeu !== undefined) {
    const neu = neueStartpflichten(zustand);
    if (!neu.length) return;
    suche = '';
    aendern((z) => {
      z.pflichten.push(...neu.map(ausKatalog));
      z.startpaketStand = D.toISO(D.heute());
    }, neu.length === 1 ? `„${neu[0].titel}“ steht jetzt unter „Noch ohne Datum“.` : `${neu.length} Pflichten stehen jetzt unter „Noch ohne Datum“.`);
    meldungFokus = '[data-startpaket-neu]';
    const feld = inhalt.querySelector(`[data-feld="zuletzt"][data-ort="zeile"][data-id="${CSS.escape(neu[0].id)}"]`);
    feld?.closest('.pflicht')?.scrollIntoView({ block: 'center' });
    feld?.focus({ preventScroll: true });
    return;
  }

  if (d.startpaketAus !== undefined) {
    const neu = neueStartpflichten(zustand);
    if (!neu.length) return;
    aendern((z) => { z.startpaketStand = D.toISO(D.heute()); },
      `Hinweis ausgeblendet. ${neu.length === 1 ? 'Die Pflicht lässt' : 'Die Pflichten lassen'} sich jederzeit im Katalog einschalten.`);
    meldungFokus = '[data-startpaket-aus]';
    inhalt.querySelector('h1')?.focus({ preventScroll: true });
    return;
  }

  if (d.sucheLeeren !== undefined) {
    sucheAnwenden('');
    const feld = inhalt.querySelector('[data-suche]');
    if (feld) { feld.value = ''; feld.focus(); }
    return;
  }

  if (d.drucken !== undefined) return window.print();

  if (d.erledigt !== undefined) {
    const id = d.erledigt;
    const p = zustand.pflichten.find((x) => x.id === id);
    if (!p) return;
    const neu = erledigungEintragen(p, D.toISO(D.heute()));
    if (neu.art === 'vorhanden') return melden('Heute ist bereits als Erledigung eingetragen.', false);
    const zuvor = neu.archiviert ? ` Die Erledigung vom ${D.formatDatum(D.parseISO(neu.archiviert))} steht unter „Details“ im Verlauf.` : '';
    return aendern((z) => {
      Object.assign(z.pflichten.find((x) => x.id === id), { zuletzt: neu.zuletzt, verlauf: neu.verlauf, termin: neu.termin, unbekannt: false });
    }, `Erledigt. ${D.stichtagSatz({ ...p, zuletzt: neu.zuletzt })}${zuvor}`, { frisch: id });
  }

  // „Datum unbekannt“: Die Zeile wandert unter „Überfällig“, der Fokus wie nach einer Eingabe zur
  // nächsten Zeile ohne Datum.
  if (d.unbekannt !== undefined) {
    const id = d.unbekannt;
    const p = zustand.pflichten.find((x) => x.id === id);
    if (!p) return;
    return inZeileEingetragen(id, (z) => { z.pflichten.find((x) => x.id === id).unbekannt = true; },
      `„${p.titel}“ steht jetzt unter „Überfällig“, bis sie erledigt oder ein Datum eingetragen ist.`);
  }

  if (d.bekannt !== undefined) {
    const id = d.bekannt;
    aendern((z) => { z.pflichten.find((x) => x.id === id).unbekannt = false; }, 'Zurück unter „Noch ohne Datum“.');
    // Der Knopf ist verschwunden: Fokus ins Datumsfeld der Zeile, die jetzt wieder eines hat.
    const feld = inhalt.querySelector(`[data-feld="zuletzt"][data-ort="zeile"][data-id="${CSS.escape(id)}"]`);
    feld?.closest('.pflicht')?.scrollIntoView({ block: 'center' });
    feld?.focus({ preventScroll: true });
    return;
  }

  if (d.nachtragen !== undefined) return nachtragen(d.nachtragen);

  if (d.neuekarte !== undefined) {
    const id = d.neuekarte;
    aufgeklappt.add(id);
    zeichnen();
    // Ins Feld „Gültig bis“: unter „Details“ oder, solange noch kein Datum steht, in der Zeile.
    const feld = inhalt.querySelector(`[data-feld="gueltigBis"][data-id="${CSS.escape(id)}"]`);
    const r = feld?.getBoundingClientRect();
    if (r && (r.top < 0 || r.bottom > window.innerHeight)) feld.scrollIntoView({ block: 'center' });
    feld?.focus({ preventScroll: true });
    const p = zustand.pflichten.find((x) => x.id === id);
    return melden(D.ablaufWorte(p).meldung, false);
  }

  if (d.einspielen !== undefined) return einspielenWahl(d.einspielen);

  if (d.verlauf !== undefined) {
    const { verlauf: id, datum } = d;
    const p = zustand.pflichten.find((x) => x.id === id);
    if (!p) return;
    aendern((z) => {
      const q = z.pflichten.find((x) => x.id === id);
      q.verlauf = q.verlauf.filter((v) => v !== datum);
    }, `Erledigung vom ${D.formatDatum(D.parseISO(datum))} aus dem Verlauf gestrichen.`);
    // Der Knopf ist mit seinem Eintrag verschwunden: Fokus zum nächsten Eintrag oder zur Zeile.
    const zeile = document.getElementById(`p-${id}`);
    (zeile?.querySelector('[data-verlauf]') ?? zeile?.querySelector('[data-details]'))?.focus({ preventScroll: true });
    return;
  }

  if (d.details !== undefined) {
    if (aufgeklappt.has(d.details)) aufgeklappt.delete(d.details);
    else aufgeklappt.add(d.details);
    return zeichnen();
  }

  if (d.exemplar !== undefined) {
    const neu = weiteresExemplar(zustand.pflichten, d.exemplar);
    if (!neu) return;
    aufgeklappt.add(neu.id);
    aendern((z) => { z.pflichten.push(neu); },
      `„${neu.titel}“ angelegt. Passen Sie die Bezeichnung an und tragen Sie das letzte Datum ein.`, { frisch: neu.id });
    // Die neue Zeile steht unter „Noch ohne Datum“, mit offenen Details: gleich die Bezeichnung anpassen.
    document.getElementById(`p-${neu.id}`)?.scrollIntoView({ block: 'center' });
    const feld = inhalt.querySelector(`[data-feld="titel"][data-id="${CSS.escape(neu.id)}"]`);
    feld?.focus({ preventScroll: true });
    feld?.select();
    return;
  }

  // Im Katalog: neues Exemplar anlegen und hier bleiben, damit sich gleich das nächste anlegen lässt.
  // In der Übersicht stehen seine Details offen, die Bezeichnung lässt sich dort anpassen.
  if (d.neuesexemplar !== undefined) {
    const k = katalogEintrag(d.neuesexemplar);
    const neu = k && exemplarAusKatalog(zustand.pflichten, k);
    if (!neu) return;
    aufgeklappt.add(neu.id);
    return aendern((z) => { z.pflichten.push(neu); },
      `„${neu.titel}“ angelegt. Bezeichnung und Datum tragen Sie in der Übersicht ein.`);
  }

  if (d.entfernen !== undefined) {
    const id = d.entfernen;
    aufgeklappt.delete(id);
    return aendern((z) => { z.pflichten = z.pflichten.filter((x) => x.id !== id); }, 'Pflicht entfernt.');
  }

  if (d.springe !== undefined) {
    sucheLeerenFuer(`#p-${CSS.escape(d.springe)}`);
    const zeile = document.getElementById(`p-${d.springe}`);
    if (!zeile) return;
    inhalt.querySelector('.ist-ziel')?.classList.remove('ist-ziel');
    zeile.classList.add('ist-ziel');
    zeile.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    return zeile.querySelector('[data-details]')?.focus({ preventScroll: true });
  }

  if (d.export !== undefined) {
    // Ob die Datei wirklich gespeichert wurde, verrät der Browser nicht; der Klick zählt als Sicherung.
    zustand.gesichertAm = D.toISO(D.heute());
    const gespeichert = speichern(zustand);
    herunterladen(`stichtag-sicherung-${zustand.gesichertAm}.json`, JSON.stringify(zustand, null, 2), 'application/json');
    zeichnen();
    // Der Hinweis in der Übersicht verschwindet samt Knopf; der Fokus bleibt dann im Inhalt.
    if (!inhalt.contains(document.activeElement)) inhalt.focus({ preventScroll: true });
    return gespeichert ? melden('Sicherung erstellt. Bewahren Sie die Datei außerhalb des Browsers auf.', false) : undefined;
  }

  if (d.ics !== undefined) {
    if (!zustand.pflichten.some((p) => D.faelligAm(p))) return melden('Noch kein Stichtag berechnet. Tragen Sie zuerst ein, wann eine Pflicht zuletzt erledigt wurde.', false);
    return herunterladen('stichtag.ics', alsICS(zustand.pflichten), 'text/calendar');
  }

  if (d.loeschen !== undefined) {
    if (d.sicher === undefined) {
      ziel.dataset.sicher = '';
      ziel.textContent = 'Wirklich alles löschen?';
      return;
    }
    aufgeklappt.clear();
    return aendern((z) => { Object.assign(z, leererZustand()); }, 'Alle Daten gelöscht.');
  }
});

// Der eingespielte Stand liegt bereits als Datei vor und gilt deshalb als gesichert.
function ersetzen(neu) {
  einspielen = null;
  aufgeklappt.clear();
  aendern((z) => { Object.assign(z, neu, { gesichertAm: D.toISO(D.heute()) }); },
    `Sicherung eingespielt: ${neu.pflichten.length === 1 ? 'eine Pflicht' : `${neu.pflichten.length} Pflichten`}.`);
}

function einspielenWahl(wahl) {
  if (!einspielen) return;
  const { stand } = einspielen;
  if (wahl === 'ersetzen') ersetzen(stand);
  else if (wahl === 'zusammen') {
    einspielen = null;
    const m = zusammenfuehren(zustand.pflichten, stand.pflichten);
    const teile = [];
    if (m.hinzu) teile.push(`${m.hinzu === 1 ? 'eine Pflicht' : `${m.hinzu} Pflichten`} hinzugekommen`);
    if (m.aktualisiert) teile.push(`${m.aktualisiert === 1 ? 'eine' : m.aktualisiert} ergänzt`);
    // Der neue Stand ist keine der beiden Dateien; die Erinnerung an eine Sicherung bleibt also bestehen.
    aendern((z) => { z.pflichten = m.pflichten; },
      teile.length ? `Zusammengeführt: ${teile.join(', ')}.` : 'Zusammengeführt. Die Datei enthielt nichts Neues.');
  } else {
    einspielen = null;
    zeichnen();
  }
  // Der Bereich ist verschwunden: Fokus zurück auf „Sicherung einspielen“.
  if (!inhalt.contains(document.activeElement)) document.getElementById('import')?.focus({ preventScroll: true });
}

// „Erledigung eintragen“ unter „Details“: per Knopf oder Eingabetaste im Datumsfeld.
function nachtragen(id) {
  const p = zustand.pflichten.find((x) => x.id === id);
  const feld = inhalt.querySelector(`[data-nachtrag="${CSS.escape(id)}"]`);
  if (!p || !feld) return;
  const pruefung = D.pruefeErledigtAm(feld.value);
  const hinweis = {
    leer: 'Bitte wählen Sie zuerst das Datum der Erledigung.',
    unfertig: 'Bitte geben Sie das Jahr vierstellig ein, etwa 2025.',
    zukunft: 'Eine Erledigung kann nicht in der Zukunft liegen.',
    ungueltig: 'Bitte geben Sie ein gültiges Datum ein.',
  }[pruefung.art];
  if (hinweis) {
    melden(hinweis, false);
    return feld.focus();
  }
  const datum = D.formatDatum(D.parseISO(pruefung.wert));
  const neu = erledigungEintragen(p, pruefung.wert);
  if (neu.art === 'vorhanden') return melden(`Die Erledigung vom ${datum} ist bereits eingetragen.`, false);
  if (neu.art === 'zuAlt') return melden(`Der Verlauf hält die letzten 30 Erledigungen; der ${datum} liegt davor.`, false);
  const text = neu.art === 'nachgetragen'
    ? `Erledigung vom ${datum} unter „Frühere Erledigungen“ nachgetragen. Der Stichtag bleibt.`
    : `Erledigung vom ${datum} eingetragen. ${D.stichtagSatz({ ...p, zuletzt: neu.zuletzt })}${neu.archiviert ? ` Die vom ${D.formatDatum(D.parseISO(neu.archiviert))} steht unter „Frühere Erledigungen“.` : ''}`;
  aendern((z) => {
    Object.assign(z.pflichten.find((x) => x.id === id), { zuletzt: neu.zuletzt, verlauf: neu.verlauf, termin: neu.termin, unbekannt: false });
  }, text, { frisch: neu.art === 'neu' || neu.art === 'erst' ? id : null });
  // Eine neue Erledigung kann die Zeile in eine andere Gruppe schieben: der Zeile folgen.
  const zeile = document.getElementById(`p-${id}`);
  const knopf = zeile?.querySelector('[data-nachtragen]');
  const r = knopf?.getBoundingClientRect();
  if (r && (r.top < 0 || r.bottom > window.innerHeight)) zeile.scrollIntoView({ block: 'center' });
  knopf?.focus({ preventScroll: true });
}

// Jahresband: Die Punkte sind zusammen ein einziger Tab-Halt; die Pfeiltasten wechseln zwischen
// ihnen, Pos1 und Ende springen an den Rand. Enter oder Leertaste führen wie ein Klick zur Pflicht.
inhalt.addEventListener('keydown', (e) => {
  if (!e.target.classList?.contains('band__marke') || e.altKey || e.ctrlKey || e.metaKey) return;
  const punkte = [...e.target.parentElement.querySelectorAll('.band__marke')];
  const ziel = reihenSchritt(e.key, punkte.indexOf(e.target), punkte.length);
  if (ziel === null) return;
  e.preventDefault();
  for (const [i, punkt] of punkte.entries()) punkt.tabIndex = i === ziel ? 0 : -1;
  punkte[ziel].focus();
});

inhalt.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.target.dataset?.nachtrag === undefined) return;
  e.preventDefault();
  nachtragen(e.target.dataset.nachtrag);
});

// Textfelder melden „change“ beim Verlassen, bevor der Fokus im nächsten Feld angekommen ist.
// Würde sofort neu gezeichnet, ginge der Fokus verloren und landete auf der Seite. Deshalb erst
// zeichnen, wenn der Browser den Fokus weitergegeben hat; zeichnen() stellt ihn dann wieder her.
function nachFokuswechsel(fn) {
  setTimeout(fn, 0);
}

// Eingabe direkt in der Zeile: Die Zeile wandert in ihre neue Gruppe, der Fokus geht zur
// nächsten Zeile ohne Datum, und die bleibt dabei an ihrer Stelle auf dem Bildschirm.
function inZeileEingetragen(id, fn, text) {
  const zeilenFelder = () => [...inhalt.querySelectorAll('[data-ort="zeile"]')];
  const weiterId = D.nachfolger(zeilenFelder().map((f) => f.dataset.id), id);
  const vorTop = weiterId ? zeilenFelder().find((f) => f.dataset.id === weiterId).getBoundingClientRect().top : 0;
  aendern(fn, text, { frisch: id });
  const weiter = weiterId && zeilenFelder().find((f) => f.dataset.id === weiterId);
  if (weiter) {
    window.scrollBy(0, weiter.getBoundingClientRect().top - vorTop);
    weiter.focus({ preventScroll: true });
  } else {
    // Alle Daten eingetragen: Fokus zur eben bearbeiteten Zeile.
    const zeile = document.getElementById(`p-${id}`);
    zeile?.scrollIntoView({ block: 'center' });
    zeile?.querySelector('[data-details]')?.focus({ preventScroll: true });
  }
}

inhalt.addEventListener('change', (e) => {
  const el = e.target;

  if (el.dataset.umschalten !== undefined) {
    const k = katalogEintrag(el.dataset.umschalten);
    if (!k) return;
    if (el.checked) return aendern((z) => { z.pflichten.push(ausKatalog(k)); }, '');
    const betroffen = zustand.pflichten.filter((p) => p.katalogId === k.id);
    const hatDaten = betroffen.some((p) => p.zuletzt || p.gueltigBis || p.notiz || p.unbekannt);
    const text = betroffen.length > 1 ? `${zahlwort(betroffen.length)} Exemplare entfernt.` : hatDaten ? 'Pflicht samt Datum entfernt.' : '';
    return aendern((z) => { z.pflichten = z.pflichten.filter((p) => p.katalogId !== k.id); }, text);
  }

  if (el.dataset.druckordnung !== undefined) {
    druckOrdnung = el.value === 'bereich' ? 'bereich' : 'stichtag';
    return zeichnen();
  }

  if (el.dataset.nachweisordnung !== undefined) {
    nachweisOrdnung = el.value === 'bereich' ? 'bereich' : 'titel';
    return zeichnen();
  }

  if (el.dataset.stichtagart !== undefined) {
    const p = zustand.pflichten.find((x) => x.id === el.dataset.stichtagart);
    if (!p) return;
    const neu = stichtagArtWechseln(p, el.value === 'fest');
    if (neu === p) return;
    return aendern((z) => { z.pflichten = z.pflichten.map((x) => (x.id === p.id ? neu : x)); }, artWechselText(neu));
  }

  if (el.dataset.feld) {
    const { feld, id } = el.dataset;
    const p = zustand.pflichten.find((x) => x.id === id);
    if (!p) return;
    if (feld === 'gueltigBis') {
      const pruefung = D.pruefeGueltigBis(el.value);
      // Wie beim Erledigungsdatum: Zwischenstände beim Tippen nicht speichern, Leeren erst beim Verlassen.
      if (pruefung.art === 'unfertig' || (pruefung.art === 'leer' && p.gueltigBis)) return;
      if (pruefung.art === 'ungueltig') {
        melden('Bitte geben Sie ein gültiges Datum ein.', false);
        el.value = p.gueltigBis ?? '';
        return;
      }
      const wert = pruefung.art === 'ok' ? pruefung.wert : null;
      if (wert === p.gueltigBis) return;
      const satz = D.stichtagSatz({ ...p, gueltigBis: wert });
      const termin = terminNachNeuemDatum(p, wert);
      const setzen = (z) => { Object.assign(z.pflichten.find((x) => x.id === id), { gueltigBis: wert, termin }); };
      if (el.dataset.ort === 'zeile') return inZeileEingetragen(id, setzen, `„${p.titel}“ eingetragen. ${satz}`);
      return aendern(setzen, `Ablaufdatum gespeichert. ${satz}`, { frisch: id });
    }
    if (feld === 'zuletzt') {
      const pruefung = D.pruefeErledigtAm(el.value);
      // Das Jahr wird noch getippt: nichts speichern, nichts neu zeichnen, sonst ginge die Eingabe verloren.
      // Leer ist das Feld auch, wenn jemand ein Datum korrigiert und gerade einen Teil gelöscht hat.
      // Entfernt wird das Datum deshalb erst beim Verlassen des Felds (siehe focusout).
      if (pruefung.art === 'unfertig' || (pruefung.art === 'leer' && p.zuletzt)) return;
      if (pruefung.art === 'zukunft' || pruefung.art === 'ungueltig') {
        melden(pruefung.art === 'zukunft' ? 'Das Datum der letzten Erledigung darf nicht in der Zukunft liegen.' : 'Bitte geben Sie ein gültiges Datum ein.', false);
        el.value = p.zuletzt ?? '';
        return;
      }
      const wert = pruefung.art === 'ok' ? pruefung.wert : null;
      if (wert === p.zuletzt) return;
      if (el.dataset.ort !== 'zeile') {
        // Unter „Details“ korrigiert das Feld nur. Eine weitere Erledigung kommt über „Erledigung eintragen“.
        const neu = datumKorrigieren(p, wert);
        const text = wert && p.zuletzt && wert > p.zuletzt
          ? `Datum korrigiert. ${D.stichtagSatz({ ...p, zuletzt: wert })} Eine weitere Erledigung tragen Sie darunter bei „Erledigung eintragen“ ein.`
          : '';
        return aendern((z) => {
          Object.assign(z.pflichten.find((x) => x.id === id), { zuletzt: neu.zuletzt, verlauf: neu.verlauf });
        }, text, { frisch: id });
      }
      // Das erste Datum in der Zeile ist eine Erledigung: Ein dafür vereinbarter Termin entfällt.
      return inZeileEingetragen(id, (z) => { Object.assign(z.pflichten.find((x) => x.id === id), { zuletzt: wert, termin: null }); },
        `„${p.titel}“ eingetragen. ${D.stichtagSatz({ ...p, zuletzt: wert })}`);
    }
    if (feld === 'termin') {
      const pruefung = D.pruefeGueltigBis(el.value);
      // Wie bei den anderen Datumsfeldern: Zwischenstände nicht speichern, Leeren erst beim Verlassen.
      if (pruefung.art === 'unfertig' || (pruefung.art === 'leer' && p.termin)) return;
      if (pruefung.art === 'ungueltig') {
        melden('Bitte geben Sie ein gültiges Datum ein.', false);
        el.value = p.termin ?? '';
        return;
      }
      const wert = pruefung.art === 'ok' ? pruefung.wert : null;
      if (wert === (p.termin ?? null)) return;
      const satz = D.terminSatz(wert);
      const text = satz && !satz.vorbei
        ? `${satz.text}. Der Stichtag bleibt, bis die Erledigung eingetragen ist; dann entfällt der Termin.`
        : 'Termin gespeichert.';
      return aendern((z) => { z.pflichten.find((x) => x.id === id).termin = wert; }, text);
    }
    if (feld === 'intervallMonate') {
      const n = Math.round(Number(el.value));
      if (!(n >= 1 && n <= 240)) {
        melden('Das Intervall muss zwischen 1 und 240 Monaten liegen.', false);
        el.value = p.intervallMonate;
        return;
      }
      return nachFokuswechsel(() => aendern((z) => { z.pflichten.find((x) => x.id === id).intervallMonate = n; }, ''));
    }
    if (feld === 'vorlaufWochen') {
      const roh = el.value.trim();
      const n = roh === '' ? 0 : Math.round(Number(roh));
      if (!(n >= 0 && n <= D.VORLAUF_MAX_WOCHEN)) {
        melden(`Der Vorlauf muss zwischen 0 und ${D.VORLAUF_MAX_WOCHEN} Wochen liegen.`, false);
        el.value = p.vorlaufWochen || '';
        return;
      }
      if (n === (p.vorlaufWochen || 0)) return;
      const text = n > 0 && !D.hatVorlauf({ ...p, vorlaufWochen: n })
        ? `Gespeichert. Das ändert nichts: Stichtag meldet diese Pflicht ohnehin ${D.grundWarnTage(p)} Tage vorher.`
        : '';
      return nachFokuswechsel(() => aendern((z) => { z.pflichten.find((x) => x.id === id).vorlaufWochen = n; }, text));
    }
    if (feld === 'titel') {
      const titel = el.value.trim().slice(0, 120);
      if (!titel) {
        melden('Die Bezeichnung darf nicht leer sein.', false);
        el.value = p.titel;
        return;
      }
      if (titel === p.titel) return;
      return nachFokuswechsel(() => aendern((z) => { z.pflichten.find((x) => x.id === id).titel = titel; }, ''));
    }
    if (feld === 'notiz') {
      const notiz = el.value.trim().slice(0, 500);
      return nachFokuswechsel(() => aendern((z) => { z.pflichten.find((x) => x.id === id).notiz = notiz; }, ''));
    }
  }

  if (el.dataset.import !== undefined && el.files[0]) {
    const leser = new FileReader();
    const datei = el.files[0];
    const { name } = datei;
    el.value = ''; // dieselbe Datei lässt sich danach erneut wählen
    leser.onload = () => {
      let neu;
      try { neu = normalisieren(JSON.parse(String(leser.result))); } catch { neu = null; }
      if (!neu || neu.pflichten.length === 0) return melden('Diese Datei enthält keine lesbare Stichtag-Sicherung.', false);
      // Noch nichts eingetragen: Es gibt nichts zu verlieren, also gleich übernehmen.
      if (zustand.pflichten.length === 0) return ersetzen(neu);
      einspielen = { name: name.slice(0, 120), stand: neu };
      zeichnen();
      inhalt.querySelector('.einspielen')?.focus();
    };
    leser.onerror = () => melden('Die Datei konnte nicht gelesen werden.', false);
    leser.readAsText(datei);
  }
});

// Beim Verlassen des Datumsfelds: Eine halb getippte Jahreszahl bekommt einen Hinweis statt
// stillschweigend verworfen zu werden; ein geleertes Feld entfernt das Datum (mit „Rückgängig“).
inhalt.addEventListener('focusout', (e) => {
  const el = e.target;
  if (!el.isConnected) return;
  if (el.dataset?.feld === 'gueltigBis') {
    const id = el.dataset.id;
    const p = zustand.pflichten.find((x) => x.id === id);
    if (!p) return;
    const art = D.pruefeGueltigBis(el.value).art;
    if (art === 'unfertig') {
      el.value = p.gueltigBis ?? '';
      melden('Bitte geben Sie das Jahr vierstellig ein, etwa 2029. Das Datum wurde nicht übernommen.', false);
    } else if (art === 'leer' && p.gueltigBis) {
      aendern((z) => { z.pflichten.find((x) => x.id === id).gueltigBis = null; }, 'Ablaufdatum entfernt.');
    }
    return;
  }
  if (el.dataset?.feld === 'termin') {
    const id = el.dataset.id;
    const p = zustand.pflichten.find((x) => x.id === id);
    if (!p) return;
    const art = D.pruefeGueltigBis(el.value).art;
    if (art === 'unfertig') {
      el.value = p.termin ?? '';
      melden('Bitte geben Sie das Jahr vierstellig ein, etwa 2027. Der Termin wurde nicht übernommen.', false);
    } else if (art === 'leer' && p.termin) {
      aendern((z) => { z.pflichten.find((x) => x.id === id).termin = null; }, 'Termin entfernt.');
    }
    return;
  }
  if (el.dataset?.feld !== 'zuletzt') return;
  const id = el.dataset.id;
  const p = zustand.pflichten.find((x) => x.id === id);
  if (!p) return;
  const art = D.pruefeErledigtAm(el.value).art;
  if (art === 'unfertig') {
    el.value = p.zuletzt ?? '';
    melden('Bitte geben Sie das Jahr vierstellig ein, etwa 2025. Das Datum wurde nicht übernommen.', false);
  } else if (art === 'leer' && p.zuletzt) {
    aendern((z) => { z.pflichten.find((x) => x.id === id).zuletzt = null; }, 'Datum entfernt.');
  }
});

// Zahlenfelder: Beim Betreten ist der Inhalt markiert, damit eine getippte Zahl den alten Wert
// ersetzt, statt sich anzuhängen (aus 24 wurde sonst 2412).
inhalt.addEventListener('focusin', (e) => {
  const el = e.target;
  if (el.type === 'number' && el.dataset?.feld) el.select();
});

// Auswahl unter „Mehrere eintragen“ mitführen, ohne neu zu zeichnen.
inhalt.addEventListener('input', (e) => {
  const d = e.target.dataset;
  if (d.suche !== undefined) return sucheAnwenden(e.target.value);
  if (d.sammel === undefined && d.sammeldatum === undefined) return;
  if (d.sammeldatum !== undefined) sammlung.datum = e.target.value;
  else if (e.target.checked) sammlung.ids.add(d.sammel);
  else sammlung.ids.delete(d.sammel);
  inhalt.querySelector('[data-sammelstand]').textContent = sammelStand();
  inhalt.querySelector('#sammeln-fehler').textContent = '';
});

inhalt.addEventListener('submit', (e) => {
  if (e.target.matches('[data-sammeln]')) {
    e.preventDefault();
    return sammelnEintragen(e.target);
  }
  const form = e.target.closest('[data-eigene]');
  if (!form) return;
  e.preventDefault();
  const titel = form.elements.titel.value.trim();
  // Bei festem Datum wirkt das Intervall nicht; gespeichert wird trotzdem ein gültiger Wert.
  const fest = form.elements.art.value === 'fest';
  formularArt = fest ? 'fest' : 'intervall';
  const n = fest ? 12 : Math.round(Number(form.elements.intervall.value));
  if (!titel) formularFehler = 'Bitte geben Sie der Pflicht eine Bezeichnung.';
  else if (!(n >= 1 && n <= 240)) formularFehler = 'Das Intervall muss zwischen 1 und 240 Monaten liegen.';
  else formularFehler = '';
  if (formularFehler) {
    zeichnen();
    return inhalt.querySelector(titel ? '[name="intervall"]' : '[name="titel"]')?.focus();
  }
  formularArt = 'intervall';
  aendern((z) => { z.pflichten.push(eigenePflicht(titel.slice(0, 120), n, { ablauf: fest })); },
    fest ? `„${titel.slice(0, 60)}“ hinzugefügt. Tragen Sie in der Übersicht bei „Fällig am“ das Datum ein.` : `„${titel.slice(0, 60)}“ hinzugefügt.`);
});

meldungEl.addEventListener('click', (e) => {
  if (e.target.closest('[data-rueckgaengig]')) rueckgaengig();
});

// Maus oder Fokus verlassen die Meldung: Sie bleibt noch kurz stehen und verschwindet dann.
const meldungLoslassen = () => setTimeout(() => {
  if (!meldungEl.hidden && !meldungFestgehalten()) meldungUhr(MELDUNG_NACHLAUF_MS);
}, 0);
meldungEl.addEventListener('pointerleave', meldungLoslassen);
meldungEl.addEventListener('focusout', meldungLoslassen);

document.addEventListener('keydown', (e) => {
  // Escape im Suchfeld leert die Suche (Chrome tut das selbst, Firefox nicht).
  if (e.key === 'Escape' && e.target.dataset?.suche !== undefined && e.target.value) {
    e.preventDefault();
    e.target.value = '';
    sucheAnwenden('');
    return;
  }
  if (e.key === 'Escape' && !meldungEl.hidden) {
    meldungSchliessen();
    return;
  }
  // Strg+Z wirkt, solange die Meldung mit „Rückgängig“ steht; in Textfeldern bleibt es beim Browser.
  if (rueckgaengigMoeglich() && istRueckgaengigTaste(e, e.target)) {
    e.preventDefault();
    rueckgaengig();
  }
});

window.addEventListener('hashchange', () => {
  formularFehler = '';
  formularArt = 'intervall';
  einspielen = null;
  sammlung = leereSammlung();
  suche = '';
  zeichnen({ neueSeite: true });
  const danach = nachSeitenwechsel;
  nachSeitenwechsel = null;
  danach?.();
});

// Ein anderes Fenster hat gespeichert: Stand übernehmen.
window.addEventListener('storage', () => {
  zustand = laden();
  zeichnen();
});

// Das Jahresband verteilt seine Punkte abhängig von der Breite.
let breiteTimer = null;
let letzteBreite = inhalt.clientWidth;
window.addEventListener('resize', () => {
  clearTimeout(breiteTimer);
  breiteTimer = setTimeout(() => {
    if (inhalt.clientWidth === letzteBreite) return;
    letzteBreite = inhalt.clientWidth;
    if (route() === '') zeichnen();
  }, 150);
});

// Über Nacht offen: Beim Zurückkehren auf die Seite und einmal je Minute prüfen, ob der Tag
// gewechselt hat, und dann neu zeichnen. Steht in einem Feld noch etwas Ungespeichertes, wartet
// das bis zur nächsten Prüfung; jede Änderung zeichnet ohnehin mit dem neuen Tag.
function eingabeOffen() {
  const felder = [...inhalt.querySelectorAll('input, textarea')]
    // Die Auswahl unter „Mehrere eintragen“, die gewählte Sicherungsdatei und der Suchtext überleben das Neuzeichnen.
    .filter((el) => !el.matches('[data-sammel], [data-sammeldatum], [data-import], [data-suche]'))
    .map((el) => ({ typ: el.type, wert: el.value, vorgabe: el.defaultValue, an: el.checked, vorgabeAn: el.defaultChecked, unfertig: Boolean(el.validity?.badInput) }));
  return ungespeichert(felder);
}

function tagPruefen() {
  if (document.hidden || !tagGewechselt(angezeigterTag) || eingabeOffen()) return;
  zeichnen();
}
// Bewusst nicht beim Fokus des Fensters: Der käme mit dem ersten Mausdruck, und das Neuzeichnen
// darunter könnte genau diesen Klick verschlucken.
document.addEventListener('visibilitychange', tagPruefen);
setInterval(tagPruefen, 60 * 1000);

// ---------- Start ----------

document.documentElement.classList.add('erststart');
setTimeout(() => document.documentElement.classList.remove('erststart'), 1500);
zeichnen();

// Ohne Internetverbindung starten: sw.js legt eine Kopie der eigenen Programmdateien ab und
// liefert sie nur, wenn das Netz nicht antwortet. Fehlt die Unterstützung (oder läuft die Seite
// als lokale Datei), bleibt alles wie vorher.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

