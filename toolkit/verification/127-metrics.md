# Browservergleich 0.127

Chromium 156 auf Debian 13, vier CPU-Kerne als Quote, 16 GiB Speicherlimit. Die Browserprüfung bildet keine physische Windows-Hardware ab.

Gemessen in Millisekunden. Werte je Feld als **Median / p95 / Maximum** und **Anzahl über 200 ms / n**. Bei einer Einzelmessung ist nur die Dauer angegeben. Für weniger als 30 Vorgänge entfällt die Angabe des p95. Leere Felder bezeichnen fehlende oder nicht unterstützte Messpunkte.

| Weg | 0.107 | 0.117 | 0.126 | 0.127 |
|---|---:|---:|---:|---:|
| Write · 150 Seiten, 300 Quellen | 31,8 / 47,0 / 62,9 · 0/48 | 32,5 / 55,4 / 117,8 · 0/48 | 32,9 / 56,0 / 73,1 · 0/48 | 33,6 / 53,4 / 64,0 · 0/48 |
| Write · Zitat aufsuchen | 384,9 / 487,7 / 506,6 · 30/30 | 302,5 / 393,3 / 512,6 · 30/30 | 324,4 / 385,9 / 485,1 · 30/30 | 367,5 / 504,5 / 554,8 · 30/30 |
| Write · Umbruch | 10,0 / 16,7 / 43,7 · 0/35 | 111,4 / 265,2 / 319,6 · 3/35 | 8,9 / 11,7 / 12,8 · 0/35 | 9,7 / 143,2 / 193,5 · 0/35 |
| Write · Quellen abgleichen | 0,5 / 9,8 / 10,6 · 0/30 | 0,5 / 3,1 / 4,6 · 0/30 | 0,5 / 1,8 / 25,3 · 0/30 | 0,6 / 1,2 / 1,2 · 0/30 |
| PDF · vorwärts | 16,7 / 33,4 / 166,7 · 0/150 | 16,7 / 33,4 / 66,6 · 0/150 | 16,7 / 33,4 / 316,6 · 2/150 | 16,7 / 33,4 / 299,9 · 1/150 |
| PDF · rückwärts | 16,7 / 33,4 / 116,7 · 0/150 | 16,7 / 33,4 / 216,6 · 1/150 | 16,7 / 50,0 / 216,6 · 1/150 | 16,7 / 33,4 / 166,7 · 0/150 |
| Present · Klick verarbeiten | 1,0 / 1,6 / 46,1 · 0/40 | 1,2 / 3,1 / 5,3 · 0/40 | 0,8 / 1,5 / 2,0 · 0/40 | 0,8 / 1,7 / 1,8 · 0/40 |
| Present · Bühne | 30,4 / 73,0 / 150,2 · 0/40 | 33,3 / 69,7 / 74,2 · 0/40 | 33,0 / 67,1 / 70,1 · 0/40 | 27,5 / 47,9 / 90,8 · 0/40 |
| Present · Publikum | 31,1 / 78,6 / 216,6 · 1/40 | 18,8 / 78,9 / 80,6 · 0/40 | 24,9 / 47,5 / 79,0 · 0/40 | 22,4 / 44,9 / 100,1 · 0/40 |
| Boards · Ziehen | 16,7 / 33,4 / 116,7 · 0/60 | 33,3 / 33,4 / 33,4 · 0/60 | 16,7 / 16,7 / 66,6 · 0/60 | 16,7 / 16,8 / 33,3 · 0/60 |
| Boards · Schwenken | 33,3 / 50,0 / 150,1 · 0/60 | 33,3 / 50,0 / 150,0 · 0/60 | 16,7 / 49,9 / 83,3 · 0/60 | 16,7 / 33,4 / 66,7 · 0/60 |
| Boards · Zoom | 33,3 / 66,6 / 233,3 · 1/60 | 33,3 / 50,0 / 66,7 · 0/60 | 16,7 / 16,8 / 49,9 · 0/60 | 16,7 / 33,3 / 66,7 · 0/60 |
| Design · Verschieben | 350,1 / 483,4 / 533,2 · 36/36 | 16,7 / 16,8 / 33,4 · 0/36 | 16,7 / 16,8 / 33,3 · 0/36 | 16,7 / 16,7 / 16,8 · 0/36 |
| Design · Skalieren | 316,6 / 416,7 / 433,3 · 36/36 | 16,7 / 16,8 / 33,3 · 0/36 | 16,7 / 16,7 / 16,8 · 0/36 | 16,7 / 16,7 / 16,7 · 0/36 |
| Design · Verschieben verarbeiten | 232,2 / 358,3 / 382,3 · 34/36 | 0,6 / 2,5 / 2,7 · 0/36 | 0,6 / 2,0 / 5,4 · 0/36 | 0,7 / 1,0 / 2,1 · 0/36 |
| Design · Skalieren verarbeiten | 205,8 / 297,1 / 320,7 · 20/36 | 5,0 / 7,3 / 7,4 · 0/36 | 0,7 / 1,1 / 2,6 · 0/36 | 0,6 / 1,8 / 2,0 · 0/36 |
| Design · PNG 3.040² | 344,0 | 237,8 | 169,9 | 223,8 |
| Design · PNG abbrechen | – | – | 3,4 | 0,3 |
| Code · Eingabe bei 16.500 Zeilen | 84,4 / 121,2 / 159,8 · 0/30 | 81,5 / 155,0 / 242,7 · 1/30 | 91,7 / 193,7 / 244,4 · 1/30 | 45,2 / 79,4 / 105,8 · 0/30 |
| Rechnung · erste Seite mit 100 Positionen | – | 286,0 / – / 514,0 · 5/5 | 332,0 / – / 483,0 · 5/5 | 315,0 / – / 575,0 · 5/5 |
| Documents · erste Rückmeldung | 47,0 | 106,1 | 58,0 | 45,7 |
| Documents · Paket prüfen | 2863,3 | 3814,7 | 6820,5 | 4077,0 |
| Documents · Eingabe | 23,3 / 37,6 / 84,6 · 0/51 | 27,2 / 57,1 / 285,0 · 1/56 | 26,6 / 70,5 / 233,6 · 1/103 | 25,6 / 58,5 / 260,4 · 2/60 |
| Documents · Abbruch | 8,2 / 21,2 / 79,5 · 0/30 | 7,0 / 154,1 / 215,3 · 1/30 | 15,8 / 51,4 / 63,1 · 0/30 | 5,7 / 43,8 / 685,6 · 1/30 |
| CSV · neue Filter · sichtbar | 95,5 / 117,3 / 168,5 · 0/30 | 74,0 / 110,0 / 131,1 · 0/30 | 90,7 / 126,4 / 131,8 · 0/30 | 82,0 / 107,8 / 118,0 · 0/30 |
| CSV · neue Filter · Eingabe | 35,0 / 50,0 / 57,4 · 0/30 | 31,2 / 39,3 / 43,5 · 0/30 | 0,5 / 0,7 / 0,7 · 0/30 | 0,4 / 0,6 / 0,7 · 0/30 |
| CSV · neue Filter · Worker | 1,8 / 4,5 / 7,6 · 0/30 | 1,9 / 4,4 / 5,2 · 0/30 | 2,2 / 4,5 / 12,6 · 0/30 | 1,9 / 3,9 / 5,2 · 0/30 |
| CSV · neue Filter · DOM | 0,9 / 1,5 / 1,7 · 0/30 | 0,8 / 1,1 / 1,1 · 0/30 | 0,8 / 1,4 / 42,0 · 0/30 | 0,7 / 1,3 / 31,6 · 0/30 |
| CSV · neue Filter · berechnet | 40,0 / 56,2 / 67,0 · 0/30 | 35,8 / 44,7 / 49,8 · 0/30 | 42,5 / 67,5 / 87,3 · 0/30 | 39,7 / 48,7 / 73,2 · 0/30 |
| CSV · wiederholte Filter · sichtbar | 84,6 / 157,0 / 167,0 · 0/30 | 71,7 / 121,3 / 131,9 · 0/30 | 90,2 / 128,3 / 128,4 · 0/30 | 80,6 / 120,5 / 150,5 · 0/30 |
| CSV · wiederholte Filter · Eingabe | 33,5 / 42,1 / 43,9 · 0/30 | 30,9 / 43,2 / 87,4 · 0/30 | 0,4 / 0,6 / 1,2 · 0/30 | 0,4 / 0,5 / 0,8 · 0/30 |
| CSV · wiederholte Filter · Worker | 1,8 / 2,6 / 6,3 · 0/30 | 0,1 / 2,8 / 8,0 · 0/30 | 0,1 / 2,5 / 5,5 · 0/30 | 0,1 / 2,6 / 4,3 · 0/30 |
| CSV · wiederholte Filter · DOM | 0,8 / 1,3 / 6,0 · 0/30 | 0,8 / 2,9 / 4,5 · 0/30 | 0,8 / 1,0 / 1,1 · 0/30 | 0,7 / 1,0 / 1,3 · 0/30 |
| CSV · wiederholte Filter · berechnet | 39,5 / 50,8 / 63,0 · 0/30 | 35,3 / 52,3 / 97,2 · 0/30 | 41,6 / 62,0 / 62,8 · 0/30 | 40,1 / 63,8 / 94,2 · 0/30 |

## Hinweise

- 0.107 invoice · Keine kompatible Messung in 107/invoice.log.

Parallel lief der Chromium-Dauertest mit zehn Dokumenten und einem Tabwechsel alle zwei Sekunden. Die Messungen dieser Reihe liefen nacheinander in frischen Chromium-Sitzungen mit identischen synthetischen Eingaben je Vergleich. Die Reihenfolge der vier HTML-Dateien rotiert pro Szenario. Bildschirm- und GPU-Bedingungen physischer Windows-Geräte sind hier nicht abgebildet.

Es gelten die Szenarien aus fixtures.json. Die vier HTML-Prüfsummen stehen in environment.json. Tests wurden in Kopien nur für Rohwerterfassung und ältere Testanschlüsse angepasst. Die PDF-Werte umfassen je 150 Bilder bei 200 % über 30 der 300 Seiten. Write enthält eine getrennte Messung der jeweils verwendeten Routine für Umbrüche. Für Design nutzen alle Builds identische, direkt auf 3.040 × 3.040 Pixel umgerechnete Formen. Bei älteren Versionen ohne echten Abbruch bleibt die PNG-Abbruchzeit leer. Die alte Rechnungsversion mit 50 Positionen erhält keinen Vergleichswert für 100 Positionen. CSV erfasst je 30 bisher unbenutzte und 30 wiederholte Filter mit exakter Prüfung von Zeilenanzahl, Summe und erster angezeigter Zelle.
