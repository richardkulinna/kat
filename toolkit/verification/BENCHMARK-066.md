# Toolkit 0.66.0 · Start und Wiederherstellung

Vergleich vom 12. Dezember 2026 unter Linux mit Chromium 156 und Playwright, 1440 × 940 Pixel. Drei Runden mit rotierender Startreihenfolge, jede Version einmal pro Position. Die Tabelle zeigt Mediane. Wegen der kleinen Stichprobe und der wechselnden Cloud-Auslastung sind geringe Unterschiede unsicher.

| Messpunkt | 0.63.0 | 0.65.0 | 0.66.0 |
| --- | ---: | ---: | ---: |
| HTML-Datei | 20806728 Bytes | 18637881 Bytes | 18387113 Bytes |
| Leeres Profil ab Navigation | 1760 ms | 1576 ms | 1672 ms |
| Leeres Profil samt Browserstart | 2217 ms | 2029 ms | 2114 ms |
| Neu laden mit zwei bearbeiteten Dokumenten | 1991 ms | 1973 ms | 2094 ms |
| Wiederöffnen im neuen Prozess ab Navigation | 1910 ms | 2967 ms | 1916 ms |
| Wiederöffnen samt Browserstart | 2367 ms | 3511 ms | 2362 ms |
| JS-Heap beim ersten Start | 18,61 MiB | 18,52 MiB | 18,55 MiB |
| JS-Heap nach erneutem Start | 19,79 MiB | 19,81 MiB | 19,79 MiB |

Gegenüber 0.65.0 dauerte der Start ab Navigation 96 ms länger und das Neuladen 121 ms länger. Beim erneuten Öffnen inklusive Browserstart lag der Median 1149 ms niedriger. Die Einzelwerte dafür reichten in 0.66.0 von 2345 bis 4543 ms. Ein stabiler Geschwindigkeitsgewinn ist daraus nicht ableitbar.

Alle neun Durchläufe behielten die beiden eingegebenen Texte in Write und Code, die Tab-IDs und ihre Reihenfolge nach Neuladen und erneutem Browserstart bei. Keine unbehandelten JavaScript-Fehler oder defekten sichtbaren Bilder aufgezeichnet. Die Ziele von 100 ms und 100-facher Beschleunigung bleiben offen. Windows-Kaltstart nach dem Herunterfahren und mehrere native Fenster wurden hier nicht gemessen.

## Methode und Basis für 0.75

Die Zeit ab Navigation endet nach dem Ausblenden der Startansicht, Aufbau der Seitenleiste, Laden der Schriften, Dekodieren der sichtbaren Bilder und zwei weiteren Animationsframes. Die Prozesszeit schließt die Browsersteuerung ein. Das Skript misst nach der Speicherbereinigung den belegten JavaScript-Heap. Browserprozess, Bildspeicher und Betriebssystem benötigen zusätzlichen Speicher.

Jede Messung verwendet ein neues Profil und einen lokalen HTTP-Server ohne Browsercache. Das Skript fügt je einen Text in Write und Code ein, lädt die Seite neu und wechselt vor dem Beenden auf eine leere Seite, damit Chromium keinen zweiten Toolkit-Tab öffnet. Danach startet es Chromium mit demselben Profil erneut. Unbearbeitete Beispielansichten zählen seit 0.65 nicht mehr zur Wiederherstellung.

Für die Vergleichsmessung in 0.75 den aktuellen HTML-Build aus dem Ordner `toolkit` übergeben. Die archivierten Referenzdateien lädt das Skript vor der Messung und prüft ihre SHA-256-Werte. Offline liest es mit `--references ORDNER` die Dateien `0.63.0.html` und `0.65.0.html`.

```sh
python benchmark-versions.py kulinna-toolkit.html --rounds 3 > vergleich.jsonl
```

[Einzelmessungen](benchmark-066.jsonl) · SHA-256 der HTML-Dateien

- 0.63.0 `40f0817f2eaffdf90787b167bb2fada54d9cf0f6ed9cf6385efc84bff8736dff`
- 0.65.0 `e023f8a111c0844cbdde7bbe495a4ab1c24e713b47771c0f3dd915bcb2c9a65c`
- 0.66.0 `5101e914ef87fa195ca4475c26474aafe8c6de45db0914fdc660bb1d9b601a96`
