# Vier Versionen unter derselben Testlast

Chromium 156 auf Debian 13, vier CPU-Kerne als Quote, 16 GiB Speicherlimit. Die Browserprüfung bildet keine physische Windows-Hardware ab.

Angaben in Millisekunden. Die letzte Spalte zählt Messungen über 200 ms ausschließlich in 0.127. Die Läufe nutzten dasselbe Chromium und je Szenario dieselben synthetischen Inhalte. Parallel wechselte ein zweiter Browser mit zehn Dokumenten alle zwei Sekunden den Tab. Die übrigen Messungen liefen nacheinander in frischen Sitzungen. Pro Szenario wechselte die Reihenfolge der vier HTML-Dateien. Die Werte hängen von der jeweiligen Last des Testrechners ab.

| Weg | Kennzahl | 0.107 | 0.117 | 0.126 | 0.127 | Ziel | >200 ms |
|---|---|---:|---:|---:|---:|---|---:|
| Write · Eingabe | p95 | 47,0 | 55,4 | 56,0 | 53,4 | 50 · offen | 0/48 |
| Write · Zum Zitat | p95 | 487,7 | 393,3 | 385,9 | 504,5 | 100 · offen | 30/30 |
| Write · Umbruch | p95 | 16,7 | 265,2 | 11,7 | 143,2 | – | 0/35 |
| Write · Quellen neu zuordnen | p95 | 9,8 | 3,1 | 1,8 | 1,2 | – | 0/30 |
| PDF · vorwärts | p95 | 33,4 | 33,4 | 33,4 | 33,4 | 32 · offen | 1/150 |
| PDF · rückwärts | p95 | 33,4 | 33,4 | 50,0 | 33,4 | 32 · offen | 0/150 |
| Present · Bühne | p95 | 73,0 | 69,7 | 67,1 | 47,9 | 50 · erreicht | 0/40 |
| Present · Publikumsfenster | p95 | 78,6 | 78,9 | 47,5 | 44,9 | 50 · erreicht | 0/40 |
| Boards · Ziehen | p95 | 33,4 | 33,4 | 16,7 | 16,8 | 32 · erreicht | 0/60 |
| Boards · Schwenken | p95 | 50,0 | 50,0 | 49,9 | 33,4 | 32 · offen | 0/60 |
| Boards · Zoomen | p95 | 66,6 | 50,0 | 16,8 | 33,3 | 32 · offen | 0/60 |
| Design · Verschieben | p95 | 483,4 | 16,8 | 16,8 | 16,7 | 32 · erreicht | 0/36 |
| Design · Skalieren | p95 | 416,7 | 16,8 | 16,7 | 16,7 | 32 · erreicht | 0/36 |
| Design · PNG 3.040² | einzeln | 344,0 | 237,8 | 169,9 | 223,8 | – | 1/1 |
| Design · PNG abbrechen | einzeln | – | – | 3,4 | 0,3 | 100 · erreicht | 0/1 |
| CSV · neuer Filter | p95 | 117,3 | 110,0 | 126,4 | 107,8 | 100 · offen | 0/30 |
| CSV · wiederholter Filter | p95 | 157,0 | 121,3 | 128,3 | 120,5 | 100 · offen | 0/30 |
| Code · Eingabe | p95 | 121,2 | 155,0 | 193,7 | 79,4 | 100 · erreicht | 0/30 |
| Rechnung · erste Seite | Median | – | 286,0 | 332,0 | 315,0 | 1000 · erreicht | 5/5 |
| Documents · erste Rückmeldung | einzeln | 47,0 | 106,1 | 58,0 | 45,7 | 1000 · erreicht | 0/1 |
| Documents · Testeingabe | p95 | 37,6 | 57,1 | 70,5 | 58,5 | 100 · erreicht | 2/60 |
| Documents · Abbruch | p95 | 21,2 | 154,1 | 51,4 | 43,8 | 100 · erreicht | 1/30 |
| Documents · vollständige Prüfung | einzeln | 2863,3 | 3814,7 | 6820,5 | 4077,0 | – | 1/1 |

## Zusätzliche Prüfungen

- **0.107** · Beim Ziehen löste sich die Verbindung zur Karte in 50 Messbildern. PDF hatte 0 leere Seitenmitten und 73/300 Bildintervalle über 32 ms. Die Version unterstützt nur 50 Rechnungspositionen. Der PNG-Renderer stellte die Datei trotz Abbruchsignal fertig.
- **0.117** · Die Verbindung blieb beim Ziehen an der Karte. PDF hatte 0 leere Seitenmitten und 98/300 Bildintervalle über 32 ms. Der PNG-Renderer stellte die Datei trotz Abbruchsignal fertig.
- **0.126** · Die Verbindung blieb beim Ziehen an der Karte. PDF hatte 0 leere Seitenmitten und 117/300 Bildintervalle über 32 ms.
- **0.127** · Die Verbindung blieb beim Ziehen an der Karte. PDF hatte 0 leere Seitenmitten und 59/300 Bildintervalle über 32 ms.

## Messgrenzen

Write verwendet 150 Seiten mit 300 Quellen. Die Umbruchzeit erfasst die im jeweiligen Stand verwendete Routine. PDF scrollt bei 200 % über 30 der 300 Seiten in beide Richtungen. Write und Present liefen in je zwei frischen Sitzungen. Beide Läufe fließen als Einzelwerte in die Auswertung ein. Write enthält insgesamt 48 Eingaben, 30 Sprünge, fünf Folgen mit je sechs Absatzänderungen und einer Formatierung sowie 30 Quellenabgleiche. Present spielt 40 Klickgruppen mit jeweils zehn überlappenden Effekten bei 50 Objekten in zwei Chromium-Fenstern ab. Physische Monitore sind nicht geprüft. Boards kombiniert 2.000 Karten mit einer langen Querverbindung. Design verschiebt und skaliert 100 Formen. Für PNG werden sie vor dem Export auf identische Koordinaten umgerechnet. CSV verwendet 100.000 Zeilen mit exakter Prüfung der Summen. Code misst 30 Eingaben bei 16.500 Zeilen. Die Rechnung umfasst 100 Positionen in fünf Durchläufen. PNG und PNG-Abbruch sind Einzelmessungen. Documents prüft 1.000 Dateien in einem 500-MiB-Paket bis vor die Wiederherstellung. Es wurden keine Nutzerdateien geschrieben.

Die Rohdaten in 127-results.json enthalten alle Einzelmessungen. Die vollständige Tabelle in 127-metrics.md ergänzt Median, p95, Maximalwert und Anzahl der Wartezeiten über 200 ms je HTML-Stand. In den Reporttabellen stehen Perzentile nur ab 30 Vorgängen. Einzelmessungen belegen keine allgemeine Leistungssteigerung.

## Zehn Dokumente und der erste Tastendruck

Je drei Durchläufe zu zehn Wechseln pro Version und Weg. Die Tests wechseln zwischen Write und Code, während acht weitere Dokumente geöffnet bleiben. Es wird sofort ein eindeutiges Zeichen eingegeben und anschließend im Zieltext geprüft. Der Test setzt den Fokus nach dem Klick nicht selbst. Die erste Zeit endet am Eingabeereignis, die zweite beim zweiten Bildaufruf danach. Dieser Wert nähert die Darstellung an. Er misst die Anzeige am Bildschirm nicht direkt.

Je Feld Median / p95 / Höchstwert in Millisekunden · Vorgänge über 200 ms / Gesamtzahl.

| Weg | 0.107 | 0.117 | 0.126 | 0.127 |
|---|---:|---:|---:|---:|
| Tab · Eingabe | 230,4 / 349,9 / 371,0 · 20/30 | 443,5 / 584,2 / 660,5 · 30/30 | 236,3 / 392,3 / 455,9 · 27/30 | 262,4 / 406,9 / 483,0 · 30/30 |
| Tab · Folgebild | 280,8 / 416,7 / 419,8 · 24/30 | 493,4 / 647,3 / 739,7 · 30/30 | 293,4 / 446,4 / 527,2 · 30/30 | 332,4 / 475,4 / 541,6 · 30/30 |
| Seitenleiste · Eingabe | 254,5 / 391,5 / 416,3 · 23/30 | 443,1 / 598,2 / 668,9 · 30/30 | 323,2 / 464,8 / 484,6 · 30/30 | 321,3 / 434,4 / 479,4 · 30/30 |
| Seitenleiste · Folgebild | 297,2 / 437,5 / 483,1 · 30/30 | 499,9 / 658,0 / 736,8 · 30/30 | 375,1 / 529,4 / 529,5 · 30/30 | 365,8 / 462,4 / 541,1 · 30/30 |

## Zusatzprofil zum Wechsel

Zehn zusätzliche Vorgänge je Weg mit aktiviertem CPU-Profil. Der Median der Stilberechnung lag beim Tabwechsel bei 234,5 ms und bei der Seitenleiste bei 327,1 ms. Beim Sprung zum Zitat waren es 353,2 ms. Die zugehörigen Mediane für das Layout waren 7,4, 7,8 und 2,4 ms. Die JavaScript-Zeiten lagen bei 49,0, 48,1 und 19,2 ms. Die Kategorien können sich überlappen. Die Summe ist keine gemessene Wartezeit. Das aufwendigere Einzelprofil der CSS-Selektoren führte zu einer Zeitüberschreitung. Die separate Aufzeichnung der ungültig gewordenen Stile zeigte bis zu 4.005 neu bewertete Elemente bei Änderungen der Hervorhebung in der Seitenleiste.
