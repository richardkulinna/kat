# Toolkit 0.66.1 · Updatefehler · 12. Dezember 2026

Das Setup 0.66.0 hatte Bridge 5 nur wegen der nativen Fensterbewegung verlangt. Der HTML-Client braucht dafür keine neue Schnittstelle. Beim Abruf des Manifests akzeptiert 0.65 nur Bridge 4, sonst sendet Windows „manual-available“. Das Setup 0.66.1 und seine Oberfläche nutzen deshalb wieder Bridge 4. Die Versions- und SHA-Prüfungen bleiben verpflichtend. Bereits installierte EXEs mit Bridge 5 brauchen einmal das Setup 0.66.1. Die Anfragen der alten EXEs haben dieselbe URL und denselben User-Agent. Hosts vor Bridge 4 brauchen weiterhin ein Setup.

Vor dem Wechsel aus einer älteren Version bei offenen Änderungen einmal in allen Fenstern speichern und Dialoge schließen. Der neue Speicherpfad greift erst nach dem Update. Beim expliziten Update sichert 0.66.1 die Dokumente als bearbeitbare Sitzung. Der Zustand des normalen Beendens bleibt davon getrennt. Bei blockierten Tabs oder Schreibfehlern bleibt die App geöffnet. Externe Originale werden nicht überschrieben.

146 Tests erfolgreich. Der Browser-Test für den Updateablauf benutzt jetzt die sichtbare App-Leiste. Vor der Korrektur lief die zweite Aktualisierung nach Freigabe des blockierten Fensters in einen Timeout. Im neuen Build bleiben beide Tabs und der eingegebene Write-Text beim Wechsel erhalten. Windows-Schnittstelle simuliert. ZIP, Setup und Oberflächenpakete statisch und durch Rekonstruktion geprüft. Installation und Neustart unter Windows bleiben ungeprüft. Das unsignierte Setup kann blockiert werden.

Direktveröffentlichung gemäß Dauerauftrag. AC-01 und REVIEW-01 aus 0.66 bleiben offen. Keine Änderung der Konto- oder Sicherheitskonfiguration. Rückfallversion 0.66.0 mit der dokumentierten Einschränkung für Bridge 4.
- HTML SHA-256 851ce88c3e31d03e13a273390eb012b893d83e26a39ef1214997b3a0fafeafae
- Windows x64 SHA-256 42eefca4f4c95604ff8d8865f4c83ccfd8c0d29b98eb693d95617fec140a00f9
