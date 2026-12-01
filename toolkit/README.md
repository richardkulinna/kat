# Kulinna Toolkit 0.27.1

Das Toolkit gibt es als eigenständige HTML-Datei und als Windows-x64-Setup. [Im Browser öffnen](https://tools.kulinna.art/toolkit/studio/) · [Downloads](https://tools.kulinna.art/toolkit/updates/)

- Documents hat eine zentrierte Arbeitsfläche mit getrennten Scrollbereichen. Datenschutz, Credits und Branding stehen an den Bildschirmseiten.
- „Ansicht“ bündelt Zoom und Reset. Rechnungen verwendet Gelb als Akzent.
- `Strg+F` öffnet die Dateinamensuche auf Übersichtsseiten. In Code markiert die Auswahl auch einzelne Zeilen deutlich.
- Beim schnellen Schließen bleiben verworfene Änderungen im Papierkorb wiederherstellbar. `Strg+W` gefolgt von `Strg+S` speichert und schließt.
- Vorlagen zeigen beim Überfahren oder Tastaturfokus eine Vorschau. References öffnet direkt die Quellenverwaltung. Rechnungen zeigen kopierbare Firmendaten und tragen beim PDF-Export das Rechnungslogo und kulinna.art.
- Die Windows-Version prüft die öffentlich angebotene Setup-Version über `/toolkit/updates/windows.json` und weist bei einer höheren Version auf den manuellen Download hin.

## Build

```sh
python3 toolkit/build-toolkit.py
```

Das Skript baut `toolkit/kulinna-toolkit.html` aus dem veröffentlichten Stand 0.21.1 und den Toolkit-Erweiterungen. Es prüft die SHA-256-Prüfsumme der Basis. Eine bereits heruntergeladene Basisdatei kann als `toolkit/published.html` bereitliegen.

`toolkit/cloudflare-browser-release.mjs` enthält das Routing für Browser, Windows-Downloads und die öffentliche Setup-Versionsabfrage. Das Toolkit nutzt dieselben persistenten Profile in Browser und Desktop wie in früheren Versionen.
