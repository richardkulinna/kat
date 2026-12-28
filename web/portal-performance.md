# Toolkit-Website · Stand e042d35eda4b

Die Startseite, Apps, Rundgang, Beispiele, Hilfe und Downloads gehören zum Portal. App und Windows-Setup bleiben auf 0.109.0. Der Auftritt verwendet das Markenprofil V3.1.0 mit Navy, Markenweiß und Pink, korrigierter Montserrat ExtraBold, Montserrat Regular und Inter. Die Produktvorschauen zeigen die Aufnahme der jeweiligen App.

## Build und Kontrolle

Für die verkleinerten Bilder benötigt der Build ImageMagick 7 (magick) oder 6 (convert) mit WebP-Unterstützung. Die Originale in site-media/apps bleiben unverändert. Im Projektstamm mit frisch gebautem Toolkit ausführen.

```sh
KULINNA_VERIFY_CAPTURE=toolkit/kulinna-toolkit.html node web/portal-build.mjs
node --test web/tools-site.test.mjs
node web/portal-pages.browser.cjs /tmp/portal-shots
```

Der Browsertest benötigt playwright-core und Chromium. CHROME_BIN setzt den Programmpfad. Er prüft Navigation mit und ohne JavaScript, Anker, Überbreite, fehlende Symbole, Bildauswahl und verzögerten Editorstart. Das Bild im Titel wird mit hoher Priorität geladen. Das Original bleibt unter der bisherigen URL erreichbar. Die private Zwischenspeicherung der Demo gilt nur für die unveränderte Editorantwort mit passender Versions- und Portalkennung. Dokumente aus der Sitzung gehören nicht in diesen Cache.

## Messung

Vergleich mit 92ad1a4d6931 auf demselben Rechner. Fünf frische Chromium-Kontexte pro Größe, lokaler HTTP-Server mit gzip für Text, 5 Mbit/s Download und 80 ms Latenz. Erstes Bild ab Navigation bis zur Dekodierung von Present und zwei Animationsframes. Eine Sekunde später Klick auf Data ohne vorherigen Zeigerkontakt. Wechsel bis zur Dekodierung und dem folgenden Frame. Mediane, keine Messung realer Kundengeräte. Parallel laufende Tests beeinflussen die Zeiten.

| Bildschirm | Erstes Bild vorher → jetzt | Wechsel vorher → jetzt | Nutzlast vor Wechsel |
| --- | --- | --- | --- |
| 390 × 844, DPR 2 | 1513 → 1055 ms | 499 → 150 ms | 959 → 260 kB |
| 1440 × 960, DPR 1 | 1443 → 913 ms | 514 → 200 ms | 959 → 324 kB |

Separater lokaler HTTPS-Durchlauf mit 20 Mbit/s, 80 ms Latenz, 1366 × 768. Über die App-Auswahl Write, Present, Data und References nacheinander starten. Die komprimierte Editorübertragung sank von vier Abrufen mit insgesamt 36,93 MB auf einen mit 9,23 MB. Der Median der drei Folgeaufrufe sank von 9,64 auf 3,48 Sekunden. Die erste vollständig bedienbare Demo brauchte 8,87 statt 8,57 Sekunden. Für die Erstöffnung bleibt das vollständige Editorpaket der größte Kostenpunkt.
