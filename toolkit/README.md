# Kulinna Toolkit 0.26.2

Das Toolkit ist im Browser und als Windows-x64-Setup verfügbar. [Im Browser öffnen](https://tools.kulinna.art/toolkit/studio/) · [Downloads](https://tools.kulinna.art/toolkit/updates/)

## Änderungen

- Dark Mode ist die Voreinstellung. Buttons folgen dem Mauszeiger als Ganzes. Editorleisten lassen sich einklappen.
- Die App-Startseiten zeigen eigene Ring-Tunnel, Vorlagen und je drei bearbeitbare Funktionsbeispiele. Documents zeigt Dateiendungen, Status und Speicherorte. Dazu kommen die App-Vorschauen, Rechnungen, Datenschutz und Credits.
- Code startet mit Zeilenumbruch. Schrift und Tabweite stehen unter „Formatierung“. Die Dokumentleiste hält beim schnellen Schließen die Tab-Breiten vorübergehend fest. `Strg+W` schließt das aktuelle Dokument im Windows-Toolkit.
- Rechnungen lassen sich als `.krech` öffnen und speichern. Die Vorlagen enthalten Muster für Rechnungen und Kunden. Die Medienbibliothek hat vier Ansichten.
- Die Windows-Version nutzt den UI-Updatekanal `v8`. Bei passenden Updates lädt sie das UI-Paket. Bei einem Wechsel des nativen Kanals bietet sie das Setup an.

## Build

```sh
python3 toolkit/build-toolkit.py
```

Das Skript baut `toolkit/kulinna-toolkit.html` aus dem veröffentlichten Stand 0.21.1 und den Toolkit-Erweiterungen. Es prüft die SHA-256-Prüfsumme der Basis. Eine bereits heruntergeladene Basisdatei kann als `toolkit/published.html` bereitliegen.

`toolkit/cloudflare-browser-release.mjs` enthält die Änderungen am Toolkit-Routing für Browser, Windows-Downloads und native Updates. Das Toolkit nutzt dieselben persistenten Profile in Browser und Desktop wie in früheren Versionen.
