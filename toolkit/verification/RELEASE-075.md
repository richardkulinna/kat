# Kulinna Toolkit 0.75.0 · Gesamtprüfung und lokaler Speichercheck

**Windows** Verwende [0.75.1](RELEASE-0751.md). Es behebt einen nach dem Erscheinen des Fenstertitels entdeckten Absturz.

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

## Erste Messung in Chromium unter Linux

Median in Millisekunden. Drei Durchläufe je Version. Frisches Profil mit übersprungener Tour, beim Neuladen und Neustart zwei bearbeitete Dokumente. Die Messung „mit Browser“ enthält den Chromium-Prozessstart. Einzelmessungen schwanken mit der Systemlast.

| Version | Erstaufruf | Neuladen | Neustart | Erstaufruf mit Browser | Neustart mit Browser |
|---|---:|---:|---:|---:|---:|
| 0.63.0 | 1649 | 1883 | 1804 | 2062 | 2246 |
| 0.74.0 | 1700 | 1918 | 2120 | 2216 | 2585 |
| 0.75.0 | 1560 | 1889 | 2983 | 2030 | 3412 |
| Änderung (ms) | -89 | +6 | +1179 | -32 | +1166 |
| Änderung (%) | -5.4 | +0.3 | +65.4 | -1.6 | +51.9 |

## Wiederholung und direkter Vergleich mit 0.63

Die Neustartwerte der ersten drei Durchgänge streuten stark. Daher folgten sechs zusätzliche Durchgänge je Version in wechselnder Reihenfolge mit demselben Messprogramm. Die Tabelle verwendet alle neun Messwerte pro Version, ohne Ausreißer auszuschließen. Bei den Beispieldokumenten sind es drei getrennte Durchgänge für Write und Code und 30 einzelne Tabwechsel pro Version. Zeiten in Millisekunden. Negative Werte bedeuten kürzere Wartezeit.

| Messpunkt | 0.63 | 0.75 | Differenz | Prozent |
|---|---:|---:|---:|---:|
| Erstaufruf | 1649 | 1538 | -111 | -6,7 % |
| Neuladen mit Write und Code | 1817 | 2000 | +183 | +10,1 % |
| Wiederherstellung nach Prozessneustart | 1910 | 2105 | +195 | +10,2 % |
| Erstaufruf samt Chromium-Start | 2062 | 2017 | -45 | -2,2 % |
| Wiederherstellung samt Chromium-Start | 2388 | 2553 | +165 | +6,9 % |
| Write-Beispiel öffnen | 124 | 199 | +75 | +60,5 % |
| Code-Beispiel öffnen | 181 | 237 | +56 | +30,9 % |
| Tab wechseln | 76 | 80,5 | +4,5 | +5,9 % |

Die Messung nutzt einen lokalen HTTP-Server, frische Profile und Chromium unter Linux bei 1440 × 940 Pixeln. Sie wartet auf die Navigation, Schriften, sichtbaren Bilder und zwei Frames. Bei der Wiederherstellung müssen die beiden bearbeiteten Dokumente mit den richtigen Inhalten vorhanden sein. Das Beispiel- und Tabverfahren ermittelt die Zeit bis zur Darstellung bei 1366 × 850 Pixeln. Die Daten sind in benchmark-075.jsonl, repeat-075.jsonl und tabs-075.jsonl enthalten.

0.63.0 · Neustart 1690 bis 3970 ms, HTML 20.806.728 Byte, medianer JavaScript-Heap nach Erstaufruf 19.652.072 Byte.

0.75.0 · Neustart 1898 bis 3981 ms, HTML 19.037.525 Byte, medianer JavaScript-Heap nach Erstaufruf 18.435.160 Byte.

Das Ziel von 100 ms beim Kaltstart sowie für das Öffnen aller Fenster wurde verfehlt. Der Median der Tabwechsel lag darunter. Bei 0.75 dauerten einzelne Wechsel bis zu 178 ms. Das eigenständige HTML wurde um 8,5 % kleiner und der JavaScript-Heap beim ersten Aufruf um 6,2 %. Die Profildaten zeigen Aufwand für die Verarbeitung des Dokuments, V8-Kompilierung, Skripte und Layout. Neu aufgebaute Editoren und die Wiederherstellung lokaler Arbeitsstände bleiben relevant. Die Messung belegt keine einzelne Ursache für alle Verzögerungen.

## Freigabe und Windows

Vor dem Windows-Build prüften zwei Agenten die Browser-App unabhängig voneinander. Der zweite übernahm die Gemini-Prüfung wegen des fehlenden Anschlusses. Die Nutzerperspektiven sind simuliert. Das unsignierte Windows-x64-Setup wurde unter Linux gebaut. Die Prüfung umfasst eingebettetes Archiv, Programmformat, Oberfläche und die Rekonstruktion aus dem Update von 0.74.0.

Der Windows-Test mit dem echten 0.74-Host und Testantworten über die Update-Schnittstelle bestätigte die Aktivierung von 0.75 ohne Setup, den Rückfall auf das Vollpaket bei defektem Teilupdate und die Ablehnung falscher Schnittstellenversionen und beschädigter Downloads. Der Test lädt die geprüfte portable Ressource jetzt aus der .NET-Assembly. Ein unmittelbar auf die gesamte EXE angewandter ZIP-Reader hatte die Ressource nicht gefunden. Die separat geprüften öffentlichen Update-Adressen lieferten das erwartete Manifest. Eine vollständige manuelle Aktualisierung mit echten Nutzerdokumenten steht noch aus.

### Start unter Windows Server 2025

Der [Windows-Lauf](https://github.com/richardkulinna/kat/actions/runs/49022198388/job/150786246495) prüfte die öffentlichen Setup- und HTML-Dateien gegen festgelegte SHA-256-Werte. Die Installationsroutine entpackte die Programme in temporäre Verzeichnisse. Pro Start war das WebView2-Profil neu. Die Uhr lief vom Prozessstart bis zum App-Titel im WPF-Hauptfenster. Der Test schließt einen gleichnamigen Systemdialog aus. Er misst weder die vollständige Dokumentdarstellung noch einen Rechnerstart nach dem Herunterfahren.

| Version | Einzelwerte in ms | Median in ms |
|---|---|---:|
| 0.63 | 6.631, 1.791, 1.666 | 1.791 |
| 0.69 | 1.616 | 1.616 |
| 0.70 | 1.887 | 1.887 |
| 0.71 | 1.718 | 1.718 |
| 0.72 | 1.608 | 1.608 |
| 0.73 | 1.604 | 1.604 |
| 0.74 | 1.608 | 1.608 |
| 0.75 | 1.673, 1.585, 1.630 | 1.630 |

Der Median sank um 161 ms bzw. 9,0 %. Wegen des Schutzes vor älteren Versionen lief zuerst 0.63 und zuletzt 0.75. Bereits geladene Systemkomponenten und Dateicaches können spätere Läufe begünstigen. Auf einer anderen frischen Maschine dauerte der erste Start von 0.75 allein 7.818 ms. Der Vergleich lässt keine zuverlässige Aussage über den Kaltstart auf einem privaten PC zu.

[Prüfung des Updates von 0.74](https://github.com/richardkulinna/kat/actions/runs/49022198388/job/150786246603)

**Nachträglicher Befund** Beim längeren Starttest brach die Dateiverarbeitung von 0.75.0 mit einer TypeInitializationException ab. Der Fenstertitel allein belegte keine benutzbare App. Die [Windows-Ereignisanzeige im Test](https://github.com/richardkulinna/kat/actions/runs/49022686328) identifizierte den Zugriff auf einen noch nicht initialisierten Ordner in DocumentFiles. Die kompilierten Hosts 0.68.0 bis 0.75.0 enthalten dieselbe fehlerhafte Reihenfolge. Für diese Installationen ist das [korrigierte Windows-Setup 0.75.1](https://tools.kulinna.art/toolkit/updates/v0.75.1/Kulinna-Toolkit-0.75.1-Setup-win-x64.exe) erforderlich. Der Test der Updatekomponenten belegt die Übernahme des HTML, ersetzt jedoch keine native Reparatur. Die Prüfsummen unten gehören zum ursprünglichen Stand 0.75.0.

- HTML SHA-256 `eeff5224dda8577901540b867671663ce7905a55db488d34e70c5e481b16e668`
- Setup SHA-256 `24dc229135b2e471b43032d405d77df5b3a361bea32a8127173f6a9be5baa917`
