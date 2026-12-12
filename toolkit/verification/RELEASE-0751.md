# 0.75.1 · Reparatur für den Windows-Start

**Auftrag** Den reproduzierten Absturz beim Zugriff auf den Autosave-Ordner beheben und die Dateiverarbeitung über den ersten Fenstertitel hinaus prüfen.

In zwei Teilen der Klasse DocumentFiles wurden statische Felder in einer ungesicherten Reihenfolge initialisiert. Der Windows-Host bestimmt den Pfad zur Ordnerauswahl jetzt erst beim Zugriff. Es werden keine Dokumente verschoben und keine Einstellungen zurückgesetzt. Der Installationstest ruft zusätzlich den Klasseninitialisierer auf. Die ursprünglichen Installationsdateien bleiben unverändert. Für betroffene Hosts 0.68.0 bis 0.75.0 ist ein [neues Setup für x64](https://tools.kulinna.art/toolkit/updates/v0.75.1/Kulinna-Toolkit-0.75.1-Setup-win-x64.exe) nötig. Das Setup ist unsigniert. Bridge 4 bleibt für funktionierende Clients und kompatible Oberflächenupdates erhalten.

Die beiden unabhängigen Nachprüfungen bestätigten vor dem Build die Übereinstimmung der Browser-App mit 0.75.0 bis auf die Versionsnummer, die Wiederherstellung eines Write-Texts, den Speicherbericht und die Autosave-Leiste bei 390 und 1.280 Pixeln. Nach der Nutzerprüfung steht der Hinweis zur Reparatur am Download und auf der Startseite. Alle 159 automatisierten Tests bestanden. Zehn Portalbilder wurden neu aufgenommen. Der Vergleich über neun Durchgänge in [0.75.0](RELEASE-075.md) gilt für denselben Web-Code. Ein zusätzlicher einzelner Probelauf in Chromium mit der Versionskennung 0.75.1 steht in [benchmark-0751.jsonl](benchmark-0751.jsonl).

- HTML SHA-256 `9d7b6ce9fa344dc79e3a09948cb7515f4f9c40ecf3fd52357b8853fca39f7fc2`
- Setup SHA-256 `b4c63fdacff2b58a5d9d6d99e8d8f74a5b7f001a3cf854f02de90428a03ab13e`

## Messungen auf Windows Server 2025

Der [erneute Vergleich](https://github.com/richardkulinna/kat/actions/runs/49023287496/job/150789774652) verwendet das reparierte Setup und den zusätzlichen Test der Dateiverarbeitung. Der gemessene Endpunkt ist der Titel des WebView2-Hauptfensters. 0.63 lief zuerst, 0.75.1 danach. WebView2-Profile waren neu, System- und Dateicaches konnten späteren Aufrufen zugutekommen. Ein Windows-Kaltstart direkt nach dem Herunterfahren bleibt offen.

| Version | Einzelwerte in ms | Median in ms |
|---|---|---:|
| 0.63.0 | 6.454, 2.846, 2.938 | 2.938 |
| 0.75.1 | 2.679, 2.646, 2.485 | 2.646 |

Die Differenz beträgt −292 ms bzw. −9,9 %. Der erste Start von 0.75.1 auf einem separaten, frischen Windows-System dauerte 7.442 ms. Die Streuung ist erheblich. Die früheren Messungen für 0.75.0 endeten bereits vor dem Absturz und dienen nur der Dokumentation.

Die [Installations- und Updateprüfung](https://github.com/richardkulinna/kat/actions/runs/49023287496/job/150789774975) bestätigte den Start aus dem temporären Installationsverzeichnis, die Zuordnung von Dateitypen und das Update der Oberfläche aus 0.75.0 mit Testantworten. Dabei wurden defekte Downloads abgewiesen und ein beschädigtes Teilupdate durch das vollständige Paket ersetzt. Ein manuell ausgeführtes Setup auf einem bestehenden Nutzer-PC und ein Update mit echten Arbeitsdateien wurden nicht geprüft.

## Windows-Fenster und Sitzungen

Alle fünf [Windows-Szenarien](https://github.com/richardkulinna/kat/actions/runs/49024039051) bestanden mit dem öffentlichen Setup und einem Testskript in einer temporären Kopie der Oberfläche. Die Tests simulierten eine bereits abgeschlossene Einführung und benutzten die regulären Speichern-Schaltflächen für die Testdateien. Das ist keine Prüfung eines vollständigen ersten Durchlaufs der Einführung.

- Present öffnete über die Startargumente der Verknüpfung ein eigenes Fenster. Der zweite Aufruf verwendete es wieder.
- Der Start über einen zweiten NTFS-Hardlink zur selben Markdown-Datei aktivierte das schon vorhandene Code-Fenster.
- Code blieb neben Write geöffnet. Strg+Umschalt+Q beendete den Verbund. Das eigenständige Code-Fenster blieb erhalten.
- Ein eigenständiges Code-Fenster stellte seine eigene Sitzung wieder her. Nach explizitem Schließen blieb es beim nächsten Start geschlossen.
- Nach dem Speichern der Testdateien, Abbruch des ersten Schließversuchs und Bestätigung des zweiten öffneten sich Write und Code beim nächsten Start in eigenen Fenstern. Fensterrahmen und Maximierung stimmten. Nach gezieltem Schließen blieb das Write-Fenster beim folgenden Neustart geschlossen.

Frühere Testläufe erwarteten, dass unverändert angesehene Dateien nach dem Schließen wieder erscheinen. Das widerspricht der seit 0.65 gewählten Speicherlogik. Eine frühe Testfassung speicherte auch beim Wiederöffnen erneut. Dabei scheiterten die Prüfung desselben Dateipfads über einen Hardlink und die gemeinsame Wiederherstellung einmal. Der abschließende Test wartet auf das passende Dokument und löst den Speichervorgang nur beim ersten Öffnen aus. Ein möglicher Konflikt bei gleichzeitigem Speichern und Wiederöffnen ist damit nicht ausgeschlossen. Die Prüfungen fanden auf dem virtuellen Bildschirm des Windows-Runners statt.

Ein zusätzlicher [Zeitversuch](https://github.com/richardkulinna/kat/actions/runs/49024242623/job/150792879282) auf einem frischen Windows-Runner benötigte ab Prozessstart 11.366 ms bis zum Erscheinen der drei erwarteten Fenstertitel mit zwei Dateien als Startargumenten. Die Wiederherstellung der gespeicherten Sitzung nach dem Beenden dauerte 4.949 ms. Beide Werte sind Einzelmessungen mit dem Testskript. Sie schließen das Warten auf die richtige Fensterzuordnung ein, jedoch keine pixelgenaue Prüfung des letzten dargestellten Zeichens. Ein identischer Vergleichswert für 0.63 mit drei Fenstern liegt nicht vor.
