# Renderer ab 0.83

Der Build in `src` erzeugt mit `npm run build` aus den TypeScript-Modulen
`engines/embedded.js`. Die Datei gehört zum Offline-Paket. Die Anwendung
lädt dafür keine Skripte vom Server nach. Jeder Editor initialisiert sein
Modul beim ersten Zugriff und verwendet dasselbe Objekt bei weiteren Aufrufen.
Die Skriptbytes sind schon beim Start enthalten.

| Modul | Aufgabe |
| --- | --- |
| write | Seiten, Zeilennummern und Wiederverwendung des Seitenaufbaus |
| present | Rahmen und Griffe für gruppierte Objekte |
| data | Verknüpfte Bildbeschriftungen |
| design | SVG-Ebenen, Hintergrund und gemeinsame Ausgabe für Editor und Export |
| motion | Bewegungsunschärfe und Zeichnen von Instanzen |
| invoice | Zeichenoperationen für den PDF-Export |
| pdf | Priorität und Cache der gerenderten Seiten pro Dokument |
| code | Wiederverwendung der Vorschau pro Sitzung, Modus und Farbschema |

Die bisherigen Editoradapter liefern Daten und Zeichenfunktionen. Die
Editoren selbst, PDF-Bibliotheken und Dateiformate bleiben im bestehenden
Build. Die Python-Schritte für Code und PDF verbinden den Editor mit dem
Modul. Der Schritt für 0.83 prüft die Einfügestelle und ersetzt den
historischen SVG-Renderer.

Nach dem Build aus `toolkit` ausführen

- `node --test engines-083.test.mjs`
- `python3 editors-082.browser.py kulinna-toolkit.html`
