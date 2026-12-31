# Stichtag – Gestaltung

## Die Welt

Die **Prüfplakette**. Jedes geprüfte Gerät in einer Praxis trägt eine: rund, farbig, der Monat am Ring, das Jahr in der Mitte. Wer in einer Praxis arbeitet, liest sie im Vorbeigehen. Stichtag überträgt dieses Zeichen auf alle Pflichten, auch auf die, die keinen Aufkleber haben.

Modus: **Operate**. Die Seite ist ein Werkzeug; Übersicht und vertraute Bedienung gehen vor Ausdruck. Charakter steckt in der Plakette, im Jahresband und in der Schrift, nicht in Dekoration.

Szene: Praxisrechner am Empfang oder im Sprechzimmer, Tageslicht und Deckenleuchten. Deshalb hell, mit kräftigem Kontrast; kein Dunkelmodus.

## Farbe

Zurückhaltend: zwei Neutrale plus Tinte. Farbe tragen ausschließlich die drei Statusfarben, und nur dort, wo sie Status bedeuten.

| Token | Wert | Verwendung |
|---|---|---|
| `--grund` | `oklch(0.968 0.008 220)` | Seitenhintergrund, kühles Papier |
| `--flaeche` | `oklch(0.995 0.002 220)` | Zeilen, Felder, Band |
| `--tinte` | `oklch(0.24 0.035 240)` | Text, Hauptknopf, aktive Navigation |
| `--tinte-leise` | `oklch(0.44 0.03 240)` | Nebentext (mind. 4.5:1 auf Grund) |
| `--linie` / `--linie-stark` | `oklch(0.885 0.012 230)` / `oklch(0.6 0.02 235)` | Trennlinien / Feldränder, Quartalsgrenzen |
| `--rot` / `--rot-text` | `oklch(0.57 0.21 27)` / `oklch(0.47 0.19 27)` | überfällig |
| `--gelb` / `--gelb-text` | `oklch(0.86 0.17 92)` / `oklch(0.44 0.09 75)` | fällig in 30 Tagen (bei kurzen Takten ein Viertel des Intervalls) oder Vorlaufzeit begonnen |
| `--gruen` / `--gruen-text` | `oklch(0.56 0.13 158)` / `oklch(0.41 0.1 158)` | geplant |
| `--blau` | `oklch(0.52 0.16 255)` | nur Fokusring |

Status wird nie allein über Farbe vermittelt: Neben jeder Plakette steht das Datum und der Abstand in Worten.

## Schrift

Selbst gehostet (`assets/fonts/`, SIL OFL), keine externen Anfragen.

- **Barlow Semi Condensed** 600/700: Überschriften, Wortmarke, Ziffern in der Plakette. Die Schildschrift.
- **Barlow** 400/500/600: alles andere.

Seitentitel `clamp(2.25rem, 5.4vw, 4.25rem)`, Zeilenhöhe 1. Abschnittstitel 1.625rem. Fließtext 1.0625rem. Zahlen in Terminen tabellarisch (`tabular-nums`). Textspalten höchstens rund 70 Zeichen breit.

## Bausteine

- **Plakette** (`plakette.js`): Scheibe in Statusfarbe, zwölf Ringsegmente wie ein Zifferblatt (12 oben = Dezember), das Fälligkeitssegment hell bzw. in Tinte hervorgehoben, Jahr zweistellig in der Mitte. Klein (3rem) in jeder Zeile, groß mit Monatsziffern im Auftakt. Ohne Datum: gestrichelter leerer Kreis.
- **Auftakt der Übersicht**: Überschrift in der Rangfolge überfällig, bald fällig, fehlende Daten, „Alles im Takt.“ (`auftakt.js`). Darunter der nächste Stichtag und, falls Daten fehlen, was Stichtag deshalb nicht kann. „Fehlende Daten eintragen“ ist gefüllt, solange nichts überfällig oder bald fällig ist, sonst umrandet; „Mehrere auf einmal eintragen“ immer umrandet. Fehlende Daten bekommen keine Statusfarbe.
- **Jahresband**: zwölf Monate ab dem laufenden, Spaltenbreite nach Tagen, Quartalsbeginn mit starker Linie und Q-Kennung, Tintenlinie für heute, ein Punkt je Stichtag; überlappende Punkte weichen in Spuren nach unten aus. Die Punkte sind zusammen ein einziger Tab-Halt (benannte Gruppe, nur der früheste hat `tabindex="0"`); die Pfeiltasten wechseln in Datumsreihenfolge, Pos1 und Ende springen an den Rand, Enter führt zur Pflicht.
- **Pflichtzeile**: Plakette, Titel mit Quelle und Takt (darunter, falls eingetragen, der vereinbarte Termin: Kalender-Icon 1rem, Tinte, 500, tabellarische Ziffern; vorbei 600. Keine Statusfarbe, denn der Termin ändert den Status nicht), Termin mit Abstand, „Heute erledigt“ und „Details“. Bei Karten mit Ablaufdatum (eHBA, SMC-B) heißt der gefüllte Knopf „Neue Karte“ (Plus-Icon, gleiche Mindestbreite wie „Heute erledigt“, damit die Terminspalte bündig bleibt), das Datumsfeld ohne Datum „Gültig bis“, und unter „Details“ steht „Gültig bis“ statt „Zuletzt erledigt“; Intervall und „Erledigung eintragen“ entfallen dort. Ohne Datum steht an der Stelle des Termins ein kleines Datumsfeld (2.25rem hoch) mit leiser Beschriftung „Zuletzt erledigt am“, darunter (nur bei Pflichten mit Intervall) der leise unterstrichene Textknopf „Datum unbekannt“ (0.875rem, mind. 1.5rem hoch). Mit unbekanntem Datum: leere Plakette mit rotem gestricheltem Rand und rotem Strich, als Termin „Datum unbekannt“ mit „gilt als fällig“ in Rot darunter; unter „Details“ dann „Erledigung eintragen“ und ein Satz mit dem Textknopf „zurück zu ‚Noch ohne Datum‘“. Details klappen in der Zeile auf, kein Dialogfenster; die Eingabefelder einer Reihe stehen unten bündig, auch wenn nur manche einen Hilfstext haben: Hinweis zur Quelle, Bezeichnung (volle Breite), bei eigenen Pflichten die Wahl „Stichtag“ (zwei Optionsfelder in Tinte wie im Formular „Eigene Pflicht“, volle Breite), zuletzt erledigt (falls vorhanden, mit dem Hilfstext „Nur zum Korrigieren“), Intervall, Vorlauf in Wochen, Termin vereinbart (Datumsfeld), Notiz, „Erledigung eintragen“ (nur mit Datum: kleines Datumsfeld und umrandeter kleiner Knopf „Eintragen“ in einer Reihe, volle Breite), bei Bedarf „Frühere Erledigungen“ als ruhige Datumsreihe (tabellarische Ziffern, je Datum ein leiser unterstrichener Textknopf „Streichen“, mind. 1.5rem hoch), darunter „Weiteres Exemplar“ (umrandet) und „Aus meiner Liste entfernen“ (rot umrandet).
- **Mehrere auf einmal eintragen** (`#/sammeln`): oben das Datumsfeld, darunter die Pflichten nach Bereichen in den Zeilen des Katalogs, etwas enger, rechts „Zuletzt …“. Häkchen in Tinte statt Schalter, weil hier ausgewählt und nichts sofort umgestellt wird. Unten klebt eine Leiste in Grundfarbe mit starker Linie: Zahl der angekreuzten Pflichten, Fehlertext in Rot, „Abbrechen“ umrandet, „Eintragen“ gefüllt. Meldungen stehen dort über der Leiste, nicht auf dem Knopf. Zugang über einen umrandeten Knopf im Auftakt der Übersicht.
- **Knopf**: Tinte gefüllt (Hauptaktion), umrandet (Nebenaktion), rot umrandet (Entfernen/Löschen). Höhe 2.75rem, klein 2.25rem, Radius 0.625rem.
- **Schalter**: im Katalog, Tinte wenn aktiv.
- **Fuß „Weiteres Exemplar“** (Katalog, nur bei eingeschalteten Einträgen mit `mehrfach`): hängt unten am Eintrag, gleiche Fläche, Rand in Tinte, oben eine leise Trennlinie, Text auf Höhe des Eintragstexts. Links ein Satz in Nebentext („Zwei Exemplare in Ihrer Liste, jedes mit eigenem Datum.“, Zahl fett in Tinte), rechts ein kleiner umrandeter Knopf mit Plus. Steht außerhalb des `label`, weil ein Knopf darin nicht erlaubt ist.
- **Marke „Neu seit …“** (Katalog): kleine umrandete Marke wie „Richtwert“ direkt hinter dem Titel, Nebentext, 0.8125rem, mit Datum. Keine Statusfarbe: Neu ist ein Hinweis, keine Frist. Steht 60 Tage ab Aufnahme.
- **Formular „Eigene Pflicht“**: Fläche mit Linie; oben die Wahl „Stichtag“ als zwei Optionsfelder in Tinte (je Zeile mind. 2.75rem hoch), darunter Bezeichnung, Intervall und „Hinzufügen“ in einer Reihe. Bei „Festes Datum“ entfällt das Intervallfeld; in der Übersicht verhält sich die Pflicht dann wie eine Karte, nur mit „Fällig am“ statt „Gültig bis“ und „Neues Datum“ statt „Neue Karte“.
- **Druckblatt** (`#/druck`): Tabelle auf Fläche, Stand in Worten mit kleinem Statuspunkt. Im Druck nur Tinte auf Weiß, Haarlinien, Kopfzeile wiederholt sich je Seite, Zeilen brechen nicht um; Kopf, Navigation, Fuß und Knöpfe entfallen. Unter den Knöpfen die Wahl „Ordnen“ als zwei Optionsfelder in Tinte wie im Formular „Eigene Pflicht“. Nach Bereich je Bereich ein eigenes `tbody` mit einer Kopfzeile über alle Spalten: Bereichsname in der Schildschrift, dahinter die Zahl in Nebentext, darunter und (ab dem zweiten Bereich) darüber eine starke Linie; im Druck schwarz, 9.5pt.
- **Nachweisblatt** (`#/nachweis`): gleiche Tabelle wie das Druckblatt, Spalten Pflicht und Quelle, Takt, „Erledigt am, neueste zuerst“, Anzahl (rechtsbündig). Die Daten stehen als umbrechende Reihe mit tabellarischen Ziffern, das neueste fett; ohne Erledigung ein Satz in Nebentext. Keine Statusfarben: Das Blatt zeigt Vergangenes, keinen Stand. Wahl „Ordnen“ („Alphabetisch“, „Nach Bereich, wie im Katalog“) und Bereichskopfzeilen wie beim Druckblatt. Druck wie das Druckblatt.
- **Suche** (Übersicht, ab acht Pflichten): nach Sicherungs- und Startpaket-Hinweis, vor den Gruppen. Beschriftung „In Ihrer Liste suchen“ mit leisem Hilfstext darüber, Feld höchstens 24rem breit, rechts daneben (am Handy darunter) die Trefferzahl in Nebentext als Statusbereich. Ohne Treffer statt der Gruppen ein Satz in Nebentext mit dem unterstrichenen Textknopf „Suche leeren“ und einem Verweis auf den Katalog. Keine Statusfarbe, kein Lupen-Icon. Entfällt im Druck.
- **Sicherungshinweis**: leise Zeile unter dem Jahresband, Fläche mit starker Linie, Nebentext mit fettem Anfang und kleinem umrandetem Knopf. Kein Rot, kein Gelb: Eine fehlende Sicherung ist kein Fristversäumnis. Entfällt im Druck.
- **Hinweis „Neu im Startpaket“**: gleiche Zeile wie der Sicherungshinweis, darunter bzw. allein unter dem Jahresband (zwei solche Zeilen mit `--raum-3` Abstand); fetter Anfang „Neu im Startpaket:“, Titel in Anführungszeichen, dazu zwei kleine Knöpfe: „Übernehmen“ gefüllt mit Plus, „Nicht übernehmen“ umrandet. Kein Gelb, keine Zählmarke: Eine neue Katalogpflicht ist ein Angebot, keine Frist. Entfällt im Druck.
- **Einspiel-Vorschau** (unter „Daten“, nach Wahl einer Sicherungsdatei): Bereich in der Seite, kein Dialogfenster; Fläche mit starker Linie, kleine Überschrift, Dateiname fett, darunter in Nebentext, was Zusammenführen und Ersetzen bewirken. Betroffene Pflichten stehen als Aufzählung in deutschen Anführungszeichen im Satz, keine Liste mit Aufzählungszeichen; ab sieben Namen die ersten fünf und „und N weitere“. Knöpfe: „Zusammenführen“ gefüllt, „Durch die Datei ersetzen“ rot umrandet, „Abbrechen“ umrandet. Ein Wechsel der Ansicht verwirft die Vorschau.
- **Meldung**: unten mittig, Tinte, mit „Rückgängig“ nach jeder Änderung. Im Knopf steht leise das Kürzel („Strg+Z“, am Mac „⌘Z“, `<kbd>`, 0.8125rem, helles Grau auf Tinte); auf Geräten ohne Maus entfällt es. Die Meldung steht je nach Länge 9 bis 20 Sekunden, bleibt stehen, solange Maus oder Tastaturfokus darauf liegen, und verschwindet 5 Sekunden danach. Escape schließt sie; ein Fokus darin kehrt an seine Stelle im Inhalt zurück. Eine Änderung ohne eigene Meldung schließt eine stehende „Rückgängig“-Meldung, weil der Knopf sonst die falsche Änderung zurücknähme.

Icons sind eigene SVG-Linienzeichnungen, Strichstärke 2, 20er-Raster (`ICON` in `app.js`).

Knöpfe, die in jeder Pflichtzeile gleich heißen („Heute erledigt“, „Details“, „Neue Karte“ usw.), tragen hinter der sichtbaren Aufschrift den Titel der Pflicht in `.nur-vorlesen` (nur für Screenreader). Die sichtbare Aufschrift steht im vorgelesenen Namen vorn; kein `aria-label`, das sie ersetzt. Ebenso „Streichen“ im Verlauf (mit Datum und Pflicht). Datumsfelder in der Zeile heißen über `aria-labelledby` erst nach ihrer sichtbaren Beschriftung, dann nach dem Titel. Die Zahl hinter einer Gruppenüberschrift ist für Screenreader ausgeschrieben („18 Pflichten“). Der Test `tests/barrierefreiheit.test.mjs` wacht darüber.

## Layout

Rahmen höchstens 72rem. Abstände aus der Skala `--raum-1` bis `--raum-7`. Über einer Überschrift mehr Raum als darunter. Unter 44rem einspaltig, Navigation als eigene Zeile, Plakette neben ihrer Legende.

## Bewegung

Sparsam, Ausklang `cubic-bezier(0.16, 1, 0.3, 1)`. Zwei gesetzte Momente: Der Ring der großen Plakette baut sich beim ersten Aufruf auf, und nach „Heute erledigt“ wird die Plakette der Zeile aufgestempelt. Alles andere sind kurze Zustandswechsel. `prefers-reduced-motion` schaltet alles ab.

## Vermeiden

Überschriften mit Vorzeile, gleichförmige Icon-Kartenraster, Karten in Karten, Verläufe, Glas-Effekte, dicke farbige Seitenränder an Karten, Emojis als Icons, große Kennzahl mit kleinem Etikett als Blickfang, Dialogfenster für Aufgaben ohne Unterbrechungsbedarf, Statusfarben als Schmuck.
