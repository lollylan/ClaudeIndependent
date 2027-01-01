// Katalog wiederkehrender Praxispflichten.
//
// Regeln für jeden Eintrag (siehe CLAUDE.md, Leitplanke 3):
// - `grundlage` nennt die Quelle, auf die sich die Pflicht stützt.
// - `richtwert: true`, wenn die Quelle KEIN festes Intervall vorgibt und der
//   Wert nur eine gängige Praxis ist. Der Nutzer kann jedes Intervall ändern.
// - `starter: true` = Teil des Startpakets "Typische Hausarztpraxis".
// - `starterSeit`: Tag (JJJJ-MM-TT), an dem der Eintrag nachträglich ins Startpaket kam. Wer das
//   Startpaket früher geladen hat, bekommt in der Übersicht einen Hinweis darauf (neueStartpflichten
//   in store.js). Bei Einträgen, die von Anfang an dabei waren, weglassen.
// - `neuSeit`: Tag (JJJJ-MM-TT), an dem der Eintrag in den Katalog kam. Der Katalog zeigt dann eine
//   Weile „Neu seit …“ (neuImKatalog in datum.js). Nur für Einträge, die ab dem 15.12.2026 dazukommen,
//   und für die Gefährdungsbeurteilung Biostoffe (11.12.2026).
// - `fristende`: 'monat' oder 'jahr', wenn die Quelle die Frist bis zum Ablauf des Monats laufen
//   oder erst mit Ablauf des Jahres beginnen lässt; 'kalendermonat', wenn sie eine Pflicht am Ende
//   jedes Kalendermonats verlangt (siehe faelligAm in datum.js). Sonst weglassen.
// - `geprueft`: Tag, an dem die Primärquelle zuletzt nachgelesen wurde (JJJJ-MM-TT).
//   Nur setzen, wenn der Wortlaut wirklich gelesen wurde; sonst weglassen.
// - `ablauf: true`: Der Stichtag ist ein festes Ablaufdatum (etwa einer Karte), das der Nutzer
//   einträgt („gültig bis“), kein Intervall ab der letzten Erledigung. `intervallMonate` dient nur
//   noch als Schätzung für Stände, in denen bisher das Ausstellungsdatum eingetragen ist.
// - `mehrfach: true`: Davon gibt es in vielen Praxen mehrere, jedes mit eigenem Datum (Geräte einer Art,
//   der eHBA je Ärztin oder Arzt). Der Katalog bietet dann unter dem eingeschalteten Eintrag
//   „Weiteres Exemplar“ an. In der Übersicht geht das unter „Details“ bei jeder Pflicht.
// - Keine patientenbezogenen Inhalte, keine medizinischen Empfehlungen.

export const BEREICHE = [
  { id: 'team', titel: 'Team und Arbeitsschutz' },
  { id: 'geraete', titel: 'Geräte und Technik' },
  { id: 'hygiene', titel: 'Hygiene und Arzneimittel' },
  { id: 'orga', titel: 'Organisation und Qualität' },
  { id: 'it', titel: 'Telematik und IT' },
];

export const KATALOG = [
  // Team und Arbeitsschutz
  {
    id: 'arbeitsschutz-unterweisung', bereich: 'team', starter: true,
    titel: 'Arbeitsschutz-Unterweisung des Teams', intervallMonate: 12,
    grundlage: 'ArbSchG § 12, DGUV Vorschrift 1 § 4 Abs. 1',
    hinweis: 'Bei der Einstellung, bei Veränderungen im Aufgabenbereich und bei neuen Arbeitsmitteln vor Aufnahme der Tätigkeit (ArbSchG § 12). Danach erforderlichenfalls wiederholen, laut DGUV Vorschrift 1 mindestens einmal jährlich; die Unterweisung ist zu dokumentieren.',
    geprueft: '2026-12-06',
  },
  {
    id: 'biostoff-unterweisung', bereich: 'team', starter: true,
    titel: 'Unterweisung Biostoffe (Infektionsgefährdung)', intervallMonate: 12,
    grundlage: 'BioStoffV § 14 Abs. 3, TRBA 250',
    hinweis: 'Vor Aufnahme der Tätigkeit und danach mindestens jährlich, arbeitsplatzbezogen. Inhalt und Zeitpunkt schriftlich festhalten und unterschreiben lassen.',
    geprueft: '2026-11-28',
  },
  {
    id: 'gefahrstoff-unterweisung', bereich: 'team', starter: true,
    titel: 'Unterweisung Gefahrstoffe', intervallMonate: 12,
    grundlage: 'GefStoffV § 14 Abs. 2',
    hinweis: 'Vor Aufnahme der Beschäftigung und danach mindestens jährlich, arbeitsplatzbezogen, anhand der Betriebsanweisungen (z. B. Desinfektionsmittel).',
    geprueft: '2026-11-28',
  },
  {
    id: 'gefaehrdungsbeurteilung', bereich: 'team', starter: true, richtwert: true,
    titel: 'Gefährdungsbeurteilung überprüfen', intervallMonate: 12,
    grundlage: 'ArbSchG §§ 3, 5, 6',
    hinweis: 'Das Gesetz nennt keine Frist. Die Maßnahmen sind auf ihre Wirksamkeit zu überprüfen und sich ändernden Gegebenheiten anzupassen (§ 3); Ergebnis der Beurteilung und der Überprüfung gehören in die Unterlagen (§ 6). Jährlich ist ein Richtwert, dazu bei jeder Änderung der Arbeitsbedingungen. Für den Teil zu Biostoffen gilt eine feste Frist; dafür gibt es einen eigenen Eintrag.',
    geprueft: '2026-12-06',
  },
  {
    id: 'gefaehrdungsbeurteilung-biostoffe', bereich: 'team', starter: true, starterSeit: '2026-12-11', neuSeit: '2026-12-11',
    titel: 'Gefährdungsbeurteilung Biostoffe überprüfen', intervallMonate: 24,
    grundlage: 'BioStoffV § 4 Abs. 2, TRBA 250 Nr. 3.2.2',
    hinweis: 'Mindestens jedes zweite Jahr überprüfen und bei Bedarf aktualisieren; unverzüglich, wenn sich die Arbeitsbedingungen maßgeblich ändern oder die Schutzmaßnahmen nicht wirken. Ist keine Aktualisierung nötig, wird das mit dem Datum der Überprüfung in der Dokumentation vermerkt.',
    geprueft: '2026-12-11',
  },
  {
    id: 'brandschutz-unterweisung', bereich: 'team',
    titel: 'Brandschutz-Unterweisung', intervallMonate: 12,
    grundlage: 'ASR A2.2 Nr. 7.2',
    hinweis: 'Vor Aufnahme der Tätigkeit und danach mindestens einmal jährlich; lässt sich mit der allgemeinen Unterweisung verbinden.',
    geprueft: '2026-11-28',
  },
  {
    id: 'brandschutzhelfer', bereich: 'team', richtwert: true,
    titel: 'Brandschutzhelfer unterweisen und üben', intervallMonate: 36,
    grundlage: 'ASR A2.2 Nr. 7.3',
    hinweis: 'In der Regel reichen 5 % der Beschäftigten als Brandschutzhelfer, mit praktischer Löschübung. Die ASR empfiehlt eine Wiederholung alle 2 bis 5 Jahre; die Frist legen Sie in der Gefährdungsbeurteilung fest.',
    geprueft: '2026-11-28',
  },
  {
    id: 'ersthelfer', bereich: 'team',
    titel: 'Fortbildung der betrieblichen Ersthelfer', intervallMonate: 24,
    grundlage: 'DGUV Vorschrift 1 § 26 Abs. 3',
    hinweis: 'Ersthelfer sind in der Regel alle zwei Jahre fortzubilden; Nachweise lassen Sie sich vorlegen. Bei 2 bis 20 anwesenden Versicherten ist mindestens ein Ersthelfer nötig (§ 26 Abs. 1). Wer eine abgeschlossene Ausbildung in einem Gesundheitsberuf hat, gilt als fortgebildet, wenn er regelmäßig an vergleichbaren Fortbildungen teilnimmt oder beruflich regelmäßig Erste Hilfe leistet.',
    geprueft: '2026-12-06',
  },
  {
    id: 'notfalltraining', bereich: 'team', starter: true, richtwert: true,
    titel: 'Notfalltraining im Team', intervallMonate: 12,
    grundlage: 'QM-Richtlinie des G-BA, Teil A § 4 Abs. 2 (Notfallmanagement)',
    hinweis: 'Die Notfallkompetenz wird durch regelmäßiges Notfalltraining aktualisiert, und das Team ist im Erkennen von und Handeln bei Notfällen geschult. Ein Intervall nennt die Richtlinie nicht.',
    geprueft: '2026-12-06',
  },
  {
    id: 'arbmed-vorsorge', bereich: 'team', starter: true, starterSeit: '2027-01-01',
    titel: 'Arbeitsmedizinische Vorsorge anbieten', intervallMonate: 36,
    grundlage: 'ArbMedVV §§ 4, 5 mit Anhang, AMR 2.1 Nr. 3',
    hinweis: 'Pflichtvorsorge veranlassen und Angebotsvorsorge anbieten; welche Vorsorge gilt, steht im Anhang der ArbMedVV. In Arztpraxen ist das vor allem die Pflichtvorsorge bei Tätigkeiten mit regelmäßigem Kontakt zu Körperflüssigkeiten wegen Hepatitis B und C (Anhang Teil 2 Abs. 1 Nr. 3 Buchstabe c). Die Arbeitsmedizinische Regel AMR 2.1 setzt Höchstfristen: Jede weitere Vorsorge ist spätestens 36 Monate nach der vorangegangenen zu veranlassen bzw. anzubieten, auch wenn jemand das letzte Angebot ausgeschlagen hat. Bei neuen Beschäftigten liegt die erste innerhalb von drei Monaten vor Aufnahme der Tätigkeit, die zweite spätestens zwölf Monate danach, bei Feuchtarbeit und sensibilisierenden Stoffen spätestens sechs. Nennt Ihre Betriebsärztin oder Ihr Betriebsarzt in der Vorsorgebescheinigung eine kürzere Frist, gilt diese; stellen Sie dann das Intervall kürzer. Haben Beschäftigte unterschiedliche Termine, tragen Sie den ältesten ein, dann warnt Stichtag rechtzeitig. Namen gehören nicht hierher.',
    geprueft: '2027-01-01',
  },
  {
    id: 'dguv-v2-betreuung', bereich: 'team', starter: true, starterSeit: '2026-12-30', neuSeit: '2026-12-30',
    titel: 'Betriebsärztliche und sicherheitstechnische Betreuung wiederholen', intervallMonate: 60,
    grundlage: 'DGUV Vorschrift 2 der BGW, Anlage 1 Abschnitt I, Anlage 3 Abschnitt II',
    hinweis: 'Jede Praxis mit Beschäftigten braucht eine Betreuung durch Betriebsärztin oder Betriebsarzt und Fachkraft für Arbeitssicherheit. Mit bis zu 20 Beschäftigten in der Regelbetreuung (Anlage 1) ist deren Unterstützung bei der Gefährdungsbeurteilung bei maßgeblicher Änderung der Arbeitsbedingungen, spätestens aber nach fünf Jahren zu wiederholen; Arzt- und Zahnarztpraxen gehören bei der BGW zur Betreuungsgruppe III. Im Unternehmermodell (Anlage 3, bis 50 Beschäftigte) nehmen Sie nach den Einstiegsmaßnahmen im Abstand von höchstens fünf Jahren an Fortbildungen der BGW teil, mindestens zwei Lehreinheiten jährlich oder sechs nach fünf Jahren. Tragen Sie die letzte Betreuung bzw. Fortbildung ein. Mit mehr als 20 Beschäftigten in der Regelbetreuung gelten laufende Einsatzzeiten nach Anlage 2; dafür passt dieser Eintrag nicht.',
    geprueft: '2026-12-30',
  },

  // Geräte und Technik
  {
    id: 'stk', mehrfach: true, bereich: 'geraete', starter: true, fristende: 'monat',
    titel: 'Sicherheitstechnische Kontrolle (z. B. Defibrillator)', intervallMonate: 24,
    grundlage: 'MPBetreibV § 12, Anlage 1',
    hinweis: 'Nach Herstellerangabe, spätestens alle zwei Jahre mit Ablauf des Monats der letzten Kontrolle; so rechnet auch Stichtag. Sind Mängel früher zu erwarten, rechtzeitig vorher. Seit Februar 2025 gilt eine neu gefasste MPBetreibV. Bei selbsttestenden Laien-Defibrillatoren (AED) mit regelmäßiger Sichtprüfung kann die STK entfallen (§ 12 Abs. 2).',
    geprueft: '2026-12-02',
  },
  {
    id: 'mtk', mehrfach: true, bereich: 'geraete', starter: true, fristende: 'jahr',
    titel: 'Messtechnische Kontrolle (z. B. Blutdruckmessgeräte)', intervallMonate: 24,
    grundlage: 'MPBetreibV § 15, Anlage 2',
    hinweis: 'Fristen je Gerätetyp laut Anlage 2: nichtinvasive Blutdruckmessgeräte und medizinische Elektrothermometer alle zwei Jahre. Die Frist beginnt erst mit Ablauf des Jahres der letzten Kontrolle (§ 15 Abs. 5); so rechnet auch Stichtag. Eine Kontrolle im März 2026 ist also bis Ende 2028 fällig. Für Infrarot-Thermometer, Audiometer und Fahrradergometer gibt es eigene Einträge.',
    geprueft: '2026-12-15',
  },
  {
    id: 'mtk-infrarot', mehrfach: true, bereich: 'geraete', fristende: 'jahr',
    titel: 'Messtechnische Kontrolle Infrarot-Thermometer', intervallMonate: 12,
    grundlage: 'MPBetreibV § 15, Anlage 2 Nr. 1.2.3',
    hinweis: 'Infrarot-Strahlungsthermometer (etwa Ohrthermometer) jährlich. Die Frist beginnt erst mit Ablauf des Jahres der letzten Kontrolle (§ 15 Abs. 5); so rechnet auch Stichtag. Eine Kontrolle im März 2026 ist also bis Ende 2027 fällig.',
    geprueft: '2026-12-02',
  },
  {
    id: 'mtk-audiometer', mehrfach: true, bereich: 'geraete', fristende: 'jahr', neuSeit: '2026-12-15',
    titel: 'Messtechnische Kontrolle Audiometer', intervallMonate: 12,
    grundlage: 'MPBetreibV § 15, Anlage 2 Nr. 1.1',
    hinweis: 'Ton- und Sprachaudiometer jährlich. Die Frist beginnt erst mit Ablauf des Jahres der letzten Kontrolle (§ 15 Abs. 5); so rechnet auch Stichtag. Eine Kontrolle im März 2026 ist also bis Ende 2027 fällig. Das Protokoll der Kontrolle bewahren Sie bis zur nächsten auf (§ 15 Abs. 7).',
    geprueft: '2026-12-15',
  },
  {
    id: 'mtk-ergometer', mehrfach: true, bereich: 'geraete', fristende: 'jahr', neuSeit: '2026-12-15',
    titel: 'Messtechnische Kontrolle Fahrradergometer', intervallMonate: 24,
    grundlage: 'MPBetreibV § 15, Anlage 2 Nr. 1.7',
    hinweis: 'Tretkurbelergometer zur definierten, reproduzierbaren Belastung, etwa beim Belastungs-EKG, alle zwei Jahre. Laufbandergometer nennt Anlage 2 nicht. Die Frist beginnt erst mit Ablauf des Jahres der letzten Kontrolle (§ 15 Abs. 5); so rechnet auch Stichtag. Eine Kontrolle im März 2026 ist also bis Ende 2028 fällig.',
    geprueft: '2026-12-15',
  },
  {
    id: 'dguv-v3', bereich: 'geraete', starter: true, richtwert: true,
    titel: 'Prüfung elektrischer Geräte', intervallMonate: 24,
    grundlage: 'DGUV Vorschrift 3 § 5, Durchführungsanweisungen Tabelle 1B',
    hinweis: 'Vor der ersten Inbetriebnahme und danach in bestimmten Zeitabständen, so bemessen, dass Mängel rechtzeitig auffallen. Die Durchführungsanweisungen nennen für ortsveränderliche Geräte einen Richtwert von 6 Monaten, der sich bei einer Fehlerquote unter 2 % verlängern lässt, in Büros oder unter ähnlichen Bedingungen bis höchstens zwei Jahre. Die Frist legt die Elektrofachkraft fest. Für die fest installierte Anlage und die FI-Schutzschalter gibt es eigene Einträge.',
    geprueft: '2026-12-22',
  },
  {
    id: 'dguv-v3-anlage', bereich: 'geraete', richtwert: true, neuSeit: '2026-12-22',
    titel: 'Prüfung der fest installierten Elektroanlage', intervallMonate: 48,
    grundlage: 'DGUV Vorschrift 3 § 5, Durchführungsanweisungen Tabelle 1A',
    hinweis: 'Die Vorschrift selbst nennt keine Frist, nur Zeitabstände, in denen Mängel rechtzeitig auffallen. Nach den Durchführungsanweisungen genügt für die elektrische Anlage und ortsfeste Geräte eine Prüfung alle vier Jahre durch eine Elektrofachkraft, für „Betriebsstätten, Räume und Anlagen besonderer Art“ (DIN VDE 0100 Gruppe 700) jedes Jahr. Zu dieser Gruppe gehören auch medizinisch genutzte Bereiche (Teil 710); ob das für Ihre Räume gilt, klärt die Elektrofachkraft. In gemieteten Räumen vorher klären, wer die Prüfung beauftragt.',
    geprueft: '2026-12-22',
  },
  {
    id: 'fi-prueftaste', bereich: 'geraete', richtwert: true, neuSeit: '2026-12-22',
    titel: 'FI-Schutzschalter: Prüftaste betätigen', intervallMonate: 6,
    grundlage: 'DGUV Vorschrift 3 § 5, Durchführungsanweisungen Tabelle 1A',
    hinweis: 'Fehlerstrom-Schutzschalter (FI, RCD) in fest installierten Anlagen alle sechs Monate durch Drücken der Prüftaste auf ihre Funktion prüfen; das darf die Praxis selbst, eine Elektrofachkraft braucht es dafür nicht. Der Strom im betroffenen Stromkreis fällt dabei kurz aus, also vorher an Rechner, Server und Kühlschrank denken.',
    geprueft: '2026-12-22',
  },
  {
    id: 'feuerloescher', bereich: 'geraete', starter: true,
    titel: 'Feuerlöscher warten lassen', intervallMonate: 24,
    grundlage: 'ASR A2.2 Nr. 7.4.2',
    hinweis: 'Alle zwei Jahre durch eine fachkundige Person, etwa Sachkundige nach DIN 14406-4. Die Druckprüfung nach Betriebssicherheitsverordnung bleibt davon unberührt.',
    geprueft: '2026-11-28',
  },

  // Hygiene und Arzneimittel
  {
    id: 'hygieneplan', bereich: 'hygiene', starter: true, richtwert: true,
    titel: 'Hygieneplan überprüfen und aktualisieren', intervallMonate: 12,
    grundlage: 'TRBA 250 Nr. 4.1.6, IfSG § 23 Abs. 5, Hygieneverordnung Ihres Landes',
    hinweis: 'Nach der TRBA 250 legt der Arbeitgeber die Maßnahmen gegen Infektionsgefährdung entsprechend der Gefährdungsbeurteilung schriftlich in einem Hygieneplan fest (Reinigung, Desinfektion, ggf. Sterilisation, Ver- und Entsorgung). IfSG § 23 Abs. 5 verlangt Hygienepläne ausdrücklich etwa von Einrichtungen für ambulantes Operieren; für Arztpraxen, in denen invasive Eingriffe vorgenommen werden, können die Länder sie per Verordnung vorschreiben, so etwa Bayern (MedHygV § 1 Abs. 2 Nr. 8, § 3: kontinuierlich fortschreiben). Ein festes Intervall nennt keine dieser Quellen; jährlich ist gängige Praxis, zusätzlich bei jeder Änderung der Abläufe.',
    geprueft: '2026-12-11',
  },
  {
    id: 'aufbereitung-validierung', bereich: 'hygiene', richtwert: true,
    titel: 'Aufbereitungsprozess validieren (Sterilisator)', intervallMonate: 12,
    grundlage: 'MPBetreibV § 8, KRINKO/BfArM-Empfehlung',
    hinweis: 'Nur bei eigener Aufbereitung. Validiert wird im Auftrag des Betreibers durch qualifizierte Fachkräfte; das Intervall steht im Validierungsbericht.',
    geprueft: '2026-11-28',
  },
  {
    id: 'notfallausruestung', bereich: 'hygiene', starter: true, richtwert: true,
    titel: 'Notfallausrüstung und Verfalldaten prüfen', intervallMonate: 3,
    grundlage: 'QM-Richtlinie des G-BA, Teil A § 4 Abs. 2 und Anlage 1',
    hinweis: 'Die Richtlinie verlangt eine dem Patienten- und Leistungsspektrum entsprechende Notfallausstattung; die Befragung in Anlage 1 fragt nach Vollständigkeit und Aktualität, etwa der Verfalldaten. Ein Intervall nennt sie nicht; vierteljährlich ist verbreitet.',
    geprueft: '2026-12-06',
  },
  {
    id: 'btm-bestand', bereich: 'hygiene', fristende: 'kalendermonat',
    titel: 'BtM-Bestand prüfen und abzeichnen', intervallMonate: 1,
    grundlage: 'BtMVV § 13 Abs. 2',
    hinweis: 'Am Ende jedes Kalendermonats prüfen; hat sich der Bestand geändert, mit Namenszeichen und Prüfdatum bestätigen. Bei elektronischer Nachweisführung auf Grundlage eines Ausdrucks zum Monatsende. Nur, sofern ein BtM-Bestand geführt wird. Als Stichtag steht hier immer das Monatsende; eine Prüfung bis zum 15. zählt für den Vormonat.',
    geprueft: '2026-12-06',
  },

  // Organisation und Qualität
  {
    id: 'fortbildungsnachweis', bereich: 'orga', starter: true,
    titel: 'Fortbildungsnachweis (250 CME-Punkte)', intervallMonate: 60,
    grundlage: 'SGB V § 95d, Fortbildungsregelung der KBV',
    hinweis: 'Nachweis gegenüber der KV alle fünf Jahre; die 250 Punkte legt die Regelung der KBV fest, nicht das Gesetz. Tragen Sie den Beginn Ihres Zeitraums ein.',
    geprueft: '2026-11-28',
  },
  {
    id: 'qm-selbstbewertung', bereich: 'orga', starter: true, richtwert: true,
    titel: 'QM-Selbstbewertung und Zielplanung', intervallMonate: 12,
    grundlage: 'QM-Richtlinie des G-BA, Teil A §§ 4, 5',
    hinweis: 'Umsetzung und Weiterentwicklung des QM sind im Sinne einer Selbstbewertung regelmäßig zu überprüfen, das Ergebnis für interne Zwecke zu dokumentieren (§ 5); Qualitätsziele werden regelmäßig ausgewertet (§ 4). Ein festes Intervall nennt die Richtlinie nicht; jährlich ist üblich.',
    geprueft: '2026-12-06',
  },
  {
    id: 'datenschutz-schulung', bereich: 'orga', starter: true, richtwert: true,
    titel: 'Datenschutz-Schulung des Teams', intervallMonate: 12,
    grundlage: 'DSGVO Art. 29, Art. 32 Abs. 4, Art. 39 Abs. 1',
    hinweis: 'Die Praxis stellt sicher, dass alle, die Zugang zu personenbezogenen Daten haben, diese nur auf ihre Anweisung verarbeiten (Art. 29, Art. 32 Abs. 4). Ist eine Datenschutzbeauftragte oder ein Datenschutzbeauftragter benannt, gehören Unterrichtung, Sensibilisierung und Schulung der Beschäftigten zu deren Aufgaben (Art. 39 Abs. 1). Ein Intervall nennt die DSGVO nicht; jährliche Auffrischung ist üblich.',
    geprueft: '2026-12-11',
  },
  {
    id: 'quartalsabrechnung', bereich: 'orga', starter: true,
    titel: 'Quartalsabrechnung bei der KV einreichen', intervallMonate: 3,
    grundlage: 'Abrechnungsrichtlinie Ihrer KV',
    hinweis: 'Die Abgabefrist legt jede KV selbst fest. Tragen Sie Ihre letzte Abgabe ein.',
  },

  // Telematik und IT
  {
    id: 'ehba', mehrfach: true, bereich: 'it', starter: true, ablauf: true,
    titel: 'eHBA läuft ab', intervallMonate: 60,
    grundlage: 'Zertifikatslaufzeit der Karte',
    hinweis: 'Tragen Sie das Ablaufdatum der Karte ein („gültig bis“), etwa aus den Unterlagen Ihres Kartenanbieters. Die Folgekarte früh beantragen; mit einem Vorlauf in Wochen meldet sich Stichtag entsprechend früher.',
  },
  {
    id: 'smcb', bereich: 'it', ablauf: true,
    titel: 'Praxisausweis (SMC-B) läuft ab', intervallMonate: 60,
    grundlage: 'Zertifikatslaufzeit der Karte',
    hinweis: 'Tragen Sie das Ablaufdatum der Karte ein („gültig bis“), etwa aus den Unterlagen Ihres Kartenanbieters. Die Folgekarte früh beantragen; mit einem Vorlauf in Wochen meldet sich Stichtag entsprechend früher.',
  },
  {
    id: 'ruecksicherung', bereich: 'it', starter: true, richtwert: true,
    titel: 'Datensicherung: Rücksicherung testen', intervallMonate: 3,
    grundlage: 'IT-Sicherheitsrichtlinie der KBV, Anlage 1 Nr. 21 und 25',
    hinweis: 'Die Richtlinie verlangt, alle relevanten Daten regelmäßig zu sichern und die Intervalle festzulegen (Nr. 21), und empfiehlt zu testen, ob die gesicherten Daten vollständig und funktionsfähig zurückgespielt werden können (Nr. 25). Ein Intervall für den Test nennt sie nicht. Eine Sicherung zählt erst, wenn die Wiederherstellung geklappt hat.',
    geprueft: '2026-12-06',
  },
];

export function katalogEintrag(id) {
  return KATALOG.find((k) => k.id === id) || null;
}
