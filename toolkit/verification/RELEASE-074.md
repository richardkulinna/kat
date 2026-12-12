# Kulinna Toolkit 0.74.0 · Zusammenarbeit mit Team

**Auftrag** Ein Projekt kontrolliert an ein zweites Gerät übergeben, offline bearbeiten und parallele Fassungen vergleichen, ohne ein Konto oder einen Dienst für Projektinhalte vorauszusetzen.

Team speichert Projekttext und bis zu zehn Anhänge mit zusammen 2 MiB lokal in IndexedDB. Die Übersicht lädt den Katalog, erst das Öffnen lädt die gespeicherten Versionen und Anhänge. Die Versionsprüfung im selben Schreibvorgang verhindert das unbemerkte Überschreiben aus einem zweiten Fenster. Text, PNG und JPEG haben eine Vorschau. Vor dem Download fremder Dateien erscheint ein Hinweis.

Die Projektleitung vergleicht den Fingerabdruck der Gerätekarte und vergibt Lesen oder Bearbeiten. Ein signiertes Paket ist für genau einen Empfänger verschlüsselt. Verwendet werden ECDH und ECDSA mit P-256, HKDF und AES-GCM. Die privaten Schlüssel sind im Browser nicht exportierbar. Der externe Vergleich der Fingerabdrücke ist notwendig. Kein unabhängiges Kryptografieaudit. Die Geräte synchronisieren manuell über Dateien. Es gibt keine Hintergrundsynchronisierung ganzer Arbeitsumgebungen, zentrale Kontorechte oder Fernlöschung. Bereits erhaltene Pakete bleiben nach einem Widerruf lesbar. Das Löschen des Browserprofils kann Projekte und Schlüssel vernichten.

Rückgaben werden auf Bearbeitungsrecht, Freigabe, Ausgangsstand und Wiederholung geprüft. Bei parallelen Änderungen zeigt der Verlauf Text und Anhänge beider Stände. Du kannst einen übernehmen, beide kombinieren oder eine frühere Version wiederherstellen. Der Verlauf bleibt erhalten. Bei sehr großen Unterschieden zeigt der Vergleich den veränderten Block zusammenhängend.

Die Website zeigt den lokalen Gerätestatus und aktive eigene Freigaben erst auf Anforderung. Der Link zum Widerruf öffnet das Projekt in Studio. Der Status gilt für das Browserprofil der Website. Er kann keinen anderen Browser und keine separate Windows-Installation auslesen.

Zwei isolierte Chromium-Profile prüften Leserechte, Teilung, Rückgabe, Konflikte, Wiederholungen und Widerruf. Manipulierte Pakete und falsche Empfänger wurden abgewiesen. Die unabhängigen Tests deckten eine zu frühe Erfolgsmeldung beim Speichern während eines Dateiimports, fehlenden Schutz bei Browsernavigation und einen Fehler beim Abbrechen einer Einladung auf. Nachtests mit 1,8-MB-Datei, sechs Abbruchfällen sowie erneutem Einlesen bestanden. Die Zeitanzeige nennt die letzte Sicherung, damit sie bei neuen Eingaben nicht mit dem aktuellen Status verwechselt wird.

## Messung in Chromium unter Linux

Median in Millisekunden. Ein Durchlauf je Version. Frisches Profil mit übersprungener Tour, beim Neuladen und Neustart zwei bearbeitete Dokumente. Die Messung „mit Browser“ enthält den Chromium-Prozessstart. Einzelmessungen schwanken mit der Systemlast.

| Version | Erstaufruf | Neuladen | Neustart | Erstaufruf mit Browser | Neustart mit Browser |
|---|---:|---:|---:|---:|---:|
| 0.63.0 | 1590 | 1868 | 3466 | 2499 | 3912 |
| 0.73.0 | 1553 | 2013 | 3989 | 2195 | 4442 |
| 0.74.0 | 1863 | 1980 | 3976 | 2315 | 4440 |

## Veröffentlichung

Vor dem Windows-Build prüften zwei Agenten die Browser-App unabhängig voneinander. Der zweite übernahm die Gemini-Prüfung wegen des fehlenden Anschlusses. Die Nutzerperspektiven sind simuliert. Das unsignierte Windows-x64-Setup wurde unter Linux gebaut. Die Prüfung umfasst eingebettetes Archiv, Programmformat, Oberfläche und die Rekonstruktion aus dem Update von 0.73.0. Im [späteren Windows-Test](RELEASE-075.md) erschien der Hauptfenstertitel. Bei der Dateiverarbeitung enthält der kompilierte Host einen Initialisierungsfehler. Bitte das [reparierte Setup 0.75.1](RELEASE-0751.md) verwenden.

- HTML SHA-256 `db11e853bad34df1bb75f146efcf28fc650577070a6ff8d7e327afed8cf17920`
- Setup SHA-256 `8bca11bc318b090da01923be3228a2f9736a97d1ee754c952d074979b821151f`
