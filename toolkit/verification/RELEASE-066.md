# Kulinna Toolkit 0.66.0 · 12. Dezember 2026

Richards Auftrag zur direkten Veröffentlichung gilt für beide Update-Kanäle, Windows, Website und Browser-App. Keine separate Sicherheitsfreigabe. AC-01 und REVIEW-01 bleiben offen. Nachweise für MFA und Kontowiederherstellung privilegierter Konten sowie eine unabhängige Sicherheitsprüfung fehlen. Risiken für unberechtigte Zugriffe und unentdeckte Fehler täglich neu prüfen. Keine Kontoeinstellungen geändert.

145 automatisierte Tests bestanden. Unter Chromium wurden unter anderem Code-Abstände, Navigation, Konvertierungen und die App-Menüs geprüft. Die Prüfung zur Anzahl sichtbarer Apps erwartete noch zehn statt sieben. Sie wurde auf die sieben konkreten Standard-Apps umgestellt und erfolgreich wiederholt. Im Wiederherstellungstest mit zwei bearbeiteten Dokumenten blieben in neun Läufen Texte und Reihenfolge erhalten. Details und Einschränkungen stehen in BENCHMARK-066.md.

Windows benötigt für die native Bewegung einmal das Setup mit Bridge 5. Portable ZIP, Setup und Oberflächenpakete statisch und durch Rekonstruktion geprüft. Installation, Live-Bewegung und Kaltstart auf Windows sind ungeprüft. Windows kann das unsignierte Setup blockieren. Die frühere 0.65 benötigt für den Rückwechsel ein Setup.

- HTML SHA-256 5101e914ef87fa195ca4475c26474aafe8c6de45db0914fdc660bb1d9b601a96
- Windows x64 SHA-256 a956932996fee1a1c595c82f9b24b8306a27db0805bd1d0f5b03ac15056f8a69
- Portal bece2524-532e-4dbf-8b0e-7c7eb80b7ab1
- Rückfallversion 0.65.0 und Portal f9adfcbe-c95f-4917-a01c-9a272834e0eb
