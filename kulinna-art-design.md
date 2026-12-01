# kulinna.art Designstandard

## Apps und Web

### Schaltflächen

- Beginne bei Schaltflächen mit einem verständlichen Symbol. Ergänze sichtbaren Text, wenn er die Handlung im jeweiligen Kontext erklärt. Ist das Schriftzeichen selbst eindeutig, übernimmt es die Funktion des Symbols, etwa ein fettes B für Fettschrift. Ein zweites Symbol entfällt. Reine Symbolschaltflächen brauchen einen zugänglichen Namen.
- Vereinheitliche Höhe, Mindesttrefferfläche, Eckenradius, Symbolgröße und Abstände auf vergleichbaren Bedienebenen. Hebe die Hauptaktion klar hervor. Gestalte Fokus, Hover, Auswahl, Laden und deaktivierte Aktionen konsistent.
- Lass die gesamte aktive Schaltfläche beim Überfahren mit der Maus höchstens 2 CSS-Pixel in Richtung des Zeigers mitgehen. Hintergrund, Rahmen, Symbol und Text bewegen sich gemeinsam. Berechne die Bewegung anhand der Ruheposition. Ein dezenter Schein kann die Rückmeldung unterstützen. Bei Touch, Tastaturbedienung oder reduzierter Bewegung entfällt das Mitgehen.
- Nutze den Button, der ein Untermenü oder eine Einstellungsansicht öffnet, im geöffneten Zustand auch zum Schließen. Wechsle Symbol und zugänglichen Namen passend zur Aktion und kennzeichne den Zustand mit `aria-expanded`. Führe den Fokus nach dem Schließen zur auslösenden Stelle zurück. Bei ungespeicherten Änderungen biete Speichern, Verwerfen und Weiterbearbeiten an.

Der vollständige Designstandard und das Formatmodul werden in Notion gepflegt. [Kulinna-Designstandard](https://app.notion.com/p/3f42804dbc6981c4a8bee4d156b71a46) · [Apps und Web](https://app.notion.com/p/41f2804dbc6981458064c9d32684a228)
