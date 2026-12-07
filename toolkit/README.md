# Kulinna Toolkit 0.40.0

Das Toolkit gibt es als eigenständige HTML-Datei und als Windows-x64-Setup. [Im Browser öffnen](https://tools.kulinna.art/toolkit/studio/) · [Downloads](https://tools.kulinna.art/toolkit/updates/)

- Documents zeigt die Arbeitsfläche und App-Vorstellung gemeinsam im Fenster. Die Dokumentliste und der Explorer für Dateien, Ordner und Projekte haben eigene Scrollbereiche. Die App-Vorstellung nutzt durchgehend das Layout von Present. Die Animation pausiert bei Hover und läuft danach weiter.
- Der Tiefen-Shader der App-Übersichten beschleunigt dezente Partikel zur abgedunkelten Mitte. Vor der Textfläche blenden die Partikel aus. Bei reduzierter Bewegung und ohne WebGL erscheint ein statischer Verlauf.
- `Strg+T` öffnet die Befehlssuche, `Strg+,` die Einstellungen. `Strg+D` und `Strg+J` duplizieren markierten Text oder ausgewählte Objekte. Bei wiederholtem Objektduplizieren übernimmt die nächste Kopie die Verschiebung, Skalierung und Drehung der vorigen Kopie.
- Die Werkzeugleiste eines Editors hält beim Tabwechsel ihre Höhe und verwendet vorhandene Messwerte wieder. Auf kleinen Flächen lässt sie sich bei Bedarf intern scrollen.
- „Einstellungen → Oberfläche → Zoom“ skaliert die Bedienoberfläche. Der Dokumentzoom ist über die Editorsteuerung, Strg+Mausrad und Strg++ oder Strg+− erreichbar. Den Rundgang startet „Oberfläche kennenlernen“. Die Einstellungssuche springt zum passenden Schalter. In geöffneten Einstellungen setzt Strg+F den Fokus in die Suche. Automatische Bewegung auf Übersichtsseiten lässt sich getrennt von den kurzen Bedienanimationen ausschalten.
- `Strg+F` öffnet die Dateinamensuche auf Übersichtsseiten. In Code markiert die Auswahl auch einzelne Zeilen deutlich.
- Beim schnellen Schließen bleiben verworfene Änderungen im Papierkorb wiederherstellbar. `Strg+W` gefolgt von `Strg+S` speichert und schließt.
- Die Vorlagenübersicht baut zunächst die gewählte App auf und lädt sichtbare Vorschaubilder nach. Die Vorschau verwendet die Farben der Vorlage. Write nutzt bei ungestalteten Vorlagen den Kulinna-Markenstandard. Mehrere Write- und PDF-Vorlagen sowie ausgewählte Präsentationen haben zusätzliche Seiten oder Folien. Vorschaubilder sind frei von Wasserzeichen.
- References öffnet direkt die Quellenverwaltung. Rechnungen zeigen kopierbare Firmendaten.
- Windows startet zuerst Documents. App-Übersichten können dort geöffnet werden. Sobald ein Dokument startet, erhält seine App ein eigenes Fenster. Erneutes Öffnen derselben Datei aktiviert das vorhandene Dokument. Ein Rechtsklick startet eine App auch eigenständig mit eigener Fenstergruppe und getrennten offenen Dokumenten.
- „Offene Docs“ hält die gewählte Reihenfolge und die Namen bereits aufgeklappter Tabs sichtbar, solange die Maus über einem Dokument bleibt. Eine Sekunde nach dem Verlassen klappen sie gemeinsam zu. Das Plus sitzt hinter dem letzten Tab. Eine App-Schaltfläche öffnet per Doppelklick ihre Übersicht.
- Documents und App-Übersichten zeigen App-Icon, Dateiname und Endung getrennt. Die Inhaltsvorschau erscheint bei Hover oder Tastaturfokus. Der Toolkit-Thumbnailhandler ergänzt unterstützte lokale Explorer-Vorschauen unten links um das App-Icon. Ohne Thumbnail kann der Explorer das Dateityp-Icon anzeigen.
- Die Vorlesefunktion startet aus dem Kontextmenü am Beginn der Markierung und liest über das markierte Stück hinaus. Der Editor bleibt dabei bedienbar. Über „Erweitert“ kannst du die Sprache einstellen und MP3 lokal exportieren. PDFs brauchen eine Textebene. [Audio-Komponenten](speech/README.md)
- Write synchronisiert Minimal und Extended. Extended übernimmt Inhaltsverzeichnisse aus Write. Der Kontextbefehl springt zwischen Text und LaTeX und ordnet lesbaren PDF-Text bei eindeutiger Übereinstimmung der Quelle zu. Write-Ansicht und Minimal-PDF lassen sich getrennt exportieren. Komplexe TeX-Befehle benötigen eine lokale TeX-Engine.
- „Exportieren“ wählt Format und Optionen vor dem Speicherort. In Windows öffnet anschließend der Explorer-Dialog. Jede App merkt sich Format und Optionen des letzten abgeschlossenen Exports. Der Exportverlauf in Documents zeigt die jüngsten Dateien und unterstützt die Dateinamensuche und den App-Filter. Write exportiert auch als Klartext. Die Datei-Menüs bieten „Drucken“.
- Für bereits dem Toolkit zugeordnete Importformate kann Setup ein Symbol direkt für die Dateiendung hinterlegen. Bei einem späteren Wechsel der Standard-App prüft ein erneutes Setup diese Symbolzuordnung und räumt alte Toolkit-Einträge auf. Die gewählte Standard-App bleibt Sache von Windows.
- Neue Dateien verwenden `.kcode`, `.kpdf`, `.kstd`, `.kpresent` und `.krech-archive`. Die bisherigen Endungen bleiben für das Öffnen vorhandener Projekte gültig. Normale PDF-Dateien behalten `.pdf`.
- Das Toolkit prüft bei Internetverbindung beim Start, falls der letzte Check mindestens eine Stunde zurückliegt, und anschließend einmal pro Stunde auf Updates. Documents zeigt verfügbare Versionen oben als schließbare Kachel. In den Einstellungen findest du die manuelle Abfrage und den Einstieg in die Windows-Standard-App-Zuordnung.
- Die Kontoprüfung bekommt pro lokalem Kalendertag eine zufällige Minute. Offene Fenster im selben Profil teilen sich den Termin. Einen verpassten Termin holt das Toolkit bei bestehender Verbindung nach. Ausfälle des Prüfdienstes beenden eine noch gültige Sitzung nicht.
- Die Versionsnummer neben der Wortmarke gehört zur geöffneten Oberfläche. Die Update-Abfrage vergleicht sie mit dem passenden Browser- oder Windows-Release.

## Automatisches Speichern und Versionsverlauf

Die Einstellungen unter „Dokumente“ steuern das automatische Speichern, das Intervall für Sicherungen und ihre Aufbewahrung. Standardmäßig ist das automatische Speichern an. Das Toolkit legt bei Änderungen stündlich eine Sicherung an und bewahrt sie sieben Tage auf. Über das Uhrsymbol in der Dokumentleiste kannst du Sicherungen mit der aktuellen Fassung vergleichen und vollständig wiederherstellen. Der Vergleich markiert Inhalte, die bei der Wiederherstellung entfallen, zurückkehren oder ihre Position wechseln.

## KI-Quellensuche in References

Der „Quellenfinder“ prüft in einem Durchgang DOI, ISBN, PDF-Angaben und Bilddateien. Für den Bildabgleich sendet References die SHA-1-Prüfsumme an Wikimedia Commons. Die OpenAI-Websuche folgt bei eingerichteter KI-Suche, wenn die anderen Prüfungen keine Fundstelle liefern. Der Bestätigungsdialog schlägt vor, einen neuen API-Schlüssel in diesem Toolkit-Profil zu speichern. Ohne Häkchen gilt er bis zum Schließen des Fensters.

Die KI-Suche nutzt Publikationsangaben sowie bei PDFs den Dateinamen und einen kurzen Auszug der ersten Seite. Notizen und importierte Textauszüge werden bei aktivierter Option berücksichtigt. Der geschätzte Fortschritt steigt in kleinen Schritten. Während der KI-Phase verlangsamt er sich an einer pro Suche gewählten Schwelle zwischen 70 und 85 Prozent. „Quelle übernehmen“ trägt den gewählten Fund ein. Du kannst die Fundstelle zuerst prüfen oder bei ausbleibendem Treffer weitere Hinweise eingeben und erneut suchen. [OpenAI Websuche](https://developers.openai.com/api/docs/guides/tools-web-search)

## Kommentare und Documents

Der letzte Reiter „Erweitert“ öffnet eine Seitenleiste mit den Gruppen Dokument, Bearbeiten und Ansicht. Das Panel verschiebt den Editor sanft und sitzt auf schmalen Bildschirmen unten. Bei reduzierter Bewegung erfolgt der Wechsel direkt. Die Statusleiste lässt sich auch per Rechtsklick bearbeiten. Die zentralen Zeichenpaar-Schalter liegen unter „Einstellungen → Bearbeiten“ und gelten für die gewählte App oder für alle Apps.

„Kommentieren“ im Kontextmenü hängt einen Hinweis an eine Textstelle, ein Objekt, eine Tabellenzelle, eine PDF-Textstelle oder einen anderen unterstützten Anker. Beim Überfahren der Markierung erscheint eine Vorschau. Die Sprechblase öffnet die Bearbeitung direkt am Anker. Die Farbe ist je Kommentar wählbar. Write und Code nutzen standardmäßig Gelb. Kommentare und ihre Farben bleiben im lokalen Toolkit-Profil.

Documents organisiert Dateien in virtuellen Unterordnern und Projekten. „Projekte“ stellt Projektordner voran, „Ordner“ zeigt die aktuelle Ebene und „Baum“ zeigt die verschachtelte Struktur mit Dateien. Dokumente lassen sich miteinander verknüpfen. „ZIP-Export“ verwendet denselben Explorer-Baum. Du kannst Ordner und Dateien auswählen, Ausgabenamen ändern und die Zusammenstellung als Profil aufbewahren. „Ablage sichern (.kdoc)“ im Explorer-Menü exportiert eine portable Sicherung der Bibliothek. In Windows kann Documents die Identität einer Datei nach einem Umbenennen oder Verschieben auf demselben lokalen Datenträger im bisherigen oder ausgewählten Ordner erkennen. Im Browser hängt das Wiederfinden von den verfügbaren Dateizugriffsrechten ab.

Die lokale Rechtschreibprüfung unter „Einstellungen → Bearbeiten“ markiert Fehler in editierbaren Texten rot. Ein Rechtsklick auf ein markiertes Wort bietet passende Ersetzungen an. Automatisch nutzt beide Wörterbücher und die Nachbarwörter, um zwischen Deutsch und Englisch zu wechseln. Eindeutig erkennbare Passagen einiger weiterer Sprachen werden übersprungen. Korrekturvorschläge gibt es für Deutsch und US-Englisch. Code prüft Klartext und Markdown-Prosa. [Wörterbuchlizenzen](spelling/README.md)

## Formeln und Diagramme in Data

„Formel anwenden“ füllt einen Bereich, ausgewählte Zeilen oder Spalten. Relative Zellbezüge folgen der jeweiligen Zielzelle. Absolute Bezüge bleiben fest. Der Formelkatalog enthält mathematische, statistische, Such- und Textfunktionen mit deutschen und englischen Namen. Data unterstützt davon die im Katalog aufgeführten Excel-Formeln.

Zu den vorhandenen Diagrammen kommen horizontale Balken, gestapelte und prozentual gestapelte Säulen, Kreis, XY-Streuung und Radar. Diese Diagramme können auch über XLSX ausgetauscht werden. Data importiert pro Tabelle ein unterstütztes Diagramm.

## Rechnungen in Deutschland

Rechnungen, Kundenübersicht, Projektübersicht, Unternehmensdaten, Bankverbindungen und Rechnungsvorlagen sind eigene Tabs. Kunden und Projekte liefern Angaben und Zahlungsziele für neue Entwürfe. Unternehmens- und Kontodaten sowie die gewählte Vorlage werden beim Ausstellen als Teil der Rechnung festgehalten. Filter und Fälligkeitssortierung zeigen offene Posten. Für überfällige Rechnungen kannst du eine Zahlungserinnerung als PDF exportieren.

Im Entwurf stehen Unternehmen, Empfänger, Konto, Projekt und Vorlage direkt zur Auswahl. Die Angaben lassen sich für diese Rechnung anpassen. Das Layout kann direkt neben der Vorschau bearbeitet werden. PDF, `.krech` und `.kwrite` können unvollständige Entwürfe mit rot markierten fehlenden Pflichtangaben enthalten. Beim Ausstellen prüft das Toolkit die Pflichtangaben weiterhin vollständig. Rechnungsentwürfe lassen sich per Rechtsklick in den Papierkorb verschieben. Ausgestellte Rechnungen lassen sich ausblenden. Bei neu erzeugten PDFs und Write-Exporten entfällt das Wasserzeichen mit verifizierter Anmeldung.

Das Firmenlogo gehört zu den Unternehmensdaten. Rechnungsvorlagen greifen auf das Logo zurück oder legen eine eigene Variante fest. Der Vorlageneditor setzt Rechnungsblöcke direkt auf A4 und übernimmt auf Wunsch ein Profil aus Standards. Das PDF verwendet dieselbe Geometrie, auch mit Tabellen über mehrere Seiten und lokal hochgeladenen statischen TTF-/OTF-Schriften. Die `.kwrite`-Bearbeitungskopie setzt den Inhalt als weiter bearbeitbares Dokument mit Absätzen und Tabellen. Eigene PDF-Schriften werden in Write über ihren Schriftfamiliennamen angesprochen.

Stand 7. Dezember 2026. Der XRechnung-Export unterstützt UBL 2.1 nach XRechnung 3.0.2 für inländische B2B-Rechnungen in EUR per Überweisung, mit 7 und 19 Prozent Umsatzsteuer, dem Nullsteuersatz nach § 12 Abs. 3 UStG oder § 19 UStG. PDF-Rechnungen unterstützen außerdem weitere begründete Nullsteuersätze und benutzerdefinierte Sätze. Vollständige Berichtigungen einer unbezahlten Rechnung haben einen eigenen XML-Beleg mit eindeutiger Referenz. XML und PDF-Lesefassung werden zusammen festgeschrieben. Die XML-Beispiele für diese Fälle wurden mit dem KoSIT-Bundle 2026-08-31 geprüft. [KoSIT Versionen und Bundles](https://xeinkauf.de/xrechnung/versionen-und-bundles/)

Gewöhnliche PDF-Rechnungen bleiben für unterstützte Fälle verfügbar. Für den elektronischen Versand eines gewöhnlichen PDFs ist die Zustimmung des Empfängers erforderlich. Für Leistungen vor 2027 gilt die Vereinfachung des BMF bis 30. Juni 2027, wenn die Rechnung fristgerecht ausgestellt und übermittelt wird. Bei höchstens 800.000 Euro Vorjahresumsatz läuft die Übergangsfrist bis Ende 2027. Ausnahmen für Kleinbetragsrechnungen bis 250 Euro und Rechnungen von Kleinunternehmern sind berücksichtigt. Der E-Rechnungsumfang ist auf die oben aufgeführten Ausgangsrechnungen begrenzt. [§ 14 UStG](https://www.gesetze-im-internet.de/ustg_1980/__14.html) · [§ 27 Abs. 38 UStG](https://www.gesetze-im-internet.de/ustg_1980/__27.html) · [BMF zur E-Rechnung](https://www.bundesfinanzministerium.de/Content/DE/FAQ/e-rechnung.html)

Das Toolkit speichert das Original-PDF mit einer Prüfsumme. Berichtigungen behalten einen eindeutigen Bezug zur ursprünglichen Rechnung. Die lokale Prüfsumme hilft, beschädigte Dateien zu erkennen. Für eine nachvollziehbare Aufbewahrung gehören die Originale, Berichtigungen und Zahlungsbelege in den betrieblichen Prüfpfad. Unternehmer bewahren Rechnungen im Regelfall acht Jahre ab Jahresende auf. Das lokale Toolkit-Archiv und sein Export helfen bei der Sicherung. Ein revisionssicheres Archiv und eine unabhängige Bestätigung des Bankeingangs erfordern zusätzliche Maßnahmen. [§ 14 Abs. 3 UStG](https://www.gesetze-im-internet.de/ustg_1980/__14.html) · [§ 14b UStG](https://www.gesetze-im-internet.de/ustg_1980/__14b.html) · [§ 31 UStDV](https://www.gesetze-im-internet.de/ustdv_1980/__31.html) · [§ 146 Abs. 4 AO](https://www.gesetze-im-internet.de/ao_1977/__146.html) · [GoBD](https://ao.bundesfinanzministerium.de/ao/2026/Anhaenge/BMF-Schreiben-und-gleichlautende-Laendererlasse/Anhang-33/inhalt.html)

Rechnungsbeträge werden auf ganze Cent gerechnet. Die Zahlungshistorie prüft Korrekturen und Belegzuordnungen. Der exportierbare Zahlungsstatus weist den offenen und gezahlten Betrag mit Stichtag aus.

## Build

```sh
python3 toolkit/build-toolkit.py
```

Das Skript baut `toolkit/kulinna-toolkit.html` aus dem veröffentlichten Stand 0.21.1 und den Toolkit-Erweiterungen. Es prüft die SHA-256-Prüfsumme der Basis. Eine bereits heruntergeladene Basisdatei kann als `toolkit/published.html` bereitliegen.

`toolkit/cloudflare-browser-release.mjs` enthält das Routing für Browser, Windows-Downloads und die öffentliche Setup-Versionsabfrage. Das Toolkit nutzt dieselben persistenten Profile in Browser und Desktop wie in früheren Versionen.

Der native Windows-Build in `toolkit/windows/build-native.py` verwendet .NET SDK 8.0.419 und Zig 0.15.2. Zig kann mit `python -m pip install ziglang==0.15.2` installiert oder mit `--zig` angegeben werden.

Mit einem verifizierten Herausgeberprofil signiert der Build zuerst das Programm und die Explorer-Erweiterung, danach die Setup-Datei. SHA-256, RFC-3161-Zeitstempel und SignTool-Verifikation werden vor dem Schreiben der Ausgaben geprüft.

- Für Microsoft Artifact Signing sind `--signing-dlib` und `--signing-metadata` die Pfade zum installierten Client und zur JSON-Konfiguration des Public-Trust-Profils. SignTool kann mit `--signtool` angegeben werden.
- Für ein öffentlich vertrauenswürdiges Zertifikat im Windows-Zertifikatspeicher wählt `--signing-thumbprint` den Herausgeber aus. `--signing-machine-store` wählt den Computerspeicher.
- In einer eingerichteten Build-Umgebung setzt `KULINNA_REQUIRE_SIGNATURE=1` die Signatur als Voraussetzung. Die übrigen Einstellungen lassen sich als `KULINNA_SIGNING_DLIB`, `KULINNA_SIGNING_METADATA`, `KULINNA_SIGNING_THUMBPRINT`, `KULINNA_SIGNING_MACHINE_STORE`, `KULINNA_SIGNING_TIMESTAMP_URL` und `KULINNA_SIGNTOOL` übergeben. [SignTool und Artifact Signing](https://learn.microsoft.com/azure/artifact-signing/how-to-signing-integrations) · [SmartScreen-Reputation](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation)
