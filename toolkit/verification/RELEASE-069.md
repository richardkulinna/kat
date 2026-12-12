# Kulinna Toolkit 0.69.0 · Verknüpfungen und Daten

**Auftrag** Aus der Tabelle ein Diagramm für einen Bericht erstellen, Zahlen ändern und die Gestaltung des Ziels erhalten.

In Data zeigt die Analyse Kennzahlen, Pivot, Formelerklärung, Bereinigung, Szenarien und Diagrammempfehlungen. CSV und JSON lassen sich mit einer erneut ausgewählten Datei aktualisieren. Die Pivot-Ausgabe besteht aus statischen Werten. „Anzahl“ zählt auch Text, der Mittelwert berücksichtigt Zahlen. Die getrennte Beschriftung steht aus.

Unter Erweitert → Smart Objects lassen sich eine Zelle, ein einheitlicher Absatz oder ein Textfeld zwischen Data, Design, Present, Write und Motion übernehmen. Vier Modi steuern die Aktualisierung. Die Verbindungen gelten im selben Fenster bei geöffneten Dokumenten. Das Ziel speichert seinen Inhalt. Die Website zeigt den Unterschied an einem veränderbaren Diagramm.

Code übernimmt Markenwerte als CSS und JSON, findet mehrere Treffer pro Zeile, springt zu Zeilen und legt Snippets aus einer Auswahl an. Die Markenvorschau benötigt keine zusätzlichen Icons. Der Prüfhinweis zu verschobenen Farbfeldern führte zu einem Regressionstest. Die Vorschau der Smart Objects vermeidet wiederholte Textänderungen im DOM.

Die Nutzerprüfung führte zum Erhalt von Diagrammtitel und ID bei unverändertem Bereich und zur Angabe von Datei und Zellbereich in Write. Der unabhängige Test fand eine falsche Pivot-Summe. Leere Felder und die Kategorien „Leer“ und „(ohne Wert)“ ergeben im Nachtest getrennt 200, 400 und 20. „Unabhängig“ übernimmt vor dem Lösen den aktuellen Wert. Der separate Knopf zum Lösen behält den bisherigen Wert.

## Messung in Chromium unter Linux

Median in Millisekunden. Ein Durchlauf je Version. Frisches Profil mit übersprungener Tour, beim Neuladen und Neustart zwei bearbeitete Dokumente. Die Messung „mit Browser“ enthält den Chromium-Prozessstart. Einzelmessungen schwanken mit der Systemlast.

| Version | Erstaufruf | Neuladen | Neustart | Erstaufruf mit Browser | Neustart mit Browser |
|---|---:|---:|---:|---:|---:|
| 0.63.0 | 1600 | 1527 | 3973 | 2040 | 4410 |
| 0.68.0 | 1595 | 1954 | 3964 | 2079 | 4468 |
| 0.69.0 | 1507 | 1959 | 3477 | 1912 | 4092 |

## Veröffentlichung

Vor dem Windows-Build prüften zwei Agenten die Browser-App unabhängig voneinander. Der zweite übernahm die Gemini-Prüfung wegen des fehlenden Anschlusses. Die Nutzerperspektiven sind simuliert. Das unsignierte Windows-x64-Setup wurde unter Linux gebaut. Die Prüfung umfasst eingebettetes Archiv, Programmformat, Oberfläche und die Rekonstruktion aus dem Update von 0.68.0. Im [späteren Windows-Test](RELEASE-075.md) erschien der Hauptfenstertitel. Bei der Dateiverarbeitung enthält der kompilierte Host einen Initialisierungsfehler. Bitte das [reparierte Setup 0.75.1](RELEASE-0751.md) verwenden.

- HTML SHA-256 `5b4c0536cf085522b0ec682e60f866556b2482732df2009b596aa76e43a4f3a2`
- Setup SHA-256 `758cff26d2abaa8c2c88dac37df48925b7668be62456713e590740dac9186e2a`
