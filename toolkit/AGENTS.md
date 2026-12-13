# Kulinna Toolkit

Richard hat am 12. Dezember 2026 festgelegt, dass überarbeitete Toolkit-Versionen direkt live gestellt werden sollen. Berücksichtige Browser-App, Windows-Setup und beide Updater. Halte die Versionen nachvollziehbar, prüfe die veröffentlichten Artefakte und melde getrennt, welche Kanäle live sind. Dokumentiere offene Risiken pro Version. Beachte die jeweils geltenden Sicherheitsvorgaben.

Pflege bei jeder Verbesserungsrunde gleichzeitig die Website tools.kulinna.art, die Browser-App und die Windows-App. Kombiniere die Wünsche mit der nächsten offenen Etappe in ROADMAP.md, drei Verbesserungen, einer neuen Funktion und Fehlerprüfung. Prüfe die Ergebnisse und dokumentiere die Auswirkungen je Plattform. Aktualisiere die temporäre Notion-Seite „Kulinna Toolkit · Roadmap bis 0.75“ mit erledigten Punkten und dem nächsten Schritt. Entferne nur diese temporäre Seite und erst nach vollständiger Umsetzung und Prüfung aller Aufgaben. Die Designstandards bleiben bestehen.

Ab 0.66 bei jeder Version die Ladezeit in kleinen Schritten optimieren. Mit benchmark-versions.py und gleicher Arbeitslast die vorherige Version und die archivierte 0.63 vergleichen. In 0.75 Richard die Veränderung gegenüber 0.63 je Messpunkt in Millisekunden und Prozent berichten. Browserstart und Windows-Kaltstart getrennt halten. Für jede Veröffentlichung alle zehn Bilder mit web/capture-toolkit-apps.mjs aus dem finalen HTML neu erzeugen, die Prüfsumme im Bildmanifest prüfen und das Portal inklusive interaktiver Vorschau aktualisieren.

Vor jedem Windows-Build zuerst die fertige Browser-App mit Gemini über AGI MCP prüfen lassen. Die gesamte App darf kritisiert werden. Ausdrückliche Gestaltungsentscheidungen von Richard haben Vorrang. Befunde einordnen, sinnvolle Änderungen umsetzen und testen. Falls der Anschluss fehlt, eine Alternative mit Richard abstimmen. Für 0.67 und 0.68 hat Richard jeweils einmalig die unabhängige Agentenprüfung der Web-App als Ersatz erlaubt. Verwende für kompatible Oberflächenupdates Bridge 4. Prüfe „Alles speichern und aktualisieren“ mit dem bisherigen Client und dem veröffentlichten Manifest.

Für 0.69 bis 0.75 hat Richard die Prüfung durch einen zusätzlichen unabhängigen Agenten bei Ausfall von Gemini ausdrücklich beauftragt. Je Version vor dem Windows-Build beide Prüfungen auswerten, Korrekturen prüfen und zusätzlich Nutzerfeedback einholen. Die nächste Version erst nach Veröffentlichung beginnen.

## Verbindliche Update-Regel

Jede Toolkit-App muss sich aus jeder veröffentlichten Vorversion über den integrierten inkrementellen Updater auf den aktuellen Stand bringen lassen, auch über übersprungene Versionen hinweg. „Alles speichern und aktualisieren“ sichert Sitzung, Dokumente, Autosave und Einstellungen. Keine manuellen Zwischenschritte oder Setup-Downloads. Fehlende oder beschädigte Deltas erfordern einen automatisch geprüften Ersatzweg. Native Änderungen brauchen ebenfalls einen kompatiblen Updateweg. Vor Freigabe alle Ausgangsversionen prüfen und Lücken offen ausweisen. Nur Richard darf diese Regel ausdrücklich ändern.

Prüfe für jede Version die reale Host-Kennung getrennt von der angezeigten Oberflächenversion. Veröffentliche nur kompatible Komponenten. Ein UI-Delta allein ersetzt keine nativen Dateien. Die Abnahme muss einen alten Originalclient, übersprungene Versionen, Wiederanlauf und einen defekten Patch einschließen. Ein Test, der nur den Setup-Verweis bestätigt, gilt nicht als bestandenes Upgrade.

## Messbare Änderungen mit KI-Unterstützung

Beschreibe vor einer Optimierung den reproduzierbaren Nutzerweg und das messbare Problem. Verwende synthetische Dokumente und vergleiche identische Eingaben auf gleicher Hardware. Miss Wartezeit, Verarbeitung und Darstellung getrennt. Prüfe lange Einzelbilder zusätzlich zum Median. Lege für wiederkehrende Fehler einen ausführbaren Regressionstest an. Prüfe Dateiaustausch mit unabhängigen Lesern. Für Layouts zuerst alle benötigten Größen lesen, dann gesammelt schreiben. Verschiebe unabhängige Vorschauarbeit aus der Eingabeverarbeitung. Verifiziere Abbruch, Speicherfehler, Offline-Betrieb und erneutes Öffnen. Keine Nutzerdokumente für Benchmarks an KI-Dienste übertragen.

Dokumente im Papierkorb sind in allen Apps aus „Zuletzt verwendet“ und „Zuletzt öffnen“ ausgeschlossen. Ordne über die tatsächliche Identität zu. Eine eigenständige Kopie bleibt sichtbar. Nur Richard darf diese Regel ausdrücklich ändern.
