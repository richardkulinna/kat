# Kulinna Toolkit 0.22.0 · Browser

Das Toolkit lässt sich direkt im Browser öffnen. Die eigenständige HTML-Datei liegt unter `toolkit/releases/v0.22.0` im Quellarchiv des GitHub-Releases. [Toolkit öffnen](https://tools.kulinna.art/toolkit/studio/) · [GitHub-Release](https://github.com/richardkulinna/kat/releases/tag/toolkit-v0.22.0)

## Änderungen

- Documents enthält alle Arbeitsbereiche und die Einstellungen. Die App-Leiste lässt sich anpassen. Design, Motion und Rechnungen sind zunächst ungepinnt.
- Die Dokumentbibliothek nimmt auch externe Dateien auf. Sie speichert eine lokale Kopie, die sich in Ordnern organisieren und wieder herunterladen lässt. Der Papierkorb bietet Vorschau und Wiederherstellung für 30 Tage. Abgelaufene Einträge werden beim nächsten Öffnen der App entfernt.
- Beim Schließen eines geänderten Dokuments stehen Speichern und Verwerfen zur Wahl. Leere neue Dokumente werden entfernt. Write erzeugt beim Schließen keinen zusätzlichen leeren Tab.
- Rechnungen speichert Entwürfe, die ausgestellte PDF-Fassung und den Zahlungsverlauf lokal. Teilzahlungen können bestätigt werden. Das Archiv lässt sich sichern und in einem Browserprofil wiederherstellen.

Die Browser-Ausgabe erstellt gewöhnliche PDFs. Die lokale Ablage wurde nicht auf GoBD-Konformität geprüft. Der unterstützte Berichtigungsablauf gilt für Rechnungen ohne erfassten Zahlungseingang.

## Build

```sh
python3 toolkit/build-toolkit.py
```

Das Skript baut `toolkit/kulinna-toolkit.html` aus dem veröffentlichten Stand 0.21.1 und den hier enthaltenen Erweiterungen. Es prüft die SHA-256-Prüfsumme der Basis. Eine bereits heruntergeladene Basisdatei kann als `toolkit/published.html` bereitliegen. Die KAT-Builds verwenden weiterhin ihre vorhandenen Einstiegspunkte.

Der Browser-Studio-Pfad auf Cloudflare bevorzugt den neueren Browserstand. `cloudflare-browser-release.mjs` enthält die Änderung am bestehenden Toolkit-Routing. Der separate Windows-Updatekanal wird weiter aus seiner eigenen Versionsdatei bedient.
