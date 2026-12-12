# Kulinna Toolkit 0.71.0 · Recherche und Dokumente

**Auftrag** Quellen für eine Hausarbeit erfassen, den Text prüfen und aus einem gescannten Formular eine kontrollierbare Kopie erzeugen.

Write bietet Typografieprüfung, Lesbarkeit, Textbausteine, Verzeichnisse, Hinweise zur Beleglage und DOCX-Serienbriefe mit Filter. Zwei echte Briefe aus einer CSV-Datei mit Umlaut und zitiertem Semikolon wurden entpackt und inhaltlich geprüft. Neue Abbildungs- und Tabellenverzeichnisse sind statisch. Die Sammelkorrektur schützt Kommas vor doppelter Bearbeitung und lässt „Nutzer:innen“ unverändert. Ohne Bibliothek zeigt der Zitierdialog weitere Wege zur Quelle.

References prüft fehlende Angaben, mögliche Dubletten und Belege im Write-Haupttext. Gleichnamige Werke zeigen Autor und Jahr. Fünf Zitierstile und Seitenbelege stehen zur Wahl. Rückzugshinweise sind Anhaltspunkte. Nur auf ausdrückliche Anforderung geht die DOI an Crossref. Die eingebettete Erweiterung für Chrome und Edge erzeugt lokal eine RIS-Datei. Der Test simulierte die Antwort von Crossref und die aktive Registerkarte. Eine echte Installation der Erweiterung wurde nicht getestet.

PDF bietet visuellen Seitenvergleich, Standardformulare, Bildkompression, Prüfung wichtiger Zugänglichkeitsmerkmale sowie einen eigenen Export für Schwärzungen. Die geprüfte geschwärzte Kopie enthielt schwarze Pixel und keine Textschicht, Formularfelder, Anhänge oder Titel. Nur dieser Export entfernt darunterliegende Inhalte. Bei zurückgenommenem Häkchen und zurückgesetztem Namen liefert der zweite Download nach der Korrektur wieder die gewünschten Werte. XFA, Signaturen, Mehrfachauswahl und Umarbeitung des ursprünglichen Fließtexts sind nicht enthalten. Die Prüfung ersetzt keine PDF/UA-Abnahme.

Die lokale OCR für Deutsch und Englisch lädt Tesseract und ein Sprachmodell auf Wunsch über jsDelivr. Alle drei Dateien wurden gegen die npm-Pakete geprüft. Eine künstliche Bild-PDF ergab Datum, Uhrzeit und Raum korrekt. Im Test mit dem Cloud-Proxy brauchte Chromium für den echten Download die Testoption für das Proxy-Zertifikat. Die App hat keine Zertifikatsausnahme. Die Wiederholung mit lokal bereitgestellten, identischen Dateien bestand ebenfalls. Die Website führt durch eine Hausarbeit mit drei Quellen und erklärt Formate und Datenschutz.

## Messung in Chromium unter Linux

Median in Millisekunden. Ein Durchlauf je Version. Frisches Profil mit übersprungener Tour, beim Neuladen und Neustart zwei bearbeitete Dokumente. Die Messung „mit Browser“ enthält den Chromium-Prozessstart. Einzelmessungen schwanken mit der Systemlast.

| Version | Erstaufruf | Neuladen | Neustart | Erstaufruf mit Browser | Neustart mit Browser |
|---|---:|---:|---:|---:|---:|
| 0.63.0 | 1890 | 1680 | 1866 | 2359 | 2301 |
| 0.70.0 | 1541 | 1959 | 3485 | 2147 | 3934 |
| 0.71.0 | 1686 | 2422 | 3916 | 2157 | 4411 |

## Veröffentlichung

Vor dem Windows-Build prüften zwei Agenten die Browser-App unabhängig voneinander. Der zweite übernahm die Gemini-Prüfung wegen des fehlenden Anschlusses. Die Nutzerperspektiven sind simuliert. Das unsignierte Windows-x64-Setup wurde unter Linux gebaut. Die Prüfung umfasst eingebettetes Archiv, Programmformat, Oberfläche und die Rekonstruktion aus dem Update von 0.70.0. Im [späteren Windows-Test](RELEASE-075.md) erschien der Hauptfenstertitel. Bei der Dateiverarbeitung enthält der kompilierte Host einen Initialisierungsfehler. Bitte das [reparierte Setup 0.75.1](RELEASE-0751.md) verwenden.

- HTML SHA-256 `5a9e1dddfe9747e58bfbd52e7d4470b195a0f0a0f05188107ce6adaa25467d66`
- Setup SHA-256 `a225c3f09f977d118637318f8173612db8eea771a747dd3d426a3ccd42e9c46f`
