function toolkitExpandWriterTemplate(id, content) {
  const continuations = {
    "writer-forschung": () => [
      hc(1, "Anhang zur Erhebung"),
      hc(2, "Beobachtungsbogen"),
      Mi("Vor Beginn steht die beobachtende Person neben dem Eingang. Sie liest jeder Testperson denselben Auftrag vor und startet die Stoppuhr beim ersten Schritt in die Halle. Bei einer Rückfrage erfasst sie den Ort und die Frage, bevor sie den Weg erklärt."),
      lE(["Merkmal", "Erfassung"], [
        ["Ausgangslage", "Beobachtete Beschilderung, Datum und Zeitfenster"],
        ["Wegentscheidung", "Erster Abzweig am Pfeiler und ein möglicher Richtungswechsel"],
        ["Rückfrage", "Ja oder nein. Bei Ja den Ort und die Frage in Stichworten notieren."],
        ["Ankunft", "Zeit vom Start bis zum Betreten des Lesesaals"],
      ], [170, 354]),
      hc(2, "Plan für den Vergleich"),
      Mi("Beim nächsten Termin wechseln die Varianten vor und nach der vollen Stunde. In den beiden späteren Zeitfenstern beginnt die Reihenfolge umgekehrt. So sehen wir beide Varianten sowohl bei ruhigem als auch bei stärkerem Besuchsaufkommen."),
      Mi("Die Auswertung berichtet, wie viele Personen selbstständig ankamen, und zeigt die Spannweite der Wegezeiten. Abgebrochene Wege stehen mit Begründung separat in der Tabelle."),
    ],
    "writer-angebot": () => [
      hc(1, "Leistungsumfang und Übergabe"),
      hc(2, "Lieferliste"),
      lE(["Lieferung", "Umfang", "Freigabe"], [
        ["Leitsystem", "Schrift, drei Zonenfarben und Pfeilformen", "Verein bestätigt den Entwurf vor dem Satz."],
        ["Wegweiser", "Zwölf Motive in den vereinbarten Endformaten", "Ortsnamen und Pfeilrichtungen gemeinsam prüfen."],
        ["Druckdaten", "Ein PDF pro Schild mit 3 mm Beschnitt", "Druckerei bestätigt Endformat und Material vor Produktion."],
      ], [122, 185, 217]),
      hc(2, "Angaben für den Satz"),
      Mi("Je Schild benötigt das Atelier einen eindeutigen Dateinamen, den genauen Zieltext, eine Pfeilrichtung und das Endformat. Ein gemeinsamer Lageplan zeigt, aus welcher Richtung die Gäste das Schild sehen."),
      hc(2, "Freigabe und Korrekturen"),
      Mi("Bitte kennzeichnen Sie Korrekturen direkt in der Prüffassung und geben Sie die zwölf Motive gemeinsam frei. Ändert sich nach der Freigabe ein Ziel oder ein Format, stimmen wir den zusätzlichen Aufwand vor der Umsetzung ab."),
    ],
    "writer-projektbrief": () => [
      hc(1, "Test und Übergabe am Westkai"),
      hc(2, "Gehprobe"),
      Mi("Zwei Personen gehen unabhängig voneinander vom Werfttor zum Südkai. Eine startet am QR-Code, die andere gibt die Kurzadresse ab. Vor jeder Station notieren sie, ob Audio und Transkript eindeutig zuzuordnen sind."),
      lE(["Prüfpunkt", "Bestanden, wenn …", "Zuständig"], [
        ["Zugang", "Kurzadresse und QR-Code führen zur passenden Station.", "Gestaltung"],
        ["Audio", "Ton ist verständlich. Start und Pause sind per Tastatur bedienbar.", "Tonredaktion"],
        ["Transkript", "Der Text enthält alle gesprochenen Beiträge und die Sprecherwechsel.", "Archiv"],
        ["Tafel", "Der Stationsname ist vom vorgesehenen Standpunkt gut lesbar.", "Projektleitung"],
      ], [105, 259, 160]),
      hc(2, "Material für den Betrieb"),
      Mi("Das Archiv übernimmt die Audiodateien, Transkripte, Druckdaten und Freigaben gemeinsam. Eine Liste ordnet jeder Station Dateinamen, Kurzadresse und Standort zu. Die Projektleitung hält fest, wer technische oder redaktionelle Korrekturen nach der Eröffnung übernimmt."),
    ],
  };
  const next = continuations[id];
  return next ? [...content, {type: "pageBreak"}, ...next()] : content;
}

function toolkitPdfTemplateFollowUp(id) {
  const pages = {
    "pdf-abnahme": {
      title: "Abweichungen und Übergabe",
      intro: "Dokumentieren Sie offene Punkte und die vereinbarte Nachprüfung.",
      fields: ["Abweichung oder fehlendes Ergebnis", "Maßnahme und Zuständigkeit", "Frist zur Nachprüfung"],
      checks: ["Übergabe unter Vorbehalt vereinbart", "Nachprüfung bestätigt"],
      notes: "Entscheidung und Bestätigung",
    },
    "pdf-veranstaltung": {
      title: "Ablauf am Veranstaltungstag",
      intro: "Halten Sie die wichtigsten Zeiten und Kontakte für das Team fest.",
      fields: ["Aufbau und Schlüsselübergabe", "Einlass und Programmbeginn", "Abbau und Rückgabe"],
      checks: ["Vertretung eingewiesen", "Kontakt für Störungen hinterlegt"],
      notes: "Rufnummern und Anlaufstellen",
    },
  };
  return pages[id];
}

function toolkitPresentTemplateAppendix(id) {
  const appendices = {
    "present-depot-choice": () => g2("STANDORT   /   RISIKEN", "Was klären wir vor der Unterschrift?",
      "Die Standortempfehlung bleibt bestehen, solange diese drei Bedingungen erfüllt sind. Zuständigkeiten und Grenzen vor dem Mietgespräch mit dem Betrieb abstimmen.",
      ["Offener Punkt", "Nachweis", "Zuständig"], [
        ["Zufahrt am Morgen", "Nutzungszeiten und Durchfahrt schriftlich bestätigen", "Betrieb"],
        ["Ladefläche bei Regen", "Überdachung und Rampen im Vertrag festhalten", "Vermietung"],
        ["Zusätzliche Umbaukosten", "Angebot getrennt von der Monatsmiete prüfen", "Finanzen"],
      ]),
    "present-research": () => uE("FELDSTUDIE   /   NACHVOLLZIEHBARKEIT", "Was kommt in die Datendokumentation?",
      "Für den Anhang bleiben Beobachtung, Interpretation und Unsicherheit auffindbar. Die Veröffentlichung zeigt nur anonymisierte Auszüge.",
      [
        ["PROTOKOLL", "Zeit und Ort", "Beobachtungen mit Zeitmarken und Wegpunkten versehen."],
        ["AUSWERTUNG", "Deutung", "Zwei Personen prüfen dieselben Auszüge und halten Abweichungen fest."],
        ["ANHANG", "Grenzen", "Abbrüche und fehlende Beobachtungen getrennt dokumentieren."],
      ]),
    "present-portfolio": () => g2("RAUMZEICHEN   /   PRODUKTION", "Drei Angaben zum fertigen Abzug",
      "Die technische Seite ergänzt die Entwurfsansichten. Bei einer veröffentlichten Serie die Beispielwerte durch die Angaben des tatsächlich gezeigten Abzugs ersetzen.",
      ["Merkmal", "Angabe für den Abzug"], [
        ["Format und Papier", "500 × 700 mm, ungestrichenes Papier"],
        ["Druck", "Vier separat angelegte Volltonplatten"],
        ["Bildnachweis", "Fotografie, Druckwerkstatt und Jahr des gezeigten Abzugs"],
      ]),
  };
  return appendices[id]?.();
}
