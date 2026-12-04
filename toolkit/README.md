# Kulinna Toolkit 0.29.4

Das Toolkit gibt es als eigenständige HTML-Datei und als Windows-x64-Setup. [Im Browser öffnen](https://tools.kulinna.art/toolkit/studio/) · [Downloads](https://tools.kulinna.art/toolkit/updates/)

- Documents zeigt die Arbeitsfläche und App-Vorstellung gemeinsam im Fenster. Die Dokumente und Arbeitsbereiche haben eigene Scrollbereiche. Datenschutz, Credits und die verlinkte Wortmarke sitzen auf Höhe der randlosen Unterkante.
- Der Tiefen-Shader der App-Übersichten beschleunigt dezente Partikel zur abgedunkelten Mitte. Vor der Textfläche blenden die Partikel aus. Bei reduzierter Bewegung und ohne WebGL erscheint ein statischer Verlauf.
- `Strg+T` öffnet die Befehlssuche, `Strg+,` die Einstellungen. `Strg+D` und `Strg+J` duplizieren markierten Text oder ausgewählte Objekte. Bei wiederholtem Objektduplizieren übernimmt die nächste Kopie die Verschiebung, Skalierung und Drehung der vorigen Kopie.
- Die Werkzeugleiste eines Editors hält beim Tabwechsel ihre Höhe.
- „Ansicht“ bündelt Zoom und Reset. Rechnungen verwendet Gelb als Akzent.
- `Strg+F` öffnet die Dateinamensuche auf Übersichtsseiten. In Code markiert die Auswahl auch einzelne Zeilen deutlich.
- Beim schnellen Schließen bleiben verworfene Änderungen im Papierkorb wiederherstellbar. `Strg+W` gefolgt von `Strg+S` speichert und schließt.
- Vorlagen zeigen beim Überfahren oder Tastaturfokus eine Vorschau. References öffnet direkt die Quellenverwaltung. Rechnungen zeigen kopierbare Firmendaten und tragen beim PDF-Export das Rechnungslogo und kulinna.art.
- Windows startet zuerst Documents mit dem Kulinna-Toolkit-Logo. Die beim Programmstart geöffneten und wiederhergestellten Dokumente erscheinen danach in eigenen Editorfenstern. Windows gruppiert Fenster nach Editor. Ein Dokument kann in ein zweites Fenster derselben App verschoben werden. Die Dokumentleiste zeigt die App-Logos. Dokumente anderer Apps zeigen ihren Namen beim Überfahren oder Tastaturfokus. „Offene Docs“ listet geöffnete Dateien aller Fenster.
- Documents und die App-Übersichten zeigen eine Vorschau mit kleinem Dateisymbol, wenn der Inhalt lesbar ist. Für Formate ohne lesbare Vorschau erscheint das Dateisymbol. Windows registriert ein eigenes Symbol pro Dateityp. Bei früheren Toolkit-Zuordnungen liest der Explorer die Dateiendung für das passende Symbol. Der Toolkit-Thumbnailhandler im Explorer ergänzt seine Inhaltsvorschauen unten rechts um das passende Dateisymbol.
- Für bereits dem Toolkit zugeordnete Importformate kann Setup ein Symbol direkt für die Dateiendung hinterlegen. Bei einem späteren Wechsel der Standard-App prüft ein erneutes Setup diese Symbolzuordnung und räumt alte Toolkit-Einträge auf. Die gewählte Standard-App bleibt Sache von Windows.
- Neue Dateien verwenden `.kcode`, `.kpdf`, `.kstd`, `.kpresent` und `.krech-archive`. Die bisherigen Endungen bleiben für das Öffnen vorhandener Projekte gültig. Normale PDF-Dateien behalten `.pdf`.
- Die Windows-Version prüft die öffentlich angebotene Setup-Version über `/toolkit/updates/windows.json` und zeigt den manuellen Download mit kontrastreichem Banner an.

## Build

```sh
python3 toolkit/build-toolkit.py
```

Das Skript baut `toolkit/kulinna-toolkit.html` aus dem veröffentlichten Stand 0.21.1 und den Toolkit-Erweiterungen. Es prüft die SHA-256-Prüfsumme der Basis. Eine bereits heruntergeladene Basisdatei kann als `toolkit/published.html` bereitliegen.

`toolkit/cloudflare-browser-release.mjs` enthält das Routing für Browser, Windows-Downloads und die öffentliche Setup-Versionsabfrage. Das Toolkit nutzt dieselben persistenten Profile in Browser und Desktop wie in früheren Versionen.

Der native Windows-Build in `toolkit/windows/build-native.py` verwendet .NET SDK 8.0.419 und Zig 0.15.2. Zig kann mit `python -m pip install ziglang==0.15.2` installiert oder mit `--zig` angegeben werden.
