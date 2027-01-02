# Kulinna Toolkit · Roadmap 0.77–0.138 · Tempo und Bedienung

## Verbindliche Abnahme ab 0.81

Vor Beginn jeder Version alle zugesagten Aufgaben und messbaren Ziele einzeln auflisten. Vor der Veröffentlichung jeden Punkt vollständig umsetzen, testen und mit Ergebnis dokumentieren. Bei offenen Aufgaben, verfehlten Zielen oder fehlenden Nachweisen bleibt die Version in Arbeit. Keine Teilfreigabe und kein Verschieben ohne Richards ausdrückliche Zustimmung. Erst nach erfolgreicher Live-Prüfung aller Kanäle abhaken und die nächste Version beginnen.

## 0.131 ist veröffentlicht

[Browser-App](https://tools.kulinna.art/toolkit/studio/) · [Windows-Setup](https://tools.kulinna.art/toolkit/updates/v0.131.0/Kulinna%20Toolkit%20Setup.exe) · [Windows-Prüfung](https://github.com/richardkulinna/kat/actions/runs/53287338860) · [Web-Prüfung](https://github.com/richardkulinna/kat/actions/runs/53287338745)

**Write** · Alle sieben Standards enthalten „Titel“. Im Absatzformat-Menü lässt sich jeder Titel einzeln ins Inhaltsverzeichnis aufnehmen und wieder entfernen. Er folgt bei der Aufnahme den Regeln für Ebene 1. Word kann die Ausnahme bei einer Neuberechnung des DOCX-Verzeichnisses verlieren.

**Rechtsklick** · Bilder, Zeichnungen, Textfelder und ganze Tabellen in Write lassen sich kopieren und ausschneiden. Bei verweigertem Zwischenablagezugriff bleibt das Original erhalten. Bei Bildern mit gebundener Quelle zuerst die Gruppe auflösen. Das Kontextmenü schließt beim Start des Tabellenziehens.

**Abnahme** · Unabhängige Prüfung und acht lokale Chromium-Tests. Das Windows-Setup ist unsigniert. Die Grenzen bei freien Tabellen, Hilfslinien, weiteren Editoren und Folienmastern sowie der ausstehende Test auf zwei Geräten bleiben unter 0.131 dokumentiert. Alle 53 Update-Pakete, sechs Website-Routen und 28 Vorschaubilder wurden live geprüft.

## Rückblick auf 0.130

[Browser-App](https://tools.kulinna.art/toolkit/studio/) · [Windows-Setup](https://tools.kulinna.art/toolkit/updates/v0.130.0/Kulinna%20Toolkit%20Setup.exe) · [Windows-Test](https://github.com/richardkulinna/kat/actions/runs/53282427909) · [Webtest](https://github.com/richardkulinna/kat/actions/runs/53282427774)

Write prüft mit F7 das ganze Dokument. Tabellen erhalten ein Kontextmenü und frei geformte visuelle Zellgruppen. Das freigegebene Windows-Setup ist unsigniert. Die öffentlichen Prüfsummen von Browser-App, Setup und 52 Updatepaketen stimmen. Beim ersten Abruf fehlten die Metadaten der HTML-Datei. Nach dem Nachtragen wurden die Browser-App, sechs Website-Routen, die Demo und 28 Vorschaubilder geprüft.

## Rückblick auf 0.129.1

[Browser-App](https://tools.kulinna.art/toolkit/studio/) · [Windows-Setup](https://tools.kulinna.art/toolkit/updates/v0.129.1/Kulinna%20Toolkit%20Setup.exe) · [Offline-Update für ältere kompatible Installationen](https://raw.githubusercontent.com/richardkulinna/kat/c7289a43d5ba503a076f971e33af94b0fc35719d/hotfix.zip)

Einstellungen werden direkt übernommen und gespeichert. „Fertig“ schließt die Ansicht. „Speichern & Updaten“ fragt fehlende Windows-Funktionen erneut ab und prüft das Ziel vor dem Speicherauftrag. Eine fehlende Versionsnummer allein verhindert den Wechsel nicht mehr. Die Ursache des ursprünglichen Ausfalls auf dem Nutzergerät ist offen.

[Windows](https://github.com/richardkulinna/kat/actions/runs/53128081651) und [Web](https://github.com/richardkulinna/kat/actions/runs/53128081566) bestanden. 51 Oberflächenupdates wurden öffentlich geprüft. Der Folgetest verwendete eine simulierte Zielversion. Das Windows-Setup ist mit Freigabe unsigniert. Als Nächstes bleibt 0.130 mit Korrekturen aus Word geplant.

[Prüfbericht zum Hotfix](verification/129.1.md)

## Rückblick auf 0.129

[Website](https://tools.kulinna.art/) · [Browser-App](https://tools.kulinna.art/toolkit/studio/) · [Windows-Setup](https://tools.kulinna.art/toolkit/updates/v0.129.0/Kulinna%20Toolkit%20Setup.exe) · [HTML](https://tools.kulinna.art/toolkit/updates/v0.129.0/kulinna-toolkit.html)

Beim Start lassen sich einzelne Dokumente auswählen und die übrigen später gesammelt öffnen. Ungespeicherte Änderungen werden sofort geladen. Die zuletzt aktive Datei bleibt im Vordergrund, wenn sie ausgewählt ist. Bei getrenntem Laufwerk bleiben Original und lokale Sicherung unterscheidbar.

Die Seitenleiste zeigt Ordnerinhalte direkt, ohne Hovervorschau. Die Titelleiste hat integrierte Schließen-Schaltflächen. Zahlen und Auswahlfelder wechseln mit 600 ms Fall-in. Die Website erklärt das Wiederverbinden und die Updatewege. Alle 14 Apps haben neue Vorschauen.

Unabhängige Prüfung, [Windows-Test](https://github.com/richardkulinna/kat/actions/runs/53119455637) und [Webtest](https://github.com/richardkulinna/kat/actions/runs/53119455512) bestanden. Beide Updatekanäle und 49 inkrementelle Wege ab 0.81 einschließlich 0.89.1 sind live geprüft. Das freigegebene Windows-Setup ist unsigniert. Windows kann eine Herausgeberwarnung anzeigen.

Der Erststart in Chromium lag im Median von drei Läufen bei 2.371 ms gegenüber 2.515 ms in 0.128 und 2.383 ms in 0.107. Die Verbesserung gegenüber 0.107 beträgt 0,5 %. Das Ziel von 20 % und der Windows-Kaltstart auf physischer Hardware bleiben mit Teilfreigabe offen.

## Rückblick auf 0.128

[Website](https://tools.kulinna.art/) · [Browser-App](https://tools.kulinna.art/toolkit/studio/) · [Windows-Setup](https://tools.kulinna.art/toolkit/updates/v0.128.0/Kulinna%20Toolkit%20Setup.exe) · [HTML](https://tools.kulinna.art/toolkit/updates/v0.128.0/kulinna-toolkit.html) · [F9 ausprobieren](https://tools.kulinna.art/toolkit/beispiele/#wechsel128)

Die Zahl selbst ist die Bedienfläche. Bei gedrückter Taste F9 lässt sich ein anderes Dokument ansehen, ohne die eigene Textstelle zu verlieren. Die [Bedienregel für Zahlen](https://www.notion.so/41f2804dbc6981458064c9d32684a228) gilt für Apps und Web-Apps.

Die Ausgaben 0.118 bis 0.128 sind einzeln geprüft und veröffentlicht. Windows und Web haben die Funktionsprüfungen für 0.128 bestanden. Beide Updatekanäle sind live. Die 48 Oberflächenupdates ab 0.81 einschließlich 0.89.1 wurden rekonstruiert und geprüft. Für die nativen Verbesserungen aus 0.119 und 0.120 ist auf älteren Installationen das aktuelle vollständige Setup erforderlich. Das Setup ist mit Freigabe unsigniert. Windows kann eine Herausgeberwarnung zeigen.

Der Erststart in Chromium stieg im Vergleich mit 0.127 von 2.950 auf 3.267 ms, der Wiederanlauf von 3.636 auf 4.825 ms. Die Ergebnisse stammen aus je fünf Läufen bei wechselnder Last. Das 100-ms-Ziel beim Dokumentwechsel bleibt offen. Beim einstündigen Test der Version 0.127 wuchs der JavaScript-Speicher nach Bereinigung von Minute 10 bis Minute 60 um 3,07 %. Windows-Kaltstarts nach dem Herunterfahren und die freiwilligen Praxistests stehen aus.

**Planungsstand** · Die nächste geplante Version ist 0.130 mit Korrekturen aus Word. Die Ausgaben bis 0.138 bleiben geplant.

## Rückblick auf 0.127

[Website](https://tools.kulinna.art/) · [Browser-App](https://tools.kulinna.art/toolkit/studio/) · [Windows-Setup](https://tools.kulinna.art/toolkit/updates/v0.127.0/Kulinna%20Toolkit%20Setup.exe) · [HTML](https://tools.kulinna.art/toolkit/updates/v0.127.0/kulinna-toolkit.html) · [Übungen](https://tools.kulinna.art/toolkit/beispiele/#praxis117)

0.118 bis 0.127 sind einzeln veröffentlicht. Jede Ausgabe wurde unabhängig im Browser geprüft, auf Windows getestet und anschließend über beide Updatekanäle kontrolliert. Die zehn Windows-Setups sind mit Freigabe unsigniert. Für die neuen nativen Funktionen aus 0.119 und 0.120 das aktuelle vollständige Setup verwenden. Die 47 geprüften inkrementellen Wege ab 0.81 einschließlich 0.89.1 liefern die Oberfläche. Ältere Windows-Hosts vor Bridge 5 bleiben offen.

Der Chromium-Erststart liegt in 0.127 bei 2.842 ms gegenüber 3.139 ms in 0.107. Der Wiederanlauf dauert 4.081 statt 3.930 ms. Beides sind Mediane aus fünf Läufen je Stand. Die Verbesserung des Erststarts um 9,5 % verfehlt das 20-%-Ziel. Für 0.128 hat der erste sichtbare Tastendruck nach einem Dokumentwechsel Priorität.

0.129 ist live. 0.130 bis 0.138 sind geplant. Die Tests mit echten Windows-Geräten sowie die freiwilligen Praxistests aus Schule, Studium und Verwaltung sind offen.

## Rückblick auf 0.117

[Browser-App](https://tools.kulinna.art/toolkit/studio/) · [Windows-Setup](https://tools.kulinna.art/toolkit/updates/v0.117.0/Kulinna%20Toolkit%20Setup.exe) · [HTML](https://tools.kulinna.art/toolkit/updates/v0.117.0/kulinna-toolkit.html) · [Übungen](https://tools.kulinna.art/toolkit/beispiele/#praxis117)

0.110 bis 0.117 sind einzeln veröffentlicht. Jede Ausgabe wurde mit unabhängiger Browserprüfung sowie Web- und Windows-Tests abgenommen. Die acht Setups sind unsigniert. Für die neuen nativen Funktionen aus 0.116 ist das vollständige Setup erforderlich. Die 37 inkrementellen Wege ab 0.81 einschließlich 0.89.1 liefern die Oberfläche. Ältere Hosts vor Bridge 5 bleiben offen.

Im gleichen Chromium-Vergleich sank der Median beim Erststart von 4.212 ms in 0.107 auf 3.978 ms in 0.117. Das Ziel von 20 % Verbesserung bleibt bestehen. Physische Windows-Geräte, echte Testsignaturen und die drei Gruppen freiwilliger Personen fehlen. Den nächsten Schwerpunkt bilden zehn gleichzeitig offene Dokumente und die erste sichtbare Eingabe nach dem Wechsel.

## 0.98 bis 0.107 · Veröffentlichungen und offene Prüfungen

**Stand nach 0.107** · [Website](https://tools.kulinna.art/) · [Browser-App](https://tools.kulinna.art/toolkit/studio/) · [Windows-Setup](https://tools.kulinna.art/toolkit/updates/v0.107.0/Kulinna%20Toolkit%20Setup.exe) · [Windows-Prüfung](https://github.com/richardkulinna/kat/actions/runs/51843273690)

**Richards Vorgaben** · Geschwindigkeit zuerst. Bestehende Dokumente, Bedienwege und Funktionen erhalten. In 0.x entwickeln wir für Windows und Browser. Die Website gehört zu jedem Release. Die unveränderlichen Regeln gelten weiter. Für 0.98 hat Richard die unabhängige Ersatzprüfung und bei fehlender Azure-ID die unsignierte Veröffentlichung nach bestandenem Funktions- und Windows-Test mit dokumentierten offenen Messzielen erlaubt. Die Ausnahme endet mit 0.98. Für 0.99 hat Richard die unabhängige Prüfung und bei fehlender Signatur die unsignierte Veröffentlichung nach bestandenen Funktions- und Windows-Tests mit dokumentierten offenen Messzielen und Signaturtests separat erlaubt.

**Mein Vorschlag für die Produktgestaltung** · Beim Wechsel bleibt das Dokument am gewohnten Ort. Neue Funktionen liegen an der Stelle, an der der Bedarf entsteht. Eine kleine, gut lesbare Vorschau zeigt die Wirkung vor dem Anwenden. Ich führe die Sternwarte als zusammenhängendes Beispiel auf der Website weiter. Inhalte der Kunden bleiben frei von Beispielmotiven. Die folgenden Aufgaben und Zielwerte sind Planung und können durch neue Rückmeldungen angepasst werden.

**Abnahme je Runde** · Dieselben synthetischen Projekte vorher und nachher in drei Durchläufen mit wechselnder Reihenfolge testen. Start, erste mögliche Eingabe und sichtbares Ergebnis getrennt messen. Pro Bedienweg mindestens 20 Messungen je Durchlauf. Median, p95, längster Aussetzer und Speicher festhalten. Ein p95 von 100 ms bedeutet, dass mindestens 95 von 100 gemessenen Wechseln höchstens 100 ms dauern. Unter Last und ohne Parallellast getrennt berichten. Bei Rückschritten die Ursache untersuchen und das Ziel offen lassen. Vorher und nachher Desktop, schmale Fenster, Tastatur, 125 % Zoom, reduzierte Bewegung und Druck prüfen. Nach dem unabhängigen Review die öffentliche Website, Browser-App, Windows-Installation, Wiederherstellung und alle kompatiblen Updates einschließlich Ersatzpaket verifizieren.

### 0.98 · Zwischen Dokumenten wechseln

- [ ] **Tempo** · Write und Code mit bearbeitetem Text sowie zehn gemischte Tabs. Vom Klick bis zur möglichen Eingabe inklusive Folgeframe p95 höchstens 100 ms in Leiste und Sidebar. Layout, WebView-Aktivierung und Datenspeicherung getrennt protokollieren.
- [x] **Neu** · Beim Halten von Strg und Drücken von Tab die zuletzt aktiven Dokumente durchgehen. Loslassen öffnet das gewählte Dokument. Escape bleibt am Ausgangspunkt. Bestehende Kurzbefehle und Browserbelegung respektieren.
- [x] **Drei Verbesserungen** · Nur geänderte Tab-Titel zeichnen. Vorschauen erst nach dem Fokuswechsel erneuern. Cursor, Auswahl und Zoom nach Wechsel und Prozessneustart automatisch vergleichen.
- [x] **Website** · Den Einstieg auf Öffnen, Ausprobieren und Herunterladen kürzen. Große Beispiele erst beim Öffnen initialisieren. Direkte Links auf bisherige Abschnitte erhalten.

[Abnahme 0.98](verification/098.md) · Messziele und Einschränkungen siehe Prüfbericht.

### 0.99 · Start und Updates verlässlich machen

- [ ] **Tempo** · Frisches Browserprofil und Wiederanlauf mit zwei und zehn Dokumenten jeweils mindestens 20 % schneller als 0.97. Zeit nach echtem Windows-Systemstart separat messen. Nur den aktiven Editor im ersten Bild aufbauen.
- [x] **Neu** · Beim Start nach einem abgebrochenen Update eine lokale Wiederanlaufhilfe mit letztem intaktem Stand anbieten.
- [ ] **Drei Verbesserungen** · Host und Oberfläche mit Versionsnummer getrennt anzeigen. Die letzte geprüfte Updateantwort bei Versionswechsel verwerfen. Einmalige Setups für alte Hosts verständlich erklären und den signierten Updatepfad mit einer echten Testsignatur prüfen.
- [x] **Website** · Auf der Downloadseite Version, Herausgeber, Signaturstatus und kompatible Updatewege aus den geprüften Release-Daten ableiten. Beschädigtes Delta, übersprungene Versionen und Neustart im Prüflauf abdecken.

[Abnahme 0.99](verification/099.md) · Wiederanlauf schneller, frisches Profil langsamer. Windows-Kaltstart und positiver Signaturtest bleiben offen.

**0.101** · Richard erlaubt für diese Ausgabe einschließlich 0.100 die unabhängige Ersatzprüfung, bei fehlender Signatur das unsignierte Setup und die Veröffentlichung nach bestandenen Funktions- und Windows-Tests mit dokumentierten offenen Messzielen.

### 0.100 · PDF lesen und kommentieren

- [ ] **Tempo** · 300 Seiten bei 200 % Zoom, schnelles Scrollen in beide Richtungen. P95 höchstens 32 ms pro Bild, keine leere sichtbare Seitenmitte. Renderarbeit außerhalb des Zielbereichs früh abbrechen.
- [x] **Neu** · Eine Prüfrunde aus ausgewählten Kommentaren speichern und zur ersten offenen Stelle zurückkehren.
- [x] **Drei Verbesserungen** · Markierung bei Drehung und Spaltenwechsel stabil halten. Erledigte Kommentare mit einem Schritt wieder öffnen. Beim Export Autor, Bezug und Text in zwei unabhängigen Readern prüfen.
- [x] **Website** · Am kommentierten Sternwarte-PDF die Auswahl im Dokument mit der Kommentaransicht verbinden. Die einzelne Beispielseite und den Download getrennt laden.

[Prüfstand 0.100](verification/100.md) · Browser-App und Website geprüft. Der vollständige PDF-Durchlauf erreicht 16,8 ms p95 in beide Richtungen. Der kurze Rückweg liegt bei 33,4 ms. Mit 0.101 für Windows geprüft und gemeinsam veröffentlicht.

### 0.101 · Write und References für lange Arbeiten

- [x] **Tempo** · 150 Seiten, 300 Quellen. Eingabe bis zum sichtbaren Ergebnis p95 höchstens 50 ms. Nur die betroffenen Absätze und Quellennummern neu berechnen.
- [x] **Neu** · Eine Quellenliste mit fehlenden Angaben und Sprung zu allen Zitaten derselben Quelle anbieten.
- [x] **Drei Verbesserungen** · Einträge aus RIS und BibTeX anhand nachvollziehbarer Kriterien zusammenführen. Manuelle Korrekturen bei Aktualisierungen schützen. Seitenumbrüche und Fußnoten beim DOCX- und PDF-Austausch prüfen.
- [x] **Website** · Eine kurze Arbeit mit zwei echten Quellen zeigen. Überarbeitbare Word-Datei, fertige PDF und Quellenliste nebeneinander anbieten und Unterschiede direkt am Beispiel benennen.

[Abnahme 0.101](verification/101.md) · Write 42,2 ms p95 im Median über drei Durchläufe. Unter Last bleiben Ausreißer. Neustart mit Dokumenten langsamer. Die nächste Runde behandelt Data und Rechnungen.

### 0.102 · Data und Rechnungen

- [x] **Tempo** · Eine 100.000-Zeilen-Tabelle in Abschnitten bearbeiten. Filter und verlässliche Summe in je höchstens 100 ms am p95, erste sichtbare Zeilen innerhalb einer Sekunde im Referenztest.
- [x] **Neu** · Die große CSV-Analyse um eine editierbare Arbeitskopie mit Vergleich vor dem Zurückschreiben erweitern.
- [x] **Drei Verbesserungen** · Zeilenhöhen und Spaltenbreiten bei Teilladung erhalten. Formelabhängigkeiten nur für geänderte Werte nachziehen. In Rechnungen Übernahme, Rundung und Steuer für jede Position nachvollziehbar zeigen.
- [x] **Website** · Druckkosten und Einnahmen aus derselben Beispieltabelle vergleichen. Einen absichtlichen Rundungsfehler zeigen und die korrigierte Datei direkt exportieren.

[Abnahme 0.102](verification/102.md) · Eigenständige Prüfung, Windows-Test und Veröffentlichung gemäß Freigabe mit unsigniertem Setup. Unternehmensvorgaben für KRech, Palette, neues Fenstermaß x und Taskleistenkorrektur. 100.000 Zeilen nach 129,1 ms im Median, Filter und exakte Summe zusammen 80,6 ms p95 im Median. Browserstart mit frischem Profil von 1888 auf 1906 ms, Wiederherstellung von 2564 auf 2600 ms. Der Windows-Kaltstart auf dem Zielgerät bleibt offen.

### 0.103 · Gestalten über mehrere Formate

- [ ] **Tempo** · In Design und Motion bei 100 Ebenen Verschieben und Skalieren mit p95 höchstens 32 ms pro Bild. Decodierung und hochauflösende Ausgabe getrennt messen.
- [x] **Neu** · In der Projektvorlage einen Vergleich von Folie, Brief und animierter Grafik vor dem Übernehmen anbieten.
- [x] **Drei Verbesserungen** · Kontrast auf dem tatsächlichen Bildhintergrund prüfen. Bewusst gesetzte lokale Stile explizit sperren. Verläufe und Glasflächen mit stabiler Ersatzfarbe in Druck und Export übertragen.
- [x] **Website** · Dasselbe Motiv mit drei Arbeitsflächen, heller und dunkler Kulisse sowie Druckansicht demonstrieren. Bedienleiste und Seitenverhältnis beim Umschalten stabil halten.

[Abnahme 0.103](verification/103.md) · Handstrich, Projektvergleich in vier Editoren und die [Sternwarten-Demo](https://tools.kulinna.art/#vorlage95) sind veröffentlicht. Alle 23 Bridge-5-Pakete und der Ersatzweg wurden geprüft. Unabhängige Prüfung und Windows-Test bestanden. Die Freigabe für das unsignierte Setup und offene Messziele gilt für 0.103.

**Offen** · Der Schlusslauf bei 100 Ebenen lag bei 16,7–16,8 ms je Bild am p95. Design benötigte beim Skalieren unter Last auch 33,3 ms. Den Ausreißer sowie Neuladen und Sitzungswiederherstellung weiter messen. Nächste Etappe ist 0.104 mit parallelen Effekten für Bühne und Publikum.

### 0.104 · Present und Motion vor Publikum

- [ ] **Tempo** · 50 Objekte und zehn parallele Effekte. Erste sichtbare Bewegung nach Klick p95 höchstens 50 ms für Bühne und Publikum getrennt.
- [x] **Neu** · Eine einzelne Klickgruppe mit ihren Überschneidungen in Zeitlupe prüfen und am selben Punkt fortsetzen.
- [x] **Drei Verbesserungen** · Laufende Effekte beim nächsten Klick erhalten. Lesereihenfolge am sichtbaren Textanfang ausrichten. Zeitleiste, Vorschau und Export auf dieselben Startzeiten abgleichen.
- [x] **Website** · Eine kurze Präsentation mit zwei schnell folgenden Klicks und reduzierter Bewegung anbieten. Im Formatvergleich erklären, welche Effekte bei PowerPoint entfallen.

[Abnahme 0.104](verification/104.md) · 150 neue Handstrich-Motive für die Bedienelemente, insgesamt 271 im Katalog. 14 Ansichten geprüft und neu aufgenommen. Website, Browser-App, Windows-Setup und beide Updatekanäle veröffentlicht. 24 Bridge-5-Pakete und Ersatzpaket geprüft. Die unabhängige Prüfung und der Windows-Test sind bestanden. Richard hat die unsignierte Ausgabe und die offenen Messziele für 0.104 freigegeben.

Offen bleiben 50 ms für Bühne und Publikum. Im Einzeltest mit fünf Klicks lag p95 bei 59,4 und 55,5 ms, mit paralleler Last bei 175,7 und 101 ms. Auf echter Präsentationshardware nachmessen. Als Nächstes folgt 0.105 mit dem Vergleich verknüpfter Karten in Notes, Boards und Flow.

### 0.105 · Notes, Boards und Flow

- [ ] **Tempo** · Bei 2.000 Karten Schwenken, Ziehen und Zoom p95 höchstens 32 ms pro Bild. Verbindungen über den sichtbaren Rand und Tastaturfokus auch nach schnellem Richtungswechsel erhalten.
- [x] **Neu** · Bei verknüpften Karten die Quelle mit der übernommenen Fassung vergleichen und ausgewählte Änderungen übernehmen.
- [x] **Drei Verbesserungen** · Verwaiste Verweise reparieren. Kopien eindeutig kennzeichnen. Flow vor dem erneuten Ausführen die betroffenen Eingaben zeigen und die bisherige Ausgabe bis zum Erfolg bewahren.
- [x] **Website** · Den Unterschied zwischen einer Kopie und einer aktualisierbaren Verknüpfung am Ablauf der Sternwarte ausprobieren lassen. Zurücksetzen ohne Seitenneustart.

[Abnahme 0.105](verification/105.md) · Klassische Bedienicons sind Standard. Handstrich ist unter Einstellungen → Oberfläche wählbar. Rechnungsvorlagen behalten ihre Farbpalette. Die Steuervorgabe stammt vom Unternehmen und kann pro Rechnung abweichen. Die [Sternwarte](https://tools.kulinna.art/#sternwarte94) zeigt den Unterschied zwischen einer Kopie und einer Verknüpfung. Website, Browser, Windows-Setup und beide Updatekanäle sind live. Die unabhängige Prüfung und der Windows-Test sind bestanden. 25 Bridge-5-Pakete und das Ersatzpaket wurden geprüft. Für die vollständige native Taskleistenkorrektur ist das Setup erforderlich. Richard hat die unsignierte Ausgabe und die offenen Messziele für 0.105 freigegeben.

Offen bleibt das Ziel von 32 ms pro Bild für 2.000 Karten. Bei p95 sank die Zeit für Ziehen von 66,6 auf 50,0 ms, für Schwenken von 116,7 auf 50,1 ms und für Zoom von 133,3 auf 50,0 ms. Fokus und Verbindungen blieben erhalten. Auf physischer Windows-Hardware nachmessen. Als Nächstes folgt 0.106 mit Documents, Code und Datentransfer.

### 0.106 · Documents, Code und Datentransfer

- [x] **Tempo** · Ein Projekt mit 1.000 Dateien und 500 MiB während des Exports weiterbearbeiten. P95 unter 100 ms bis zur Eingabe, Abbruch bis zur Rückmeldung unter 100 ms. Worker, Renderer und nativen Speicher getrennt messen.
- [x] **Neu** · Vor dem Umzug fehlende Dateien einmalig neu zuordnen und die korrigierten relativen Verweise in einer neuen Projektkopie speichern.
- [x] **Drei Verbesserungen** · Große Textquellen abschnittsweise auf Verweise prüfen. In Code nur geänderte Blöcke neu parsen und isoliert anzeigen. Bei fehlendem Speicherplatz Original und letzten intakten Stand mit gezieltem Fehlertest auf Windows erhalten.
- [x] **Website** · Bei der Wahl zwischen Projektpaket, Direkttransfer und vollständigem Archiv helfen. Eine beschädigte Testdatei und ein intaktes Gegenstück mit klarer Wiederherstellungsanleitung anbieten.

[Abnahme 0.106](verification/106.md) · 0.106 ist live. Documents repariert relative Verweise in einer neuen Kopie. Code aktualisiert unabhängige Vorschauabschnitte. Der [Gerätewechsel](https://tools.kulinna.art/#umzug106) lässt sich mit einem intakten und einem beschädigten Paket üben. Bei 500 MiB fiel die Exportzeit im Median von 9,07 auf 1,93 Sekunden. Die Eingabelatenz in Write stieg bei p95 von 49,0 auf 66,7 ms, der Abbruch blieb unter 17 ms. Unabhängige Prüfung, Windows-Test mit simuliertem Platzmangel, 26 Deltas und Ersatzpaket bestanden. Das freigegebene unsignierte Setup enthält den nativen Speicherschutz. Die nächste Version 0.107 prüft die gemeinsame Bedienung.

### 0.107 · Gemeinsame Bedienung und Abschlussprüfung

- [ ] **Tempo** · Die identischen Projekte gegen 0.97, 0.98 und 0.106 messen. Kalter Start, Wechsel, Wiederherstellung, Speicher nach einer Stunde und Hauptthread-Pausen veröffentlichen. Offene Grenzwerte je App einzeln ausweisen.
- [x] **Neu** · Eine lokale Bedienprüfung anbieten, die im aktuellen Dokument zu schwer erreichbaren Bedienelementen und kontrastarmen Stellen führt. Änderungen bleiben freiwillig und einzeln rückgängig zu machen.
- [x] **Drei Verbesserungen** · Fokus nach Dialogschluss zum Auslöser zurückführen. Radien, Abstände und Glasflächen aus gemeinsamen Gestaltungsvorgaben ableiten. Tastaturwege, Bildschirmleser und reduzierte Bewegung über alle Editoren prüfen.
- [ ] **Website** · Die drei Aufgaben für Schule, Studium und Verwaltung mit freiwilligen Testpersonen evaluieren. Einwilligung einholen, Ergebnisse anonymisieren und getrennt von automatisierten Läufen zeigen. Ohne Teilnehmende die Lücke ausdrücklich ausweisen.

[Abnahme 0.107](verification/107.md) · 0.107 ist live. Die lokale Bedienprüfung zeigt kleine Ziele, fehlende Tastaturwege und schwache Kontraste. Drei Verbesserungen betreffen Dialogfokus, gemeinsame Größen und die Bedienung bei reduzierter Bewegung. Alle 14 Ansichten bestanden die automatisierte Prüfung. Die [Testaufgaben](https://tools.kulinna.art/#projekte97) bieten einen freiwilligen lokalen Messbericht ohne Texteingaben. Neun Beispielexporte, die unabhängige Prüfung und der Windows-Test sind bestanden. Die freigegebene unsignierte Ausgabe ist über beide Updatekanäle erreichbar. Alle 27 Bridge-5-Pakete und das Ersatzpaket wurden geprüft.

Im seriellen Chromium-Test mit je 60 Wechseln pro Weg sank p95 bei den Tabs von 170,3 auf 143,8 ms. In der Seitenleiste stieg p95 von 157,5 auf 162 ms. Beide verfehlen die 100 ms. Die Wiederherstellung zweier Dokumente sank im Median von 2.976 auf 2.583 ms. Der Speicherkurztest über rund 62 Sekunden ergab bei 0.107 einen Anstieg von 24,96 auf 25,27 MiB JS-Heap. Die Stunde, der Windows-Kaltstart auf realer Hardware, ein externer Screenreader und freiwillige Tests stehen aus. Die nächste Runde 0.108 priorisiert die erste Eingabe nach dem Wechsel.

## 0.108 bis 0.117 · Veröffentlichungen und offene Prüfungen

Vorschlag für Windows, Browser und tools.kulinna.art. In der 0.x-Serie bleiben weitere Betriebssysteme außen vor. Jede Runde mit der Vorversion und 0.107 vergleichen. Zeiten für Eingabe und sichtbares Ergebnis getrennt erfassen. Je Bedienweg drei Durchläufe mit mindestens 20 Messungen, abwechselnd mit und ohne parallele Last. Alle Versionen werden einzeln gebaut, unabhängig geprüft, veröffentlicht und auf den Live-Kanälen getestet. Erst nach der Live-Prüfung abhaken.

### 0.108 · Ohne Wartezeit zum nächsten Dokument
[Prüfstand 0.108](verification/108.md) · Windows, Browser, Website und Updatepakete live geprüft. Zehn Tabs mit 351,5 ms p95 bis zum zweiten Frame. Messziel offen.

- [ ] **Tempo** · Bei zehn gemischten Tabs vom Klick bis zur sichtbaren Eingabe in 95 % der Fälle höchstens 100 ms. Nach 60 Minuten Wechseln höchstens 10 % mehr belegter Speicher als nach zehn Minuten bei identischer Belegung. Windows-Host und Browser getrennt messen.
- [x] **Neu** · Zwei Dokumente als Paar merken und mit einem Tastendruck jeweils zur letzten Bearbeitungsstelle wechseln.
- [x] **Drei Verbesserungen** · Häufig genutzte Editoren bereithalten. Veraltete Vorschauaufträge abbrechen. Die erste Eingabe nach dem Wechsel auch bei laufender Sicherung erhalten.
- [x] **Website** · Den Wechsel zwischen Write und Code mit zwei bearbeitbaren Beispielen zeigen. Ladezeit und Zeit bis zur ersten Eingabe getrennt erklären.

### 0.109 · Write und References vor der Abgabe

- [ ] **Tempo** · Bei 150 Seiten und 300 Quellen für Eingaben p95 höchstens 50 ms, für den Sprung zum Zitat höchstens 100 ms.
- [x] **Neu** · Vor der Abgabe Zitate ohne Quelle, Quellen ohne Verwendung und Platzhalter gemeinsam prüfen und im Text anspringen.
- [x] **Drei Verbesserungen** · Fußnoten über Seitenumbrüche zusammenhalten. Seitenangaben beim Wechsel des Zitierstils erhalten. Änderungen an einer Quelle vor der Übernahme an allen Fundstellen zeigen.
- [x] **Website** · Eine Arbeit mit drei eingebauten Fehlern zur Korrektur anbieten. Den korrigierten Stand als DOCX und PDF vergleichen.

[Abnahme 0.109](verification/109.md) · Windows, Browser und Website live. Eingabe p95 bei 41,4 ms, Zitatsprung bei 389,8 ms. Offenes Ziel 100 ms. Native Neuerungen per Setup. Nachtrag 0.108 im Browser nach einer Stunde +2,37 % JS-Heap.

### 0.110 · PDF zwischen Lesen und Prüfen

- [ ] **Tempo** · Bei 300 Seiten und 200 % Zoom in beiden Richtungen p95 höchstens 32 ms pro Bild. Keine leere sichtbare Seitenmitte.
- [x] **Neu** · Zwei PDF-Fassungen synchron blättern und beim Wechsel der Fassung am ausgewählten Absatz bleiben.
- [x] **Drei Verbesserungen** · Eingefügte Seiten beim Vergleich kennzeichnen. Kommentare neben der zugehörigen Textstelle öffnen. Markierungen über Spalten und Seiten hinweg verlustfrei speichern.
- [x] **Website** · Zwei Fassungen mit einer hinzugefügten Seite und verschobener Fußnote vergleichen. Die Musterdateien einzeln laden.

[Abnahme 0.110](verification/110.md) · Windows, Browser, Website und beide Updatekanäle live. Die Seitenmitte blieb durchgehend sichtbar. Die 32 ms bleiben offen.

### 0.111 · Data und Rechnungen nachvollziehbar verbinden

- [ ] **Tempo** · Bei 100.000 Zeilen Filter und Zwischensummen mit p95 höchstens 100 ms aktualisieren. Erste Rechnungsseite mit 100 Positionen innerhalb einer Sekunde anzeigen.
- [x] **Neu** · Für eine Rechnungsposition die zugrunde liegenden Tabellenzeilen öffnen und spätere Abweichungen vor einer Übernahme prüfen.
- [x] **Drei Verbesserungen** · Doppelte Übernahmen erkennen. Rundungsdifferenzen je Steuersatz ausweisen. Festgeschriebene Rechnungen vor Änderungen der Quelldaten schützen.
- [x] **Website** · Aus einer Beispieltabelle eine Abschlagsrechnung erstellen und eine nachträgliche Preisänderung im Entwurf prüfen.

[Abnahme 0.111](verification/111.md) · Windows, Browser und Website live. Data mit 100.000 Zeilen im Median bei 57,6 ms. Mit 138,5 ms im 95. Perzentil bleibt das Ziel offen. Erste Seite mit 100 Positionen nach 448 ms im Median. 31 Deltas geprüft. Setup unsigniert. Als Nächstes folgt 0.112 mit Present und Motion.

### 0.112 · Present und Motion im Probelauf

- [ ] **Tempo** · Bei 50 Objekten und zehn gleichzeitigen Effekten p95 höchstens 50 ms bis zur ersten Bewegung. Bühne und Publikum getrennt testen.
- [x] **Neu** · Klickzeitpunkte einer Probe lokal aufzeichnen und den Ablauf mit denselben Abständen wiederholen.
- [x] **Drei Verbesserungen** · Den nächsten Übergang vorladen. Nach einer Pause alle laufenden Effekte synchron fortsetzen. Die Wiedergabe mit reduzierter Bewegung vorab prüfen.
- [x] **Website** · Eine schnelle und eine ruhige Probe derselben Folie abspielen. Die Wiedergabe erst nach einem Klick starten.

[Abnahme 0.112](verification/112.md) · Windows, Browser und Website live. Letzte Probe mit 1 → 2 → 1 bestätigt. Bühne bei 54,9 ms, Publikum bei 46,5 ms im Median der p95-Werte. Die 50 ms bleiben offen. 32 Updatepakete geprüft. Setup unsigniert. Als Nächstes folgt Design in 0.113.

### 0.113 · Design für mehrere Ausgaben

- [ ] **Tempo** · Bei 100 Ebenen Verschieben und Skalieren mit p95 höchstens 32 ms pro Bild. Die hochauflösende Ausgabe getrennt messen.
- [x] **Neu** · Eine gemeinsame Bildmitte für Hochformat, Querformat und Quadrat setzen und pro Ausgabe überschreiben.
- [x] **Drei Verbesserungen** · Abstände beim Einrasten anzeigen. Abgeschnittene Texte vor dem Export melden. Gesperrte Ebenen bei Sammeländerungen überspringen.
- [x] **Website** · Einen Bildausschnitt für drei Formate interaktiv wählen und die fertigen Motive einzeln herunterladen.

[Abnahme 0.113](verification/113.md) · Browser, Windows und Website live. Drei Formate mit gemeinsamer Bildmitte, gesperrte Ebenen, Abstände und Warnung vor beschnittenem Text geprüft. Bei 100 Ebenen blieben Verschieben und Skalieren mit 83,4 bzw. 116,8 ms im Median der p95-Werte über dem 32-ms-Ziel. Setup unsigniert. Weiter mit Notes, Boards und Flow.

### 0.114 · Von Notes über Boards zu Flow

- [ ] **Tempo** · Bei 2.000 Karten Schwenken, Ziehen und Zoom jeweils mit p95 höchstens 32 ms pro Bild. Nach einem Richtungswechsel bleiben alle sichtbaren Verbindungen erhalten.
- [x] **Neu** · Markierte Absätze einer Notiz als verknüpfte Karten anlegen und als geordnete Auswahl an Flow übergeben.
- [x] **Drei Verbesserungen** · Karten per Tastatur umsortieren. Zur ursprünglichen Textstelle zurückspringen. Vor dem Ausführen von Flow nur geänderte Eingaben hervorheben.
- [x] **Website** · Aus einem Sitzungsprotokoll drei Aufgaben ableiten und die Reihenfolge bis zur Ausgabe verfolgen.

[Abnahme 0.114](verification/114.md) · Browser, Windows und Website live. Notes-Auszüge, Kartensortierung, Rücksprung und geänderte Flow-Eingaben geprüft. Bei 2.000 Karten blieben Verbindungen erhalten. 50 ms Bildzeit p95 statt angestrebter 32 ms. Setup unsigniert. Weiter mit schreibgeschützter Wiederherstellung einzelner Ordner.

### 0.115 · Documents und Datensicherung

- [ ] **Tempo** · Eine Sicherung mit 1.000 Dateien und 500 MiB prüfen. Währenddessen Eingabe und Abbruch jeweils mit p95 unter 100 ms. Zeit bis zur ersten verwertbaren Rückmeldung unter einer Sekunde.
- [x] **Neu** · Eine Sicherung schreibgeschützt öffnen und einzelne Ordner als Kopie wiederherstellen.
- [x] **Drei Verbesserungen** · Platzbedarf vor dem Import anzeigen. Namenskonflikte gemeinsam auflösen. Bei einem Abbruch den bisherigen Zustand samt Index erhalten.
- [x] **Website** · An einem Testarchiv die Wiederherstellung eines einzelnen Ordners üben und zeigen, welche Daten unverändert bleiben.

[Abnahme 0.115](verification/115.md) · Browser, Windows und Website live. Schreibgeschütztes Öffnen und Kopieren einzelner Ordner aus ZIP und Direkttransfer geprüft. Bei 500 MiB Abbruch p95 3,9 ms separat und 140,9 ms unter Last. Setup unsigniert. Weiter mit Installation und Updates.

### 0.116 · Installation und Updates

- [ ] **Tempo** · Kalten Windows-Start und Browserstart mit leerem Profil getrennt gegen 0.107 messen. Jeweils mindestens 20 % schneller starten. Wiederanlauf mit zwei und zehn Dokumenten separat ausweisen.
- [x] **Neu** · Einen lokalen Updatebericht mit Ausgangsversion, tatsächlicher Hostkennung, gewähltem Weg und Prüfergebnis zum Kopieren anbieten.
- [x] **Drei Verbesserungen** · Kompatible native Änderungen automatisch mitliefern. Unterbrochene Downloads nach Integritätsprüfung fortsetzen. Beim Neustart veraltete Updatehinweise verwerfen.
- [x] **Website** · Die getesteten Wege ab jeder Ausgangsversion aus den Freigabedaten anzeigen. Ausnahmen, Signatur und Ersatzpaket klar benennen.

[Abnahme 0.116](verification/116.md) · Browser, Windows und Website live. Kopierbarer Bericht und 36 Updatewege geprüft. Neue Downloadfortsetzung erfordert manuelles Setup. Automatisches natives Update bleibt auf passende Signaturen begrenzt. Setup unsigniert. Browserstart 2.958 ms gegenüber 2.906 ms in 0.107. Ziel und Windows-Kaltstart offen. Weiter mit Alltag und Übungsmodus.

### 0.117 · Gemeinsame Bedienung im Alltag

- [ ] **Tempo** · Alle offenen Grenzwerte pro App gegen 0.107 und die jeweilige Vorversion prüfen. Erste Eingabe, lange Einzelbilder und Speicher nach einer Stunde auf zwei physischen Windows-Geräten und im Browser veröffentlichen.
- [x] **Neu** · Einen persönlichen Übungsmodus mit zurücksetzbaren Beispieldokumenten und denselben Befehlen wie im echten Projekt anbieten.
- [x] **Drei Verbesserungen** · Tastaturwege anhand beobachteter Umwege kürzen. Ansagen mit einem Bildschirmleser prüfen. Dialoge bei 320 px und 200 % Zoom ohne verdeckte Aktionen bedienen.
- [ ] **Website** · Die Aufgaben mit je fünf freiwilligen Personen aus Schule, Studium und Verwaltung nach Einwilligung prüfen. Ziel sind mindestens vier selbstständige Abschlüsse je Gruppe. Nur anonymisierte Ergebnisse zeigen, fehlende Teilnahmen und automatische Tests getrennt ausweisen.

[Abnahme 0.117](verification/117.md) · Browser, Website und Windows live. 13 isolierte Beispiele, Tastaturwege, Orca-Ausgaben, 11 Dialoge und neun Übungswege auf der Website geprüft. Erststart in Chromium 3.978 statt 4.212 ms bei 0.107. Ziele für Tempo, zwei echte Windows-Geräte und 15 freiwillige Teilnahmen bleiben offen. Setup unsigniert.

## 0.118 bis 0.127 · Veröffentlichungen und offene Prüfungen

Zuerst soll der aktive Editor auf Eingaben reagieren. Die nächsten Ausgaben räumen deshalb Start, Fensterwechsel und Speichern vor weiteren Funktionen auf. Jede Version bekommt eine neue Funktion am Ort der Aufgabe, drei Verbesserungen und ein überprüfbares Beispiel auf der Website. Geplant sind Windows und Browser einschließlich der eigenständigen HTML-Datei. Weitere native Plattformen bleiben für 0.x ausgenommen.

Vor und nach jeder Änderung denselben Ablauf mit 0.117 und der unmittelbaren Vorversion messen. Für p95 jeweils mindestens 30 Vorgänge, bei Starts mindestens fünf getrennte Durchläufe und den Median angeben. Eingabe, sichtbares Ergebnis, lange Einzelbilder und Speicher getrennt ausweisen. Last und Geräte angeben. Einen Fehllauf mit Ursache protokollieren. Nach jeder Version Bedienung, Tastatur, 320 px und 200 % Zoom, Dateitreue, Offline-Betrieb und Updatewege prüfen. Nach der Veröffentlichung die öffentlichen Dateien mit den geprüften Builds abgleichen. Nur bestätigte Ergebnisse abhaken. Die bisherige Teilfreigabe endet mit 0.117.

### 0.118 · Sofort im richtigen Dokument schreiben

- [ ] **Tempo** · Zehn gemischte Dokumente. Vom Klick bis zur sichtbar eingefügten Eingabe höchstens 100 ms p95, getrennt für Tab und Seitenleiste. Ohne nachträglich erzwungenen Fokus messen. Nach 60 Minuten höchstens 10 % mehr belegter Speicher als nach zehn Minuten.
- [x] **Neu** · Mit einer Rücksprungliste die letzten Bearbeitungsstellen samt Cursor, Auswahl und Zoom erneut öffnen.
- [x] **Drei Verbesserungen** · Nur die gewählte Arbeitsfläche sofort aktualisieren. Überholte Vorschauen bei schnellen Wechseln abbrechen. Beim Wechsel die erste Eingabe im richtigen Dokument und die Rücknahmehistorie erhalten.
- [x] **Website** · Zwischen drei Beispieldokumenten wechseln und zur geänderten Stelle springen. Wartezeit bis zur ersten sichtbaren Eingabe lokal anzeigen.

[Abnahme 0.118](verification/118.md) · Browser, Windows und Website live. Letzte Bearbeitungsstellen mit Alt+F8, echte Vorschauen und interaktive Data-Present-Demo. Write in der Leiste in zwei Läufen nach rund 312 statt 522 ms. Bei zehn Tabs sind 100 ms p95 offen. Setup unsigniert.

### 0.119 · Start und Wiederherstellung

- [ ] **Tempo** · 20 % kürzerer Erststart gegenüber 0.107 auf derselben Maschine. Kaltstart nach Herunterfahren, leeres Browserprofil und Wiederanlauf mit zwei sowie zehn Dateien getrennt messen.
- [x] **Neu** · Wenn eine Datei den Start blockiert, die übrigen Dokumente öffnen und für genau diese Datei „Erneut versuchen“ oder „Speicherort suchen“ anbieten.
- [x] **Drei Verbesserungen** · Hintergrundeditoren erst nach dem aktiven Dokument starten. Doppelte Taskleistensymbole im Wiederanlauf abfangen. Unterbrochene Updates mit signierten Testpaketen, defektem Delta und altem Host prüfen.
- [x] **Website** · Eine fehlende Datei und einen unterbrochenen Download simulieren. Den möglichen Ersatzweg anhand von Ausgangsversion und Host erklären.

[Abnahme 0.119](verification/119.md) · Einzelne Dateien wiederfinden, übrige Sitzung weiter öffnen und doppelte Fenster abfangen. Website mit Abbruchprobe. Browserstart im Median 3.016 statt 4.489 ms in 0.107. Physischer Kaltstart offen. Für die native Fensterkorrektur das getestete unsignierte Setup verwenden.

### 0.120 · Documents und verlässliche Kopien

- [ ] **Tempo** · Bei 1.000 Dateien und 500 MiB erste Rückmeldung unter einer Sekunde. Eingabe und Abbruch unter 100 ms p95. Große Vorschauen außerhalb des sichtbaren Bereichs pausieren.
- [x] **Neu** · Vor der Rücksicherung die Unterschiede zum aktuellen Ordner anzeigen und einzelne Änderungen zur Übernahme markieren.
- [x] **Drei Verbesserungen** · Fehlende Laufwerke und echte Löschungen unterscheiden. Bei Namenskonflikten den Zielpfad und beide Änderungsdaten zeigen. Nach Abbruch Index, Original und Autosave unverändert nachweisen.
- [x] **Website** · Eine geänderte Datei aus dem Beispielarchiv zurückholen. Eine unveränderte und eine neuere Datei im Ziel zum Vergleich stehen lassen.

[Abnahme 0.120](verification/120.md) · Documents vergleicht eine Ordnerebene und übernimmt nur markierte Dateien mit Vorher-Kopie. Laufwerke sind bei fehlender Verbindung geschützt, neuer Status über geprüftes unsigniertes Setup. Website mit Dateivergleich. Bei 500 MiB Eingabe 71 und Abbruch 66 ms p95, Einhaltung unter hoher Last offen.

### 0.121 · Write und References vor dem Versand

- [ ] **Tempo** · 150 Seiten, 300 Quellen. Eingabe höchstens 50 ms und Sprung zur Fundstelle höchstens 100 ms p95. Seitenumbruch und Quellenabgleich getrennt messen.
- [x] **Neu** · Einen ausgewählten Absatz samt zugehörigen Quellen und Fußnoten als eigenständigen Auszug exportieren.
- [x] **Drei Verbesserungen** · Nur betroffene Absätze neu umbrechen. Nach einer Quellenkorrektur zur ursprünglichen Textauswahl zurückkehren. Nummerierung, Tabellen und Fußnoten in DOCX und PDF mit unabhängigen Lesern prüfen.
- [x] **Website** · Einen Beleg korrigieren, den Absatz exportieren und die enthaltenen Quellen neben der Vorschau prüfen.

[Abnahme 0.121](verification/121.md) · Write exportiert Absätze mit Quellen und Fußnoten als DOCX oder über Drucken als PDF. Auswahl und Fokus kehren nach der Korrektur zurück. Website mit HTML-Auszug. Umbruch schneller, Eingabe 83 und Zitatsprung 686 ms p95, beide Ziele offen. Unsigniertes Setup und Web geprüft.

### 0.122 · PDF über mehrere Korrekturrunden

- [ ] **Tempo** · 300 Seiten bei 200 % Zoom. In beiden Richtungen höchstens 32 ms p95 pro Bild, ohne leere Seitenmitte. Auswahl und Kommentar beim schnellen Richtungswechsel erhalten.
- [x] **Neu** · Kommentare einer alten Fassung in die neue übernehmen. Eindeutige Fundstellen vorab zeigen und unklare Zuordnungen einzeln bestätigen lassen.
- [x] **Drei Verbesserungen** · Sichtbare Seiten beim Rendern vorziehen. Markierung auf gedrehten Seiten an der Zeichenhöhe ausrichten. Position und Antwortbezug mit zwei unabhängigen PDF-Lesern prüfen.
- [x] **Website** · Einen verschobenen Absatz und einen mehrdeutigen Treffer gegenüberstellen. Die kommentierte Beispielfassung als PDF anbieten.

[Abnahme 0.122](verification/122.md) · PDF-Kommentare zwischen Fassungen übertragen, mit Fundstellenvergleich, Antworten und Beispiel-PDF auf der Website. Beim Scrollen 134 statt 153 Bilder über 32 ms und keine leeren Seitenmitten im Test. 50 ms p95, Ziel offen. Web und unsigniertes Setup geprüft.

### 0.123 · Data und Rechnungen vor dem Ausstellen

- [ ] **Tempo** · Filter und Summen bei 100.000 Zeilen höchstens 100 ms p95, auch bei bisher unbenutzten Filtern. Erste Seite einer Rechnung mit 100 Positionen unter einer Sekunde.
- [x] **Neu** · Änderungen aus Data als Vergleich von Menge, Preis und Steuer zeigen. Nur ausgewählte Änderungen in einen Rechnungsentwurf übernehmen.
- [x] **Drei Verbesserungen** · Verschobene Zeilen anhand eindeutiger Schlüssel erkennen. Rundungsdifferenzen für jeden Steuersatz erläutern. Ausgestellte Rechnungen beim erneuten Abgleich schreibgeschützt halten.
- [x] **Website** · Zwei Preise verändern und nur einen davon in einen Musterentwurf übernehmen. Die Auswirkung auf Netto, Steuer und Brutto live anzeigen.

[Abnahme 0.123](verification/123.md) · Einzelne Data-Werte vergleichen, Rundung erklären und ausgestellte Rechnungen schützen. Website mit zwei Preisen. Rechnung mit 100 Positionen nach 699 ms sichtbar. CSV-Eingabe im Median 0,5 statt 36,3 ms blockiert, aber sichtbares Ergebnis bei neuen Filtern mit 246,5 statt 216,2 ms p95 langsamer. Web und unsigniertes Setup geprüft.

### 0.124 · Present und Motion vor Publikum

- [ ] **Tempo** · 50 Objekte, zehn überlappende Effekte. Erste sichtbare Bewegung auf Bühne und Publikumsfenster jeweils höchstens 50 ms p95. Wiedergabe mit schnellen Folgeklicks und zwei Bildschirmen prüfen.
- [x] **Neu** · Einen Abschnitt der letzten Probe markieren, separat wiederholen und nur dessen Zeitpunkte ersetzen.
- [x] **Drei Verbesserungen** · Die nächsten sichtbaren Objekte vorladen. Klickreihenfolge und Überlappungen in der Zeitleiste gemeinsam zeigen. Bei reduzierter Bewegung die Inhalte ohne Verzögerung lesbar halten.
- [x] **Website** · Einen Übergang zweimal auslösen, überlappende Bewegungen prüfen und den gewählten Abschnitt erneut proben.

[Abnahme 0.124](verification/124.md) · Teilproben in Present, überlappende Effekte und pixelgleiche Motion-Vorschau. Web-Beispiel und unsigniertes Setup geprüft. Bewegung im Paarvergleich p95 Bühne 47 ms, Publikum 43,3 ms. Unter Last über 50 ms, zwei echte Bildschirme offen. Erstmals separater Delta-Eintrag, 44 Updatewege geprüft.

### 0.125 · Design und einheitliche Vorlagen

- [ ] **Tempo** · Bei 100 Ebenen Verschieben und Skalieren jeweils höchstens 32 ms p95 pro Bild. Die Ausgabe in hoher Auflösung getrennt messen. Laufende Exporte innerhalb von 100 ms auf Abbruch reagieren lassen.
- [x] **Neu** · Eine Änderung an einem verknüpften Markenstandard vorab in Design, Present und Rechnungsvorlagen vergleichen und je Vorlage übernehmen.
- [x] **Drei Verbesserungen** · Lokale Ausnahmen für Farben und Schriften bewahren. Abgeschnittene Texte direkt auf der betroffenen Ebene zeigen. Bildmittelpunkte und Abstände über Hochformat, Querformat und Quadrat erhalten.
- [x] **Website** · Eine gemeinsame Schrift und Akzentfarbe in drei echten Layouts wechseln. Export und Vorschau auf abgeschnittenen Text vergleichen.

[Abnahme 0.125](verification/125.md) · Vorlagen in Design, Present und Rechnungen vergleichen. Zahleneingaben ziehen, Zoomleiste überarbeitet, einheitliche 1x-Radien. Website mit drei prüfbaren PNG-Layouts. 100 Ebenen p95 16,7 ms bei ruhiger Umgebung, unter Last über 32 ms. PNG-Abbruch 1,6 ms. Web und unsigniertes Setup geprüft.

### 0.126 · Notes, Boards, Flow und Code

- [ ] **Tempo** · Bei 2.000 Karten Schwenken, Ziehen und Zoom jeweils höchstens 32 ms p95 pro Bild. Große Textvorschauen in Code in Abschnitten laden und die erste Eingabe unter 100 ms p95 halten.
- [x] **Neu** · Ein Flow-Ergebnis als bearbeitbaren Änderungsvorschlag in Code öffnen und einzelne geänderte Abschnitte zurückübernehmen.
- [x] **Drei Verbesserungen** · Verknüpfungen zu Notizen nach Absatzverschiebungen prüfen. Beim Schwenken nur sichtbare Karten und Verbindungen aktualisieren. Abgebrochene Vorschläge vollständig verwerfen und den ursprünglichen Text erhalten.
- [x] **Website** · Eine Materialliste aus Notes sortieren, doppelte Einträge vergleichen und eine Änderung bewusst verwerfen.

[Abnahme 0.126](verification/126.md) · Flow-Vorschläge in Code bearbeiten, Dubletten sicher erhalten, Notes-Fundstellen wählen und große Vorschauen in Abschnitten anzeigen. Website mit einer Materialliste. Eingabe p95 80,1 statt 95,2 ms ohne parallele Builds. Boards Ziehen 16,7 ms, Schwenken 49,9 und Zoom 33,3 ms offen. Web und unsigniertes Setup geprüft.

### 0.127 · Alltagstest und gemeinsame Bedienung

- [ ] **Tempo** · Alle offenen Werte gegen 0.107, 0.117 und 0.126 erneut messen. Eine Stunde Arbeiten mit zehn Dokumenten im Browser und auf zwei physischen Windows-Geräten separat ausweisen. Auch Verzögerungen über 200 ms zeigen.
- [x] **Neu** · Im Übungsmodus nach einer Unterbrechung an der letzten Aufgabe fortsetzen und auf Wunsch nur den nächsten Arbeitsschritt einblenden.
- [x] **Drei Verbesserungen** · Suchtreffer mit Orca und einem Windows-Bildschirmleser prüfen. Hilfetexte und Rollennamen sprachlich trennen. Die drei häufigsten beobachteten Bedienhürden mit Vorher-Nachher-Aufnahmen beheben.
- [ ] **Website** · Je fünf freiwillige Personen aus Schule, Studium und Verwaltung nach Einwilligung testen lassen. Mindestens vier selbstständige Abschlüsse je Gruppe anstreben. Nur anonymisierte Ergebnisse veröffentlichen und fehlende Teilnahmen offenlassen.

[Abnahme 0.127](verification/127.md) · Übungen am letzten Schritt fortsetzen, nur die nächste Anweisung zeigen und leere Suchfilter direkt zurücksetzen. Die Tests mit NVDA und Orca sind bestanden. Chromium-Start 2.842 ms statt 3.139 ms in 0.107. Das Ziel von 20 %, die Tests auf physischen Geräten und die freiwilligen Praxistests bleiben offen. Website, HTML und unsigniertes Setup veröffentlicht. Alle 47 geprüften Oberflächenupdates ab 0.81 funktionieren.

## 0.128 · Direkte Werteingabe und schneller wechseln

Schneller weiterarbeiten, Änderungen schon vor der Übernahme erkennen und dieselbe Datei zuverlässig in anderen Programmen öffnen. Wir entwickeln in 0.x für Windows und Browser mit eigenständiger HTML-Datei. Die Website zeigt den jeweiligen Arbeitsgang mit Beispieldaten. Data und Present stehen weiter direkt unter dem Einstieg. Die grünen Tabellen bleiben beim Wechsel des Foliendesigns unverändert.

### Abnahme in jeder Version

Mit 0.127 und der direkten Vorversion am gleichen Dokument messen. Vor einer Optimierung die längsten Abschnitte im Zeitprofil benennen und anschließend denselben Ablauf wiederholen. Für Eingaben mindestens 30 Vorgänge, für Starts mindestens fünf getrennte Durchläufe. Median, p95, Maximalwert, Anzahl über 200 ms und Last nennen. Eingabebereitschaft, erstes sichtbares Ergebnis und Speicher getrennt messen. Kein nachträgliches Setzen des Fokus im Wechseltest. Die bisherigen, noch offenen Messziele gelten weiter.

Rechteckige Bedienelemente folgen dem Radius 1x mit x = 0,016 × Breite × Höhe / (Breite + Höhe). Frei gestaltete Dokumentformen erhalten ihre eigenen Radien. Beim Ziehen eines numerischen Werts gilt links kleiner, rechts größer, ein Feldschritt je 8 CSS-Pixel. Ziehbare Zahlenfelder und Menüwerte haben keine sichtbare Schiene und keinen separaten Griff. Die Zahl ist selbst die Bedienfläche. Ein normaler Klick bleibt möglich. Escape verwirft die Geste. Eigenständige Zeitachsen und freie Darstellungsformen bleiben erhalten. Vorschau, Bearbeitung und Export mit denselben Beispielen prüfen. Keine Bewegung an der Textauswahl. Reduzierte Bewegung, Tastatur, 320 px und 200 % Zoom abdecken. Jede Ausgabe einzeln prüfen, auf Windows installieren und nach Veröffentlichung Website, HTML, Setup und sämtliche unterstützten Updatepfade abrufen. Ungeprüfte Punkte bleiben offen.

### 0.128 · Zwischen Aufgaben wechseln

**Korrektur für 0.128** · Den zusätzlichen Zoomregler und die doppelte Schiene bei „Zu Zeile“ entfernen. Prozentzahlen direkt ziehen und per Tastatur bedienen. Auf der Website die Zahlen zur Gästezahl und zum Bildausschnitt unmittelbar verstellen. Bei 320 px und 200 % Zoom prüfen, dass keine zusätzliche Leiste entsteht.

- [ ] **Tempo** · Bei zehn gemischten Dokumenten vom Klick bis zum ersten sichtbaren Zeichen höchstens 100 ms p95. Tab und Seitenleiste getrennt messen. Arbeit an versteckten Ansichten und gemeinsame Neuberechnungen mit einem Zeitprofil belegen.
- [x] **Neu** · Mit gedrückter Taste einen anderen offenen Tab vorübergehend ansehen. Loslassen führt an die ursprüngliche Eingabestelle zurück. Eine bewusste Bestätigung wechselt dauerhaft.
- [x] **Drei Verbesserungen** · Fokus sofort an den aktiven Editor übergeben. Vorschauanfragen beim Verlassen abbrechen. Letzten gültigen Ausschnitt mit Seitenstand und Zoom aktualisieren, sobald sich der Inhalt ändert.
- [x] **Website** · Den Wechsel zwischen Quelle und Text mit Tastatur und Touch zeigen. Die zweite Ansicht erst bei Bedarf laden. Auf schmalen Geräten bleibt die Rückkehr an derselben Stelle erreichbar.

[Abnahme 0.128](verification/128.md) · Zahlenwerte lassen sich direkt ohne sichtbare Schiene ziehen. F9 zeigt vorübergehend einen anderen Tab, Enter wechselt dauerhaft. Im Chromium-Vergleich mit zehn offenen Dokumenten sank die Zeit bis zum Folgebild über die Seitenleiste im 95. Perzentil von 548 auf 340 ms. Bei Tabs stieg sie von 409 auf 459 ms. Das Ziel von 100 ms bleibt offen. Website, Browser, HTML und unsigniertes Windows-Setup sind veröffentlicht. Alle 48 geprüften Oberflächenupdates ab 0.81 sind verfügbar.

## 0.129 bis 0.138 · Umsetzungsstand

### 0.129 · Zuverlässiger Start und lokale Dateien

- [ ] **Tempo** · Leeres Browserprofil um mindestens 20 % gegenüber 0.107 beschleunigen. Wiederanlauf mit zwei und zehn Dateien messen. Windows nach Herunterfahren gesondert testen. Den ersten nutzbaren Editor vor weitere Vorschauen setzen.
- [x] **Neu** · Eine Sitzung vor dem Wiederöffnen auf die gerade benötigten Dokumente begrenzen und die übrigen später gesammelt nachladen.
- [x] **Drei Verbesserungen** · Offline-Laufwerke erneut verbinden. Ursprungsdatei und lokale Sicherung deutlich unterscheiden. Die zuletzt aktive Datei bei Teilwiederherstellung beibehalten, soweit ausgewählt.
- [x] **Website** · Unter Downloads installierte Version, passendes Setup und Wirkungsbereich des inkrementellen Updates erläutern. Das Startbeispiel um ein entferntes Laufwerk ergänzen.
- [x] **Zahlenfelder in allen Apps, einschließlich Schriftgröße** · Vor dem ersten Klick lässt sich der Wert mit dem Mausrad oder durch horizontales Ziehen direkt auf der Zahl ändern. Links verringert den Wert, rechts erhöht ihn. Ein Klick ohne Ziehen startet die Texteingabe. Dann setzt ein weiterer Klick den Cursor und Ziehen markiert Ziffern. Weder Ziehen noch Mausrad ändern dabei den Wert. Erst ein Klick außerhalb des Feldes aktiviert beide Gesten wieder. Das bloße Verlassen mit dem Mauszeiger reicht nicht. Ohne sichtbaren Regler in Windows und im Browser prüfen.

[Abnahme 0.129](verification/129.md) · Funktions-, Windows- und Live-Prüfung bestanden. Ziel für den Erststart und physische Geräte bleiben offen.

### 0.130 · Write mit Korrekturen aus Word

- [x] **Rechtschreibprüfung** · F7 oder „Fehler prüfen“ durchsucht in Write das ganze Dokument lokal. Einmal ignorieren, im Dokument ignorieren, eigene Korrektur und Wörterbuch.
- [x] **Tabellen** · Größenraster per Klick oder Ziehen. Write mit Übernahme von Rahmen und Farben, Kontextmenü und echten rechteckigen Zellverbünden. Freiformen sind optisch verbunden, behalten getrennte Eingabebereiche und sind kein automatischer Textumfluss. Zahnrad in Write, Present und Data.
- [x] **Bedienung** · Erneutes Strg+F in Write, Present und Code schließt die Suche. Permanente Filter behalten ihren Wert. Funktionssuche neben Erweitert, animierte Seitenleiste ohne App-Vorschau, native Schreibmarke.
- [x] **Prüfung im Browser** · DOCX-Textänderungen mit Urheber und Zeit importiert und exportiert, Annahme und Ablehnung geprüft. Der Test umfasst keine Strukturänderungen. Die Website bietet eine Beispieldatei mit zwei Ersetzungen.

- [x] **Fensterleisten** · Durchgehende Flächen bis zu den Fensterknöpfen und zum Autospeichern-Schalter. Die Prüfung in Chromium simuliert die Windows-Titelleiste.
- [ ] **Tempo** · 150 Seiten und 300 Quellen. Eingabe höchstens 50 ms, Sprung zur Fundstelle höchstens 100 ms p95. Nur betroffene Absätze, Fußnoten und Seiten neu berechnen.
- [ ] **Neu** · Nachverfolgte Einfügungen und Löschungen aus DOCX im Text prüfen, einzeln annehmen oder ablehnen und verbleibende Änderungen mit Urheber und Zeit wieder ausgeben.
- [ ] **Drei Verbesserungen** · Verankerte Kommentare beim Bearbeiten mitführen. Nummerierungen beim Einfügen fortsetzen. Abweichungen bei fehlenden Schriften vor dem Export nennen und an der ersten betroffenen Stelle zeigen.
- [ ] **Website** · Einen Absatz mit zwei Änderungsvorschlägen anbieten. Die korrigierte DOCX als Beispiel herunterladen und nach erneutem Öffnen in Word und LibreOffice prüfen.

### 0.131 · Present mit Folienmastern

**Geprüfter Funktionsumfang** · Write, Present und Design bieten Bildzuschnitt, neun Zuschnittanker, eine Pixelgrenze sowie PNG und JPEG mit Qualitätswahl. In Write lassen sich Bilder per Umschalt-Klick zusammen auswählen, verschieben und skalieren. Die Auswahl ist temporär. Beim freien Gruppenzug werden Bilder aus dem Textfluss gelöst. Über „Seitenformatierung folgen“ lassen sie sich zurücksetzen.

**Zeichnen und Tabellen** · In Write entstehen Freihandstriche direkt auf der Seite und Textfelder als bearbeitbare SVG-Grafik. Weitere Editoren mit gemeinsamem Mediendialog erhalten eine Zeichenfläche. Rechtsziehen ordnet in Write ganze Zeilen oder Spalten neu. Verschiebungen, die Zellverbünde trennen würden, werden abgewiesen. Das Zurücksetzen betrifft dort die Zeilenhöhen und Spaltenbreiten.

**Grenzen** · Freies Stapeln von Tabellen, direkte Stifteingabe in jedem Editor und einheitliches Einrasten aller Objekttypen sind offen. Der Present-Import liest die Platzhaltergeometrie der benutzten PowerPoint-Layouts. Der Export vollständiger Folienmaster bleibt offen.

**Messung** · Im abschließenden Chromium-Test mit 50 Objekten, zehn Effekten und fünf schnellen Klicks lag p95 bei 45,1 ms auf der Bühne und 38 ms im Publikumsfenster. Zwischenstände lagen bei 51,7 und 78 ms auf der Bühne. Bestätigung auf zwei physischen Geräten steht aus.


- [ ] **Tempo** · Bei 50 Objekten und zehn gleichzeitigen Effekten den ersten sichtbaren Schritt in beiden Fenstern unter 50 ms p95 halten. Schnelle Folgeklicks und zwei Ausgabegeräte einbeziehen.
- [ ] **Neu** · Einen PPTX-Folienmaster mit Titel-, Text- und Bildplatzhaltern übernehmen, anpassen und auf ausgewählte Folien anwenden.
- [ ] **Drei Verbesserungen** · Direkte Änderungen auf einzelnen Folien schützen. Textumbrüche in Miniatur und Präsentation angleichen. Reihenfolge und gleichzeitige Effekte in der Zeitleiste mit der Wiedergabe vergleichen.
- [x] **Website** · Unter der Data-Tabelle zwei Folienlayouts zur Auswahl stellen. Farben, Schrift und Termin wirken weiter nur auf Present. Eine Beispielfolie für PowerPoint bereitstellen.

### 0.132 · Data und Excel gemeinsam nutzen

- [ ] **Tempo** · Neue und wiederholte Filter sowie Summen über 100.000 Zeilen bis zur sichtbaren Antwort unter 100 ms p95 bringen. Rechenzeit und Darstellung separat ausweisen.
- [ ] **Neu** · Benannte Tabellenbereiche mit strukturierten Formelbezügen aus XLSX bearbeiten und mit überprüfbaren Ergebnissen zurückschreiben.
- [ ] **Drei Verbesserungen** · Unsichtbare Zeilen von der Bildschirmberechnung ausnehmen. Spaltenbreiten und Datumsformate bewahren. Nicht unterstützte Formeln im Original erhalten und vor der Weitergabe kennzeichnen.
- [ ] **Website** · Im Beispiel Freitag bis Sonntag einen weiteren Tag ergänzen und den Balken direkt mit der Zelle verbinden. Beispielformeln in Excel und LibreOffice erneut rechnen lassen.

### 0.133 · PDF mit mehreren Prüfern

- [ ] **Tempo** · Bei 300 Seiten und 200 % Zoom in beide Richtungen höchstens 32 ms pro Bild p95. Bei Richtungswechseln keine leere Seitenmitte, keine doppelte Textebene und kein Sprung der Auswahl.
- [ ] **Neu** · Kommentare als XFDF-Datei austauschen und beim Einlesen mit vorhandenen Markierungen, Antworten und gelösten Hinweisen zusammenführen.
- [ ] **Drei Verbesserungen** · Antworten eindeutig zuordnen. Doppelte Importe erkennen. Bei geänderten Seiten die Fundstelle vor Übernahme zeigen und bei Unsicherheit nachfragen.
- [ ] **Website** · Zwei Beispieldateien mit einer verschobenen Markierung anbieten. Einlesen und erneutes Öffnen in einem zweiten PDF-Reader prüfen.

### 0.134 · Design und Motion wie in der Ausgabe

- [ ] **Tempo** · 100 Ebenen unter 32 ms p95 beim Bewegen und Skalieren, Exportabbruch unter 100 ms. Die tatsächliche Wiedergabe zusätzlich zur reinen Zeichenzeit messen.
- [ ] **Neu** · In Design einen gestalteten Ausschnitt direkt als verknüpfte Motion-Szene verwenden und eine spätere Änderung vor der Übernahme abspielen.
- [ ] **Drei Verbesserungen** · Abstände an Hilfslinien während des Ziehens anzeigen. Bildausschnitte bei Größenwechseln erhalten. Text, Transparenz und gerundete Kanten an mehreren Zeitpunkten mit der Ausgabe vergleichen.
- [ ] **Website** · Dieselbe Gestaltung als ruhendes Layout und als kurze Bewegung zeigen. Mit reduzierter Bewegung über Einzelbilder steuerbar machen.

### 0.135 · Rechnungen und sichere Übergabe

- [ ] **Tempo** · Die erste Seite mit 100 Positionen innerhalb einer Sekunde anzeigen. Größere Mengen aus Data in Abschnitten verarbeiten, Abbruch unter 100 ms p95 halten.
- [ ] **Neu** · Einen Entwurf mit den strukturierten Daten einer ZUGFeRD-Rechnung vergleichen. Beträge, Leistungsdatum, Steuersätze und abweichende Positionen zur gezielten Übernahme anzeigen.
- [ ] **Drei Verbesserungen** · Steuergründe am Unternehmen belassen. Rundungsdifferenzen je Steuergruppe erklären. Jede Übernahme in ausgestellte Rechnungen ausschließen und als neuen Entwurf anbieten.
- [ ] **Website** · Einen anonymen Vergleich mit drei Positionen vorführen. Sichtbar machen, welche Datei sich beim Übernehmen ändert. Das Beispiel mit geprüftem XML ausliefern.

### 0.136 · Boards, Notes, Flow und Code

- [ ] **Tempo** · Bei 2.000 Karten Schwenken, Ziehen und Zoom jeweils unter 32 ms p95 halten. Code mit 16.500 Zeilen während des Vorschauaufbaus unter 100 ms p95 bis zur ersten sichtbaren Eingabe.
- [ ] **Neu** · Aus einer ausgewählten Passage eine verknüpfte Aufgabe erstellen. Von der Karte zur genauen Stelle zurückkehren und Änderungen dort einzeln vergleichen.
- [ ] **Drei Verbesserungen** · Beim Schwenken nur neu sichtbare Karten ergänzen. Gleichlautende Absätze anhand ihrer Nachbarn unterscheiden. Lang laufende Flow-Vorschläge abbrechen, ohne den aktuellen Entwurf oder die Auswahl zu verlieren.
- [ ] **Website** · Vom Notizabsatz zur Karte und zurück führen. Den Vergleich auf kleinen Bildschirmen ohne verdeckte Bearbeitungsflächen zeigen.

### 0.137 · Dateien zwischen Programmen weitergeben

- [ ] **Tempo** · Die zehn Versionen mit 0.127 vergleichen. Eine Stunde Arbeiten mit zehn Dateien im Browser und auf zwei echten Windows-Geräten. Belegter Speicher nach 60 Minuten höchstens 10 % über Minute zehn. Verzögerungen über 200 ms pro Vorgang ausweisen.
- [ ] **Neu** · Vor der Weitergabe eine lokale Liste möglicher Verluste bei DOCX, PPTX, XLSX und PDF erzeugen. Jede Abweichung führt zur betreffenden Seite, Folie oder Zelle.
- [ ] **Drei Verbesserungen** · Sicherung mit 1.000 Dateien und 500 MiB einschließlich Wiederherstellung prüfen. Sprachführung mit Orca und NVDA erneut testen. Die häufigsten drei belegten Hürden aus freiwilligen Tests beheben und mit Vorher-Nachher-Bildern dokumentieren.
- [ ] **Website** · Die Formatunterstützung anhand echter Beispieldateien und getesteter Programmversionen erklären. Je fünf freiwillige Personen aus Schule, Studium und Verwaltung mit Einwilligung einbeziehen. Mindestens vier selbstständige Abschlüsse je Gruppe anstreben, nur anonyme Ergebnisse veröffentlichen und fehlende Teilnahmen benennen.

### 0.138 · Persönliche Arbeitsplätze

- [ ] **Tempo** · Zwischen drei gespeicherten Arbeitsplätzen mit je zehn offenen Dokumenten wechseln. Erste Eingabe höchstens 100 ms p95. Nach 60 Wechseln Speicher und Zahl aktiver Vorschauen mit dem Ausgangszustand vergleichen.
- [ ] **Neu** · Einen Arbeitsplatz aus geöffneten Tabs, Reihenfolge, Werkzeugleisten und Ansichtsgrößen lokal speichern. Beim Öffnen wählen, ob er die aktuelle Ansicht ergänzt oder ersetzt. Ungespeicherte Arbeit vor jedem Wechsel sichern.
- [ ] **Drei Verbesserungen** · Fehlende Dateien einzeln neu zuordnen. Doppelte Tabs zusammenführen, ohne Cursor oder Auswahl zu verlieren. Eigene Ansichten über eine Vorschau in einem Schritt zurücksetzen. Beim Laden und Rückgängigmachen bleiben die Eingabefelder frei von zusätzlichen Reglern.
- [ ] **Website** · Den Wechsel vom Schreiben zur Präsentationsprobe an zwei gespeicherten Beispielansichten zeigen. Maus, Tastatur und Touch unterstützen. Für die Demo nur lokale Beispieldaten verwenden.

## Architektur und Bedienung · neue Reihenfolge ab 0.79

- 0.79 · TypeScript mit Vite und esbuild für Seitenleiste und Seitengrößen. Nur geänderte Zustände schreiben. Code-Werkzeuge, Glas und Bewegungsreduktion prüfen.
- [ ] 0.81 · Worker-Pool für Vorschauen und Suche mit Abbruch veralteter Aufträge. Bereits umgesetzte Teile aus 0.80 erneut prüfen. Schreiben und Markieren in Write, Notes und Code mit großen Dokumenten messen und beschleunigen. Die Rückschritte bei App-Wechsel, Start und Sitzungswiederherstellung beheben und gegen 0.79 und 0.80 nachmessen.
- [ ] 0.82 · Editoren als getrennte, vorladbare Module mit gemeinsamem Dokumentvertrag. Icons und Orientierung prüfen. Offline-Fallback testen.
- [x] 0.83 · Liquid Glass und Bedienung. Python-Patches schrittweise durch typisierte Module ersetzen, Werkzeugleisten nach den archivierten Kriterien und Einstieg in Boards, Notes und Flow vereinfachen. Alte Pfade erst nach Funktionsvergleich entfernen.
  - [ ] Verbleibende Rendering-Engines in getrennt ladbare Module überführen und offline testen. Unnötige Layoutberechnungen und Ereignisbehandler entfernen. Werkzeugleisten, Tastaturwege und Liquid Glass auf schmalen Fenstern und schwächeren Geräten prüfen. Erste Aufgabe ohne Tour auch für References und Write testen.
- [x] 0.84 · Windows-Host auf .NET 10 mit Hintergrunddiensten umstellen. Speichern und Aktualisieren nach den archivierten Kriterien inklusive Rückfall auf die alte Version testen.
  - [x] [0.84.0 veröffentlicht](verification/084.md). Der Test mit zwei signierten nativen Versionen bleibt offen.
  - [ ] Start bis zur ersten Eingabe messen, Hintergrundarbeit vom Fenster trennen und Code-Markierung gegen 0.81 und 0.82 prüfen. Native Updates mit Signaturprüfung und Rückfall auf die letzte funktionierende Version entwickeln. Updateprotokoll 1 mit übersprungenen Versionen, fehlendem Delta und Offline-Abbruch prüfen. Alte Hosts getrennt ausweisen.
  - [x] Abstände in 0.84 prüfen. Auf tools.kulinna.art, in der Browser-App und unter Windows die Abstände 1x, 2x, 3x, 4x, 6x und 8x verwenden. x entspricht 0,6 % der kürzeren Seite der gesamten sichtbaren Arbeitsfläche. Hauptkanten am 2x-Raster ausrichten. In Sidebar, Werkzeugleisten, Einstellungen und Website-Navigation je Bereich möglichst zwei bis drei Stufen wählen. Vorher und nachher bei Fenstergrößenänderungen, schmaler Breite und 200 % Textgröße vergleichen. Fokus, Trefferflächen und Dokumentformatierung erhalten.
- [x] 0.85 · SQLite-Dokumentindex unter Windows mit gesicherter, rückgängig machbarer Migration und gemeinsamem Speicherzugriff für IndexedDB im Browser. Toolkit und Documents nach den archivierten Kriterien prüfen.
  - [x] Bei 500 und 5.000 Dateien Abfragezahl, Zeit bis zur ersten nutzbaren Ansicht, Suche und Ordnerwechsel messen. Sammelabfragen und passende Indizes einsetzen. Nur sichtbare Vorschauen mit Vorlauf laden und nur bei geändertem Inhalt erneuern. Wiederherstellung der Daten nach abgebrochener Migration nachweisen.
  - [x] [Prüfbericht 0.85](verification/085.md) · Present mit parallelen Klickgruppen, drei Texteffekten und vier Folienvorlagen. Website mit App-Auswahl, Vorschau und sechs Beispielen. Das Setup enthält den nativen Index. Originale bleiben in IndexedDB.
  - [ ] Warme Wechsel und Wiederherstellung bleiben langsamer als in 0.84. Median 219,5 statt 206,5 ms. Fortsetzung der Messungen mit 0.86.
- [x] [Prüfbericht 0.86](verification/086.md) · Website, Browser, Windows und beide Updatekanäle live. Weitere Speicherfreigabe und durchgängige Zoom- und Fokusprüfung bleiben offen.
- [ ] 0.86 · Vorinitialisierte Editorinstanzen wiederverwenden. Bei Speicherdruck freigeben. Fokus, Undo, Zoom und Scrollposition pro Dokument sichern.
  - [ ] Vorladen und Wiederverwendung auf weitere Editoren ausweiten. Zoom von 25 bis 400 %, PDF-Scrollen und unterbrechbare Bewegung prüfen. 20 warme Wechsel bis zur Eingabebereitschaft messen. Speicher im Leerlauf, unter Last und nach dem Schließen prüfen.
- [ ] 0.87 · Gesamtabnahme gegen 0.78 und 0.63 mit identischer Last. Windows-Kaltstart, Browserstart, Speicher und 95. Perzentil für 20 Wechsel getrennt ausweisen. Ziel für warme Wechsel ≤100 ms.

Pro Version Browser, Windows, beide Updatewege und tools.kulinna.art mit aktuellen Bildern prüfen. Offene Abnahmen bleiben erhalten. Die Architektur hat Vorrang, weil Wechsel und Eingaben blockieren können.

## Feature-Drops und Verbesserungen je Version

Geschwindigkeit bleibt Priorität 1. Jede Version liefert zusätzlich eine neue App-Funktion und drei konkrete Verbesserungen in Windows und Browser. Website, Bugfixes und Tempomessung zählen separat. Jeden Punkt vor und nach der Änderung prüfen und erst nach Live-Prüfung abhaken. Die Detailziele der Roadmap gelten weiter.

### 0.86 · Schnellwechsel zum letzten Dokument per Tastenkürzel
- [x] **Neu** · Schnellwechsel zum letzten Dokument per Tastenkürzel
- [ ] Cursorposition beim Wechsel erhalten
- [ ] Zoom je Tab merken
- [ ] Sidebar-Vorschauen ohne Flackern aktualisieren
- [x] **Website** · Tabwechsel interaktiv zeigen

### 0.87 · Lokaler Sitzungscheck vor dem Update
- [x] **Neu** · Lokaler Sitzungscheck vor dem Update
- [x] Speicherfehler je Datei anzeigen
- [x] Fehlgeschlagene Sicherungen einzeln wiederholen
- [ ] Nach dem Update das aktive Fenster fokussieren
- [x] **Website** · Updatewege verständlich vergleichen

Browser und Website sind auf tools.kulinna.art live. Windows-Test bestanden. Die Windows-Freigabe und das GitHub-Secret für die Automatisierung stehen aus. Siehe [Messungen und offene Prüfungen](verification/087.md).

### 0.88 · Gespeicherte Tabgruppen für wiederkehrende Aufgaben
- [x] **Neu** · Gespeicherte Tabgruppen für wiederkehrende Aufgaben
- [x] Aktives Dokument in unterstützten Write-Sitzungen zuerst laden
- [x] Tabreihenfolge nach Neustart erhalten
- [x] Fehlende Dateien direkt neu zuordnen
- [x] **Website** · Startseite mit leichter Vorschau

### 0.89 · Appübergreifende Suche mit Sprung zur Fundstelle
- [x] **Neu** · Appübergreifende Suche mit Sprung zur Fundstelle
- [x] Namenstreffer priorisieren
- [x] Suchkontext beim Zurückgehen behalten
- [x] Treffer nach App filtern
- [x] **Website** · Durchsuchbare Hilfe

### 0.90 · Present-Zeitleiste für parallele Effekte
- [x] Freigegebene Toolkit-Logos aus toolkit/approved/0.90 übernehmen (Toolkit-2D-v2.svg und Toolkit-3D.svg). Windows inklusive Taskleiste, Browser-App und tools.kulinna.art prüfen. Alle anderen Icons unverändert lassen.
- [x] **Neu** · Present-Zeitleiste für parallele Effekte
- [x] Dauer durch Ziehen ändern
- [x] Klickgruppen einzeln abspielen
- [x] Folienreihenfolge nach Layoutänderung neu berechnen
- [x] **Website** · Interaktive Animationsdemo

[Abnahme 0.90](verification/090.md) · Teilfreigabe mit offenem 50-ms-Ziel. Auch die Reihenfolge der Tabs beim Browser-Neustart nachprüfen.

### 0.91 · Abgabeprüfung für wissenschaftliche Texte
- [x] **Neu** · Abgabeprüfung für wissenschaftliche Texte
- [x] Vom Zitat zur Quelle springen
- [x] Mehrfach erfasste Quellen zusammenführen
- [x] Fußnoten beim DOCX-Export stabilisieren
- [x] **Website** · Vergleichbare Musterdateien

[Abnahme 0.91](verification/091.md) · Teilfreigabe mit offenem 50-ms-Ziel. Die Tab-Reihenfolge beim Neustart bleibt offen.

### 0.92 · PDF-Prüfliste für offene Kommentare
- [x] **Neu** · PDF-Prüfliste für offene Kommentare
- [x] Markierungen bei Rotation ausrichten
- [x] Kommentare direkt anspringen
- [x] Textauswahl über Spalten verbessern
- [x] **Website** · Kommentiertes Beispiel zum Download

[Abnahme 0.92](verification/092.md) · Messziele und Einschränkungen siehe Prüfbericht.

### 0.93 · Formelpfade bis zu den Ausgangszellen anzeigen
- [x] **Neu** · Formelpfade bis zu den Ausgangszellen anzeigen
- [x] Filter bei großen Tabellen beschleunigen
- [x] Rundungen je Position erklären
- [x] Steuersummen vor Export prüfen
- [x] **Website** · Interaktiver Rechnungsrechner

[Abnahme 0.93](verification/093.md) · Messziele und Einschränkungen siehe Prüfbericht.

### 0.94 · Verknüpfte Kette aus Notiz, Karte und Flow-Schritt
- [x] **Neu** · Verknüpfte Kette aus Notiz, Karte und Flow-Schritt
- [x] Kopien von Links unterscheiden
- [x] Verbindungen beim Zoomen sichtbar halten
- [x] Gelöschte Verknüpfungen wiederherstellen
- [x] **Website** · Durchgängiges Projektbeispiel

[Abnahme 0.94](verification/094.md) · Messziele und Einschränkungen siehe Prüfbericht.

### 0.95 · Gemeinsame Projektvorlagen für Design und Bewegung
- [x] **Neu** · Gemeinsame Projektvorlagen für Design und Bewegung
- [x] Änderungen vorab anzeigen
- [x] Lokale Ausnahmen erhalten
- [x] Globale Änderungen gemeinsam zurücknehmen
- [x] **Website** · Eine Gestaltung in drei Formaten zeigen

[Abnahme 0.95](verification/095.md) · Messziele und Einschränkungen siehe Prüfbericht.

### 0.96 · Exportprüfung mit Sprung zur Fehlerstelle
- [x] **Neu** · Exportprüfung mit Sprung zur Fehlerstelle
- [x] Export im Hintergrund abbrechbar machen
- [x] Letzte intakte Sicherung schützen
- [x] Code-Vorschau nur teilweise erneuern
- [x] **Website** · Formatvergleich mit echten Dateien

[Abnahme 0.96](verification/096.md) · Messziele und Einschränkungen siehe Prüfbericht.

### 0.97 · Portables Offline-Projektpaket
- [x] **Neu** · Portables Offline-Projektpaket
- [x] Fehlende Medien früh erkennen
- [x] Relative Verweise beim Umzug erhalten
- [x] Namenskonflikte beim Import einzeln lösen
- [x] **Website** · Drei vollständige Beispielprojekte

[Abnahme 0.97](verification/097.md) · Messziele und Einschränkungen siehe Prüfbericht.

## 0.88 bis 0.97 · Geschwindigkeit zuerst

**Verbindlich für alle 0.x-Versionen** · Wir entwickeln die Windows-App, die Browser-App und tools.kulinna.art weiter. Keine eigenen Apps für Android, macOS, iOS oder Linux. Die Website und die Browser-App bleiben auf kleinen Bildschirmen bedienbar. Auch ab 1.0 braucht jede zusätzliche Plattform eine eigene Entscheidung.

**Reihenfolge** · 0.86 hält Editoren bereit und bewahrt Fokus, Auswahl, Rückgängig, Zoom und Scrollposition. 0.87 prüft die bestehende Planung gegen die archivierten Versionen. Ab 0.88 folgt je Feedbackrunde eine weitere Etappe. Offene Abnahmen bleiben sichtbar.

**Messlatte für jede Version**
- In 0.85 lagen 20 warme Wechsel im Browser bei 219,5 ms im Median und 381 ms am 95. Perzentil. Ziel bleiben höchstens 100 ms bis zur Eingabebereitschaft. Zusätzlich die erste tatsächlich sichtbare Eingabe prüfen. Eine frühe Animation allein zählt nicht.
- Je Plattform und vergleichbarem Gerät drei Durchläufe mit je 20 Wechseln. Vorversion und 0.85 mit denselben Beispieldaten vergleichen. Erststart, Sitzungswiederherstellung, Bearbeitungszeit, Speicher und lange Einzelbilder getrennt dokumentieren. Rückschritte reproduzieren und vor Freigabe beheben.
- Website mit kaltem und warmem Cache unter festem Netzprofil prüfen. Ziele am 75. Perzentil bei genügend echten Messwerten sind LCP ≤ 2,5 s, INP ≤ 200 ms und CLS ≤ 0,1. Labormessungen separat ausweisen. Keine privaten Dokumente für die Tests.
- Die folgenden Werte sind Planungsziele. Für jeden Abschnitt zuerst die Ausgangswerte erheben. Bestehende Regeln zu Updates, Datensicherheit, Barrierefreiheit, Markenfarben, Bewegung und dem x-Raster gelten weiter. Neue Profifunktionen direkt am passenden Objekt anbieten. Die Grundansicht bleibt einfach.

### 0.88 · Sofort weiterschreiben
- [ ] **Tempo** · Nach einem Neustart zuerst das aktive Dokument bedienbar machen. Andere Tabs in der bisherigen Reihenfolge wiederherstellen und nach Bedarf laden. Ziel für die erste bestätigte Eingabe mit zehn Tabs mindestens 30 % schneller als 0.87.
- [ ] **App** · Letzte Arbeitsstelle mit Cursor, Auswahl und Zoom wiederherstellen. Frühe Eingaben dürfen weder verloren gehen noch in einem anderen Tab landen. Getrennte App-Starts, Update und Absturz mit ungespeicherten Inhalten testen.
- [ ] **Website** · Den ersten Bildschirm auf Browserstart, Windows-Download und eine echte Vorschau konzentrieren. Demo erst bei Interesse laden. Übertragene Daten vor der ersten Interaktion halbieren.

[Abnahme 0.88](verification/088.md) · 23,6 % schneller bis zur Eingabe bei zehn Write-Entwürfen. Die Website lädt die App nur nach Klick. Datenmenge, Windows-Start und die Abnahme weiterer Editor-Sitzungen bleiben offen.

### 0.89 · In jedem Dokument direkt zur Fundstelle
- [ ] **Tempo** · Dateinamen lokal indizieren, Volltext im Hintergrund ergänzen und überholte Suchen abbrechen. Bei 5.000 Dateien erste Namenstreffer in höchstens 100 ms anzeigen. Auch die Zeit bis zum vollständigen Ergebnis messen.
- [ ] **App** · Die vorhandene Befehlssuche findet zusätzlich Überschriften, Folien, Tabellenblätter und PDF-Kommentare. Enter öffnet die Stelle. Zurück stellt Suchbegriff, Auswahl und Scrollposition wieder her. Papierkorb und getrennte Konten testen.
- [x] **Website** · Eine schlanke Suche für Hilfe, Beispiele und Funktionen mit direkten Links zur passenden Stelle. Veraltete Suchergebnisse bei schneller Eingabe ausschließen.

[Abnahme 0.89](verification/089.md) · 11,8 ms bei vorbereitetem Namensindex. Erste Indizierung und vollständige Navigation mit Fremddokumenten offen.

### 0.90 · Present mit präziser Zeitsteuerung
- [ ] **Tempo** · Die nächste Folie und benötigte Schriften vorbereiten. Bei 50 Objekten und zehn parallelen Effekten soll der nächste Klick innerhalb von 50 ms sichtbar reagieren. Bühne und Publikum getrennt messen.
- [x] **App** · Eine ausklappbare Zeitleiste zeigt Klickgruppen, Dauer und Überlappungen. Effekte durch Ziehen abstimmen, nur die aktuelle Gruppe abspielen und eigene Folienvorlagen speichern. Nach Layoutänderungen die sichtbare Reihenfolge auf Wunsch neu berechnen. Manuelles Timing schützen.
- [x] **Website** · Eine echte Beispielfolie mit zwei schnellen Klicks ausprobieren. Tastatur und reduzierte Bewegung unterstützen. Für PPTX klar zeigen, welche Effekte erhalten bleiben.

[Abnahme 0.90](verification/090.md) · Teilfreigabe mit offenem 50-ms-Ziel. Auch die Reihenfolge der Tabs beim Browser-Neustart nachprüfen.

### 0.91 · Write und References für lange Arbeiten
- [ ] **Tempo** · Bei Änderungen nur betroffene Absätze, Seiten und Quellen neu berechnen. Ziel bei 150 Seiten und 300 Quellen höchstens 50 ms vom Tastendruck bis zum sichtbaren Zeichen am 95. Perzentil.
- [x] **App** · Quellenstelle, Zitat und Literaturverzeichnis in beide Richtungen verknüpfen. Vor Abgabe fehlende Belege, leere Verweise und doppelte Quellen gesammelt zeigen. Änderungen einzeln rückgängig machen.
- [x] **Website** · Ein Beispiel vom Quellenimport bis zur fertigen Arbeit mit DOCX- und PDF-Muster. Seitenumbrüche und Fußnoten in unabhängigen Lesern vergleichen.

[Abnahme 0.91](verification/091.md) · Teilfreigabe mit offenem 50-ms-Ziel. Die Tab-Reihenfolge beim Neustart bleibt offen.

### 0.92 · PDF flüssig lesen und prüfen
- [ ] **Tempo** · Seiten in Scrollrichtung vorladen, alte Renderaufträge abbrechen und Textpositionen wiederverwenden. Bei 300 Seiten und 200 % Zoom am 95. Perzentil höchstens 32 ms pro Bild. Leere Flächen und Speicher bei Richtungswechseln erfassen.
- [x] **App** · Kommentar anklicken und sofort die verankerte Textstelle sehen. Kommentare nach offen und erledigt filtern. Markierungen bei Rotation, Zoom und mehrspaltigem Text prüfen. Export in zwei fremden PDF-Readern wieder öffnen.
- [x] **Website** · Ein kommentiertes Muster direkt ansehen und dieselbe Datei herunterladen. Die erste Seite lädt unabhängig vom Rest.

[Abnahme 0.92](verification/092.md) · Messziele und Einschränkungen siehe Prüfbericht.

### 0.93 · Data und Rechnungen ohne Wartepausen
- [ ] **Tempo** · Nur sichtbare Zellen zeichnen und abhängige Formeln neu berechnen. Bei 100.000 Zeilen innerhalb von 100 ms auf Filter und Sortierung reagieren. Zeit bis zur korrekten Endsumme gesondert messen.
- [x] **App** · Eine Ergebniszelle zeigt auf Wunsch, welche Werte sie bilden. Rechnungspositionen aus markierten Zeilen übernehmen, Rundung und Umsatzsteuer vor dem Export prüfen. Fehler mit einem Klick an der Quelle öffnen.
- [x] **Website** · Interaktives Kalkulationsbeispiel mit nachvollziehbarer Rechnung. Eine kleine Vorschau sofort anzeigen, die große Testtabelle nur auf Abruf laden.

[Abnahme 0.93](verification/093.md) · Messziele und Einschränkungen siehe Prüfbericht.

### 0.94 · Boards, Notes und Flow verbinden
- [ ] **Tempo** · Bei 2.000 Karten nur den sichtbaren Bereich und seine Umgebung zeichnen. Ziehen und Zoomen am 95. Perzentil unter 32 ms pro Bild halten. Verbindungen dürfen beim schnellen Schwenken nicht verschwinden.
- [x] **App** · Aus einer markierten Notiz eine Karte und daraus einen Flow-Schritt erstellen. Die Quelle bleibt verlinkt. Kopie und Verknüpfung klar unterscheiden. Löschen, Rückgängig, Offline-Nutzung und erneutes Öffnen testen.
- [x] **Website** · Einen gemeinsamen Ablauf von der ersten Idee bis zum Prozess zeigen. Jede Station direkt öffnen können, ohne die anderen Editoren zu laden.

[Abnahme 0.94](verification/094.md) · Messziele und Einschränkungen siehe Prüfbericht.

### 0.95 · Design und Motion mit gemeinsamen Vorlagen
- [ ] **Tempo** · Bilddekodierung und Vorschauberechnung aus der direkten Bedienung lösen. Beim Verschieben auf einer Fläche mit 100 Ebenen höchstens 32 ms pro Bild am 95. Perzentil. Volle Exportqualität beibehalten.
- [x] **App** · Farben, Schriftstile und Bewegungen als Projektvorlage speichern. In Present und Write passende Teile übernehmen. Vor einer globalen Änderung betroffene Stellen zeigen, lokale Ausnahmen erhalten und alles gemeinsam zurücknehmen.
- [x] **Website** · Dieselbe Gestaltung als Folie, Dokument und animierte Grafik zeigen. Die Vorschau wechselt ohne Layoutsprung und ohne automatischen Videodownload.

[Abnahme 0.95](verification/095.md) · Messziele und Einschränkungen siehe Prüfbericht.

### 0.96 · Sicher speichern und professionell exportieren
- [ ] **Tempo** · Speichern und Exportieren in abbrechbaren Hintergrundaufträgen ausführen. Beim Export eines großen Projekts innerhalb von 100 ms weiterarbeiten können. Gesamtdauer und Spitzenspeicher mitprotokollieren.
- [x] **App** · Vor dem Export fehlende Schriften, abgeschnittene Inhalte, unlesbare Medien und inkompatible Effekte mit Sprung zur Stelle anzeigen. In Code die Live-Vorschau nur für geänderte Bereiche erneuern. Bei Speicherfehlern Original und letzte intakte Sicherung bewahren. Erfolg erst nach bestätigtem Schreiben melden.
- [x] **Website** · Durchsuchbare Formatübersicht für Import, Bearbeitung und Export. Echte Vergleichsdateien und bekannte Verluste je Format anbieten. Windows-Setup und Oberflächenupdate klar unterscheiden.

[Abnahme 0.96](verification/096.md) · Messziele und Einschränkungen siehe Prüfbericht.

### 0.97 · Der komplette Arbeitsablauf im Test
- [ ] **Tempo** · 0.85, 0.87, Vorversion und 0.97 mit gleichen Projekten vergleichen. Warme Wechsel am 95. Perzentil ≤ 100 ms anstreben. Windows nach Systemneustart, Browser mit leerem Cache, Wiederherstellung und Speicher nach einer Stunde getrennt ausweisen.
- [x] **App** · Ein Projekt mit verknüpften Dokumenten, Quellen und Medien als Paket mitnehmen. Auf einem zweiten Windows-Rechner und im Browser offline öffnen. Fehlende Dateien vorab melden. Keine externen Originale ungefragt einpacken.
- [x] **Website** · Drei vollständige Aufgaben für Schule, Studium und Verwaltung mit echten Projektbeispielen anbieten. Vom Einstieg bis zum exportierten Ergebnis Zeit, Fehlklicks und Hilfebedarf erfassen. Simulationen von echten Nutzertests trennen. Ergebnisse, Einschränkungen und offene Punkte verständlich veröffentlichen.

[Abnahme 0.97](verification/097.md) · Messziele und Einschränkungen siehe Prüfbericht.

## Archiv bis 0.75

Stand 12. Dezember 2026 · 0.75.1 ist veröffentlicht. Offene Abnahmepunkte stehen bei den jeweiligen Etappen.

Jede neue Verbesserungsrunde kombiniert Richards Wünsche mit dem nächsten Versionspaket. Gemeinsame Funktionen gelten für Desktop und Browser, soweit die Plattformen sie unterstützen. Jede Runde umfasst auch tools.kulinna.art, drei Verbesserungen, eine neue Funktion, Fehlerprüfung, Veröffentlichung und Nachkontrolle beider Updater. Nur geprüfte Ergebnisse abhaken. Offene Aufgaben bleiben sichtbar und wandern in die nächste Runde. Nach zehn weiteren Runden ist 0.75 das Ziel.

## 0.65 · Fenster, Speichern und Start
- [x] Windows und gemeinsame Funktionen – Fokusmodus entfernen, freie Flächen zum Verschieben und Platz vor den Fensterknöpfen sichern.
- [x] Browser-App und gemeinsame Funktionen – Speichern pro Dokument, Strg+S, reine Ansicht ohne Bibliothekskopie, Glas und App-Auswahl korrigieren.
- [x] tools.kulinna.art – Hinweise zu Speichern und Datenablage, Release-Neuigkeiten sowie klare Einstiege für Browser und Windows ergänzen.
- [x] Startzeit, JS-Heap und Wiederherstellung von Write und Code in Chromium gemessen. Siehe verification/BENCHMARK-065.md.
- [ ] 100 ms, Windows-Kaltstart, mehrere Fenster und mögliche doppelte Tabs bei Browserwiederherstellung weiterprüfen.

## 0.66 · Finden und Öffnen
- [x] Windows und gemeinsame Funktionen – Quick Look mit Leertaste, erweiterte Befehlssuche und Zwischenablage mit Verlauf und Favoriten.
- [x] Browser-App und gemeinsame Funktionen – Intelligente Ordner, Dokumentstapel, Dateivorschau und Wiederherstellung am Ursprungsort. Zwischenablage nur mit Browserfreigabe.
- [x] tools.kulinna.art – Werkzeugfinder mit Aufgabensuche, Tastaturbedienung und Direktlinks zum passenden Editor. Leere Suche mit Reset.
- [x] Documents mit Write, Present, Data und References, App-Symbolen, pinkem „Neu erstellen“, Vorlage, Standards und direkt benannten Aktionen. Explorer mit Medien und ZIP-Export als Unterseite.
- [x] App-Reihenfolge und Trennlinien vereinheitlichen. Design, Motion und Rechnungen bleiben anfangs ungepinnt. Code mit größeren Abständen, beim Aktivieren von Autosave direkt speichern oder Speichermenü öffnen.
- [x] Designprofile und Vorlagen samt Tabellen und Überschriftenabständen prüfen. Live-Bewegung der Seitenleiste in Windows eingebaut.
- [x] Website farbig überarbeiten und alle zehn Screenshots samt interaktiver Vorschau auf den aktuellen Build bringen.
- [ ] Native Fensterbewegung unter Windows prüfen. Tabellenformatierung über weitere Dateiformate und die Inhalte der restlichen 31 Vorlagen einzeln nachprüfen.
- [ ] Start und Neuladen nach dem Rückschritt gegenüber 0.65 weiter optimieren. Messreihe unter verification/BENCHMARK-066.md.

## 0.67 · Arbeitsumgebungen

- [x] Browser und Windows – Ersteinrichtung mit neun Übungen, letztem Einstellungstab, überarbeiteter Seitenleiste und Update-Auswahl. Erst nach Bestätigung öffnet sich die eigene Übung als Dokument.
- [x] Documents – große Ordner, Medien und Vorlagen, Miniaturen und Projekt-Dashboard. Aufgaben, Quellen und die Reihenfolge der Karten bleiben lokal.
- [x] Code – zweite Leseansicht, Minimap, Mehrfachcursor, Snippets, Suche in geladenen Projektdateien und Anzeige lokaler Git-Patches.
- [x] Windows – Glas-Icons, Fensterposition, Monitor, Wiederherstellung und Zoom im Setup. Bridge 4 für direkte Oberflächenupdates und Schutz vor Versionsrückschritten im neuen Host.
- [x] tools.kulinna.art – zehn neue Bildschirmaufnahmen bei Hover oder Fokus, Touch-Ansicht und Suche nach deutschen und englischen Begriffen. Drei interaktive Beispiele für Schule, Studium und Büro mit Hinweisen zum Windows-Setup.
- [ ] Noch prüfen – Windows-Installation, Taskleisten-Pins, Monitorwechsel, Zoom, Downgrade-Warnung, Update mit echten Dokumenten und Kaltstart nach Shutdown.
- [ ] Weiterführen – Projektpaket mit Aufgaben und Quellen, freie zweidimensionale Kartenpositionen und Git-Vergleich direkt aus einem Repository.
- [ ] Start weiter optimieren. Im Chromium-Test mit drei Durchläufen dauerte der Erstaufruf im Median 1.935 ms, die Wiederherstellung zweier bearbeiteter Dokumente nach Browser-Neustart 1.997 ms. Ziel 100 ms offen.

## 0.68 · Design und Marken

- [x] Toolkit und Documents trennen. Die Startseite weicht der gewählten App, Documents bleibt ein eigenes Fenster im neuen Windows-Host. In den Einstellungen führen Zurück und Esc zum Dokument.
- [x] Documents mit Ordnerhierarchie und Projekten, Fremddateien, Konfliktprüfung, gecachten Vorschauen, zweizeiligen Namen und Wiederherstellung per Tastatur. Papierkorb, lokale Auswahl, Ordneränderungen und gespeicherte Einstellungen unterstützen Rückgängig und Wiederholen.
- [x] Echte Übungseditoren ohne dauerhafte Ablage, Zoom von 25 bis 400 Prozent, schnellerer Tabwechsel, Vorschau nach 400 ms mit 200 ms zusätzlich beim Öffnen, Rechtsklick auf das Plus und dezente Schreibanimationen.
- [x] Lokale Autosave-Dateien im neuen Windows-Host unter Toolkit/Explorer oder im gewählten Ordner. Browser mit Verzeichnisfreigabe. Bei erkannten Fremdänderungen stoppt die Sicherung.
- [x] Design mit lokalen Markenprofilen und Komponenten, Farbvarianten, Anordnen, Verankern, Masken, Pfade verbinden und umkehren, Vierfarbverlauf, Helligkeit, Sättigung, CSS-Export und einfacher Druckprüfung.
- [x] tools.kulinna.art mit Markenvorschau, Filter, Vorher-Nachher-Vergleich, Profilübergabe an Design und zehn aktuellen Screenshots.
- [ ] Weiterführen – vollständiges Auto Layout, boolesche Pfadoperationen, editierbare Verlaufsnetze, verknüpfte Komponenten, frei einstellbare Schriftachsen und RAW-Entwicklung.
- [ ] Native Installation und Neustart unter Windows, Verhalten auf mehreren Monitoren, echter Kaltstart sowie zusätzliche Aktionen für Rückgängig und Wiederholen prüfen.
- [ ] Das Ziel von 100 ms für alle Starts bleibt offen. Zehn Wechsel zwischen Write und Code dauerten im Median 78 ms, der Erstaufruf in Chromium 1.509 ms. Die Messwerte stehen in verification/RELEASE-068.md.

## 0.69 · Verknüpfungen und Daten
- [x] Windows und gemeinsame Funktionen – Smart Objects zwischen Data, Design, Present, Write und Motion. Live, mit Bestätigung, eingefroren und unabhängig. Eigene Gestaltung bewahren.
- [x] Browser-App und gemeinsame Funktionen – Pivot-Tabellen, Dashboards, Formelerklärung, Bereinigungsvorschau, Szenarien, Diagrammempfehlungen und aktualisierbare CSV/JSON-Importe. Design Tokens in Code.
- [x] tools.kulinna.art – Interaktive Demo mit verknüpftem Diagramm und sichtbaren Auswirkungen einer Zahlenänderung. Dokumentation der Verbindungszustände.
- [ ] Verbindungen über das Schließen hinaus erweitern. Der aktuelle Inhalt wird gespeichert. Pivot wird als Werte eingefügt und Importdateien werden erneut gewählt.

## 0.70 · Boards und Notes
- [x] Windows und gemeinsame Funktionen – Boards mit Whiteboard, Mindmaps, Projektplanung und Verknüpfungen zu Toolkit-Dokumenten.
- [x] Browser-App und gemeinsame Funktionen – Notes mit Schnellnotizen, Wissensdatenbank, Querverweisen und Wissensgraph. Boards per Tastatur, Maus und Touch bedienen.
- [x] tools.kulinna.art – Boards und Notes mit echten Arbeitsbeispielen in die App-Auswahl integrieren. Mini-Board zum Ausprobieren ohne Konto.
- [x] Data unterscheidet belegte Felder von Zahlen. Bei gleichzeitigen Änderungen bleiben beide Board-Fassungen gespeichert. Notizübernahmen sind Kopien mit Rücklink.

## 0.71 · Recherche und Dokumente
- [x] Windows und gemeinsame Funktionen – Write mit Typografieprüfung, Verzeichnissen, Textbausteinen, Lesbarkeit, Serienbriefen und wissenschaftlichem Arbeiten. Kein Fokusmodus.
- [x] Browser-App und gemeinsame Funktionen – References mit Browser-Erweiterung, Dubletten, PDF-Notizen, Zitierstilen, Belegprüfung, Rückzugsprüfung und Quellen direkt am Text. PDF mit OCR, Vergleich, dauerhafter Schwärzung, Formularen, Seitenorganisation, Kompression, Bearbeitung und Barrierefreiheitsprüfung.
- [x] tools.kulinna.art – Geführter Ablauf von der Quelle zur Hausarbeit mit Beispielbibliothek, Datenschutz bei OCR und Übersicht der unterstützten Formate.
- [ ] Die echte Erweiterungsinstallation und native Windows-Nutzung prüfen. Die OCR arbeitet pro Seite. Bildkompression entfernt die Textschicht. Die Barrierefreiheitsprüfung ist kein PDF/UA-Nachweis.

## 0.72 · Präsentation und Motion
- [x] Windows und gemeinsame Funktionen – Present mit Morph, räumlichem Zoom, Referentenansicht, Layoutvarianten, interaktiven Wegen, Aufnahme und Live-Diagrammen.
- [x] Browser-App und gemeinsame Funktionen – Motion mit Kurveneditor, Keyframes, 3D-Kamera, Tiefenschärfe, Motion Blur, Parenting, Komponenten, Beats, Typografie und MP4/WebM/GIF/Lottie-Export.
- [x] tools.kulinna.art – Interaktive Animationsgalerie mit Wiedergabesteuerung, reduzierter Bewegung, Standbildern und nachgeladenen Medien.
- [ ] Echte Bildschirmfreigabe und native Windows-Wiedergabe prüfen. Die Kamera nutzt Ebenen im Raum. Lottie enthält eine Bildsequenz. Die Exporte sind ohne Ton.

## 0.73 · Flow und Automatisierung
- [x] Windows und gemeinsame Funktionen – Flow für wiederkehrende Abläufe, Stapelverarbeitung, Smart Export und lokal freigegebene Skripte. Code mit Terminal, Git, Language Server, Formatierung, Tastenkürzeln und Gerätevorschau.
- [x] Browser-App und gemeinsame Funktionen – Forms mit Umfragen und Data-Übergabe. Plugin-Schnittstelle mit Berechtigungen. Rechnungen mit Angeboten, Zeit, Kundenhistorie, Wiederholungen, Liquidität, SEPA-QR, OCR, Steuerexport und bestätigtem Mahnwesen.
- [x] tools.kulinna.art – Vorlagen für Abläufe mit Eingabe, Vorschau und Ergebnis. Vor Ausführung benötigte Rechte, Kosten und Datenflüsse erklären.
- [ ] Windows mit Belegen und die Übergabe aus lokal geöffneten Formularen unter file:// prüfen. Flow nutzt deklarative Skripte und Code ein Projektterminal. Kein automatischer Versand und keine Zahlungsaufträge.

## 0.74 · Zusammenarbeit
- [ ] Windows und gemeinsame Funktionen – Sichere Synchronisierung von Arbeitsumgebungen, Rollen und Berechtigungen sowie kontrollierte Offline-Rückkehr.
- [x] Browser-App und gemeinsame Funktionen – Gemeinsame Projekte, Konfliktauflösung und visuelle Versionsgeschichte mit gezielter Wiederherstellung. Einladungen und lokale Daten klar trennen.
- [x] tools.kulinna.art – Kontobereich mit Gerätestatus, Speicherorten, Synchronisierungsstatus, Freigaben und nachvollziehbarem Widerruf.
- [x] Manueller Abgleich von Teamprojekten mit getrennten Schlüsseln, Rollen, Widerruf, Verlauf und Konfliktprüfung. Die Synchronisierung ganzer Arbeitsumgebungen im Hintergrund bleibt offen. Der Gerätestatus auf der Website gilt nur für das aktuelle Browserprofil.

## 0.75 · Gesamtprüfung
- [x] 0.75 direkt mit dem archivierten Build 0.63 unter gleichen Bedingungen vergleichen und in Millisekunden und Prozent je Messpunkt berichten.
- [ ] Windows und gemeinsame Funktionen – Kaltstart und Wiederherstellung auf Windows messen. Fensterpositionen, Absturzschutz, große Dateien und Updates testen.
- [x] Browser-App und gemeinsame Funktionen – Vollständige Nutzerwege für alle drei Zielgruppen prüfen. Öffnen und Schließen, Drag-and-drop, Auswahl, Rückgängig, Größenangaben, Speicherfeedback, Fehler, Menüs und reduzierte Bewegung verfeinern.
- [x] tools.kulinna.art – Alle Produktseiten, Direktlinks, Downloads, Versionsanzeigen, Bildschirmfotos und Hilfetexte abgleichen. Mobile Nutzung, Tastatur, Kontrast, Ladezeiten und Barrierefreiheit prüfen.
- [ ] Abnahme – Alle offenen Ideen und Abnahmepunkte durchgehen. Erst nach vollständiger Umsetzung und Prüfung diese temporäre Seite entfernen.
- [x] 0.75.1 behebt den Windows-Startfehler beim Zugriff auf den Autosave-Ordner. Betroffene Programme aus 0.68.0 bis 0.75.0 einmal durch das Windows-Setup ersetzen. Beide Updatekanäle, 14 Direktlinks und zehn Vorschaubilder sind öffentlich geprüft. 159 automatisierte Tests bestanden. Vergleich mit 0.63 durchgeführt. Chromium-Erstaufruf 1.649 auf 1.538 ms, Wiederherstellung zweier Dokumente 1.910 auf 2.105 ms, Windows-Prozess bis zum Hauptfenstertitel 2.938 auf 2.646 ms. Alle fünf Windows-Szenarien mit gespeicherten Testdateien bestanden. Offen bleiben 100 ms Startzeit, Kaltstart nach dem Herunterfahren, Tests auf mehreren physischen Monitoren, die langsamere Wiederherstellung im Browser und die offenen Punkte früherer Etappen. Als Nächstes Dokumentstart und Wiederherstellung gezielt optimieren.

## Messprotokoll 0.79

0.79 · Browser, Website und Windows mit Bridge 4. Windows-Test 49095349261 prüfte Installation, Komponentenupdate von 0.78 und Fensterwiederherstellung. Unsigniert wegen fehlender AZURE_CLIENT_ID. 160 Tests und unabhängige Chromium-Prüfung bestanden.

Zwei Durchläufe in wechselnder Reihenfolge, je Version 40 Wechsel zwischen Write, Data und Code. Median 179 → 170 ms, p95 263 → 265 ms. Code allein 248 → 257 ms. Browserstart ab Navigation im Mittel 1608 → 1531 ms, Reload 1882 → 2020 ms, Wiederherstellung zweier bearbeiteter Dokumente 2385 → 2636 ms. Stark schwankende Einzelwerte. Kein Windows-Kaltstart gemessen. 0.80 beginnt mit einem Profil von Code und Sitzungsstart vor dem Worker-Umbau. 100 ms bleiben offen.

## 0.80 · Veröffentlicht, Leistungsziel offen

Browser, beide Updatekanäle, Windows und Portal geprüft. Windows-Test 49103529404 mit 0.79 als Ausgangspunkt bestanden. Unsigniert wegen fehlender AZURE_CLIENT_ID. 160 Tests und unabhängige Browserprüfung bestanden.

IndexedDB-Lesezugriffe gebündelt, Datei- und Projektindizes im Speicher, Vorlagenbilder bei Bedarf mit lokalem Cache. Große Notes-Suchen laufen in bis zu zwei Workern. Die Sidebar zeigt die Auswahl beim Drücken an und nimmt sie beim Abbruch zurück. Unveränderte Werkzeugleisten verwenden vorhandene Maße.

Chromium, 40 Wechsel je Version in wechselnder Reihenfolge. Median 183 → 196 ms, p95 299 → 299 ms. Data 153 → 145,5 ms, Write 180 → 197 ms, Code 265 → 281 ms. Mittel aus zwei Browserstarts 1576 → 1768 ms. Sitzungsstart 1881 → 2937 ms mit großer Streuung. Kein nativer Kaltstart gemessen.

Für 0.81 vor den Editormodulen die Regressionen mit einzeln deaktivierten Änderungen untersuchen. Vorschau-Worker und die Eingabetests in Write und Notes bleiben offen.

Code mit 3000 zusätzlichen Zeilen, je zehn Eingaben bis zum zweiten Frame. Schreiben 94,5 → 81,5 ms, Markieren 110 → 115,5 ms.

## 0.81 · Prüfstand zur Veröffentlichung

- [x] Vorschau- und Suchworker mit Abbruch bei Wechsel testen.
- [ ] Write, Notes, Code mit großen Texten beim Schreiben und Markieren beschleunigen und messen.
- [ ] App-Wechsel, Start und Sitzungsstart gegen 0.79 und 0.80 verbessern. Fokus sofort bereit.
- [ ] Sidebar-Vorschauen, Fensterhinweis in Appfarbe mit 50 % für 500 ms und doppelte Spitzenbudgets testen.
- [ ] Updatebuttons, Farbrollen, Liquid Glass und Bewegung ohne Leistungsverlust prüfen.
- [x] Taskleistensymbole nach Einstellung unter Windows testen.
- [x] Boards, Notes, Flow anhand von Screenshots verbessern.
- [ ] Automatische Kopie, sicherer Umzug, Strg+S und externe Originale prüfen.
- [ ] Markierungen in Markenfarbe, PDF-Text und portable PDF-Kommentare prüfen.
- [ ] Formatkompatibilität, Website und beide Updatewege prüfen. Regeln in Notion sichern.

[Prüfprotokoll 0.81](verification/081.md) · 0.81.0 auf ausdrücklichen Wunsch veröffentlicht. Offene Prüfpunkte bleiben bestehen.

## 0.82.0 · Veröffentlicht

- [x] Kommentare und Markierungen in Standard-PDFs, KPDF-Textbericht, weniger Seitenrendering.
- [x] Auto- und Originaldatei getrennt. Schließen und bestätigtes Ersetzen im Windows-Test. Papierkorb und Wiederherstellung mit 500 Einträgen.
- [x] Acht Dateieditor-Adapter, gemeinsamer Dokumentvertrag, erster Aufruf von Design und PDF bei Bedarf, Offline-Tests.
- [x] Elf Bildschirmaufnahmen einschließlich Toolkit und Documents. Updateprotokoll 1 für neu installierte Hosts.
- [ ] Vollständige Trennung der Render-Engines und verifizierte Aktualisierung nativer Komponenten ohne Setup bleiben offen.

[Prüfprotokoll 0.82](verification/082.md)
