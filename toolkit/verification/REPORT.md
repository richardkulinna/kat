# Kulinna Toolkit · Prüfbericht vom 12. Dezember 2026

**Entwicklungsstand auf Basis von 0.63.0. Die Leistungsziele sind offen.** Kein Windows-Setup, kein Updatepaket und keine Veröffentlichung. Die HTML-Datei trägt weiterhin die Versionskennung der Basis. Beim lokalen Öffnen verwendet der Browser einen anderen Speicherbereich als die Website.

## Ausgangslage

Die archivierten Toolkit-Unterhaltungen, der Release-Chat, die Notion-Standards und die Projektdateien wurden als Quellen herangezogen. Der passende Git-Stand ist richardkulinna/kat, ci/toolkit-063, e2d710da53f9f4fee44a7750c5ff3dca065a648a. Der aus dem Repository erzeugte Vergleichsbuild und die veröffentlichte HTML-Datei von 0.63.0 hatten dieselbe SHA-256-Prüfsumme.

- Basis 40f0817f2eaffdf90787b167bb2fada54d9cf0f6ed9cf6385efc84bff8736dff
- Testbuild 1de9957892e90bfcc3cc701fcfbb61dc7ed098f6e8b910b396c9700fd2dd447f

## Unabhängige Messung

Vier Paare in der Reihenfolge AB BA AB BA, Chromium unter Linux über localhost, 1440 × 940, je ein neuer Browserprozess mit frischem Profil. Median in Millisekunden. Die Prozesszeit schließt die Browsersteuerung ein. Ab Navigation zählen das Ende der Startabdeckung, die vorhandene App-Leiste, geladene Schriften, sichtbare Bilder und zwei weitere Frames. Der Dokumenttest öffnet acht Beispiele über den internen Beispielbefehl. References ist eine Bibliothek, sieben Dokument-Tabs werden wiederhergestellt. Die Messung endet nach dem Reload an denselben Markern. Beim anschließenden Funktionstest wurden alle sieben Tabs einzeln aufgerufen. Dieser Schritt zählt nicht zur gemessenen Ladezeit.

| Messpunkt | 0.63.0 | Testbuild |
|---|---:|---:|
| Frischer Chromium-Prozess bis Oberfläche | 1892 | 1953,5 |
| Ab Navigation | 1484 | 1534 |
| Reload mit sieben Tabs | 985 | 1145 |
| Acht Beispiele nacheinander, Median der Summen | 2338,5 | 2251,5 |
| Write | 240 | 223 |
| Present | 291,5 | 289,5 |
| Data | 173 | 141,5 |
| Design | 316,5 | 361 |
| Motion | 172 | 169,5 |
| PDF | 226,5 | 212,5 |
| Code | 300 | 271,5 |
| References | 611 | 570 |

Keine JS-Fehler, keine defekten sichtbaren Bilder und identische Tab-IDs in gleicher Reihenfolge bei allen acht Durchläufen. Der Reload war in allen vier Paaren langsamer. Der erste Zwischenstand hatte bei drei Paaren noch einen günstigeren Median, der sich nicht bestätigte. Auch die separat getestete Variante mit geänderter Schriftmessung und weniger Oberflächenübergängen brachte keinen verlässlichen Gewinn. Die kleine Stichprobe erlaubt keine sichere Zuordnung des Rückschritts zu einer einzelnen Änderung.

Der Start muss weiterhin eine große HTML-Datei mit etwa 11,4 Millionen Zeichen Hauptskript und 4,2 Millionen Zeichen Offline-Daten verarbeiten. Profiling zeigte lange synchrone Skriptausführung und Layoutberechnungen. Der Build sank von 20.806.728 auf 19.394.360 Byte. Die Ersparnis reicht für 100 ms nicht aus. Ein grundlegender Umbau müsste den gemeinsamen Startcode von den neun Werkzeugen trennen und die Daten vor jeder Anzeige verlässlich wiederherstellen. Eine leere Hülle würde das Messziel verfehlen.

Die Windows-Änderung startet höchstens zwei WebView2-Initialisierungen gleichzeitig und ruft die Fenster weiterhin in der gespeicherten Reihenfolge auf. Ausstehende lokale Zwischenstände werden gesammelt gelesen. Der Host-Patch ist syntaktisch als Git-Patch lesbar. Die native Anwendung wurde hier weder kompiliert noch auf Windows nach dem Herunterfahren getestet. Fensterfokus, Position, Ladeende jedes einzelnen Dokuments und Betrieb mit großen realen Dateien bleiben dort zu prüfen.

## Änderungen und Reichweite

- Die App-Leiste und die Seitenleiste lesen die gespeicherte Auswahl inklusive Trennern. Neue Profile und Zurücksetzen zeigen alle zehn Bereiche. Bestehende eigene Listen bleiben erhalten. Documents ist fest. Pfeile und Tastatur ergänzen Drag & Drop. Die Kontosynchronisierung wurde simuliert.
- Die Visual-Oberfläche hatte die echte Überschrift verdeckt und Tiefenanimationen überschrieben. Titel, Lichtreflex, Karten und aktive App erhalten wieder Bewegung. Vorschauen funktionieren mit Tastatur und Escape. Ein sofortiger Wechsel mit kurzem Übergang ersetzt die verzögernde Bildschirmaufnahme. Reduzierte Bewegung wird berücksichtigt.
- Code verwendet die erforderliche Ziffernzahl. Lesezeichen und Faltpfeile teilen sich die seitlichen Abstände von jeweils einem Zeichen. Die Prüfung ergab links und rechts 9,59 px bei 16 px Schriftgröße, von 1 über 9/10, 99/100 und 999/1000 zurück zu 1.
- Die Beispielsuche öffnet einen eindeutigen Treffer mit Enter und bietet bei leerer Liste einen Reset an. References ist auswählbar. Projektbrief und Projektseite sind leichter wiederzuerkennen. Der Speicherdialog nennt den tatsächlichen Vorgang. Blockiert der Browser den Dateidialog, bleiben Name und Format erhalten. Die Alternative erfordert eine Bestätigung.
- Verborgene alte Startgrafiken und unsichtbare WebGL-Flächen vermeiden unnötige Arbeit. Bei doppelten Schriftquellen entfällt die zweite WOFF-Kopie. Alle 59 Schriftvarianten luden in Chromium.
- Die Browserprüfungen für Oberfläche und Office verwenden die aktuelle sichtbare Seitenleiste. 138 Node-Tests bestanden. Browserprüfungen für Navigation, Bewegung, Menüplatzierung bei 125 %, Code, Speichern, DOCX, PPTX, XLSX, PDF-Drucklayout und verknüpfte Designobjekte bestanden. Diese Auswahl deckt nicht jede Funktion oder Konfiguration ab.

## Prüfperspektiven

Drei simulierte Prüfungen mit GPT-6.3 Astra auf niedriger Stufe, keine echte Nutzerstudie. Schule prüfte Schreiben und Wiederfinden, Studium den Tastaturweg und Quellen, Verwaltung das Öffnen, Speichern und die Einstellungen. Die unabhängige Leistungskontrolle, Navigation und Bewegung liefen mit GPT-6.3 Astra auf mittlerer Stufe. Die Datei Subagenten.md fehlte. Als weitere Hinweise bleiben gleich benannte unbenannte Entwürfe nach Wiederherstellung und der fehlende direkte Weg vom leeren Zitierdialog zum Anlegen einer Quelle offen.

## Reproduktion

Patch im angegebenen Basis-Checkout mit git apply anwenden. Mit python toolkit/build-toolkit.py bauen. Für den Vergleich beide HTML-Dateien gemäß toolkit/benchmark-startup.py lokal bereitstellen. startup-comparison.jsonl enthält die acht Endläufe. intermediate.jsonl und layout-experiment.jsonl gehören zu separaten Zwischenständen. Die eigenständige HTML-Datei im Paket ist der geprüfte Endstand.
