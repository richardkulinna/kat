# Windows-Oberflächenupdates

Das installierte Toolkit 0.50.0 kann seine Browseroberfläche unabhängig vom Windows-Host aktualisieren. Beim regulären stündlichen Check liest es die aktuell angebotene Windows-Version. Ein kompatibles Manifest bietet eine vollständige komprimierte Oberfläche und optional einen Delta-Download pro Basisversion an. Hintergrunddownloads lassen sich in „Konto und Updates“ ausschalten.

Die App prüft die SHA-256-Werte der Ausgangsdatei, des Downloads und der wiederhergestellten HTML-Datei sowie deren Versionsnummer. Ein fehlerhaftes Delta kann durch die vollständige Oberfläche ersetzt werden. Die validierte Datei wird nach dem nächsten Start geladen. Bei beschädigtem Cache startet die gebündelte Oberfläche. Neue Windows-Komponenten und Änderungen der Host-Schnittstelle brauchen weiterhin ein Setup. Portable Installationen und Setups müssen denselben geprüften HTML-Inhalt verwenden, damit die Deltas passen.

## Veröffentlichung

Erzeuge nach der Buildprüfung die Komponenten mit `python3 toolkit/windows/component-package.py kulinna-toolkit.html dist/components --bridge 2 --baseline prior-toolkit.html`. Für mehrere noch unterstützte Basisversionen lässt sich `--baseline` wiederholen. Bridge 2 gilt ab Toolkit 0.51.0. Toolkit 0.50.0 verwendet Bridge 1 und benötigt für das Upgrade auf 0.51.0 das Windows-Setup.

Der Portal-Worker liefert die Dateien unter `/toolkit/components/v<Version>/` aus seinem Binding `KT_COMPONENTS`. Veröffentliche zuerst die Dateien `interface.gz` und `from-<Basisversion>.gz`, dann `manifest.json`. Die KV-Schlüssel lauten `component:v<Version>:<Dateiname>`. Erst nach bestätigten Prüfsummen an den öffentlichen URLs wird die neue Version im Update-Feed angeboten. Ein Release, das einen inkompatiblen Windows-Host braucht, erhält kein Manifest für Bridge 1.

`verify-component-update.ps1` prüft auf Windows den vollständigen Ablauf vom Manifest über den Delta-Download bis zum Neustart. Der Test beschädigt außerdem Delta und Cache, um beide Rückfallwege zu prüfen.
