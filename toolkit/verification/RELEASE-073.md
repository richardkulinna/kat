# Kulinna Toolkit 0.73.0 · Flow und Automatisierung

**Auftrag** Aus einer Liste oder Antworten eine prüfbare Tabelle erzeugen und wiederkehrende Arbeit lokal vereinfachen.

Flow zeigt vor dem Ausführen eine Vorschau. Die lokalen Skripte und Plugins sind deklarative Schrittfolgen. Sie erhalten einzeln bestätigten Lesezugriff auf die Eingabe und optional einen Download. Der Stapel verarbeitet mehrere Dateien und erstellt ein ZIP. Doppelte CSV-Spalten werden abgewiesen. Ungespeicherte Änderungen überschreiben nach dem Review weder Vorlagen noch eigene Abläufe.

Forms gibt Umfragen als eigenständige HTML-Datei weiter. Die ausgefüllten JSON-Dateien können gesammelt eingelesen und an Data übergeben werden. Keine automatische Rücksendung oder Absenderprüfung. Ein isolierter Test mit heruntergeladener Datei prüfte Import, Dubletten und Übergabe. Das Öffnen per file:// war durch eine Chromium-Richtlinie gesperrt. Lange Titel erhalten mobil eine eigene Zeile.

Code erhält ein Terminal für lokale Projektbefehle, einen kleinen Sprachserver im Worker, JSON-Formatierung, Gerätevorschau, Tastenkürzel und Git-Bundles. Git clone und git fsck bestätigten ein Testarchiv. Keine System-Shell oder entfernten Repositories.

Rechnungen ergänzt Angebote, Zeit, Wiederholungen, Kundenverlauf, Liquidität, Beleg-OCR, SEPA-QR, bestätigte Erinnerungs-PDFs und Steuer-CSV. Keine Zahlungen, automatischen Sendungen oder DATEV-Dateien. Die neuen Planungsdaten liegen separat vom Rechnungsarchiv. Ein Testscan mit lokal bereitgestellten OCR-Dateien wurde lesbar erkannt. Unabhängig dekodiert wurden 96 Euro nach Teilzahlung. Ein schneller Wechsel der Rechnung verwirft veraltete QR-Ergebnisse. Doppelte Prüfformulare und leere Steuerexporte wurden behoben.

Die Website erklärt für interaktive Vorlagen die Schritte, lokale Verarbeitung, Kosten und Rechte. Vorschau und Download werden bei Änderungen verworfen. Die neuen Auswertungen und der Sprachserver starten bei Bedarf.

## Messung in Chromium unter Linux

Median in Millisekunden. Ein Durchlauf je Version. Frisches Profil mit übersprungener Tour, beim Neuladen und Neustart zwei bearbeitete Dokumente. Die Messung „mit Browser“ enthält den Chromium-Prozessstart. Einzelmessungen schwanken mit der Systemlast.

| Version | Erstaufruf | Neuladen | Neustart | Erstaufruf mit Browser | Neustart mit Browser |
|---|---:|---:|---:|---:|---:|
| 0.63.0 | 1410 | 1867 | 2987 | 1874 | 3429 |
| 0.72.0 | 1813 | 2085 | 2979 | 2236 | 3532 |
| 0.73.0 | 1812 | 1833 | 2161 | 2251 | 2640 |

## Veröffentlichung

Vor dem Windows-Build prüften zwei Agenten die Browser-App unabhängig voneinander. Der zweite übernahm die Gemini-Prüfung wegen des fehlenden Anschlusses. Die Nutzerperspektiven sind simuliert. Das unsignierte Windows-x64-Setup wurde unter Linux gebaut. Die Prüfung umfasst eingebettetes Archiv, Programmformat, Oberfläche und die Rekonstruktion aus dem Update von 0.72.0. Im [späteren Windows-Test](RELEASE-075.md) erschien der Hauptfenstertitel. Bei der Dateiverarbeitung enthält der kompilierte Host einen Initialisierungsfehler. Bitte das [reparierte Setup 0.75.1](RELEASE-0751.md) verwenden.

- HTML SHA-256 `b999dfef7bc8c48fbe0c9ab05e9ff1cad13115fa154409d233cf52d4a2bea2b6`
- Setup SHA-256 `5f5c409de6a42afd58b48fcd10147c494d1a8b2913eb131cf16c585e0bf73816`
