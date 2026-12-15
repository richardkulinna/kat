# Toolkit auf tools.kulinna.art veröffentlichen

Der Workflow `.github/workflows/toolkit-publish.yml` läuft bei Push auf zwei feste Branches. Die Reihenfolge schützt vor parallelen Releases. Auf `toolkit/deploy-check` laufen alle Prüfungen ohne Produktionseingriff. Auf `toolkit/publish` folgen nach der Prüfung automatisch Upload, Umschaltung und Live-Kontrolle. Beide Branches müssen den Workflow enthalten. Den Produktionsbranch nur mit geprüften Änderungen fortschreiben. Keine Pull-Request- oder Fork-Ausführung mit Cloudflare-Zugang.

## Einmalige Einrichtung

Für das Konto von kulinna.art einen eigenen Cloudflare-Token mit **Workers Scripts · Edit** und **Workers KV Storage · Edit** erstellen. Nur dieses Konto auswählen. Die bestehende Route, DNS und D1-Daten werden nicht bearbeitet. Den Wert in [GitHub Actions Secrets](https://github.com/richardkulinna/kat/settings/secrets/actions/new) als `CLOUDFLARE_API_TOKEN` setzen. Keine Tokens in Git, Chat oder Logs. Schreibzugriff auf Repository und Release-Branches auf vertrauenswürdige Personen beschränken. Auflösung von Kontonamen oder anderen Ressourcen kann je nach Token weitere Leserechte erfordern. Einen Fehler dazu anhand der Cloudflare-Antwort untersuchen.

## Je Release

1. Die geprüfte Oberfläche und alle 14 Aufnahmen aus demselben Build einchecken. In `toolkit/deploy/release.json` Ziel, Browser-Vorversion und bisherige Windows-Version setzen. `windows: null` hält Windows unverändert.
2. Für Windows zuerst die native Prüfung und die Signatur gemäß Toolkit-README durchführen. Den Setup-Commit in `web/portal-worker.mjs` zuordnen. In `windows` die Felder `commit` (geprüftes release.exe), `sha256`, `verificationRun` (numerische ID der Windows-Prüfung), `signingRun` (numerische ID des Signierworkflows) und `source` (Quell-Commit der Signatur) hinterlegen. Das signierte Artefakt muss das gleiche Setup und die identische HTML-Datei enthalten. Sonderfreigaben für unsignierte Setups sind nicht automatisiert. Bei Hostwechseln erst die Bridge-Kompatibilität erneut prüfen.
3. `git push origin HEAD:refs/heads/toolkit/deploy-check` ausführen. Die Prüfung umfasst Browser, UI-Archive ab 0.81, Rückfallpaket und den Wrangler-Testbuild.
4. Zum Veröffentlichen denselben Commit mit `git push origin HEAD:refs/heads/toolkit/publish` freigeben. Kein Force-Push. Nach Abschluss `node toolkit/deploy/release.mjs check` aus dem Repository-Stamm ausführen, um die Live-Prüfung unabhängig zu wiederholen.

## Fehlerbehandlung

KV-Dateien einer Version sind unveränderlich. Bei abweichenden Bytes eine neue Versionsnummer verwenden. Die Freigabe wartet auf öffentlich lesbare Deltas. Bei einer fehlgeschlagenen Live-Prüfung stellt sie die vorherigen Versionszeiger und die vorherige Worker-Version wieder her, sofern keine fremde Änderung dazwischenliegt. Bei Abbruch des Runners, Netzwerkausfall oder widersprüchlichem Live-Stand ist eine manuelle Prüfung nötig. Vorherigen Worker aus dem Log und Release-Zeiger in KV kontrollieren. Rollback entfernt keine Nutzerdaten und setzt bereits installierte Clients nicht zurück.
