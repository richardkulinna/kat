# Kulinna Toolkit 0.75.0 · Gesamtprüfung und lokaler Speichercheck

**Auftrag** Alltagssituationen in Schule, Studium und Verwaltung bis zum gespeicherten Ergebnis durchspielen. Danach die fertige Version gegen 0.63 und 0.74 messen.

## Änderungen und Ergebnisse

Neu unter Einstellungen → Dokumente ist der Speichercheck. Auf Klick prüft er mit Testdaten den lokalen Speicher, schreibt und löscht einen Datenbankeintrag, stellt einen Testtext wieder her und prüft bei vorhandenen Versionen die Schlüssel. Der herunterladbare Bericht enthält nur Statuswerte. Der Test sagt nichts über externe Sicherungen oder die Vollständigkeit einzelner Dokumente aus.

- Schule · Aus einer Notiz Aufgaben übernehmen, Eingabe rückgängig machen, wiederholen, speichern und nach dem Neuladen finden. Die Arbeitsbereiche lassen sich mit Pfeiltasten erreichen. Strg+F sucht in Notes, Strg+S trennt Eingabeschritte und Strg+Y wiederholt in Boards. Fokus und reduzierte Bewegung wurden angepasst.
- Studium · Dateien in ein Seminarprojekt ziehen, Vorschau, Mehrfachauswahl mit Strg+A, gemeinsam verschieben, Papierkorb und Wiederherstellung. Dateigrößen stehen unter dem Status. Die Summe folgt der Auswahl. Schnell aufeinanderfolgende Rückgängig- und Wiederholen-Befehle warten auf die laufende Änderung. Ein externer Dateien-Drop wurde mit File und DataTransfer simuliert.
- Verwaltung · Auf der Website mit der Tastatur nach „Aktenvermerk schreiben“ suchen, Write öffnen, zwei Absätze verfassen und als Word-Datei herunterladen. Beide Absätze wurden in der DOCX geprüft. Die Website hat eine Starthilfe, verbesserte Tastaturführung und besser lesbare Bedienelemente auf kleinen Bildschirmen.
- Write · Die Startleiste lässt sich auf schmalen Bildschirmen horizontal bis „Suchen“ bewegen. Der erste neue Text heißt „Unbenannt“. Die Einführung wird aus der aktuellen Oberfläche erzeugt. Eine veraltete Übungsansicht konnte neue Bedienelemente in Data nicht finden.
- Start · Das erste Vorschaubild verwendet dieselbe Vektorgrafik in einem Bild. Auf seiner Karte sank die Anzahl der untergeordneten Elemente im Vergleich mit 0.74 von 1.263 auf fünf. Breite und Höhe blieben gleich. Die Kantenglättung unterscheidet sich leicht. Write baut den leeren Editor erst beim Betreten auf. Auswahlprüfung und Navigation vermeiden unnötige Arbeit.

## Stabilität

Zwei Browserfenster konnten die zuletzt gesicherten Texte des jeweils anderen überschreiben. Die Web-App reserviert jetzt vor dem Laden einen eigenen Speicherplatz und trennt die älteren Speicherpfade der einzelnen Editoren. Die Garantie setzt Web Locks voraus. Zwei direkt geöffnete Write-Fenster behielten ihre eigenen Texte beim Neuladen. Im Test mit Chromium wurden beide Code-Fassungen nach einem absichtlich ausgelösten Absturz beider Renderer wiedergefunden. Der Test wartet vor dem Absturz auf bestätigte Datenbankschreibvorgänge. Für noch nicht geschriebene Eingaben oder Stromausfälle ist das kein Nachweis.

42 Vorlagen aus neun Bereichen wurden per Schnellstart geöffnet. Das prüft die Öffnung, keine fachliche Abnahme jedes Inhalts. Eine UTF-8-Datei mit 5.200.011 Byte wurde an Anfang und Ende bearbeitet und nach drei Wechseln zwischen Write und Code und nach einem Renderer-Absturz per SHA-256 verglichen. Die zusätzlich bearbeitete Write-Datei wurde ebenfalls wiederhergestellt.

## Messung in Chromium unter Linux

Median in Millisekunden. Drei Durchläufe je Version. Frisches Profil mit übersprungener Tour, beim Neuladen und Neustart zwei bearbeitete Dokumente. Die Messung „mit Browser“ enthält den Chromium-Prozessstart. Einzelmessungen schwanken mit der Systemlast.

| Version | Erstaufruf | Neuladen | Neustart | Erstaufruf mit Browser | Neustart mit Browser |
|---|---:|---:|---:|---:|---:|
| 0.63.0 | 1649 | 1883 | 1804 | 2062 | 2246 |
| 0.74.0 | 1700 | 1918 | 2120 | 2216 | 2585 |
| 0.75.0 | 1560 | 1889 | 2983 | 2030 | 3412 |
| Änderung (ms) | -89 | +6 | +1179 | -32 | +1166 |
| Änderung (%) | -5.4 | +0.3 | +65.4 | -1.6 | +51.9 |

## Veröffentlichung

Vor dem Windows-Build prüften zwei Agenten die Browser-App unabhängig voneinander. Der zweite übernahm die Gemini-Prüfung wegen des fehlenden Anschlusses. Die Nutzerperspektiven sind simuliert. Das unsignierte Windows-x64-Setup wurde unter Linux gebaut. Die Prüfung umfasst eingebettetes Archiv, Programmformat, Oberfläche und die Rekonstruktion aus dem Update von 0.74.0. Installation, Fensterverhalten und Kaltstart auf Windows sind offen.

- HTML SHA-256 `eeff5224dda8577901540b867671663ce7905a55db488d34e70c5e481b16e668`
- Setup SHA-256 `24dc229135b2e471b43032d405d77df5b3a361bea32a8127173f6a9be5baa917`
