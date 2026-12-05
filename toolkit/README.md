# Kulinna Toolkit 0.30.0

Das Toolkit gibt es als eigenständige HTML-Datei und als Windows-x64-Setup. [Im Browser öffnen](https://tools.kulinna.art/toolkit/studio/) · [Downloads](https://tools.kulinna.art/toolkit/updates/)

- Documents zeigt die Arbeitsfläche und App-Vorstellung gemeinsam im Fenster. Die Dokumente und Arbeitsbereiche haben eigene Scrollbereiche. Datenschutz, Credits und die verlinkte Wortmarke sitzen auf Höhe der randlosen Unterkante.
- Der Tiefen-Shader der App-Übersichten beschleunigt dezente Partikel zur abgedunkelten Mitte. Vor der Textfläche blenden die Partikel aus. Bei reduzierter Bewegung und ohne WebGL erscheint ein statischer Verlauf.
- `Strg+T` öffnet die Befehlssuche, `Strg+,` die Einstellungen. `Strg+D` und `Strg+J` duplizieren markierten Text oder ausgewählte Objekte. Bei wiederholtem Objektduplizieren übernimmt die nächste Kopie die Verschiebung, Skalierung und Drehung der vorigen Kopie.
- Die Werkzeugleiste eines Editors hält beim Tabwechsel ihre Höhe.
- „Ansicht“ bündelt Zoom und Reset. Rechnungen verwendet Gelb als Akzent.
- `Strg+F` öffnet die Dateinamensuche auf Übersichtsseiten. In Code markiert die Auswahl auch einzelne Zeilen deutlich.
- Beim schnellen Schließen bleiben verworfene Änderungen im Papierkorb wiederherstellbar. `Strg+W` gefolgt von `Strg+S` speichert und schließt.
- Vorlagen zeigen beim Überfahren oder Tastaturfokus eine Vorschau. References öffnet direkt die Quellenverwaltung. Rechnungen zeigen kopierbare Firmendaten und tragen beim PDF-Export das Rechnungslogo und kulinna.art.
- Windows startet das Toolkit zuerst mit einem eigenen Documents-Fenster. Die geöffneten und wiederhergestellten Dokumente erscheinen danach in eigenen Editorfenstern. Windows gruppiert Fenster nach Editor. Ein Dokument kann in ein zweites Fenster derselben App verschoben werden. Ein Rechtsklick startet eine App auch eigenständig mit eigener Fenstergruppe. Eigenständige Apps teilen sich mit dem Toolkit die gespeicherten Dateien, während offene Dokumente und Sitzungen separat bleiben.
- Die Dokumentleiste zeigt die App-Logos. Kompakte Tabs zeigen ihren Namen und das Schließen-Symbol mit einer kurzen Animation und bleiben nach dem Überfahren eine Sekunde offen. „Offene Docs“ hält die gewählte Reihenfolge. Eine App-Schaltfläche öffnet per Doppelklick ihre Übersicht.
- Documents und die App-Übersichten zeigen App-Icon, Dateinamen und Endung getrennt. Lesbare Inhalte lassen sich per Hover oder Tastaturfokus ansehen. Windows verwendet im Explorer je Dateityp das eigene Dateisymbol. Der Toolkit-Thumbnailhandler im Explorer ergänzt Inhaltsvorschauen unten rechts um das passende Dateisymbol.
- Die Vorlesefunktion spricht lesbaren Dokumentinhalt auf Deutsch oder Englisch und exportiert MP3-Dateien vollständig lokal. PDFs brauchen eine Textebene. [Audio-Komponenten](speech/README.md)
- Write synchronisiert die Minimal- und Extended-Ansichten von LaTeX. Befehle wie `/section` übernehmen den aktiven Standard. Extended zeigt die Präambel und behält manuelle Anpassungen bei Standardwechseln bei. Die Write-Ansicht lässt sich als gestaltetes PDF exportieren. Minimal-PDF verwendet neutrale Vorgaben. Komplexe TeX-Befehle benötigen die lokale TeX-Engine.
- Für bereits dem Toolkit zugeordnete Importformate kann Setup ein Symbol direkt für die Dateiendung hinterlegen. Bei einem späteren Wechsel der Standard-App prüft ein erneutes Setup diese Symbolzuordnung und räumt alte Toolkit-Einträge auf. Die gewählte Standard-App bleibt Sache von Windows.
- Neue Dateien verwenden `.kcode`, `.kpdf`, `.kstd`, `.kpresent` und `.krech-archive`. Die bisherigen Endungen bleiben für das Öffnen vorhandener Projekte gültig. Normale PDF-Dateien behalten `.pdf`.
- Die Windows-Version prüft die öffentlich angebotene Setup-Version über `/toolkit/updates/windows.json` und zeigt den manuellen Download mit kontrastreichem Banner an.

## Rechnungen in Deutschland

Stand 5. Dezember 2026. Das Modul stellt gewöhnliche PDFs für inländische Standardfälle aus und prüft vor der Ausstellung Empfänger, Versandweg und die anwendbare B2B-Übergangsregel. Für den elektronischen Versand einer gewöhnlichen PDF-Rechnung ist die Zustimmung des Empfängers erforderlich. Für Leistungen vor 2027 gilt die Vereinfachung des BMF bis 30. Juni 2027, wenn die Rechnung fristgerecht ausgestellt und übermittelt wird. Bei höchstens 800.000 Euro Vorjahresumsatz läuft die Übergangsfrist bis Ende 2027. Ausnahmen für Kleinbetragsrechnungen bis 250 Euro und Rechnungen von Kleinunternehmern sind berücksichtigt. XRechnung, ZUGFeRD, den Empfang strukturierter E-Rechnungen sowie grenzüberschreitende und weitere steuerliche Sonderfälle unterstützt das Modul derzeit nicht. [§ 14 UStG](https://www.gesetze-im-internet.de/ustg_1980/__14.html) · [§ 27 Abs. 38 UStG](https://www.gesetze-im-internet.de/ustg_1980/__27.html) · [§§ 33 und 34a UStDV](https://www.gesetze-im-internet.de/ustdv_1980/) · [BMF zur E-Rechnung](https://www.bundesfinanzministerium.de/Content/DE/FAQ/e-rechnung.html)

Das Toolkit speichert das Original-PDF mit einer Prüfsumme. Berichtigungen behalten einen eindeutigen Bezug zur ursprünglichen Rechnung. Die lokale Prüfsumme hilft, beschädigte Dateien zu erkennen. Für eine nachvollziehbare Aufbewahrung gehören die Originale, Berichtigungen und Zahlungsbelege in den betrieblichen Prüfpfad. Unternehmer bewahren Rechnungen im Regelfall acht Jahre ab Jahresende auf. Das lokale Toolkit-Archiv und sein Export helfen bei der Sicherung. Ein revisionssicheres Archiv und eine unabhängige Bestätigung des Bankeingangs erfordern zusätzliche Maßnahmen. [§ 14 Abs. 3 UStG](https://www.gesetze-im-internet.de/ustg_1980/__14.html) · [§ 14b UStG](https://www.gesetze-im-internet.de/ustg_1980/__14b.html) · [§ 31 UStDV](https://www.gesetze-im-internet.de/ustdv_1980/__31.html) · [§ 146 Abs. 4 AO](https://www.gesetze-im-internet.de/ao_1977/__146.html) · [GoBD](https://ao.bundesfinanzministerium.de/ao/2026/Anhaenge/BMF-Schreiben-und-gleichlautende-Laendererlasse/Anhang-33/inhalt.html)

Rechnungsbeträge werden auf ganze Cent gerechnet. Die Zahlungshistorie prüft Korrekturen und Belegzuordnungen. Der exportierbare Zahlungsstatus weist den offenen und gezahlten Betrag mit Stichtag aus.

## Build

```sh
python3 toolkit/build-toolkit.py
```

Das Skript baut `toolkit/kulinna-toolkit.html` aus dem veröffentlichten Stand 0.21.1 und den Toolkit-Erweiterungen. Es prüft die SHA-256-Prüfsumme der Basis. Eine bereits heruntergeladene Basisdatei kann als `toolkit/published.html` bereitliegen.

`toolkit/cloudflare-browser-release.mjs` enthält das Routing für Browser, Windows-Downloads und die öffentliche Setup-Versionsabfrage. Das Toolkit nutzt dieselben persistenten Profile in Browser und Desktop wie in früheren Versionen.

Der native Windows-Build in `toolkit/windows/build-native.py` verwendet .NET SDK 8.0.419 und Zig 0.15.2. Zig kann mit `python -m pip install ziglang==0.15.2` installiert oder mit `--zig` angegeben werden.
