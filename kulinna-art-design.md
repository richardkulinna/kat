# kulinna.art Designstandard

## Apps und Web

### Typografie und Bewegung

- Schrift bleibt schattenfrei. Verwende für Fließtext, Beschriftungen, Überschriften und App-Namen keinen Textschatten oder Schlagschatten an Buchstaben. Bei räumlicher Typografie entsteht Tiefe durch Licht- und Farbverläufe innerhalb der Buchstaben. Halte die Kontrastvorgaben in jeder Zielgröße ein.
- Führe eine räumliche Zustandsänderung mit einem kurzen Gegenimpuls, einem leichten Überschwingen und einer exakten Endposition aus. Beim Schließen führt eine kürzere, gedämpfte Kurve zurück. Bedienfläche, Fokus und Auswahl reagieren direkt. Ziehen, Zoomen und Schieberegler folgen der Eingabe. Bei reduzierter Bewegung erfolgt der Zustandswechsel ohne räumliche Bewegung. [Ein Bounce, dann Snap](https://app.notion.com/p/4302804dbc69810cbe13c890bc447e2c)

### Abstände in Apps und Web

- Berechne die gemeinsame Einheit x einmal pro Gestaltungsfläche aus dem harmonischen Mittel von Breite B und Höhe H. Es gilt `x = 0,016 × B × H / (B + H)`. Im Web zählt der Layout-Viewport in CSS-Pixeln, in der App der Fensterinhalt in logischen Einheiten. Bei Größenänderung neu berechnen. Dialoge und Gruppen erben dasselbe x. Keine globale Begrenzung, erst bei der Ausgabe runden.
- Verwende 1x für die Ecken abgerundeter Rechtecke. Kreise, funktionale Sonderformen und Logos behalten ihre Form. Nutze 0,5x für Details, 1x zwischen Symbol und Text, 1,5x für eng Zusammengehöriges, 2x für normale Innenabstände, 3x zwischen Gruppen, 5x zwischen Abschnitten, 8x für Freiraum und 13x als Richtwert für großzügige Außenränder. Wähle je Bereich möglichst zwei bis drei Stufen.
- Haarlinien 0,125x, Konturen 0,25x, Fokus 0,375x, starke Linien 0,5x. Symbole 2x, 3x oder 5x. Kompakte, normale und große Bedienelemente beginnen bei 5x, 6x und 8x Höhe. Für Schatten gilt s = x / 11,0592. Nutze eine schwarze Ebene mit 2s Versatz nach rechts, 4s nach unten, 12s Weichzeichnung und 8 % Deckkraft. Beim Überfahren sind es 16s Weichzeichnung und 16 %. Keine gestapelten Schatten oder Textschatten. Gefüllte Inhaltsflächen bleiben konturlos.
- Bei Platzmangel umbrechen oder Abstände lokal reduzieren. Lesbarkeit, Fokus und Mindesttrefferflächen erhalten. Bei 390 × 844 gilt 4,27 px, bei 1920 × 1080 gilt 11,06 px. Für das Endformat einer neuen Druckseite, Folie oder Zeichenfläche gilt ein eigenes x. A4 ergibt 1,97 mm. Dokumentinhalte, Code-Einzüge und verbindliche Layouts nicht mit dem Fenster skalieren.
- Die Umstellung ab Toolkit 0.102 ersetzt die alte Regel von 0,6 Prozent der kürzeren Seite. Quelle ist der [Kernstandard](https://app.notion.com/p/3f42804dbc6981c4a8bee4d156b71a46).

### Schaltflächen

- Beginne bei Schaltflächen mit einem verständlichen Symbol. Ergänze sichtbaren Text, wenn er die Handlung im jeweiligen Kontext erklärt. Ist das Schriftzeichen selbst eindeutig, übernimmt es die Funktion des Symbols, etwa ein fettes B für Fettschrift. Ein zweites Symbol entfällt. Reine Symbolschaltflächen brauchen einen zugänglichen Namen.
- Vereinheitliche Höhe, Mindesttrefferfläche, Eckenradius, Symbolgröße und Abstände auf vergleichbaren Bedienebenen. Hebe die Hauptaktion klar hervor. Gestalte Fokus, Hover, Auswahl, Laden und deaktivierte Aktionen konsistent.
- Lass die gesamte aktive Schaltfläche beim Überfahren mit der Maus höchstens 2 CSS-Pixel in Richtung des Zeigers mitgehen. Hintergrund, Rahmen, Symbol und Text bewegen sich gemeinsam. Berechne die Bewegung anhand der Ruheposition. Ein dezenter Schein kann die Rückmeldung unterstützen. Bei Touch, Tastaturbedienung oder reduzierter Bewegung entfällt das Mitgehen.
- Nutze den Button, der ein Untermenü oder eine Einstellungsansicht öffnet, im geöffneten Zustand auch zum Schließen. Behalte Breite und Höhe beim Wechsel bei, damit die Umgebung ihre Position hält. Wechsle Symbol und zugänglichen Namen passend zur Aktion und kennzeichne den Zustand mit `aria-expanded`. Führe den Fokus nach dem Schließen zur auslösenden Stelle zurück. Bei ungespeicherten Änderungen biete Speichern, Verwerfen und Weiterbearbeiten an.

### Glasflächen über der Arbeitsfläche

- Jede UI-Fläche, die sich über App- oder Dokumentinhalt legt, verwendet genau 30 Prozent Hintergrundtransparenz (70 Prozent Deckkraft) mit Weichzeichnung und einem dezenten Schatten. Das gilt für Menüs, Popovers, schwebende Werkzeugleisten, eingeblendete Seitenpanels, Dialoge, Vorschaukarten, Tooltips und Meldungen. Text, Symbole, Auswahl und Tastaturfokus behalten ihre Deckkraft.
- Dokumentseiten, Folien, Bilder und der Inhalt einer Vorschau behalten ihre Gestaltung. Seitenpanels neben dem Dokument verwenden die normale Arbeitsflächenfarbe.
- Prüfe die Lesbarkeit vor hellen, dunklen und detailreichen Inhalten. Bei reduzierter Transparenz oder fehlender Weichzeichnung verwende die getönte Oberfläche deckend. Im hohen Kontrast gelten Systemfarben. [UI & UX](https://app.notion.com/p/4252804dbc69811ba4ccecfd07dbdc20)

### Dropdowns und ruhige Werkzeugleisten

- Verwende den Glasstandard für Dropdowns, Kontextmenüs und Auswahllisten. Standardmenüs kommen ohne sichtbaren Außenrahmen aus.
- Richte ein Dropdown am Beginn seines Auslösers aus. Gehört der Auslöser zu einer geteilten Schaltfläche, beginnt die Liste an der linken Kante der Hauptaktion. Halte die Liste bei wenig Platz innerhalb des Fensters.
- Lass Menüs mit einer kleinen Gegenbewegung, einem kurzen Überschwingen und einem Einrasten öffnen. Trefferfläche, Fokus und Auswahl stehen sofort zur Verfügung. Bei reduzierter Bewegung steht das Menü direkt in seiner Zielposition. [Ein Bounce, dann Snap](https://app.notion.com/p/4302804dbc69810cbe13c890bc447e2c)
- Gruppiere sekundäre Werkzeuge mit gemeinsamen Kanten und Abständen. Ruhende Werkzeugbuttons können ohne Kasten erscheinen. Zeige Rückmeldung bei Fokus, Auswahl und Zeigerkontakt. Primäre und bestätigungspflichtige Aktionen behalten ein erkennbares Gewicht.
- Verwende die vorhandenen Tastaturmuster für Menüs und Auswahllisten. Escape schließt das Menü, danach kehrt der Fokus zum Auslöser zurück. Prüfe lange Beschriftungen, Randpositionen und Zoom in beiden Farbschemata.

### Dateisymbole

- Nutze für Dateisymbole eine Blattform mit gefalteter Ecke und einen schräg abgetrennten Fuß. Setze die Dateiendung oder einen kurzen Formatnamen in Montserrat Bold (700) in diesen Fuß.
- Zeige im oberen Blattbereich ein einfaches Motiv, das den Inhalt oder Dateityp erkennbar macht. Verwende für Falte, Schräge oder Motiv die Akzentfarbe der zugehörigen App. Prüfe Kontur, Motiv und Schrift im hellen und dunklen Modus bei 16 und 32 Pixeln.
- Als Referenz dient das [Markdown-Dateisymbol D3](assets/design-reference/markdown-document.svg) mit dem Code-Zeichen, der blauen Schräge und `.md` im dunklen Fuß.

### Einstellungen

- Ordne Optionen nach Aufgabe. Zeige den aktuellen Wert an der Stelle, an der er sich ändern lässt. Beschreibe Folgen kurz und dort, wo sie für die Entscheidung wichtig sind.
- Verwende Schalter für dauerhafte Ein-/Aus-Zustände, segmentierte Auswahl oder Radiogruppen für wenige Alternativen und Schieberegler für geordnete Werte. Nutze Auswahlmarken für mehrere unabhängig auswählbare Einträge. Listen und Suchfelder eignen sich für umfangreiche Kataloge.
- Zeige bei einem Regler Wert, Einheit und die wesentlichen Haltepunkte. Bei diskreten Abstufungen beschrifte die tatsächlichen Werte und unterstütze Pfeiltasten sowie die Endpunkte. Trenne den Ein-/Aus-Zustand von der Skala.
- Verwende eine lange, flache Schiene mit vollständig gerundeten Enden. Eine runde Griffblase ist etwas größer als die Schienenhöhe. Fülle den Bereich bis zum Griff in der passenden Akzentfarbe und halte den übrigen Bereich neutral. Dezente Punkte in der Schiene kennzeichnen feste Stufen. Die Bedienfläche ist größer als die sichtbare Schiene.
- Lass den Griff beim Ziehen stetig folgen und zeige die nächste gültige Stufe als Vorschau. Übernimm sie beim Loslassen mit einem kurzen Einrasten. Bei abgebrochener Geste bleibt der vorherige Wert gewählt. Biete auch einen einzelnen Klick oder Tipp auf die Leiste an.
- Prüfe verständliche Beschriftungen, sichtbaren Fokus und die Bedienung mit Tastatur, Maus und Touch. Kurze weiche Übergänge erklären einen Zustandswechsel. Reduzierte Bewegung erhält den vollständigen Bedienweg. [UI & UX](https://app.notion.com/p/4252804dbc69811ba4ccecfd07dbdc20)

### Arbeitsflächen und Prioritäten

- Trenne Navigation, Werkzeuge und Dokumentinhalt räumlich. Lass die häufigsten Befehle direkt erreichbar und setze Gruppierung zuerst mit gemeinsamer Ausrichtung und Abstand um. Seltenere Aktionen können bei Platzmangel in ein beschriftetes Mehr-Menü wechseln.
- Halte die Hauptaktion pro Aufgabenbereich erkennbar. Zeige Auswahl, Fokus und Fehler auch über Beschriftung, Form oder Symbol. Leichte Überlagerungen bleiben der Navigation und den Werkzeugen vorbehalten, wenn sie den Bezug zum Dokument verständlich machen.
- Halte globale Einstellungen in stabilen, nach Aufgaben benannten Bereichen. Biete dokumentbezogene Optionen am betroffenen Ort an. Zeige, wann ein Wert gilt und wann Änderungen gespeichert sind. Bei einem Eingabefehler bleiben die Eingaben erhalten. Mehrere Fehler führen mit einer fokussierten Übersicht zu den betroffenen Feldern.
- Prüfe vollständige Aufgaben in Hell und Dunkel, bei 100 und 125 Prozent Zoom sowie in einem bis auf 390 Pixel verengten Fenster. Fixierte Leisten lassen alle per Tastatur fokussierten Elemente sichtbar. Biete für Ziehen auch eine Aktion per Klick oder Tipp an. [UI & UX](https://app.notion.com/p/4252804dbc69811ba4ccecfd07dbdc20)

Der vollständige Designstandard und das Formatmodul werden in Notion gepflegt. [Kulinna-Designstandard](https://app.notion.com/p/3f42804dbc6981c4a8bee4d156b71a46) · [Apps und Web](https://app.notion.com/p/41f2804dbc6981458064c9d32684a228)

### Anpassbare Arbeitsbereiche im Kulinna Toolkit

- Beziehe Reihenfolge, Sichtbarkeit und Abschnittstrenner aus einer gemeinsamen Einstellung. Zeige die aktuelle Liste und die verfügbaren Apps nebeneinander. Halte Documents als festen Einstieg erreichbar. Biete zum Ziehen auch Pfeile und Tastaturbedienung an.
- Richte in Code die Nummern rechtsbündig an der Stellenzahl der letzten Zeile aus. Lasse links 1,65 Zeichenbreiten, zum Text und am rechten Rand jeweils 2,5 Zeichenbreiten. Lesezeichen und Faltpfeile bleiben bedienbar. Prüfe auch das Löschen über eine Stellenzahlgrenze hinweg.
- Animiere bei Projektkarten die innere Vorschau. Die Schaltfläche behält Position und Größe. Nutze für räumliche Titel die echte Überschrift und erhalte ihren Fokus. Der Werkzeugwechsel beginnt beim Auslösen.
- Wenn der Browser die Dateiauswahl blockiert, erhalte Dateinamen und Format. Biete die lokale Ablage und einen Download zur Wahl an. Warte vor dem Speichern auf die Entscheidung.
- Miss den Start nach dem Herunterfahren, den Start eines neuen Prozesses und die Sitzungswiederherstellung getrennt. Prüfe Inhalte, Reihenfolge und Fokus aller Fenster. Ein Tab mit dem richtigen Namen allein belegt noch kein geladenes Dokument.

### Fenster und Dokumente im Toolkit

- Halte in Windows mindestens 48 Pixel zwischen der Tabgruppe und den Fensterknöpfen zum Ziehen frei. Freie Flächen in Titel- und Seitenleiste verschieben das Fenster. Bedienelemente, Tabwechsel und Sortieren behalten ihre Funktion.
- Zeige „Automatisch speichern“ am rechten Rand der Registerleiste pro geöffnetem Dokument. Speichere beim Aktivieren sofort lokal und öffne bei externen Dateien oder Formatwechsel das Menü für eine lokale Kopie. Behandle reine Ansicht, Wiederherstellung bearbeiteter Entwürfe und dauerhaftes Speichern getrennt.
- Halte die App-Auswahl ohne horizontales Scrollen bedienbar. Nutze in Code 85 Prozent Deckkraft für Glasflächen, in den übrigen überlagerten Flächen 70 Prozent. Bei reduziertem Transparenzeffekt und erzwungenen Farben verwende deckende Flächen.
- Nenne auf der Downloadseite Änderungen pro tatsächlich verfügbarer Plattform. Verlinke sie von der Website direkt und erläutere die Folgen für Originaldateien und lokale Kopien.
- Verwende als Grundordnung Documents, dann Write, Present, Data, Design und Motion, dann PDF, Code und References und zuletzt Rechnungen. Trenne die Gruppen sichtbar. Design, Motion und Rechnungen sind anfangs über „Alle Apps“ erreichbar und nicht angeheftet.
- Verwende die App-Symbole in Beispielen und Filtern. Richte auf der Documents-Startseite „Vorlage“ neben dem pinken „Neu erstellen“ aus und „Standards“ neben „Alle Apps“. Medien und ZIP-Auswahl gehören in den Explorer.

### Beschriftungen in Eingabefeldern

Zeige die gesuchte Angabe direkt im leeren Feld, etwa „Adresse“. Beim Fokussieren wandert die Beschriftung verkleinert an den oberen Innenrand. Eingaben beginnen darunter. Bei einem ausgefüllten Feld bleibt sie auch nach dem Verlassen sichtbar. Nur bei einem leeren Feld ohne Fokus kehrt sie in die Ausgangslage zurück.

Verknüpfe die Beschriftung als echtes Label mit dem Feld. Ein Beispielwert wie „Musterstraße 1“ ersetzt sie nicht. Prüfe lange Beschriftungen, automatische Vervollständigung, Tastaturfokus und reduzierte Bewegung. Fehlermeldungen bleiben dem Eingabefeld zugeordnet.

**Kulinna Toolkit · App-Ordner**

Alle App-Symbole in der Ordnerkachel und im geöffneten Ordner haben 70 % Deckkraft. Das gilt auch für selbst erstellte Ordner und standardmäßig für Boards, Notes und Flow in „Weitere“. Die Glasfläche hat ebenfalls 70 % Deckkraft. Beschriftungen und Fokusmarkierungen bleiben vollständig deckend. Transparenz nicht über Eltern und Kinder multiplizieren.

### Toolkit-Menüs und App-Übersicht

Pro Menü eine einzige Glasfläche mit 70 % Deckkraft. Gruppen und Buttons bleiben transparent, Auswahl und Tastaturfokus werden mit einer Kontur dargestellt. Alle App-Symbole in „Alle Apps“ haben die gleiche optische Größe und 70 % Deckkraft. Text bleibt voll lesbar. Die Systemfarben im erzwungenen Kontrastmodus haben Vorrang. Lineale gehören nur auf Arbeitsflächen mit räumlicher Ausrichtung. Die Teilung folgt dem Zoom.

## Zwei Skills für Logos und App-Icons

Beginne mit [2D-Logos und Icons](https://app.notion.com/p/4392804dbc6981468a4fdc25df91f1fb?pvs=204) für Silhouette, Farbe und optische Mitte. Für die räumliche Fassung verwende danach [3D-Icons aus 2D-Vorlagen](https://app.notion.com/p/4392804dbc6981d7aebbdf896e2a92d4?pvs=204). Beide Fassungen teilen dasselbe Motiv. Übernimm die freigegebenen optischen Korrekturen je Variante. Die Deckkraft der App-Übersicht wird erst in der Oberfläche angewendet.

Projekt-Skills für Codex · [kulinna-icons-2d](.agents/skills/kulinna-icons-2d/SKILL.md) · [kulinna-icons-3d](.agents/skills/kulinna-icons-3d/SKILL.md)

## Verläufe und Liquid Glass im Layout

Verläufe und Liquid Glass sind auch in normalen Dokumenten erlaubt. Nutze sie gezielt für Titel, Abschnittseinstiege oder eine einzelne hervorgehobene Aussage. Halte lange Textpassagen, Tabellen und Fußnoten ruhig. Lege vor der Farbe Satzspiegel, Spalten, Textbreiten und Seitenumbrüche fest. Bestehende Dokumente behalten ihre Gestaltung.

Für Web und App beträgt der Boxenradius 1x aus dem gemeinsamen Fenstermaß. Runde Funktionssymbole und Regler behalten ihre Form. Eine Glasfläche trägt die zugehörigen Bedienelemente. Prüfe Startseite, Unterseiten, Dialoge und Vorschauen auch bei 320 und 390 px Breite.

Behandle dekorative Glasflächen im Dokument als Teil des Layouts. Die feste Deckkraft von 70 % gilt für überlagernde Menüs. Prüfe Schriftkontrast an der hellsten und dunkelsten Stelle des Verlaufs, Fokus und Auswahl. Bei reduzierter Transparenz und für Formate ohne Weichzeichnung nutze eine ruhige deckende Ersatzfarbe. Vergleiche Bildschirm, Druck, PDF und DOCX auf Umbruch, Lesbarkeit und unveränderte Textauswahl.

### Toolkit ab 0.103 · Markenstandard V3.1.0

- [Markenleitfaden](https://app.notion.com/p/4402804dbc6981bb97bee2eaf86ae912) und [Handstrich](https://app.notion.com/p/4402804dbc69816d8124d12345e8259e) trennen einfarbige Aktionszeichen, App-Logos und Dateisymbole. Das Icon-Pack des Nutzers bleibt für App-Logos maßgeblich. Verändere die Originalpfade der Aktionszeichen nicht. Bewahre die Kennzeichnung „Entwurf“ oder „Basis“ aus dem Katalog.
- Für Markentitel die korrigierte Montserrat ExtraBold mit normalem Kerning, 0,005 em zusätzlicher Laufweite und ohne Ligaturen verwenden. Untertitel stehen in Montserrat Regular, die Bedienung in Inter Regular und Bold. Bestehende Dokumente behalten ihre Typografie.
- Beim [Sichttest](https://app.notion.com/p/4402804dbc69810a914cd5a01b86cf5d) die Zeichen mit 16, 24 und 32 Pixeln hell und dunkel, Tastaturfokus, kleine Fenster, hohe Auflösung und die Druckansicht prüfen.
