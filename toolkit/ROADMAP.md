# Kulinna Toolkit · Roadmap 0.77–0.87 · Tempo und Bedienung

## Verbindliche Abnahme ab 0.81

Vor Beginn jeder Version alle zugesagten Aufgaben und messbaren Ziele einzeln auflisten. Vor der Veröffentlichung jeden Punkt vollständig umsetzen, testen und mit Ergebnis dokumentieren. Bei offenen Aufgaben, verfehlten Zielen oder fehlenden Nachweisen bleibt die Version in Arbeit. Keine Teilfreigabe und kein Verschieben ohne Richards ausdrückliche Zustimmung. Erst nach erfolgreicher Live-Prüfung aller Kanäle abhaken und die nächste Version beginnen.

## Architektur und Bedienung · neue Reihenfolge ab 0.79

- 0.79 · TypeScript mit Vite und esbuild für Seitenleiste und Seitengrößen. Nur geänderte Zustände schreiben. Code-Werkzeuge, Glas und Bewegungsreduktion prüfen.
- [ ] 0.81 · Worker-Pool für Vorschauen und Suche mit Abbruch veralteter Aufträge. Bereits umgesetzte Teile aus 0.80 erneut prüfen. Schreiben und Markieren in Write, Notes und Code mit großen Dokumenten messen und beschleunigen. Die Rückschritte bei App-Wechsel, Start und Sitzungswiederherstellung beheben und gegen 0.79 und 0.80 nachmessen.
- [ ] 0.82 · Editoren als getrennte, vorladbare Module mit gemeinsamem Dokumentvertrag. Icons und Orientierung prüfen. Offline-Fallback testen.
- [x] 0.83 · Liquid Glass und Bedienung. Python-Patches schrittweise durch typisierte Module ersetzen, Werkzeugleisten nach den archivierten Kriterien und Einstieg in Boards, Notes und Flow vereinfachen. Alte Pfade erst nach Funktionsvergleich entfernen.
  - [ ] Verbleibende Rendering-Engines in getrennt ladbare Module überführen und offline testen. Unnötige Layoutberechnungen und Ereignisbehandler entfernen. Werkzeugleisten, Tastaturwege und Liquid Glass auf schmalen Fenstern und schwächeren Geräten prüfen. Erste Aufgabe ohne Tour auch für References und Write testen.
- [x] 0.84 · Windows-Host auf .NET 10 mit Hintergrunddiensten umstellen. Speichern und Aktualisieren nach den archivierten Kriterien inklusive Rückfall auf die alte Version testen.
  - [x] [0.84.0 veröffentlicht](verification/084.md). Der Test mit zwei signierten nativen Versionen bleibt offen.
  - [ ] Start bis zur ersten Eingabe messen, Hintergrundarbeit vom Fenster trennen und Code-Markierung gegen 0.81 und 0.82 prüfen. Native Updates mit Signaturprüfung und Rückfall auf die letzte funktionierende Version entwickeln. Updateprotokoll 1 mit übersprungenen Versionen, fehlendem Delta und Offline-Abbruch prüfen. Alte Hosts getrennt ausweisen.
  - [x] Abstände in 0.84 prüfen. Auf tools.kulinna.art, in der Browser-App und unter Windows die Abstände 1x, 2x, 3x, 4x, 6x und 8x verwenden. x entspricht 0,6 % der kürzeren Seite der gesamten sichtbaren Arbeitsfläche. Hauptkanten am 2x-Raster ausrichten. In Sidebar, Werkzeugleisten, Einstellungen und Website-Navigation je Bereich möglichst zwei bis drei Stufen wählen. Vorher und nachher bei Fenstergrößenänderungen, schmaler Breite und 200 % Textgröße vergleichen. Fokus, Trefferflächen und Dokumentformatierung erhalten.
- [x] 0.85 · SQLite-Dokumentindex unter Windows mit gesicherter, rückgängig machbarer Migration und gemeinsamem Speicherzugriff für IndexedDB im Browser. Toolkit und Documents nach den archivierten Kriterien prüfen.
  - [x] Bei 500 und 5.000 Dateien Abfragezahl, Zeit bis zur ersten nutzbaren Ansicht, Suche und Ordnerwechsel messen. Sammelabfragen und passende Indizes einsetzen. Nur sichtbare Vorschauen mit Vorlauf laden und nur bei geändertem Inhalt erneuern. Wiederherstellung der Daten nach abgebrochener Migration nachweisen.
  - [x] [Prüfbericht 0.85](verification/085.md) · Present mit parallelen Klickgruppen, drei Texteffekten und vier Folienvorlagen. Website mit App-Auswahl, Vorschau und sechs Beispielen. Das Setup enthält den nativen Index. Originale bleiben in IndexedDB.
  - [ ] Warme Wechsel und Wiederherstellung bleiben langsamer als in 0.84. Median 219,5 statt 206,5 ms. Fortsetzung der Messungen mit 0.86.
- [ ] 0.86 · Vorinitialisierte Editorinstanzen wiederverwenden. Bei Speicherdruck freigeben. Fokus, Undo, Zoom und Scrollposition pro Dokument sichern.
  - [ ] Vorladen und Wiederverwendung auf weitere Editoren ausweiten. Zoom von 25 bis 400 %, PDF-Scrollen und unterbrechbare Bewegung prüfen. 20 warme Wechsel bis zur Eingabebereitschaft messen. Speicher im Leerlauf, unter Last und nach dem Schließen prüfen.
- [ ] 0.87 · Gesamtabnahme gegen 0.78 und 0.63 mit identischer Last. Windows-Kaltstart, Browserstart, Speicher und 95. Perzentil für 20 Wechsel getrennt ausweisen. Ziel für warme Wechsel ≤100 ms.

Pro Version Browser, Windows, beide Updatewege und tools.kulinna.art mit aktuellen Bildern prüfen. Offene Abnahmen bleiben erhalten. Die Architektur hat Vorrang, weil Wechsel und Eingaben blockieren können.

## Archiv bis 0.75

Stand 12. Dezember 2026 · 0.75.1 ist veröffentlicht. Offene Abnahmepunkte stehen bei den jeweiligen Etappen.

Jede neue Verbesserungsrunde kombiniert Richards Wünsche mit dem nächsten Versionspaket. Gemeinsame Funktionen gelten für Desktop und Browser, soweit die Plattformen sie unterstützen. Jede Runde umfasst auch tools.kulinna.art, drei Verbesserungen, eine neue Funktion, Fehlerprüfung, Veröffentlichung und Nachkontrolle beider Updater. Nur geprüfte Ergebnisse abhaken. Offene Aufgaben bleiben sichtbar und wandern in die nächste Runde. Nach zehn weiteren Runden ist 0.75 das Ziel.

## 0.65 · Fenster, Speichern und Start
- [x] Windows und gemeinsame Funktionen – Fokusmodus entfernen, freie Flächen zum Verschieben und Platz vor den Fensterknöpfen sichern.
- [x] Browser-App und gemeinsame Funktionen – Speichern pro Dokument, Strg+S, reine Ansicht ohne Bibliothekskopie, Glas und App-Auswahl korrigieren.
- [x] tools.kulinna.art – Hinweise zu Speichern und Datenablage, Release-Neuigkeiten sowie klare Einstiege für Browser und Windows ergänzen.
- [x] Startzeit, JS-Heap und Wiederherstellung von Write und Code in Chromium gemessen. Siehe verification/BENCHMARK-065.md.
- [ ] 100 ms, Windows-Kaltstart, mehrere Fenster und mögliche doppelte Tabs bei Browserwiederherstellung weiterprüfen.

## 0.66 · Finden und Öffnen
- [x] Windows und gemeinsame Funktionen – Quick Look mit Leertaste, erweiterte Befehlssuche und Zwischenablage mit Verlauf und Favoriten.
- [x] Browser-App und gemeinsame Funktionen – Intelligente Ordner, Dokumentstapel, Dateivorschau und Wiederherstellung am Ursprungsort. Zwischenablage nur mit Browserfreigabe.
- [x] tools.kulinna.art – Werkzeugfinder mit Aufgabensuche, Tastaturbedienung und Direktlinks zum passenden Editor. Leere Suche mit Reset.
- [x] Documents mit Write, Present, Data und References, App-Symbolen, pinkem „Neu erstellen“, Vorlage, Standards und direkt benannten Aktionen. Explorer mit Medien und ZIP-Export als Unterseite.
- [x] App-Reihenfolge und Trennlinien vereinheitlichen. Design, Motion und Rechnungen bleiben anfangs ungepinnt. Code mit größeren Abständen, beim Aktivieren von Autosave direkt speichern oder Speichermenü öffnen.
- [x] Designprofile und Vorlagen samt Tabellen und Überschriftenabständen prüfen. Live-Bewegung der Seitenleiste in Windows eingebaut.
- [x] Website farbig überarbeiten und alle zehn Screenshots samt interaktiver Vorschau auf den aktuellen Build bringen.
- [ ] Native Fensterbewegung unter Windows prüfen. Tabellenformatierung über weitere Dateiformate und die Inhalte der restlichen 31 Vorlagen einzeln nachprüfen.
- [ ] Start und Neuladen nach dem Rückschritt gegenüber 0.65 weiter optimieren. Messreihe unter verification/BENCHMARK-066.md.

## 0.67 · Arbeitsumgebungen

- [x] Browser und Windows – Ersteinrichtung mit neun Übungen, letztem Einstellungstab, überarbeiteter Seitenleiste und Update-Auswahl. Erst nach Bestätigung öffnet sich die eigene Übung als Dokument.
- [x] Documents – große Ordner, Medien und Vorlagen, Miniaturen und Projekt-Dashboard. Aufgaben, Quellen und die Reihenfolge der Karten bleiben lokal.
- [x] Code – zweite Leseansicht, Minimap, Mehrfachcursor, Snippets, Suche in geladenen Projektdateien und Anzeige lokaler Git-Patches.
- [x] Windows – Glas-Icons, Fensterposition, Monitor, Wiederherstellung und Zoom im Setup. Bridge 4 für direkte Oberflächenupdates und Schutz vor Versionsrückschritten im neuen Host.
- [x] tools.kulinna.art – zehn neue Bildschirmaufnahmen bei Hover oder Fokus, Touch-Ansicht und Suche nach deutschen und englischen Begriffen. Drei interaktive Beispiele für Schule, Studium und Büro mit Hinweisen zum Windows-Setup.
- [ ] Noch prüfen – Windows-Installation, Taskleisten-Pins, Monitorwechsel, Zoom, Downgrade-Warnung, Update mit echten Dokumenten und Kaltstart nach Shutdown.
- [ ] Weiterführen – Projektpaket mit Aufgaben und Quellen, freie zweidimensionale Kartenpositionen und Git-Vergleich direkt aus einem Repository.
- [ ] Start weiter optimieren. Im Chromium-Test mit drei Durchläufen dauerte der Erstaufruf im Median 1.935 ms, die Wiederherstellung zweier bearbeiteter Dokumente nach Browser-Neustart 1.997 ms. Ziel 100 ms offen.

## 0.68 · Design und Marken

- [x] Toolkit und Documents trennen. Die Startseite weicht der gewählten App, Documents bleibt ein eigenes Fenster im neuen Windows-Host. In den Einstellungen führen Zurück und Esc zum Dokument.
- [x] Documents mit Ordnerhierarchie und Projekten, Fremddateien, Konfliktprüfung, gecachten Vorschauen, zweizeiligen Namen und Wiederherstellung per Tastatur. Papierkorb, lokale Auswahl, Ordneränderungen und gespeicherte Einstellungen unterstützen Rückgängig und Wiederholen.
- [x] Echte Übungseditoren ohne dauerhafte Ablage, Zoom von 25 bis 400 Prozent, schnellerer Tabwechsel, Vorschau nach 400 ms mit 200 ms zusätzlich beim Öffnen, Rechtsklick auf das Plus und dezente Schreibanimationen.
- [x] Lokale Autosave-Dateien im neuen Windows-Host unter Toolkit/Explorer oder im gewählten Ordner. Browser mit Verzeichnisfreigabe. Bei erkannten Fremdänderungen stoppt die Sicherung.
- [x] Design mit lokalen Markenprofilen und Komponenten, Farbvarianten, Anordnen, Verankern, Masken, Pfade verbinden und umkehren, Vierfarbverlauf, Helligkeit, Sättigung, CSS-Export und einfacher Druckprüfung.
- [x] tools.kulinna.art mit Markenvorschau, Filter, Vorher-Nachher-Vergleich, Profilübergabe an Design und zehn aktuellen Screenshots.
- [ ] Weiterführen – vollständiges Auto Layout, boolesche Pfadoperationen, editierbare Verlaufsnetze, verknüpfte Komponenten, frei einstellbare Schriftachsen und RAW-Entwicklung.
- [ ] Native Installation und Neustart unter Windows, Verhalten auf mehreren Monitoren, echter Kaltstart sowie zusätzliche Aktionen für Rückgängig und Wiederholen prüfen.
- [ ] Das Ziel von 100 ms für alle Starts bleibt offen. Zehn Wechsel zwischen Write und Code dauerten im Median 78 ms, der Erstaufruf in Chromium 1.509 ms. Die Messwerte stehen in verification/RELEASE-068.md.

## 0.69 · Verknüpfungen und Daten
- [x] Windows und gemeinsame Funktionen – Smart Objects zwischen Data, Design, Present, Write und Motion. Live, mit Bestätigung, eingefroren und unabhängig. Eigene Gestaltung bewahren.
- [x] Browser-App und gemeinsame Funktionen – Pivot-Tabellen, Dashboards, Formelerklärung, Bereinigungsvorschau, Szenarien, Diagrammempfehlungen und aktualisierbare CSV/JSON-Importe. Design Tokens in Code.
- [x] tools.kulinna.art – Interaktive Demo mit verknüpftem Diagramm und sichtbaren Auswirkungen einer Zahlenänderung. Dokumentation der Verbindungszustände.
- [ ] Verbindungen über das Schließen hinaus erweitern. Der aktuelle Inhalt wird gespeichert. Pivot wird als Werte eingefügt und Importdateien werden erneut gewählt.

## 0.70 · Boards und Notes
- [x] Windows und gemeinsame Funktionen – Boards mit Whiteboard, Mindmaps, Projektplanung und Verknüpfungen zu Toolkit-Dokumenten.
- [x] Browser-App und gemeinsame Funktionen – Notes mit Schnellnotizen, Wissensdatenbank, Querverweisen und Wissensgraph. Boards per Tastatur, Maus und Touch bedienen.
- [x] tools.kulinna.art – Boards und Notes mit echten Arbeitsbeispielen in die App-Auswahl integrieren. Mini-Board zum Ausprobieren ohne Konto.
- [x] Data unterscheidet belegte Felder von Zahlen. Bei gleichzeitigen Änderungen bleiben beide Board-Fassungen gespeichert. Notizübernahmen sind Kopien mit Rücklink.

## 0.71 · Recherche und Dokumente
- [x] Windows und gemeinsame Funktionen – Write mit Typografieprüfung, Verzeichnissen, Textbausteinen, Lesbarkeit, Serienbriefen und wissenschaftlichem Arbeiten. Kein Fokusmodus.
- [x] Browser-App und gemeinsame Funktionen – References mit Browser-Erweiterung, Dubletten, PDF-Notizen, Zitierstilen, Belegprüfung, Rückzugsprüfung und Quellen direkt am Text. PDF mit OCR, Vergleich, dauerhafter Schwärzung, Formularen, Seitenorganisation, Kompression, Bearbeitung und Barrierefreiheitsprüfung.
- [x] tools.kulinna.art – Geführter Ablauf von der Quelle zur Hausarbeit mit Beispielbibliothek, Datenschutz bei OCR und Übersicht der unterstützten Formate.
- [ ] Die echte Erweiterungsinstallation und native Windows-Nutzung prüfen. Die OCR arbeitet pro Seite. Bildkompression entfernt die Textschicht. Die Barrierefreiheitsprüfung ist kein PDF/UA-Nachweis.

## 0.72 · Präsentation und Motion
- [x] Windows und gemeinsame Funktionen – Present mit Morph, räumlichem Zoom, Referentenansicht, Layoutvarianten, interaktiven Wegen, Aufnahme und Live-Diagrammen.
- [x] Browser-App und gemeinsame Funktionen – Motion mit Kurveneditor, Keyframes, 3D-Kamera, Tiefenschärfe, Motion Blur, Parenting, Komponenten, Beats, Typografie und MP4/WebM/GIF/Lottie-Export.
- [x] tools.kulinna.art – Interaktive Animationsgalerie mit Wiedergabesteuerung, reduzierter Bewegung, Standbildern und nachgeladenen Medien.
- [ ] Echte Bildschirmfreigabe und native Windows-Wiedergabe prüfen. Die Kamera nutzt Ebenen im Raum. Lottie enthält eine Bildsequenz. Die Exporte sind ohne Ton.

## 0.73 · Flow und Automatisierung
- [x] Windows und gemeinsame Funktionen – Flow für wiederkehrende Abläufe, Stapelverarbeitung, Smart Export und lokal freigegebene Skripte. Code mit Terminal, Git, Language Server, Formatierung, Tastenkürzeln und Gerätevorschau.
- [x] Browser-App und gemeinsame Funktionen – Forms mit Umfragen und Data-Übergabe. Plugin-Schnittstelle mit Berechtigungen. Rechnungen mit Angeboten, Zeit, Kundenhistorie, Wiederholungen, Liquidität, SEPA-QR, OCR, Steuerexport und bestätigtem Mahnwesen.
- [x] tools.kulinna.art – Vorlagen für Abläufe mit Eingabe, Vorschau und Ergebnis. Vor Ausführung benötigte Rechte, Kosten und Datenflüsse erklären.
- [ ] Windows mit Belegen und die Übergabe aus lokal geöffneten Formularen unter file:// prüfen. Flow nutzt deklarative Skripte und Code ein Projektterminal. Kein automatischer Versand und keine Zahlungsaufträge.

## 0.74 · Zusammenarbeit
- [ ] Windows und gemeinsame Funktionen – Sichere Synchronisierung von Arbeitsumgebungen, Rollen und Berechtigungen sowie kontrollierte Offline-Rückkehr.
- [x] Browser-App und gemeinsame Funktionen – Gemeinsame Projekte, Konfliktauflösung und visuelle Versionsgeschichte mit gezielter Wiederherstellung. Einladungen und lokale Daten klar trennen.
- [x] tools.kulinna.art – Kontobereich mit Gerätestatus, Speicherorten, Synchronisierungsstatus, Freigaben und nachvollziehbarem Widerruf.
- [x] Manueller Abgleich von Teamprojekten mit getrennten Schlüsseln, Rollen, Widerruf, Verlauf und Konfliktprüfung. Die Synchronisierung ganzer Arbeitsumgebungen im Hintergrund bleibt offen. Der Gerätestatus auf der Website gilt nur für das aktuelle Browserprofil.

## 0.75 · Gesamtprüfung
- [x] 0.75 direkt mit dem archivierten Build 0.63 unter gleichen Bedingungen vergleichen und in Millisekunden und Prozent je Messpunkt berichten.
- [ ] Windows und gemeinsame Funktionen – Kaltstart und Wiederherstellung auf Windows messen. Fensterpositionen, Absturzschutz, große Dateien und Updates testen.
- [x] Browser-App und gemeinsame Funktionen – Vollständige Nutzerwege für alle drei Zielgruppen prüfen. Öffnen und Schließen, Drag-and-drop, Auswahl, Rückgängig, Größenangaben, Speicherfeedback, Fehler, Menüs und reduzierte Bewegung verfeinern.
- [x] tools.kulinna.art – Alle Produktseiten, Direktlinks, Downloads, Versionsanzeigen, Bildschirmfotos und Hilfetexte abgleichen. Mobile Nutzung, Tastatur, Kontrast, Ladezeiten und Barrierefreiheit prüfen.
- [ ] Abnahme – Alle offenen Ideen und Abnahmepunkte durchgehen. Erst nach vollständiger Umsetzung und Prüfung diese temporäre Seite entfernen.
- [x] 0.75.1 behebt den Windows-Startfehler beim Zugriff auf den Autosave-Ordner. Betroffene Programme aus 0.68.0 bis 0.75.0 einmal durch das Windows-Setup ersetzen. Beide Updatekanäle, 14 Direktlinks und zehn Vorschaubilder sind öffentlich geprüft. 159 automatisierte Tests bestanden. Vergleich mit 0.63 durchgeführt. Chromium-Erstaufruf 1.649 auf 1.538 ms, Wiederherstellung zweier Dokumente 1.910 auf 2.105 ms, Windows-Prozess bis zum Hauptfenstertitel 2.938 auf 2.646 ms. Alle fünf Windows-Szenarien mit gespeicherten Testdateien bestanden. Offen bleiben 100 ms Startzeit, Kaltstart nach dem Herunterfahren, Tests auf mehreren physischen Monitoren, die langsamere Wiederherstellung im Browser und die offenen Punkte früherer Etappen. Als Nächstes Dokumentstart und Wiederherstellung gezielt optimieren.

## Messprotokoll 0.79

0.79 · Browser, Website und Windows mit Bridge 4. Windows-Test 49095349261 prüfte Installation, Komponentenupdate von 0.78 und Fensterwiederherstellung. Unsigniert wegen fehlender AZURE_CLIENT_ID. 160 Tests und unabhängige Chromium-Prüfung bestanden.

Zwei Durchläufe in wechselnder Reihenfolge, je Version 40 Wechsel zwischen Write, Data und Code. Median 179 → 170 ms, p95 263 → 265 ms. Code allein 248 → 257 ms. Browserstart ab Navigation im Mittel 1608 → 1531 ms, Reload 1882 → 2020 ms, Wiederherstellung zweier bearbeiteter Dokumente 2385 → 2636 ms. Stark schwankende Einzelwerte. Kein Windows-Kaltstart gemessen. 0.80 beginnt mit einem Profil von Code und Sitzungsstart vor dem Worker-Umbau. 100 ms bleiben offen.

## 0.80 · Veröffentlicht, Leistungsziel offen

Browser, beide Updatekanäle, Windows und Portal geprüft. Windows-Test 49103529404 mit 0.79 als Ausgangspunkt bestanden. Unsigniert wegen fehlender AZURE_CLIENT_ID. 160 Tests und unabhängige Browserprüfung bestanden.

IndexedDB-Lesezugriffe gebündelt, Datei- und Projektindizes im Speicher, Vorlagenbilder bei Bedarf mit lokalem Cache. Große Notes-Suchen laufen in bis zu zwei Workern. Die Sidebar zeigt die Auswahl beim Drücken an und nimmt sie beim Abbruch zurück. Unveränderte Werkzeugleisten verwenden vorhandene Maße.

Chromium, 40 Wechsel je Version in wechselnder Reihenfolge. Median 183 → 196 ms, p95 299 → 299 ms. Data 153 → 145,5 ms, Write 180 → 197 ms, Code 265 → 281 ms. Mittel aus zwei Browserstarts 1576 → 1768 ms. Sitzungsstart 1881 → 2937 ms mit großer Streuung. Kein nativer Kaltstart gemessen.

Für 0.81 vor den Editormodulen die Regressionen mit einzeln deaktivierten Änderungen untersuchen. Vorschau-Worker und die Eingabetests in Write und Notes bleiben offen.

Code mit 3000 zusätzlichen Zeilen, je zehn Eingaben bis zum zweiten Frame. Schreiben 94,5 → 81,5 ms, Markieren 110 → 115,5 ms.

## 0.81 · Prüfstand zur Veröffentlichung

- [x] Vorschau- und Suchworker mit Abbruch bei Wechsel testen.
- [ ] Write, Notes, Code mit großen Texten beim Schreiben und Markieren beschleunigen und messen.
- [ ] App-Wechsel, Start und Sitzungsstart gegen 0.79 und 0.80 verbessern. Fokus sofort bereit.
- [ ] Sidebar-Vorschauen, Fensterhinweis in Appfarbe mit 50 % für 500 ms und doppelte Spitzenbudgets testen.
- [ ] Updatebuttons, Farbrollen, Liquid Glass und Bewegung ohne Leistungsverlust prüfen.
- [x] Taskleistensymbole nach Einstellung unter Windows testen.
- [x] Boards, Notes, Flow anhand von Screenshots verbessern.
- [ ] Automatische Kopie, sicherer Umzug, Strg+S und externe Originale prüfen.
- [ ] Markierungen in Markenfarbe, PDF-Text und portable PDF-Kommentare prüfen.
- [ ] Formatkompatibilität, Website und beide Updatewege prüfen. Regeln in Notion sichern.

[Prüfprotokoll 0.81](verification/081.md) · 0.81.0 auf ausdrücklichen Wunsch veröffentlicht. Offene Prüfpunkte bleiben bestehen.

## 0.82.0 · Veröffentlicht

- [x] Kommentare und Markierungen in Standard-PDFs, KPDF-Textbericht, weniger Seitenrendering.
- [x] Auto- und Originaldatei getrennt. Schließen und bestätigtes Ersetzen im Windows-Test. Papierkorb und Wiederherstellung mit 500 Einträgen.
- [x] Acht Dateieditor-Adapter, gemeinsamer Dokumentvertrag, erster Aufruf von Design und PDF bei Bedarf, Offline-Tests.
- [x] Elf Bildschirmaufnahmen einschließlich Toolkit und Documents. Updateprotokoll 1 für neu installierte Hosts.
- [ ] Vollständige Trennung der Render-Engines und verifizierte Aktualisierung nativer Komponenten ohne Setup bleiben offen.

[Prüfprotokoll 0.82](verification/082.md)
