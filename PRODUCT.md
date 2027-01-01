# Stichtag – Produkt

## Was es ist

Ein Pflichtenkalender für die deutsche Arztpraxis. Eine Praxis hat Dutzende wiederkehrende Pflichten mit unterschiedlichen Takten: Unterweisungen jedes Jahr, Geräteprüfungen alle zwei, der Fortbildungsnachweis alle fünf, der eHBA läuft irgendwann ab. Niemand hat das im Kopf, und im QM-Ordner steht es, ohne sich zu melden. Stichtag rechnet aus, wann was wieder fällig ist, und zeigt es auf einen Blick.

## Für wen

Praxisinhaberinnen und -inhaber sowie die Mitarbeiterin, die das QM betreut. Hausarztpraxis zuerst, andere Fachrichtungen später denkbar. Benutzt wird es am Praxisrechner, tagsüber, zwischen zwei anderen Dingen: einmal im Monat fünf Minuten, oder gezielt, wenn der Prüfdienst im Haus war.

## Der Mechanismus

Der Nutzer wählt aus einem Katalog, was für seine Praxis gilt, und trägt ein, wann es zuletzt erledigt wurde. Stichtag addiert das Intervall und sortiert nach Dringlichkeit. „Heute erledigt“ setzt die Uhr neu.

## Was es kann (Stand Grundgerüst)

- Katalog mit 31 Pflichten in fünf Bereichen, jeweils mit Quelle; Richtwerte sind als solche markiert; wo die Quelle im Wortlaut nachgelesen wurde, steht das Datum dabei (Stand 30.12.2026: 28 von 31, mit Fundstelle bis auf den Absatz). Betriebsärztliche und sicherheitstechnische Betreuung nach der DGUV Vorschrift 2 der BGW: spätestens alle fünf Jahre wiederholen (Regelbetreuung bis 20 Beschäftigte, Arztpraxen in Betreuungsgruppe III) bzw. Fortbildung im Unternehmermodell; seit 30.12.2026 im Startpaket. Arbeitsmedizinische Vorsorge nach ArbMedVV mit den Höchstfristen der AMR 2.1 (weitere Vorsorge spätestens nach 36 Monaten), seit 01.01.2027 im Startpaket. Messtechnische Kontrollen nach MPBetreibV Anlage 2 für Blutdruckmessgeräte und Elektrothermometer, Infrarot-Thermometer, Audiometer und Fahrradergometer. Elektrische Sicherheit nach DGUV Vorschrift 3 in drei Einträgen: ortsveränderliche Geräte, fest installierte Anlage, Prüftaste der FI-Schutzschalter. Neue Katalogeinträge (Katalogfeld `neuSeit`) tragen 60 Tage lang die Marke „Neu seit …“ neben dem Titel. Das Startpaket lässt sich erneut laden, um neu hinzugekommene Startpflichten nachzutragen. Kommt nach dem Laden etwas ins Startpaket (Katalogfeld `starterSeit`), sagt die Übersicht es in einer leisen Zeile unter dem Jahresband: „Übernehmen“ setzt die Pflicht unter „Noch ohne Datum“ und den Fokus in ihr Datumsfeld, „Nicht übernehmen“ blendet den Hinweis bis zum nächsten Zugang aus
- Startpaket „Typische Hausarztpraxis“; danach steht der Fokus gleich im Datumsfeld der ersten Pflicht ohne Datum, und der Hinweis über „Noch ohne Datum“ sagt, welches Datum fehlt (letzte Erledigung, Ablaufdatum der Karte oder fester Tag)
- Fristende nach Quelle: Die STK ist laut MPBetreibV § 12 zum Monatsende fällig, bei der MTK beginnt die Frist laut § 15 Abs. 5 erst mit Ablauf des Jahres; hinter dem Takt steht „zum Monatsende“ bzw. „ab Jahresende“. Die BtM-Bestandsprüfung ist laut BtMVV § 13 Abs. 2 am Ende jedes Kalendermonats fällig; ihr Stichtag ist immer ein Monatsende, eine Prüfung bis zum 15. zählt für den Vormonat. Alles andere rechnet auf den Tag genau
- Eigene Pflichten mit freiem Intervall oder mit festem Datum (etwa Vertragsende, Zertifikat des Konnektors): Bei festem Datum ist das eingetragene „Fällig am“ der Stichtag, der Knopf in der Zeile heißt „Neues Datum“. Unter „Details“ lässt sich eine eigene Pflicht nachträglich zwischen Intervall und festem Datum umstellen: Der bisher berechnete Stichtag wird „Fällig am“, die letzte Erledigung kommt unter „Frühere Erledigungen“; zurück wird die jüngste frühere Erledigung wieder die letzte
- Mehrere Exemplare derselben Pflicht (etwa je Blutdruckmessgerät eine MTK), jedes mit eigener Bezeichnung und eigenem Datum. Bei Geräten, von denen es oft mehrere gibt (STK, MTK-Einträge), und beim eHBA (je Ärztin oder Arzt) steht im Katalog unter dem eingeschalteten Eintrag „Weiteres Exemplar“ mit der Zahl der Exemplare (Katalogfeld `mehrfach`); man bleibt im Katalog, in der Übersicht stehen die Details des neuen Exemplars offen. Sonst unter „Details“ in der Übersicht
- Verlauf je Pflicht: „Heute erledigt“ hebt das bisherige Datum unter „Frühere Erledigungen“ auf (bis zu 30, einzeln streichbar)
- „Erledigung eintragen“ unter „Details“: eine Erledigung an einem anderen Tag als heute. Liegt sie nach dem letzten Datum, ist sie die neue letzte Erledigung; liegt sie davor, wird sie im Verlauf nachgetragen. Das Feld „Zuletzt erledigt“ korrigiert nur noch
- „Mehrere auf einmal eintragen“ (`#/sammeln`, Knopf in der Übersicht ab zwei passenden Pflichten): ein Datum wählen, mehrere Pflichten ankreuzen, einmal eintragen, etwa nach dem Besuch des Prüfdienstes oder einem gemeinsamen Unterweisungstermin. Je Pflicht gilt dieselbe Regel wie bei „Erledigung eintragen“; die Meldung nennt beim Namen, wo das Datum nur in den Verlauf kam oder schon stand. Ein „Rückgängig“ nimmt alles zurück. Karten und feste Daten stehen dort nicht
- Karten mit Ablaufdatum: Bei eHBA und Praxisausweis (SMC-B) wird das Datum „gültig bis“ eingetragen und ist selbst der Stichtag; statt „Heute erledigt“ steht „Neue Karte“ in der Zeile. Ältere Stände mit Ausstellungsdatum rechnen weiter mit fünf Jahren und zeigen „geschätzt“, bis das Ablaufdatum eingetragen ist
- „Termin vereinbart“ unter „Details“: ein schon abgesprochener Termin, etwa mit dem Prüfdienst. Die Zeile nennt ihn unter dem Titel („Termin vereinbart am …, in … Tagen“, danach „Termin am … vorbei, noch keine Erledigung eingetragen“), das Druckblatt in der Spalte „Stand“. Stichtag und Farbe bleiben; mit der nächsten Erledigung (bei Karten und festen Daten: einem späteren Datum) entfällt der Termin. Speicherformat Version 9
- Vorlaufzeit je Pflicht in Wochen: Die Pflicht wird so lange vor dem Stichtag gelb, sonst 30 Tage vorher, bei kurzen Takten höchstens ein Viertel des Intervalls (monatlich 7 Tage, vierteljährlich 22); die Kalendererinnerung rückt mit
- „Datum unbekannt“ für Pflichten mit Intervall, deren letzte Erledigung sich nicht belegen lässt: Sie stehen ganz oben unter „Überfällig“ („gilt als fällig“), ohne erfundenen Stichtag, bis sie erledigt sind oder ein Datum eingetragen ist; auf dem Druckblatt steht „unbekannt“, in der Kalenderdatei nichts
- Übersicht nach Dringlichkeit: überfällig, in 30 Tagen (bzw. „Bald fällig“, wenn ein Vorlauf greift), ohne Datum, später; bei Pflichten ohne Datum steht das Datumsfeld direkt in der Zeile, nach der Eingabe geht es zur nächsten
- Überschrift, die nichts verspricht, was Stichtag nicht weiß: „Alles im Takt.“ steht nur da, wenn jede Pflicht der Liste ein Datum hat; sonst nennt sie Überfälliges, bald Fälliges oder die Zahl der fehlenden Daten. Der Knopf „Fehlende Daten eintragen“ führt ins erste leere Datumsfeld
- Jahresband über zwölf Monate mit Quartalsgrenzen; ein Klick auf einen Punkt führt zur Pflicht. Mit der Tastatur ist das Band ein einziger Tab-Halt, die Pfeiltasten wechseln von Punkt zu Punkt
- Suche über der Liste ab acht Pflichten: filtert die Gruppen nach Bezeichnung, Notiz, Katalogtitel und Quelle (Groß- und Kleinschreibung und Umlaute gleichgültig, „MTK“ und „STK“ gehen auch), nennt die Zahl der Treffer. Überschrift, Plakette und Jahresband zeigen weiter alles. Die Suche gilt bis zum Wechsel der Ansicht; Wege zu einer ausgeblendeten Zeile leeren sie
- Über Nacht offen: Bleibt Stichtag am Praxisrechner offen, rechnet die Seite nach Mitternacht von selbst mit dem neuen Tag (Prüfung beim Zurückkehren auf die Seite und einmal je Minute): Plaketten, Gruppen, Überschrift, Jahresband, Quartalsanzeige und das späteste wählbare Datum. Steht in einem Feld etwas Ungespeichertes, wartet das, bis es gespeichert oder geleert ist (`tageswechsel.js`)
- Sicherung einspielen mit Vorschau: Stichtag zeigt vorher, was die Datei enthält und was beim Ersetzen verloren ginge, und bietet „Zusammenführen“ an (alles von hier bleibt, fehlende Pflichten und Erledigungen kommen dazu), etwa für zwei Praxisrechner. Die betroffenen Pflichten stehen beim Namen da (ab sieben die ersten fünf und „… weitere“), auch die, deren Erledigungen oder Ablaufdatum nur hier stehen und beim Ersetzen verloren gingen
- Sicherung als JSON-Datei mit Erinnerung, wenn noch nie oder vor über 30 Tagen gesichert wurde und sich seitdem etwas geändert hat; Export der Stichtage als Kalenderdatei (.ics)
- Druckblatt (A4) für den QM-Ordner mit Spalten zum handschriftlichen Abzeichnen; unter „Zuletzt“ steht die Erledigung davor. Wahl „Ordnen“: nach Stichtag (Voreinstellung) oder nach Bereich wie im Katalog, eigene Pflichten zuletzt, innerhalb eines Bereichs nach Dringlichkeit; gilt bis zum Neuladen
- Nachweisblatt (A4, `#/nachweis`): je Pflicht alle eingetragenen Erledigungen, neueste zuerst, alphabetisch nach Titel oder (Wahl „Ordnen“, gilt bis zum Neuladen) nach Bereich wie im Katalog, innerhalb alphabetisch, etwa für eine Begehung; bei Karten und festen Daten das eingetragene Datum. Ersetzt keine Prüfprotokolle, das sagt das Blatt selbst
- „Rückgängig“ nach jeder Änderung, auch per Strg+Z (am Mac ⌘Z), solange die Meldung steht; außer in Text- und Zahlenfeldern, wo das Kürzel dem Browser gehört. Die Meldung bleibt stehen, solange man darauf zeigt oder mit der Tastatur darin ist; Escape schließt sie
- Ohne Internetverbindung startklar: Ein Service Worker (`sw.js`) legt eine Kopie der eigenen Programmdateien im Browser ab (Seite, Stile, Module, Schriften, Werdegang). Netz zuerst: Mit Verbindung kommt jede Datei frisch vom Server, die Kopie springt nur ein, wenn das Netz nicht antwortet. Keine Eingaben in der Kopie, keine Anfragen an andere Herkünfte
- Werdegang: öffentliches Protokoll der autonomen Weiterentwicklung

## Was es bewusst nicht ist

Kein Medizinprodukt, kein Patientenbezug, kein Server, keine Konten, keine Rechtsberatung, kein Ersatz für das QM-System. Die Grenzen stehen in `CLAUDE.md` unter „Leitplanken“.

## Ton

Kollegial und sachlich, Sie-Form. Kurze Sätze, konkrete Begriffe aus dem Praxisalltag (Unterweisung, STK, Quartal). Keine Werbesprache, keine Ausrufezeichen, keine Verniedlichung.

## Erfolg

Eine Praxis verpasst eine Frist nicht, die sie sonst verpasst hätte. Und sie versteht das Programm, ohne eine Anleitung zu lesen.
