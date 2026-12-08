function toolkitPresentTemplateLayout(deck) {
  const wording = {
    "A   /   Ausgangsfläche": "A. Ausgangsfläche",
    "B   /   Akzent per Klick": "B. Akzent per Klick",
    "ABZUG": "Abzug",
    "AM TESTTAG": "Am Testtag",
    "ANHANG": "Anhang",
    "AUFGABE 1": "Aufgabe 1",
    "AUFGABE 2": "Aufgabe 2",
    "AUSGANGSLAGE": "Ausgangslage",
    "AUSWERTUNG": "Auswertung",
    "DIENSTAG": "Dienstag",
    "DONNERSTAG": "Donnerstag",
    "EINSTIEG": "Einstieg",
    "ERSTE FARBE": "Erste Farbe",
    "GRUPPE A": "Gruppe A",
    "GRUPPE B": "Gruppe B",
    "HÖREN": "Hören",
    "HYPOTHESE A": "Hypothese A",
    "HYPOTHESE B": "Hypothese B",
    "IM INNENHOF": "Im Innenhof",
    "IM SCHNITT": "Im Schnitt",
    "JANUAR BIS FEBRUAR": "Januar bis Februar",
    "FEBRUAR BIS MÄRZ": "Februar bis März",
    "LANGER AUSLÄUFER": "Lange Wartezeit",
    "LAUFENDER BETRIEB": "Laufender Betrieb",
    "LESEN": "Lesen",
    "MÜHLENHOF": "Mühlenhof",
    "NAHANSICHT": "Nahansicht",
    "AUS DER FERNE": "Fernansicht",
    "PRODUKT": "Produkt",
    "PROTOKOLL": "Protokoll",
    "PRÜFEN": "Prüfen",
    "SERVICE": "Service",
    "AM TROCKENTISCH": "Am Trockentisch",
    "VERTRIEB": "Vertrieb",
    "VOR DEM START": "Vor dem Start",
    "VOR ORT": "Vor Ort",
    "WESTKAI": "Westkai",
    "WOCHE 1": "Woche 1",
    "WOCHE 6": "Woche 6",
    "WOCHE 12": "Woche 12",
    "WÄHLEN": "Wählen",
    "ZEIGEN": "Zeigen",
    "ZUR FREIGABE": "Zur Freigabe",
    "ZWEITE FARBE": "Zweite Farbe",
    "Das Wachstum hat sich zwei Jahre in Folge beschleunigt.": "Das Wachstum legte zwei Jahre in Folge stärker zu.",
    "Geschäftsführung prüft Marge und Nutzung vor der Ausweitung.": "Vor der Ausweitung prüft die Leitung Marge und Nutzung.",
    "Tom schickt Mira für beide Einrichtungen die Stunden und die Materialkosten.": "Tom meldet Mira Stunden und Materialkosten beider Einrichtungen.",
    "Teileliste vor dem Termin freigeben": "Teileliste vorab freigeben",
    "Ein QR-Code führt am Ort direkt zur passenden Geschichte.": "Der QR-Code öffnet die Geschichte der Station.",
    "Zwei Personen prüfen dieselben Auszüge und halten Abweichungen fest.": "Zwei Personen vergleichen ihre Befunde zu denselben Auszügen.",
    "Abbrüche und fehlende Beobachtungen getrennt dokumentieren.": "Abbrüche und fehlende Beobachtungen getrennt erfassen.",
  };
  const titleInset = 83;
  const titleWidth = 1200 - 2 * titleInset;
  const insetScale = titleWidth / 1104;
  return {
    ...deck,
    headingFont: "Kulinna Pair Preview",
    bodyFont: "Inter",
    slides: deck.slides.map((slide, index) => {
      const regular = index > 0 && (index < deck.slides.length - 1 || deck.id === "present-research");
      const title = regular && slide.objects.find(object =>
        object.role === "heading" && object.w >= 950 && object.y <= 130);
      const hasMetricTitle = deck.id === "present-pitch-kaiwerk" && index === 2;
      const insetContent = Boolean(title) || hasMetricTitle;
      const notes = [];
      const objects = [];
      for (const object of slide.objects) {
        const {type, text = "", x, y, w, h, size, role} = object;
        if (type === "text" && w >= 1000 && y <= 60 && size <= 16 && text.includes("   /   ")) {
          if (/[0-9]/u.test(text)) {
            const subject = text.split("   /   ").at(-1);
            notes.push(subject[0] + subject.slice(1).toLocaleLowerCase("de")
              .replace(/\b(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember)\b/gu,
                month => month[0].toLocaleUpperCase("de") + month.slice(1)));
          }
          continue;
        }
        if (type === "text" && y >= 609 && (text.includes("Fiktives Fallbeispiel") || /^KAIWERK   \/   |^Beispieldaten 2026   ·/u.test(text))) continue;
        if (type === "line") {
          const informationGraphic = deck.id === "present-classroom" && index === 0 ||
            deck.id === "present-team-retro" && index === 1 && y === 483 ||
            deck.id === "present-consulting-growth" && index === 1 && y === 442;
          if (!informationGraphic) continue;
        }
        if (type === "rectangle" && (y === 256 && w === 328 && h === 12 ||
            deck.id === "present-consulting-growth" && index === 0 && x === 0 && w === 18)) continue;
        if (object === title) {
          const titleSize = text.length > 39 ? 38 : 42;
          objects.push({...object, x: titleInset, y: 54, w: titleWidth, h: 134,
            text: text.replace(/\s*\n\s*/gu, " "), size: titleSize, align: "center"});
          continue;
        }
        const styled = type === "text" ? {...object, text: Object.hasOwn(wording, text) ? wording[text] : text,
          align: object.align ?? "left", ...role === "heading" && {bold: true}} : object;
        if (deck.id === "present-portfolio" && index === 0 && role === "heading") styled.size = 57;
        objects.push(insetContent && x >= 48 && x + w <= 1152
          ? {...styled, x: titleInset + (x - 48) * insetScale, w: w * insetScale} : styled);
      }
      if (hasMetricTitle) {
        objects.unshift(xn("Das Geschäftsjahr 2026 in drei Zahlen", titleInset, 54, titleWidth, 134, 40, {align: "center"}));
      }
      return {...slide, objects, notes: [slide.notes, ...notes].filter(Boolean).join("\n\n")};
    }),
  };
}
