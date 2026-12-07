# Toolkit Offline-Wörterbücher

Diese unmodifizierten Hunspell-Daten werden separat vom Rechtschreibcode gepflegt. Der Toolkit-Build bettet die Dateien verlustfrei gzip-komprimiert ein und lädt zur Laufzeit jeweils ein Wörterbuch in einen lokalen Worker.

| Datei | Version und Ursprung | Lizenz |
| --- | --- | --- |
| `de-DE/hunspell.{aff,dic}` | [dictionary-de 3.0.0](https://registry.npmjs.org/dictionary-de/-/dictionary-de-3.0.0.tgz), [igerman98](https://www.j3e.de/ispell/igerman98/) | GPL 2 oder 3 |
| `en-US/hunspell.{aff,dic}` | [dictionary-en 4.0.0](https://registry.npmjs.org/dictionary-en/-/dictionary-en-4.0.0.tgz), SCOWL 2020.12.07 | MIT und BSD |
| `worker.min.js` | `toolkit-spell-worker.js`, [nspell 2.1.5](https://registry.npmjs.org/nspell/-/nspell-2.1.5.tgz), [is-buffer 2.0.5](https://registry.npmjs.org/is-buffer/-/is-buffer-2.0.5.tgz) | MIT für die Drittanbieter-Pakete |

Die Lizenztexte liegen neben den jeweiligen Dateien. Der Worker lässt sich mit `esbuild toolkit/toolkit-spell-worker.js --bundle --minify --outfile=toolkit/spelling/worker.min.js` erzeugen, wenn die genannten Pakete lokal installiert sind.
