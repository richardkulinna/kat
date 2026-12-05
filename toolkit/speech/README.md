# Lokale Sprachausgabe

Der Worker erstellt die Sprachausgabe und MP3-Dateien vollständig auf dem Gerät. Die Einzel-HTML-Datei enthält die deutschen und englischen Stimmen. Das Toolkit lädt keine Dokumentinhalte oder Audiodaten hoch. Die Content Security Policy gestattet WebAssembly und lokale Audio-Objekt-URLs. PDF-Dateien benötigen für gescannte Seiten eine vorhandene Textebene.

In den Editoren bündelt „Erweitert“ Start, Pause, Stopp und MP3-Export. Über das Kontextmenü liest das Toolkit ab dem Abschnitt der Auswahl weiter. In PDFs ist die sichtbare Textzeile der Startpunkt. Code beginnt am Quelltextblock, Write am Absatz oder an der Tabellenzeile, Data an der Zellebene ab Zeilenbeginn. Folien, Zeichenflächen, Animationen, Rechnungen und Quellen folgen der Reihenfolge verfügbarer Textobjekte oder Eingabefelder. Das Toolkit bereitet jeweils den nächsten Audioabschnitt während der Wiedergabe vor. Der MP3-Export enthält das vollständige Dokument und verarbeitet bis zu 60.000 Zeichen pro Datei.

## Komponenten

- `vendor/svoxpico.js` und `vendor/svoxpico.wasm` stammen unverändert aus `@echogarden/svoxpico-wasm` 0.2.0. [Quellcode](https://github.com/echogarden-project/svoxpico-wasm)
- Die vier Stimmen stammen aus `oldbinfiles` im SVOX-Pico-Quellstand `422a3bb69d5f49f9f791b73d72ea7d8aff78d150`. Die Apache-2.0-Bedingungen und der Urheberhinweis stehen in `vendor/SVOX-NOTICE.txt`. [Stimmen und Quellcode](https://github.com/jpwhiting/svox-pico/tree/422a3bb69d5f49f9f791b73d72ea7d8aff78d150)
- `vendor/lamejs.mjs` ist das unveränderte ES-Modul `dist/lamejs.js` aus `@breezystack/lamejs` 1.2.7. Der Build setzt beide Module in eigene Gültigkeitsbereiche im Worker. Er passt dafür nur deren JavaScript-Exporte an. Die Lizenztexte liegen in `vendor/LGPL-3.0.txt` und `vendor/GPL-3.0.txt`. [Quellcode dieses Builds](https://github.com/shijinyu/lamejs/tree/1fb0ef5fa177413107e2e107d054a9b994e3f79c) · [LAME](https://lame.sourceforge.io/)

Wer eine dieser Komponenten austauscht, kann die zugehörige Datei in `vendor` ersetzen, ihre Prüfsumme in `patch-v030-speech.py` aktualisieren und die Einzel-HTML-Datei neu bauen. Dokumentzugriff, Bedienung und Audiokomponenten bleiben als getrennte Quellen verfügbar.
