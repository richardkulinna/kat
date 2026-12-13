# Dateieditoren

`contract.ts` beschreibt die Dateieditoren und ihre Dokumentzeilen. Die Module für Write, Present, Data, Design, Motion, PDF, Code und Rechnungen erzeugen dieselben Momentaufnahmen für Tabs, Sitzung, Dateisicherung und Vorschauen. Revisionen können unveränderliche Objekte oder Symbole sein. Vergleiche ihre Identität und bewahre offene Feldeingaben beim Wechsel.

`index.ts` koordiniert den Start pro Fenster. Der erste direkte Aufruf, Fokus oder gezielte Hover initialisiert Design und PDF genau einmal. Die übrigen Editoren lesen beim Start ihre Entwürfe. Der Inhaltsanbieter für Design muss schon vor dem ersten Canvas verfügbar sein, damit andere Fenster Entwürfe einfügen können. References ist eine Bibliothek, Boards, Notes und Flow besitzen einen separaten Speicher und verwenden keine Dateieditor-Tabs.

Die Windows-WebView und die lokale HTML-Datei müssen ohne Netzwerk und ohne dynamische Codeausführung funktionieren. Der Build übernimmt deshalb `embedded.js` aus diesem Ordner in die vorhandene App. Die Render-Engines und ein Teil der Dateizugriffe bleiben in der Hauptanwendung. Nach Änderungen ab `toolkit/src` ausführen und die erzeugte Datei mit einchecken.

```sh
npm ci
node_modules/.bin/tsc --noEmit --target es2022 --strict --module esnext --moduleResolution bundler editors/index.ts
node editors/build.mjs
cd ..
python3 build-toolkit.py
python3 editors-082.browser.py kulinna-toolkit.html
```

Der Browser-Test sperrt das Netzwerk nach dem Laden des HTML, prüft das Vorladen ohne Wechsel und erstellt, exportiert und reaktiviert in jedem Dateieditor ein Dokument.
