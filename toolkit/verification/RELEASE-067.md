# Toolkit 0.67.0 · 12. Dezember 2026

Die Website, die Browser-App und das Windows-Setup verwenden dieselbe Oberfläche. Alle zehn Screenshots stammen aus dem ausgelieferten HTML. Die öffentliche Prüfung in Chromium bestätigt Bildprüfsummen, Beispiele für Schule, Studium und Büro, die Suche „writing“ und den Direkteinstieg in Code. 147 Node-Tests und zehn Browser-Prüfungen im Toolkit bestanden.

## Prüfung vor dem Windows-Build

Richard hat als Ersatz für das nicht verfügbare Gemini über AGI MCP einmalig die unabhängige Agentenprüfung der Web-App freigegeben. Der Prüfer hat Documents und neun Editoren in Chromium geöffnet und die Updateauswahl mit simuliertem Feed geprüft. Nach der Kritik wurden die Register vom Autosave-Schalter getrennt, der Ordnerbaum bis 960 px eingeklappt, der Touch-Hinweis und lange Dateinamen angepasst sowie die PDF-Übung mit Unicode repariert. Zeichen außerhalb von WinAnsi erscheinen dort als gerasterte Zeile. Der Bestätigungsdialog hat einen eigenen Innenabstand. Die Ersteinrichtung demonstriert Funktionen im Übungsbereich. Ein bestätigter Entwurf wechselt in den Editor.

Die Rollen für Navigation, Rundgang und Kontrolle meldeten GPT-6.3 Astra mit mittlerer Prüftiefe. Die drei Aufgabenbereiche Schule, Studium und Verwaltung meldeten GPT-6. Die Tests simulierten Bedienwege. Es nahmen keine realen Testpersonen teil.

## Messungen

Drei Durchläufe pro Version in wechselnder Reihenfolge mit lokalem Chromium unter Linux. Median in Millisekunden. Das Skript überspringt die Tour und prüft beim Wiederherstellen den Inhalt der bearbeiteten Dokumente aus Write und Code. Die Spalten messen die Oberfläche ab Navigation. Die Werte inklusive Chromium-Prozessstart stehen als freshFull und restartFull in benchmark-067.jsonl.

| Version | Frisches Profil | Neuladen | Nach Browser-Neustart |
|---|---:|---:|---:|
| 0.63.0 | 1646 | 1867 | 1755 |
| 0.66.1 | 1552 | 1829 | 2115 |
| 0.67.0 | 1935 | 1876 | 1997 |

Gegenüber 0.66.1 dauert der Start 383 ms länger, das Neuladen 47 ms länger und das Wiederherstellen 118 ms weniger. Wegen hoher Streuung und nur drei Läufen lässt sich keine allgemeine Beschleunigung ableiten. Die App lädt weiterhin ein 18,47 MB großes HTML einschließlich der Editoren. Der Anteil einzelner Änderungen an den Zeiten ist nicht isoliert. 100 ms bleiben offen. Der synthetische Test mit 1.000 Zeilen misst das gebündelte Einfügen in Code. Einzelne Tastenanschläge und der native Kaltstart sind damit nicht gemessen.

## Windows und Updates

Setup, 98 Dateien im Portable-Archiv, vollständiges UI-Paket und Rekonstruktion aus 0.66.1 mit 27.148 Byte Patch geprüft. Der 0.65.0-Client sendete mit simuliertem Bridge-4-Host und öffentlichem Manifest den Speicher- und Updatebefehl. Clients mit Bridge 5 aus 0.66.0 und Hosts vor 0.59 brauchen einmalig das Setup. Neue native Funktionen einschließlich Windows-Icons, Zoom, Fensterbewegung und Downgrade-Schutz setzen ebenfalls das neue Setup voraus. Frühere Installer unterstützen die Warnung nicht rückwirkend.

Kein nativer Windows-Test. Taskleisten-Pins, Monitorwechsel, echter Neustart, Downgrade und Verhalten des unsignierten Installers bleiben offen. AC-01 und REVIEW-01 aus 0.66 bleiben offen. Keine Änderung der Kontokonfiguration. Sicherungsversion 0.66.1. Die Projektkarten lassen sich umsortieren. Aufgaben und Quellen verbleiben lokal. Die zweite Code-Ansicht ist schreibgeschützt. Git-Patches werden aus Dateien geöffnet.

- HTML SHA-256 093be9661cc1df64dfa1f131f31b8bdda9402013a4ea7bdb387b9c5608f4d498
- Windows x64 SHA-256 d2572f8b11a528d3d4e3d8d69dd85607be977f8db00580de813f4c5640a96c48
