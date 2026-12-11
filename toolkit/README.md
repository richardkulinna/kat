# Kulinna Toolkit 0.50.0

Das Toolkit gibt es als eigenständige HTML-Datei und als Windows-x64-Setup. [Im Browser öffnen](https://tools.kulinna.art/toolkit/studio/) · [Downloads](https://tools.kulinna.art/toolkit/updates/)

## Änderungen in 0.50.0

- Das Windows-Toolkit kann kompatible Oberflächenupdates im Hintergrund vorbereiten. Mit passender Ausgangsdatei sendet der Server nur die Änderungen. Fehlt diese Basis, lädt das Toolkit die geprüfte Oberfläche. Das Update wird beim nächsten Start aktiv.
- Beim ersten Öffnen unter Windows fragt Documents nach der Autostart-Freigabe. Die Einstellung lässt sich unter „Konto und Updates“ ändern.
- Die Befehlssuche kann die Namen der offenen Dokumente samt App als Liste kopieren.

## Änderungen in 0.49.0

- Windows stellt mehrere App-Fenster nach einem Kaltstart wieder her. Documents öffnet zuerst. Danach sind die App-Fenster mit ihren jeweiligen Dokumenten verfügbar.
- Write zeigt Absatzformate auf Glas mit deckender Schrift und ohne eigene Hintergrundkacheln. Farbwerkzeuge zeigen die gewählte Text- oder Hintergrundfarbe direkt. Standards speichern pro Überschrift Farbe, Abstand und Seitenumbruchregeln.
- In Write setzt ein Klick neben das Blatt die Einfügemarke in die nächstgelegene Zeile. Mit einer angeschlossenen Tastatur funktionieren Fett, Kursiv und Unterstrichen auch im mobilen Browser. Tab schreibt im Texteditor ein Tabulatorzeichen oder verwendet die Listeneinrückung. Escape und anschließend Tab bringen den Fokus aus dem Editor.
- Neue in Windows verwaltete Dateien liegen unter „Kulinna Toolkit/Documents“ im Ordner ihrer App. Das Dateikontextmenü bietet Teilen und den Toolkit-Papierkorb. Der Toolkit-Papierkorb kann verknüpfte Originaldateien auf demselben Laufwerk wiederherstellbar verschieben.
- Die Web-App bietet Vollbild über die Titelleiste. Die Befehlssuche öffnet mit „Toolkit-Status anzeigen“ eine kopierbare Diagnoseübersicht mit Version, Arbeitsbereich, Sicherung und Verbindung.
- „Offene Docs“ stellt exakte Dateinamen vor ähnliche Treffer. In der Dokumentleiste verschiebt Alt+Umschalt+Pfeil den fokussierten Tab. Die Einstellungen zeigen, wann die letzte erfolgreiche Update-Abfrage stattfand.

## Änderungen in 0.48.0

- Überlagernde Bedienoberflächen verwenden einen gemeinsamen Glasstil mit 30 Prozent Hintergrundtransparenz und Weichzeichnung. Text, Symbole und Dokumentinhalt behalten ihre Deckkraft. Reduzierte Transparenz und hoher Kontrast verwenden deckende Flächen.

## Änderungen in 0.47.0

- Present erhält beim Auswählen oder Bearbeiten von Text die ursprüngliche Objekt- und Tabellenfläche. Die Hervorhebung liegt über dem Inhalt.
- Speichern übernimmt den gewählten Dateinamen. Windows speichert Pfad und Datei-ID der verknüpften Originaldatei. Chromium verwendet bei erteilter Dateifreigabe den tatsächlichen Dateinamen und behält die Verknüpfung für weitere Schreibvorgänge.
- In Write zeigen die Absatzformate sich in ihrer eigenen Typografie. Die großen Anführungszeichen in Zitaten verwenden die Textfarbe.
- Dropdowns nutzen die weichgezeichnete Oberfläche mit 30 Prozent Transparenz und einen kurzen Eintritt mit Gegenbewegung. Bei geteilten Schaltflächen richtet sich der Anfang der Liste an der Hauptaktion aus.
- In der Tableiste steht der Name ohne Endung. Die Dateiendung bleibt in „Offene Docs“ sichtbar. Die Liste verwendet dieselbe Darstellung für alle Dokumente.
- Die Kommentarübersicht bietet eine Ansicht für alle Status, merkt sich die Suche pro Dokument und unterstützt Tastatursprünge. „Angezeigte Kommentare kopieren“ übernimmt die aktuelle Auswahl mit Status und Anker als Klartext.

## Änderungen in 0.46.0

- Das Plus folgt dem letzten offenen Dokument. In Documents lässt sich der Dateipfad mit einem Klick kopieren. Verwaiste Verknüpfungen haben ein eigenes Kontextmenü zum Löschen des Eintrags.
- Die Kommentarübersicht durchsucht Kommentartexte und verankerte Stellen. An einem markierten Abschnitt oder einer Kommentarblase lassen sich Kommentare per Rechtsklick löschen und per Rückgängig wiederherstellen.
- Schieberegler verwenden eine flache, gerundete Schiene mit farbiger Füllung und runder Griffblase. In den Dokumenteinstellungen lassen sich Sicherungsintervall und Aufbewahrung auf die Standardwerte zurücksetzen.
- In Write sind Inhaltsverzeichnis, Seitenzahlen, Überschriftenabstand, Zitatdarstellung sowie Kopf- und Fußzeilen direkt am Dokument bearbeitbar. Die vom Standard übernommenen Überschriftenabstände lassen sich im einzelnen Dokument übersteuern.

## Änderungen in 0.45.0

- Documents findet verschobene Windows-Originale über ihre Datei-ID und kann sie wiederherstellbar in den Toolkit-Papierkorb verschieben. Unter „Einstellungen → Dokumente“ lässt sich die Suche auf dem ursprünglichen NTFS- oder ReFS-Laufwerk einschalten. Windows-Dateirechte gelten dabei weiterhin.
- Documents verwendet eine gemeinsame lokale Suche. Dateinamen-Treffer stehen vor den Inhaltstreffern. Dateiname, Typ, Status und Pfad sind in den Listen ausgerichtet.
- Dokumenttabs zeigen die Endung im Namen. Das Plus steht neben dem ersten Dokument. Der Versionsverlauf ist über das Tab-Kontextmenü und die Befehlssuche erreichbar.
- Rechnungen zeigt die A4-Ansicht und die dazugehörigen Angaben in einer Arbeitsansicht. Die Vorschau und der Inspektor lassen sich separat bedienen.
- Gelöschte Kommentaranker verschwinden aus Editor und Prüfung. Der Haken speichert, die Checkbox erledigt oder öffnet den Kommentar. PDF stellt eigene Anmerkungen im Editor bereit.
- Die Projektabgabe bietet einen Filter für offene Punkte, einen direkten Sprung zum wiederherstellbaren Eintrag im Papierkorb und eine kopierbare Abgabeliste.

## Suche, Abgabe und Prüfung

- Die Volltextsuche in Documents durchsucht lokale Dateien und geöffnete Dokumente. Treffer zeigen einen Ausschnitt. Bei unterstützten Formaten öffnen sie die passende Textstelle, Folie, Seite oder Zelle. Projekt, App und Dateiendung lassen sich filtern.
- Die Projektabgabe vergleicht ausgewählte Dateien mit ihren erfassten Einzelexporten oder dem Stand im zuletzt erstellten ZIP-Paket. Fehlt verlässliche Exportinformation, zeigt sie den Zustand ausdrücklich an.
- Der Export-Check zeigt Fundstellen in Write, Present, Data und Rechnungen. Rechnungsentwürfe lassen sich weiterhin mit rot markierten Pflichtangaben exportieren. Der Check überprüft interne Verweise in Write. Externe Links sind nicht Teil der Prüfung.
- Beim Einfügen einer Data-Tabelle oder eines Diagramms in Write oder Present entsteht standardmäßig eine eigene Kopie. „Live verknüpfen“ übernimmt neue Stände aus Data und führt den Zellbereich sowie dessen References-Quellen mit. Bearbeite die Werte in Data oder löse die Verknüpfung für lokale Änderungen. Bei einer fehlenden Quelle bleibt der zuletzt gültige Stand sichtbar. Bereits ausgegebene PDF-, DOCX- und PPTX-Dateien bleiben statische Ausgaben.
- Die Kommentarübersicht springt zur verankerten Stelle und zeigt offene und erledigte Kommentare getrennt. Der Status gehört zum lokalen Toolkit-Dokument und lässt sich rückgängig machen.
- Rechnungen kann lokale CSV-Kontoauszüge abgleichen. Du bestätigst jeden vorgeschlagenen oder manuell gewählten Treffer vor der Buchung. Teilzahlungen und erneute Importe werden geprüft.

## Bedienoberfläche und Editoren

- Documents zeigt die Arbeitsfläche und App-Vorstellung gemeinsam im Fenster. Die Dokumentliste und der Explorer für Dateien, Ordner und Projekte haben eigene Scrollbereiche. In schmalen Fenstern hat die Dateiliste Vorrang und der Explorer lässt sich bei Bedarf einblenden. Die App-Vorstellung nutzt durchgehend das Layout von Present. Die Animation pausiert bei Hover und läuft danach weiter.
- Der Tiefen-Shader der App-Übersichten beschleunigt dezente Partikel zur abgedunkelten Mitte. Vor der Textfläche blenden die Partikel aus. Bei reduzierter Bewegung und ohne WebGL erscheint ein statischer Verlauf.
- `Strg+T` öffnet die Befehlssuche, `Strg+,` die Einstellungen. `Strg+D` und `Strg+J` duplizieren markierten Text oder ausgewählte Objekte. Bei wiederholtem Objektduplizieren übernimmt die nächste Kopie die Verschiebung, Skalierung und Drehung der vorigen Kopie.
- Die Werkzeugleiste eines Editors hält beim Tabwechsel ihre Höhe und verwendet vorhandene Messwerte wieder. Die Dokumentleiste schreibt nur sichtbare Zustandsänderungen. Code zeigt beim Laden ein Editor-Raster mit Syntaxblöcken, Write ein zentriertes Blatt.
- „Einstellungen → Oberfläche → Zoom“ skaliert die Bedienoberfläche. Der Dokumentzoom ist über die Editorsteuerung, Strg+Mausrad und Strg++ oder Strg+− erreichbar. Den Rundgang startet „Oberfläche kennenlernen“. Kategorien, Suche und Speichern bleiben beim Blättern erreichbar. Die Einstellungssuche springt zum passenden Schalter. In geöffneten Einstellungen setzt Strg+F den Fokus in die Suche. Automatische Bewegung auf Übersichtsseiten lässt sich getrennt von den kurzen Bedienanimationen ausschalten.
- `Strg+F` öffnet die Dateinamensuche auf Übersichtsseiten. In Code markiert die Auswahl auch einzelne Zeilen deutlich.
- „Offene Docs“ lässt sich nach Dokumentname, App und Endung durchsuchen. Pfeiltasten wechseln den Treffer. Enter öffnet das gewählte oder erste passende Dokument.
- `Strg+V` fügt mit den vom Editor unterstützten Formatierungen ein. `Strg+Umschalt+V` übernimmt Text im Stil der Zielstelle. Beim Kopieren einer kommentierten Teilmarkierung übernimmt das Toolkit den vollständigen Kommentar in seiner bisherigen Farbe. Er bleibt an dem Textabschnitt verankert, den du tatsächlich kopiert hast. Der Kommentarinhalt bleibt im Toolkit.
- Beim schnellen Schließen bleiben verworfene Änderungen im Papierkorb wiederherstellbar. `Strg+W` gefolgt von `Strg+S` speichert und schließt.
- Die Vorlagenübersicht zeigt kleine vorbereitete Vorschaubilder der ersten Seite. Beim Überfahren, Fokussieren oder Öffnen einer Vorlage lädt sie deren weitere Seiten. Die Vorschau verwendet die Farben der Vorlage. Write nutzt bei ungestalteten Vorlagen den Kulinna-Markenstandard. Die Present-Vorlagen orientieren sich an der Folienhierarchie und am Freiraum des Kulinna-Standards. Vorschaubilder sind frei von Wasserzeichen.
- References gruppiert Quelldaten, Organisation und Publikation im Inspektor. Rechnungen zeigen Entwürfe und Belege in einem Register mit ausgerichteten Status-, Datum- und Betragsspalten.
- Windows startet zuerst Documents. Übersichten erscheinen im aktuellen Fenster. Sobald du dort ein Dokument einer anderen App erstellst oder öffnest, erhält dessen App ein eigenes Fenster. Die Dokumente im Ausgangsfenster bleiben geöffnet. Erneutes Öffnen derselben Datei aktiviert das vorhandene Dokument. Ein Rechtsklick startet eine App auch eigenständig mit eigener Fenstergruppe und getrennten offenen Dokumenten.
- `Strg+Umschalt+Q` oder „Toolkit beenden“ in der Befehlssuche schließt die integrierte Suite. Eigenständig gestartete Apps laufen weiter. Bei ungespeicherten Dokumenten greift der Schließen-Dialog.
- Vollständige Dokumenttabs haben dieselbe Breite. Lange Namen werden in der Mitte abgekürzt und behalten ihr Namensende. „Offene Docs“ zeigt den vollständigen Dateinamen mit Endung. Bei Platzmangel werden Tabs kompakt. Tabs anderer Apps erscheinen dezenter. Das Plus sitzt hinter dem letzten Tab. Eine App-Schaltfläche öffnet per Doppelklick ihre Übersicht.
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

Die Einstellungen unter „Dokumente“ steuern das automatische Speichern, das Intervall für Sicherungen und ihre Aufbewahrung. Die Regler bieten fünf Intervalle zwischen fünf Minuten und einem Tag sowie ein, sieben oder 30 Tage Aufbewahrung. Der Griff folgt beim Ziehen der Maus oder dem Finger und rastet beim Loslassen ein. Standardmäßig sichert das Toolkit Änderungen automatisch und legt stündlich eine Version an, die es sieben Tage aufbewahrt. Der Schalter „Änderungen automatisch speichern“ steuert auch neue automatische Sicherungen. Ein früher ausdrücklich deaktiviertes Intervall bleibt bis zur Wahl eines Wertes erhalten. Über das Uhrsymbol in der Dokumentleiste kannst du Sicherungen mit der aktuellen Fassung vergleichen und vollständig wiederherstellen. Der Vergleich markiert Inhalte, die bei der Wiederherstellung entfallen, zurückkehren oder ihre Position wechseln.

## KI-Quellensuche in References

Der „Quellenfinder“ prüft in einem Durchgang DOI, ISBN, PDF-Angaben und Bilddateien. Für den Bildabgleich sendet References die SHA-1-Prüfsumme an Wikimedia Commons. Die OpenAI-Websuche folgt bei eingerichteter KI-Suche, wenn die anderen Prüfungen keine Fundstelle liefern. Der Bestätigungsdialog schlägt vor, einen neuen API-Schlüssel in diesem Toolkit-Profil zu speichern. Ohne Häkchen gilt er bis zum Schließen des Fensters.

Die KI-Suche nutzt Publikationsangaben sowie bei PDFs den Dateinamen und einen kurzen Auszug der ersten Seite. Notizen und importierte Textauszüge werden bei aktivierter Option berücksichtigt. Der geschätzte Fortschritt steigt in kleinen Schritten. Während der KI-Phase verlangsamt er sich an einer pro Suche gewählten Schwelle zwischen 70 und 85 Prozent. „Quelle übernehmen“ trägt den gewählten Fund ein. Du kannst die Fundstelle zuerst prüfen oder bei ausbleibendem Treffer weitere Hinweise eingeben und erneut suchen. [OpenAI Websuche](https://developers.openai.com/api/docs/guides/tools-web-search)

## Kommentare und Documents

Der letzte Reiter „Erweitert“ öffnet eine Seitenleiste mit den Gruppen Dokument, Bearbeiten und Ansicht. Das Panel verschiebt den Editor sanft und sitzt auf schmalen Bildschirmen unten. Bei reduzierter Bewegung erfolgt der Wechsel direkt. Über einen Rechtsklick kannst du die Statusleiste direkt vor Ort bearbeiten. Ziehen oder Pfeiltasten ändern die Reihenfolge. Die Profile „Kompakt“ und „Vollständig“ lassen sich ausprobieren, während die eigene Anordnung gespeichert bleibt. Die zentralen Zeichenpaar-Schalter liegen unter „Einstellungen → Bearbeiten“ und gelten für die gewählte App oder für alle Apps. „Doppelte Anführungszeichen“ bietet gerade, deutsche oder automatisch nach der vorherrschenden Dokumentsprache gewählte Zeichen.

„Kommentieren“ im Kontextmenü hängt einen Hinweis an eine Textstelle, ein Objekt, eine Tabellenzelle, eine PDF-Textstelle oder einen anderen unterstützten Anker. Beim Überfahren erscheinen die zugehörigen Kommentarblasen. Ein Doppelklick bearbeitet den Text. Enter oder ein Klick außerhalb übernimmt die Änderung. Umschalt+Enter fügt einen Zeilenumbruch ein. Der Farbpunkt öffnet die Palette. Überlappende Textmarkierungen zeigen eine Mischfarbe. Kommentare bleiben im lokalen Toolkit-Profil. In den Editoren mit gemeinsamem Verlauf ist eine Kommentaränderung ein eigener Schritt zwischen den übrigen Bearbeitungen.

Documents organisiert Dateien in virtuellen Unterordnern und Projekten. „Projekte“ stellt Projektordner voran, „Ordner“ zeigt die aktuelle Ebene und „Baum“ zeigt die verschachtelte Struktur mit Dateien. Dokumente lassen sich miteinander verknüpfen. „ZIP-Export“ verwendet denselben Explorer-Baum. Du kannst Ordner und Dateien auswählen, Ausgabenamen ändern und die Zusammenstellung als Profil aufbewahren. „Ablage sichern (.kdoc)“ im Explorer-Menü exportiert eine portable Sicherung der Bibliothek. In Windows kann Documents die Identität einer Datei nach einem Umbenennen oder Verschieben auf demselben lokalen Datenträger im bisherigen oder ausgewählten Ordner erkennen. Im Browser hängt das Wiederfinden von den verfügbaren Dateizugriffsrechten ab.

Die lokale Rechtschreibprüfung markiert Fehler in editierbaren Texten rot und unmittelbare Wortdopplungen blau. Rechtsklick bietet Ersetzen, Ignorieren und das persönliche Wörterbuch an. `F7` öffnet die Korrekturübersicht für sichtbaren Text oder das aktive Eingabefeld. In Write ist sie auch über „Prüfen“ erreichbar. Die automatische Spracherkennung verwendet beide Wörterbücher und den Kontext. Korrekturvorschläge gibt es für Deutsch und US-Englisch. Code prüft Klartext und Markdown-Prosa. [Wörterbuchlizenzen](spelling/README.md)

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

Windows-Veröffentlichungen verwenden den Workflow [Sign and verify the Toolkit Windows release](../.github/workflows/toolkit-signed-windows.yml). Das GitHub-Environment `toolkit-windows-release` enthält die Variablen `TOOLKIT_SIGNING_CLIENT_ID`, `TOOLKIT_SIGNING_TENANT_ID`, `TOOLKIT_SIGNING_ENDPOINT`, `TOOLKIT_SIGNING_ACCOUNT` und `TOOLKIT_SIGNING_PROFILE`. Das Profil benötigt Public Trust. Die Azure-Identität braucht die Rolle **Artifact Signing Certificate Profile Signer** am Profil und einen GitHub-OIDC-Verbund für dieses Environment. Die Anmeldung arbeitet ohne langfristigen Schlüssel im Repository.

Der Workflow archiviert das Setup erst nach Signatur-, Zeitstempel-, Defender- und Startprüfung. Für die Veröffentlichung unter `tools.kulinna.art` verwende genau die geprüfte Setup-Datei aus diesem Archiv. Browser- und Windows-Version haben getrennte Release-Einträge. [GitHub OIDC für Azure](https://docs.github.com/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-azure)
