# Kulinna Toolkit 0.70.0 · Boards und Notes

**Auftrag** Ein Referat aus einer Notiz planen und nach einer Unterbrechung an den richtigen Aufgaben weiterarbeiten.

Notes speichert lokal, verknüpft Notizen, filtert nach Themen und zeigt bis zu acht direkte Beziehungen im Graphen. Alle Verweise stehen in der Liste. Boards verbindet Whiteboard, Freihandzeichnung, Mindmap und Planung mit Dokumentlinks, Fälligkeit, Status und Rückgängig. Tastatur, Maus und Touch wurden in Chromium getestet. Auf der Website gibt es ein Mini-Board zum Ausprobieren. Seine Änderungen gelten bis zum Neuladen.

Eine Notiz wird als Kopie mit Rücklink übertragen. Markierte Zeilen ergeben eigene Aufgaben. Erledigte Einträge bleiben erledigt, identische Aufgaben werden beim erneuten Übergeben übersprungen. Browsernavigation stellt die Ansicht wieder her. Beim endgültigen Löschen einer Notiz fragt die App nach. Die mobile Themenliste ist begrenzt und Titel im Wissensgraphen bleiben sichtbar.

Die unabhängige Prüfung reproduzierte eine Überschreibung bei parallelen Eingaben. Boards prüft nun jede Revision in einer IndexedDB-Transaktion. Nachtest mit zwei Tabs und zwei schnellen Änderungen im zweiten Tab erhält beide Fassungen. Die Speicherung ist lokal und wird nicht automatisch auf andere Geräte übertragen.

Zusätzlich unterscheidet Data belegte Felder von Zahlen. Die leere Medienfläche und die Messung der Tabtitel warten bis zur ersten Verwendung. Das komprimierte Rechtschreibmodul ergab im Browser den gleichen Quelltext wie zuvor. Der reguläre Build und der zwischengespeicherte Testbuild waren bytegleich.

## Messung in Chromium unter Linux

Median in Millisekunden. Ein Durchlauf je Version. Frisches Profil mit übersprungener Tour, beim Neuladen und Neustart zwei bearbeitete Dokumente. Die Messung „mit Browser“ enthält den Chromium-Prozessstart. Einzelmessungen schwanken mit der Systemlast.

| Version | Erstaufruf | Neuladen | Neustart | Erstaufruf mit Browser | Neustart mit Browser |
|---|---:|---:|---:|---:|---:|
| 0.63.0 | 1913 | 2154 | 3481 | 2740 | 4324 |
| 0.69.0 | 2063 | 1818 | 1897 | 2571 | 2687 |
| 0.70.0 | 1561 | 1969 | 2456 | 1995 | 2896 |

## Veröffentlichung

Vor dem Windows-Build prüften zwei Agenten die Browser-App unabhängig voneinander. Der zweite übernahm die Gemini-Prüfung wegen des fehlenden Anschlusses. Die Nutzerperspektiven sind simuliert. Das unsignierte Windows-x64-Setup wurde unter Linux gebaut. Die Prüfung umfasst eingebettetes Archiv, Programmformat, Oberfläche und die Rekonstruktion aus dem Update von 0.69.0. Im [späteren Windows-Test](RELEASE-075.md) erschien der Hauptfenstertitel. Bei der Dateiverarbeitung enthält der kompilierte Host einen Initialisierungsfehler. Bitte das [reparierte Setup 0.75.1](RELEASE-0751.md) verwenden.

- HTML SHA-256 `c5086ecd93bb9ec3771f40cd8adc0c8b298ad380378f49e4de9d9fdcdada33ee`
- Setup SHA-256 `8cf33964420d559c4b6f4af0447adc976bcec4b0b1cfaa713bdfb80149183b04`
