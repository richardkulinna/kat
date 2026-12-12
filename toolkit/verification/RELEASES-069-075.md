# Freigaben 0.69 bis 0.75

Am 12. Dezember 2026 wurden sieben Fassungen nacheinander freigegeben. Die Protokolle enthalten pro Fassung den Arbeitsauftrag, die Änderungen für App und Portal, die Messungen und die verbleibenden Einschränkungen. Beide Updatekanäle wurden nach jeder Veröffentlichung über die öffentliche Adresse gelesen. Die Testversion 0.65 hat mit simulierter Bridge 4 und dem jeweiligen öffentlichen Manifest den Auftrag zum Speichern und Aktualisieren ausgelöst.

| Prüfung und Änderungen | Windows x64 | Website-Bilder | Browser und Windows nach der Freigabe |
|---|---|---:|---|
| [0.69 · Verknüpfungen und Daten](RELEASE-069.md) | [Setup](https://tools.kulinna.art/toolkit/updates/v0.69.0/Kulinna-Toolkit-0.69.0-Setup-win-x64.exe) | 10/10 | 0.69.0 |
| [0.70 · Boards und Notes](RELEASE-070.md) | [Setup](https://tools.kulinna.art/toolkit/updates/v0.70.0/Kulinna-Toolkit-0.70.0-Setup-win-x64.exe) | 10/10 | 0.70.0 |
| [0.71 · Recherche und Dokumente](RELEASE-071.md) | [Setup](https://tools.kulinna.art/toolkit/updates/v0.71.0/Kulinna-Toolkit-0.71.0-Setup-win-x64.exe) | 10/10 | 0.71.0 |
| [0.72 · Präsentation und Motion](RELEASE-072.md) | [Setup](https://tools.kulinna.art/toolkit/updates/v0.72.0/Kulinna-Toolkit-0.72.0-Setup-win-x64.exe) | 10/10 | 0.72.0 |
| [0.73 · Flow und Automatisierung](RELEASE-073.md) | [Setup](https://tools.kulinna.art/toolkit/updates/v0.73.0/Kulinna-Toolkit-0.73.0-Setup-win-x64.exe) | 10/10 | 0.73.0 |
| [0.74 · Zusammenarbeit mit Team](RELEASE-074.md) | [Setup](https://tools.kulinna.art/toolkit/updates/v0.74.0/Kulinna-Toolkit-0.74.0-Setup-win-x64.exe) | 10/10 | 0.74.0 |
| [0.75 · Gesamtprüfung und lokaler Speichercheck](RELEASE-075.md) | [Setup](https://tools.kulinna.art/toolkit/updates/v0.75.0/Kulinna-Toolkit-0.75.0-Setup-win-x64.exe) | 10/10 | 0.75.0 |

## Prüfverfahren

Gemini über AGI MCP war nicht verbunden. Je Version prüften zwei unabhängige Agenten die integrierte Browser-App vor dem Windows-Build. Zusätzlich gaben separate Rollen Rückmeldung aus Nutzersicht. Die Modellmeldungen der Agenten nennen GPT-6 und vereinzelt GPT-6.3 Astra mit mittlerer Prüftiefe. Eine einheitliche Stufe für alle Rollen lässt sich nicht belegen. Die Aufgaben, beobachteten Fehler und Nachprüfungen stehen in den Versionsberichten. Das sind simulierte Aufgaben und keine Studie mit echten Nutzern.

Die 0.75 bestand 158 automatisierte Tests sowie die separaten Chromium-Abläufe. Die Live-Nachprüfung bestätigte 14 Direktlinks aus dem Werkzeugfinder, den Team-Einstieg, die Portalvorschau, die Quellenbibliothek, sechs Galeriedateien und die Versionsanzeige. Die Portal-Hauptseite erreichte DOMContentLoaded in einer einzelnen Cloud-Messung nach 217 ms. Das ist keine Messung der Ladezeit der App oder der vollständigen Darstellung. Der Prüfer für die Vorschaubilder wartet auf das tatsächlich ausgewählte Bild, weil die Website bei schneller Mausbewegung nicht mehr alle gekreuzten Einträge lädt.

## Offene Prüfungen

Der Abgleich in Team ist auf einzelne Projekte und die manuelle Weitergabe ausgerichtet. Geräteweite automatische Synchronisierung bleibt offen. Verknüpfungen, Medienexporte, PDF-Bearbeitung, Plugins und native Prüfungen haben die in den Einzelberichten genannten Grenzen. Insbesondere fehlen die Messung direkt nach dem Herunterfahren eines Windows-Rechners, die vollständige Prüfung aller Vorlageninhalte und die Abnahme der offenen Design-Funktionen. Die [Aufgabenliste](../ROADMAP.md) bleibt bestehen.
