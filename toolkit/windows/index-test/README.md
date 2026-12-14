# Dokumentindex ab 0.85

Die Dokumentliste liest Originale, Dateiverknüpfungen und Blobs weiterhin aus IndexedDB. Bei der ersten vollständigen Lektüre legt der .NET-10-Host unter `%LOCALAPPDATA%\Kulinna Toolkit\Indexes` pro Bereich einen SQLite-Index an. Er enthält nur IDs, Änderungszeiten und Positionen der Einträge. Die Tabelle `migration_backup` sichert den ersten erfolgreichen, nicht leeren Indexstand. Die ursprüngliche IndexedDB bleibt vollständig erhalten und enthält auch spätere Änderungen.

Identische Einträge verwenden den vorhandenen Index für die Reihenfolge. Ändert sich der SHA-256-Prüfwert der Liste, ersetzt eine Transaktion den Index. Bei Abbruch bleibt die letzte abgeschlossene Transaktion erhalten. Browser, ältere Hosts und die Publikumsansicht benötigen keine Bibliothek. Bei fehlender Windows-Bibliothek, Schreibfehlern, unpassender Antwort oder mehr als 120 ms Wartezeit sortiert die App die unveränderten Datensätze lokal. Die Grenze der Bridge liegt bei 20.000 Einträgen und etwa 1 MB pro Anfrage.

Für einen Rückwechsel in der Toolkit-WebView `localStorage.setItem("toolkit.index85.disabled","1")` setzen und alle Toolkit-Fenster schließen. Die nächste Sitzung liest wieder ausschließlich aus IndexedDB. Bei einer defekten Indexdatei den Indexordner bei geschlossener App zur Seite verschieben. Mit `localStorage.removeItem("toolkit.index85.disabled")` den Neuaufbau erlauben. Die ursprüngliche IndexedDB und den WebView-Profilordner beibehalten.

Aus dem Verzeichnis `toolkit` ausführen

- `dotnet run --project windows/index-test/IndexTest.csproj -c Release` prüft Import, Sicherung, Abbruch, Neuöffnung und 5.000 synthetische Dokumente unter Windows mit der Systembibliothek winsqlite3.dll und unter Linux mit libsqlite3.
- `node windows/index-test/bridge.mjs` prüft Rückfall, Weitergabe vollständiger Objekte, Antwortvalidierung und Zeitüberschreitung.
