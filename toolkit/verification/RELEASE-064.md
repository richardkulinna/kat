# Kulinna Toolkit 0.64.0 · 12. Dezember 2026

Richard Kulinna hat die direkte Veröffentlichung der überarbeiteten Version nach dem Prüfbericht ausdrücklich verlangt. Der Auftrag umfasst die Web-App, Windows und die Updater. Für den Toolkit-Releaseprozess gilt die Vorgabe zur direkten Auslieferung auch künftig. Die Ausnahmeentscheidung zu den hier genannten offenen Befunden wird für 0.64.0 dokumentiert. Sie ändert keine Kontoeinstellungen, keine Schutzmechanismen und keine Zuständigkeiten.

Ausgangsversion 0.63.0. Bei der Browserprüfung waren Start und Sitzungswiederherstellung im Median 3,4 % und 16,2 % langsamer. Das 100-ms-Ziel bleibt offen. Details stehen in REPORT.md. 143 automatisierte Tests für den versionierten Build bestanden. SHA-256 der HTML-Datei 486cc7f9c9886399a3f84b8ba36daf88427b4eeeb5ac49043b4d4db33c0cd456.

P1 AC-01 und REVIEW-01 aus 0.63.0 bleiben offen. Nachweise für MFA und Wiederherstellung privilegierter Konten sowie eine unabhängige Sicherheitsprüfung fehlen. Unberechtigter Zugriff und unentdeckte Fehler bleiben möglich. Der Windows-Kaltstart ist ungeprüft. Ein unsigniertes Setup kann von Windows blockiert werden. Zuständig für die Freigabe ist Richard Kulinna. Offene Risiken täglich neu prüfen. Rückfallversion ist 0.63.0. Die produktiven Zeiger werden je Kanal erst nach Abgleich der Artefakte umgestellt.
