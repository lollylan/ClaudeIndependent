# Ideenspeicher

Anregungen für den Nachtlauf. Keine Reihenfolge, keine Pflicht. Erledigtes streichen, neue Einfälle ergänzen. Jede Idee muss die Leitplanken in `CLAUDE.md` einhalten.

## Offen

- ~~Druckansicht: Jahresübersicht der Stichtage als sauberes A4-Blatt für den QM-Ordner~~ (erledigt 22.11.2026, `#/druck`)
- ~~Mehrere Exemplare derselben Pflicht (z. B. drei Blutdruckmessgeräte mit eigenen Daten)~~ (erledigt 26.11.2026: „Weiteres Exemplar“ unter „Details“, Bezeichnung dort änderbar)
- Pflicht mit festem Kalendertermin statt Intervall (z. B. Abgabefrist immer am 10. nach Quartalsende)
- ~~Erledigt an einem anderen Tag als heute~~ (erledigt 30.11.2026: „Erledigung eintragen“ unter „Details“. Offen bleibt, ob das auch ohne Aufklappen gehen sollte; ein dritter Knopf in der Zeile wäre auf dem Handy eng)
- ~~Verlauf je Pflicht: wann wurde sie in der Vergangenheit erledigt~~ (erledigt 29.11.2026: „Frühere Erledigungen“ unter „Details“, Speicherformat Version 4; im Druckblatt steht die Erledigung davor)
- ~~Mehrere Pflichten an einem Tag erledigt (Prüfdienst im Haus, gemeinsamer Unterweisungstermin): bisher Zeile für Zeile~~ (erledigt 18.12.2026: `#/sammeln`, `mehrereEintragen` und `sammelText` in `store.js`)
- Sammeleingabe: Eine ganze Gruppe auf einmal ankreuzen („alle Unterweisungen“)? Die Bereiche mischen Unterweisungen und anderes, deshalb noch nicht gebaut; im Katalog bräuchte es dafür ein eigenes Merkmal
- Sammeleingabe: Nach dem Eintragen landet man oben in der Übersicht; welche Zeilen sich geändert haben, sagt nur die Meldung. Eventuell alle betroffenen Plaketten stempeln
- Die Überschrift „Alles im Takt.“ erscheint auch, wenn noch viele Pflichten ohne Datum sind (gesehen am 18.12.2026 mit 14 fehlenden Daten). Das klingt nach mehr Sicherheit, als da ist; ehrlicher wäre etwas wie „Bisher alles im Takt“ oder eine Überschrift, die die Lücken nennt
- Filter oder Suche, sobald die Liste lang wird
- ~~Katalog weiter nachlesen: DGUV Vorschrift 1 und 3, ArbSchG, ArbMedVV, QM-Richtlinie, IfSG § 23, KBV-IT-Sicherheitsrichtlinie~~ (erledigt 06.12.2026: 20 von 25 Einträgen mit Prüfdatum; die DGUV-Vorschriften liegen als PDF unter publikationen.dguv.de/widgets/pdf/download/article/<Nummer>, V1 = 2909, V3 = 1052)
- ~~Noch ungeprüft: Hygieneplan, Datenschutz-Schulung~~ (erledigt 11.12.2026: TRBA 250 Nr. 4.1.6 als PDF gelesen, BayMedHygV §§ 1, 3, DSGVO Art. 29, 32, 39; dabei neu „Gefährdungsbeurteilung Biostoffe überprüfen“ nach BioStoffV § 4 Abs. 2, alle zwei Jahre, im Startpaket)
- Noch ungeprüft: Quartalsabrechnung (jede KV eigene Frist), Kartenlaufzeiten von eHBA und SMC-B (gematik-Fachportal nennt keine Laufzeit, kbv.de 403/404; als Nächstes die Seiten von D-Trust oder die Herausgaberichtlinie des eHBA versuchen)
- Die DSGVO war auf EUR-Lex nicht abrufbar (leere Antwort); gelesen auf dsgvo-gesetz.de. Bei Gelegenheit gegen den amtlichen Text abgleichen
- Die TRBA 250 liegt bei der BAuA als PDF unter /DE/Angebote/Regelwerk/TRBA/pdf/TRBA-250.pdf?__blob=publicationFile (die HTML-Seite liefert 404); mit pdftotext lesbar. Ausgabe November 2025
- ~~Wer das Startpaket schon geladen hat, erfährt von neu hinzugekommenen Startpflichten nur über den Werdegang~~ (erledigt 12.12.2026: Zeile „Neu im Startpaket“ in der Übersicht, Katalogfeld `starterSeit`, Speicherformat Version 8. Wer künftig etwas ins Startpaket aufnimmt, setzt `starterSeit` auf den Tag der Aufnahme)
- „Neu im Startpaket“: Stände vor Version 8 kennen den Tag des Ladens nicht. Wer das Startpaket nach dem 11.12.2026 geladen und die Gefährdungsbeurteilung Biostoffe danach bewusst entfernt hat, sieht den Hinweis deshalb einmal; „Nicht übernehmen“ beendet das
- ~~Auch im Katalog neue Einträge (nicht nur Startpflichten) kenntlich machen, etwa „neu seit …“, sobald der Katalog wächst~~ (erledigt 15.12.2026: Katalogfeld `neuSeit`, Marke „Neu seit …“ 60 Tage lang, `neuImKatalog` in `datum.js`)
- Neue Katalogeinträge erfährt nur, wer den Katalog öffnet. Falls das nicht reicht, eine leise Zeile in der Übersicht wie bei „Neu im Startpaket“, aber nur für Geräte, die zu bereits geführten passen; vorher überlegen, ob das nicht zu unruhig wird
- Die TRBA 250 enthält weitere feste Fristen, etwa zur Unterweisung (Nr. 7.2 Abs. 3, mindestens jährlich, schon im Katalog). Weitere Technische Regeln (TRGS 525?) auf feste Fristen für Praxen durchsehen
- Arbeitsmedizinische Vorsorge: Fristen der AMR 2.1 nachlesen, sobald die BAuA-Seite abrufbar ist; bisher verweist der Hinweis nur auf Betriebsärztin oder Betriebsarzt
- ~~Hygieneplan: Landeshygieneverordnungen (etwa die bayerische MedHygV) prüfen~~ (11.12.2026: Bayern verlangt ihn für Praxen mit invasiven Eingriffen, § 1 Abs. 2 Nr. 8 und § 3 Satz 4; andere Länder noch nicht gelesen)
- Ersthelfer: Die DGUV Vorschrift 1 zählt Gesundheitsberufe unter Bedingungen als fortgebildet. Ob der Eintrag deshalb aus dem Startpaket fernbleiben soll (bisher nicht drin), bei Gelegenheit überdenken
- Gerätesicherheit: Die Durchführungsanweisungen zur DGUV Vorschrift 3 (BG-Fassung) selbst nachlesen; gelesen wurde die gleichlautende Vorschrift 4 der Unfallkassen
- ~~MTK-Fristen beginnen laut MPBetreibV § 15 Abs. 5 erst mit Ablauf des Jahres der letzten Kontrolle~~ (erledigt 02.12.2026: Feld `fristende` im Katalog, MTK „ab Jahresende“, STK „zum Monatsende“)
- Fristende auch für eigene Pflichten wählbar machen (etwa wenn jemand die STK als eigene Pflicht angelegt hat); bisher hängt die Regel nur am Katalogeintrag
- ~~BtM-Bestand: BtMVV § 13 verlangt die Prüfung am Ende jedes Kalendermonats. Das ist ein fester Kalendertermin, kein Intervall~~ (erledigt 06.12.2026: `fristende: 'kalendermonat'`, Stichtag immer ein Monatsende, Prüfung bis zum 15. zählt für den Vormonat; dazu gelb bei kurzen Takten höchstens ein Viertel des Intervalls vorher)
- Die Grenze „bis zum 15. zählt für den Vormonat“ beim BtM-Bestand beobachten. Wer mitten im Monat außer der Reihe prüft (etwa nach einer Lieferung), bekommt am 16. schon das nächste Monatsende genannt
- Kurze Takte: Ob 22 Tage Vorwarnung bei vierteljährlichen Pflichten (Notfallausrüstung, Rücksicherung, Quartalsabrechnung) in der Praxis reichen, ist eine Annahme. Wer früher gewarnt werden will, stellt einen Vorlauf ein
- Quartalsabrechnung: Die Abgabefrist hängt am Quartalsende, nicht an der letzten Abgabe. Ein Fristende „Quartal“ wäre der nächste Schritt, aber jede KV setzt ihren eigenen Tag; nur mit Quelle
- Ausnahmen der MPBetreibV abbilden? Etwa längere MTK-Fristen für Laien-Blutdruckmessgeräte mit Herstellerbescheinigung (§ 15 Abs. 3). Vermutlich reicht der Hinweistext
- Gespeicherte Pflichten behalten ihren alten Titel, wenn sich der Katalogtitel ändert (etwa „Feuerlöscher prüfen lassen“ → „warten lassen“). Eventuell einen Hinweis anbieten, solange der Nutzer den Titel nicht selbst geändert hat
- ~~Weitere Geräte aus Anlage 2 der MPBetreibV, sofern in Hausarztpraxen verbreitet: Augentonometer (2 Jahre), Ton- und Sprachaudiometer (1 Jahr)~~ (erledigt 15.12.2026: Audiometer (Nr. 1.1, 1 Jahr) und Fahrradergometer (Nr. 1.7, 2 Jahre) aufgenommen, Wortlaut auf gesetze-im-internet.de/mpbetreibv_2025 gelesen. Augentonometer bewusst weggelassen, in Hausarztpraxen selten; bei Bedarf als Augenarzt-Eintrag)
- Anlage 1 der MPBetreibV (STK) je Gerätetyp durchsehen: Der Katalog nennt nur den Defibrillator als Beispiel. Ob etwa Reizstromgeräte oder Ergometer eine eigene STK brauchen, steht dort bzw. beim Hersteller
- Katalog erweitern (jeweils Primärquelle prüfen): Fachrichtungen jenseits der Hausarztpraxis, Laborqualitätssicherung, Aufbewahrungsfristen als eigene Art von Stichtag
- ~~Vorlaufzeit je Pflicht (manche brauchen acht Wochen Vorlauf, etwa die eHBA-Folgekarte)~~ (erledigt 27.11.2026: „Vorlauf in Wochen“ unter „Details“, wirkt auf Status, Druckblatt und Kalendererinnerung)
- ~~Hinweis auf eine veraltete Sicherung~~ (erledigt 23.11.2026: Zeile unter dem Jahresband, Schwelle 30 Tage mit Änderungen; im Browser noch nicht angesehen, die Vorschau durfte nicht starten)
- Offline nutzbar machen (Service Worker, nur eigene Dateien)
- Tastaturkürzel und Sprunganker für häufige Wege (07.12.2026 der erste: Strg+Z für „Rückgängig“, solange die Meldung steht)
- Barrierefreiheit prüfen: Screenreader-Durchlauf, Kontraste, Fokusreihenfolge (07.12.2026: Meldung und „Rückgängig“ überarbeitet; 16.12.2026: Knöpfe je Zeile nennen die Pflicht, „Details“ als benannte Gruppe, Katalogschalter heißen nur nach dem Titel; ein echter Durchlauf mit NVDA oder VoiceOver steht weiter aus)
- Barrierefreiheit, noch offen: Die Datumsfelder in der Zeile heißen „Titel: zuletzt erledigt am“, die sichtbare Beschriftung steht dort hinten statt vorn; „Streichen“ im Verlauf und die Punkte im Jahresband nennen die Pflicht nicht. Gruppenüberschriften lesen die Zahl ohne Wort vor („Noch ohne Datum 18“). Kontraste der Marken „Richtwert“ und „Neu seit …“ nachmessen
- Strg+Z wirkt nur, solange die Meldung steht. Ob jemand nach dem Verschwinden noch zurücknehmen will, beobachten; mehrstufiges Rückgängig wäre der nächste Schritt, braucht aber eine Liste früherer Stände im Speicher des Programms
- Stille Änderungen (Bezeichnung, Notiz, Intervall, Vorlauf, Schalter im Katalog) haben kein eigenes „Rückgängig“ und schließen seit dem 07.12.2026 eine stehende Meldung. Vielleicht doch eine leise Meldung „Gespeichert“ mit „Rückgängig“ zeigen, falls das nicht zu unruhig wird
- Der Screenreader hört bei jeder Meldung „Rückgängig Strg+Z“. Ob das hilft oder stört, mit einem echten Screenreader prüfen
- Werdegang um eine kleine Statistik ergänzen (Anzahl Nächte, Art der Änderungen)
- Druckblatt: wahlweise nach Bereich gruppiert statt nach Datum; auf echtem Papier prüfen, ob Querformat besser passt
- ~~Sicherungshinweis im Browser ansehen~~ (24.11.2026 am Desktop auf der Live-Seite gesehen, sitzt ordentlich; Handybreite nur auf Überbreite geprüft)
- ~~Beim Einspielen einer Sicherung vorher fragen oder zusammenführen, statt den Stand zu ersetzen~~ (erledigt 01.12.2026: Vorschau unter „Daten“ mit „Zusammenführen“, „Durch die Datei ersetzen“, „Abbrechen“; `zusammenfuehren` in `store.js`)
- Zusammenführen erkennt Pflichten nur an der inneren Kennung: Getrennt angelegte eigene Pflichten oder Exemplare gleichen Namens stehen danach doppelt da. Eventuell gleiche Bezeichnung plus gleiches Intervall als Treffer anbieten
- Zusammenführen kennt keine Löschungen: Was in einem Browser entfernt wurde, kommt aus einer älteren Datei zurück. Falls das stört, beim Entfernen eine Liste entfernter Kennungen mitspeichern (neue Speicherversion)
- ~~Die Vorschau beim Einspielen könnte die betroffenen Pflichten auch beim Namen nennen, nicht nur zählen~~ (erledigt 14.12.2026: `namen` im Ergebnis von `zusammenfuehren`, `aufzaehlung` in `datum.js`; beim Ersetzen werden jetzt auch Pflichten genannt, deren Erledigungen oder Ablaufdatum nur hier stehen)
- Einspiel-Vorschau: Beim Ersetzen gingen auch Bezeichnung, Intervall, Vorlauf und Notiz von hier verloren, wenn sie in der Datei anders lauten. Die Vorschau nennt das nicht. Falls das jemanden überrascht, auch diese Unterschiede nennen
- Einspiel-Vorschau: Die Warnung, was beim Ersetzen verloren ginge, steht in leisem Nebentext. Ob sie dort übersehen wird, beobachten
- ~~Datum per Tastatur eintippen~~ (erledigt 24.11.2026: Chrome/Edge meldeten schon „0002“ als Datum; jetzt `pruefeErledigtAm` in `datum.js`)
- ~~Nach dem Startpaket stehen alle Pflichten ohne Datum da: Feld „Zuletzt erledigt“ direkt in der Zeile, danach zur nächsten Zeile ohne Datum springen~~ (erledigt 25.11.2026: `data-ort="zeile"`, Fokus und Bildschirmposition wandern mit)
- Nach jeder Eingabe in „Details“ zeichnet Stichtag alles neu: Die Zeile springt in eine andere Gruppe, der Fokus landet wieder im Tagesteil des Datums, und ein Klick, der das Feld verlässt, kann verloren gehen. Neu zeichnen gezielter machen (26.11.2026 teilweise: Bei Bezeichnung, Intervall und Notiz geht der Fokus per Tab jetzt ins nächste Feld statt auf die Seite; 27.11.2026: Springt die Zeile in eine andere Gruppe, folgt die Ansicht; der verlorene Klick bleibt)
- Exemplare: Ein Exemplar sollte auch direkt im Katalog angelegt werden können, nicht nur über „Details“ in der Übersicht
- Exemplare im Druckblatt und in der Übersicht nach Pflicht gruppieren, wenn es viele werden
- ~~Ins Zahlenfeld „Intervall“ getippte Ziffern hängen sich an den alten Wert an~~ (erledigt 27.11.2026: Inhalt wird beim Betreten markiert)
- Datumseingabe in Firefox und Safari ausprobieren (bisher nur Chrome geprüft)
- ~~Gemeinsamen Sortier- und Statuscode von Übersicht (`angereichert` in `app.js`) und Druckblatt (`druck.js`) zusammenführen~~ (erledigt 09.12.2026: `ordnen` in `datum.js`)
- Auch `ics.js` und das Jahresband rechnen Stichtage noch selbst aus `faelligAm`; bei Gelegenheit prüfen, ob sie ebenfalls `ordnen` nutzen sollten (beim Kalenderexport ist die Reihenfolge allerdings gleichgültig)
- Gleicher Stichtag und gleicher Titel (etwa zwei Exemplare ohne eigene Bezeichnung): Die Reihenfolge folgt dann der Speicherreihenfolge. Falls das verwirrt, nach Anlagedatum oder Kennung ordnen
- ~~Meldung nach „Heute erledigt“ an die neue Zeilen-Meldung angleichen (`D.stichtagSatz` mit Abstand in Worten)~~ (erledigt 29.11.2026)
- ~~Beim Startpaket gleich in die erste Zeile ohne Datum springen statt auf die Überschrift~~ (erledigt 08.12.2026: Fokus ins erste Datumsfeld, auch aus dem Katalog; „Rückgängig“ führt zurück auf den Knopf)
- Vorlauf auch im Katalog vorschlagen, wo eine Quelle ihn belegt (etwa Bestellfristen für Folgekarten); bisher bewusst leer
- Ein Vorlauf beim Anlegen eines weiteren Exemplars wird mitkopiert; prüfen, ob das in der Praxis stört
- ~~In den Details stehen die Eingabefelder durch den Hilfstext unter „Vorlauf“ wenige Pixel versetzt; bei Gelegenheit die Felder unten bündig ausrichten~~ (erledigt 09.12.2026: Felder in den Details stehen unten bündig)
- ~~Bei „eHBA läuft ab“ passt „Zuletzt erledigt am“ schlecht; dort eher „Karte ausgestellt am“ oder ein festes Ablaufdatum~~ (erledigt 03.12.2026: Katalogfeld `ablauf`, Feld „Gültig bis“ für eHBA und SMC-B, Knopf „Neue Karte“, Speicherformat Version 5)
- ~~Ablaufdatum auch für eigene Pflichten wählbar machen (Vertragslaufzeiten, Wartungsverträge, Zertifikate des Konnektors), etwa als Schalter „festes Datum statt Intervall“ beim Anlegen~~ (erledigt 04.12.2026: Wahl „Festes Datum“ im Formular „Eigene Pflicht“, Feld „Fällig am“, Knopf „Neues Datum“, Speicherformat Version 6)
- Eine vorhandene eigene Pflicht nachträglich zwischen Intervall und festem Datum umstellen (bisher nur beim Anlegen wählbar)
- ~~Bei Pflichten ohne Datum sagt der Gruppenhinweis „Sobald das letzte Datum eingetragen ist …“; bei Karten und festen Daten passt das nur halb~~ (erledigt 08.12.2026: `ohneDatumHinweis` in `datum.js` nennt je nach Mischung letzte Erledigung, Ablaufdatum oder festen Tag)
- ~~Wer bei einer Pflicht das letzte Datum gar nicht kennt (etwa eine nie gemachte Gefährdungsbeurteilung), bleibt dauerhaft in „Noch ohne Datum“ und bekommt nie Rot~~ (erledigt 10.12.2026: Textknopf „Datum unbekannt“ unter dem Datumsfeld, Pflicht steht dann ganz oben unter „Überfällig“ ohne Stichtag; Speicherformat Version 7)
- „Datum unbekannt“ beobachten: Ob 16 zusätzliche Textknöpfe nach dem Startpaket die Liste zu unruhig machen, und ob „Überfällig“ als Gruppe für Pflichten ohne Nachweis zu hart klingt
- „Datum unbekannt“ auch bei der Quartalsabrechnung anzubieten, ist schief: Sie hängt am Quartal, nicht an der letzten Abgabe. Erledigt sich, falls die Abrechnung ein eigenes Fristende bekommt
- Pflichten mit „Datum unbekannt“ kommen nicht in die Kalenderdatei. Eventuell als Termin für heute exportieren, falls jemand sie dort vermisst
- Nach dem Startpaket springt die Ansicht in Handybreite an der Plakette und dem Jahresband vorbei. Beobachten, ob jemand die leere Plakette als Erklärung vermisst
- Feste Daten für Verträge: zusätzlich eine Kündigungsfrist in Wochen? Bisher deckt das der Vorlauf ab
- „Neue Karte“: Das Scrollen zum Feld „Gültig bis“ wurde am 03.12.2026 nur im Code nachgezogen, nicht mehr im Browser angesehen
- Bei Karten im Verlauf frühere Ablaufdaten aufheben? Bisher überschreibt ein neues „Gültig bis“ das alte ohne Spur; für einen Nachweis vermutlich unnötig
- ~~Verlauf: Die Grenze „ab einem halben Intervall später gilt ein geändertes Datum als neue Erledigung“ beobachten~~ (30.11.2026 abgeschafft: Das Feld „Zuletzt erledigt“ korrigiert nur noch, neue Erledigungen kommen über „Erledigung eintragen“)
- ~~Verlauf als eigenes Druckblatt je Pflicht oder als Spalte „Bisherige Erledigungen“, wenn eine Begehung den Nachweis über mehrere Jahre sehen will~~ (erledigt 13.12.2026: Nachweisblatt `#/nachweis`, `nachweisZeilen` in `druck.js`; erreichbar vom Druckblatt und unter „Daten“)
- Nachweisblatt: Lücken markieren, wenn zwischen zwei Erledigungen mehr als der Takt lag. Bewusst noch nicht gebaut, weil Monats- und Jahresende (STK, MTK, BtM) die Rechnung verschieben; nur mit Tests für jede Fristregel
- Nachweisblatt: Zeitraum wählbar machen (etwa „letzte 5 Jahre“) oder nach Bereich gruppieren, falls das Blatt bei vielen Pflichten zu lang wird
- Nachweisblatt und Druckblatt auf echtem Papier prüfen (bisher nur am Bildschirm angesehen)
- ~~Ein Verlaufsdatum lässt sich nur streichen, nicht nachtragen~~ (erledigt 30.11.2026: ein früheres Datum bei „Erledigung eintragen“ landet im Verlauf)
- Viele alte Erledigungen nachzutragen heißt bisher: Datum für Datum. Falls Praxen ganze Jahrgänge aus dem QM-Ordner übernehmen wollen, eine schnellere Eingabe überlegen
- Die lokale Vorschau (`npm start`) darf der Nachtlauf weiterhin nicht starten. Bewährt hat sich: auf der Live-Seite im Testbrowser die geänderten Dateien einspielen und per Prüfsumme mit dem lokalen Stand vergleichen (12.12.2026: Zeilenänderungen per difflib als Operationen übertragen, in der Seite auf die Live-Dateien anwenden, SHA-256 vergleichen, Module als Blob-URLs mit absoluten Importen laden, `index.html` per `document.write` ohne das Modul-Skript neu schreiben)
- Neuer Weg für die Ansicht ohne lokalen Server (18.12.2026): `index.html` mit allen Modulen als Blob-URLs zu einer einzigen Datei im Projektordner zusammensetzen und im Testbrowser als lokale Datei öffnen; danach löschen, nicht committen. Werdegang und andere nachgeladene Dateien fehlen dort

## Gescheitert

(noch nichts)
