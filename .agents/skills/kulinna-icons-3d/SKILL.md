---
name: kulinna-icons-3d
description: Räumliche kulinna.art-Logos und 3D-App-Icons als Liquid Glass aus einer 2D-Vorlage erstellen oder prüfen.
---

## 3D aus dem 2D-Original ableiten
Verwende diesen Skill für räumliche kulinna.art-App-Icons und Glasvarianten freigegebener Logos. Lies das [Logo-Modul](https://app.notion.com/p/42d2804dbc6981d79f7bf2e9ce41f315). Fehlt die Grundform, beginne mit dem 2D-Skill. Verwende die SVG-Pfade des passenden Originals und vergleiche mit `toolkit/app-icons/glass`.

### Aufbau von hinten nach vorn
Die Werte beziehen sich auf das freigegebene Toolkit-SVG mit 128 × 128 Einheiten. Skaliere alle Maße gemeinsam. Leite die Farben aus dem Akzent der jeweiligen App ab.

1. Lege die Glasfläche bei (1, 1) mit 126 × 126 und Radius 31 an. Der Verlauf läuft von (20 %, 0 %) nach (80 %, 100 %). Beim Toolkit bleibt #FF2386 bis zur Mitte hell und geht unten in #620B67 über.
2. Setze unten rechts bei (85 %, 98 %) einen radial auslaufenden Akzent mit Radius 55 %. Lege oben links bei (28 %, 2 %) einen weißen Lichtschein mit Radius 70 % darüber. Seine Deckkraft fällt von 70 % über 10 % bei halbem Radius auf null.
3. Zeichne zwei konzentrische Glaskanten. Beginne bei (2, 2) mit 124 × 124, Radius 30 und Strichstärke 1,4. Die innere Kante beginnt bei (4, 4) mit 120 × 120, Radius 28 und Strichstärke 0,75. Variiere die weiße Kontur über den Verlauf mit 100, 20, 86 und 28 % Deckkraft bei 0, 38, 76 und 100 %. Setze einen kurzen Glanzbogen entlang der oberen linken Rundung.
4. Erhalte Motiv, Ebenenfolge und negative Räume. Modelliere helle Flächen mit Weiß und kühlem Hellblau, dunkle Seiten mit Navy-Abstufungen. Nutze feine Lichtkanten. Unter dem Motiv liegt ein weicher Schatten mit dx 0, dy 5, Standardabweichung 3 und #080025 bei 56 %. Lasse dem Filter genug Platz und halte die Außenecken transparent.
5. Prüfe das optische Gewicht nach der Materialisierung. Beim Toolkit bleibt die obere Öffnung größer als in 2D. Bei Write tragen kräftigere Linien die kleine 3D-Fassung. Bewahre die freigegebene Form des Flow-Pfeils. Die 70 % Deckkraft der App-Übersicht setzt die Oberfläche beim Anzeigen.

Beim Toolkit erzeugt eine um 3 Einheiten nach unten versetzte Motivkopie mit 68 % Deckkraft die Materialstärke. Die Lichtkante ist 0,95 Einheiten breit. Present sitzt in 3D um 3,5 Einheiten höher. Flow nutzt versetzte Farbschichten ohne Schlagschattenfilter.

### Abnahme
Vergleiche das Paar auf hellen und dunklen Flächen bei 16, 24, 32 und 512 px. Prüfe alle SVG-Verweise, Innenkontrast, Randbeschnitt und sichtbares Vordergrundzeichen. Exportiere ein eigenständiges SVG sowie PNG. Bei Windows-Änderungen auch die mehrstufige ICO-Datei und das tatsächlich angezeigte Taskleistensymbol prüfen. Führe im Repository `python toolkit/windows/taskbar-icons.py --check` aus.

Die verbindliche Toolkit-Referenz ist `toolkit/approved/0.90/Toolkit-3D.svg`.
