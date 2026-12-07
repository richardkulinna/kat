function toolkitOrderedTemplateAreas(areas) {
  const available = new Set(areas);
  const preferred = [...document.querySelectorAll(".workspace-switch [data-workspace]")]
    .map(button => button.dataset.workspace);
  return [...new Set([...preferred, ...areas])].filter(area => available.has(area));
}

function toolkitRefreshTemplateAreas(select, catalog) {
  const selected = select.value;
  for (const option of [...select.options]) if (option.value) option.remove();
  for (const area of toolkitOrderedTemplateAreas(Object.keys(DV))) select.add(new Option(catalog[area].name, area));
  if ([...select.options].some(option => option.value === selected)) select.value = selected;
}

function toolkitRegisterInvoiceTemplates() {
  const create = (kind, title) => () => toolkitInvoiceDraftFile(title, toolkitInvoiceTemplateFormWithLayout(kind));
  const preview = kind => () => toolkitInvoiceTemplateDocumentImage(toolkitInvoiceTemplateSample(kind));
  DV.invoice = [
    {id: "invoice-service", title: "Dienstleistungsrechnung", description: "Leistungspositionen mit Stunden und Pauschale übernehmen.", supportsStandard: false,
      create: create("service", "Dienstleistungsrechnung"), preview: preview("service")},
    {id: "invoice-customer", title: "Musterkunde", description: "Einen Entwurf mit vorbereiteten Kundendaten öffnen.", supportsStandard: false,
      create: create("customer", "Musterkunde"), preview: preview("customer")},
  ];
}

function toolkitInvoiceOpenControl() {
  const button = document.getElementById("invoice-open");
  const input = document.getElementById("invoice-open-file");
  if (!button || !input) return;
  button.addEventListener("click", () => input.click());
  input.addEventListener("change", async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    try {
      if (await Ls.invoice.openFile(file) === false) throw new Error("Die Datei ist kein Kulinna-Rechnungsentwurf.");
    } catch (error) {
      e4(error.message || "Die Datei konnte nicht geöffnet werden.");
    }
  });
}

function toolkitMediaView(dialog, closeButton) {
  closeButton.innerHTML = _t("x");
  closeButton.title = "Medienbibliothek schließen";
  closeButton.firstElementChild.setAttribute("aria-hidden", "true");
  const layouts = [
    ["three", "layout-grid", "3 pro Zeile"],
    ["five", "grid-3x3", "5 pro Zeile"],
    ["six", "grid-2x2", "6 pro Zeile"],
    ["list", "list", "Liste"],
  ];
  const initial = {logos: "five", icons: "six"};
  const button = document.createElement("button");
  button.type = "button";
  button.className = "toolkit-media-view";
  const controls = document.createElement("div");
  controls.className = "toolkit-media-header-actions";
  closeButton.before(controls);
  controls.append(button, closeButton);
  let category = "";
  let index = 0;
  function paint() {
    const [mode, icon, label] = layouts[index];
    const next = layouts[(index + 1) % layouts.length][2];
    dialog.dataset.mediaView = mode;
    button.innerHTML = _t(icon);
    button.firstElementChild.setAttribute("aria-hidden", "true");
    button.setAttribute("aria-label", "Ansicht: " + label + ". Wechseln zu " + next);
    button.title = "Ansicht: " + label;
  }
  button.addEventListener("click", () => {
    index = (index + 1) % layouts.length;
    Cr("media.layout." + category, layouts[index][0]);
    paint();
  });
  return function selectCategory(next) {
    if (category === next) return;
    category = next;
    const mode = vr("media.layout." + category, initial[category] || "three");
    index = Math.max(0, layouts.findIndex(([id]) => id === mode));
    paint();
  };
}

function toolkitMediaListMetadata(card, record, category) {
  const info = [record.category, record.credit?.author, record.credit?.license].filter(Boolean);
  if (category === "icons") info.unshift(record.id);
  if (category === "local") info.push((record.blob?.size ? Math.max(1, Math.round(record.blob.size / 1024)) + " KB" : ""),
    record.blob?.type?.split("/")[1]?.toUpperCase());
  const notes = [...new Set(info.filter(Boolean))].join(" · ");
  if (notes) card.append(sr("small", notes, "toolkit-media-list-meta"));
}

const toolkitFeatureExamples = {
  writer: [
    ["Seitenlayout", "Ein gestaltetes Briefing mit Überschriften öffnen und die Seitenränder anpassen.", "writer-menu-layout", "layout"],
    ["Automatische Quellen", "Ein Bild in den Platzhalter setzen und den Nachweis im Quellenverzeichnis prüfen.", "writer-menu-references", "sources"],
    ["Bilder und Tabellen", "Eine Tabelle mit Zahlen und ein Bild in einem kurzen Bericht bearbeiten.", "writer-menu-insert", "media"],
  ],
  slides: [
    ["Kreative Übergänge", "Zwei Folien mit einem Schiebeübergang von rechts ansehen.", "slides-tab-transitions", "transition"],
    ["Objekte animieren", "Titel und Grafik nacheinander auf einer Folie erscheinen lassen.", "slides-tab-motion", "animation"],
    ["Vortrag proben", "Eine kurze Präsentation mit Notizen und Folienzeiten proben.", "slides-tab-record", "rehearse"],
  ],
  data: [
    ["Formeln", "Plan- und Istwerte in einem Arbeitsblatt berechnen.", "data-tab-formulas", "formulas"],
    ["Diagramme", "Ein Diagramm anhand vorbereiteter Monatswerte erstellen.", "data-tab-charts", "chart"],
    ["Blattlayout", "Eine Tabelle mit Kopfzeile für die Ausgabe einrichten.", "data-tab-view", "layout"],
  ],
  design: [
    ["Zeichenfläche einrichten", "Format und Hintergrund eines vorbereiteten Flyers ändern.", "design-tab-board", "board"],
    ["Medien einsetzen", "Die Bildebene eines Flyers auswählen und ersetzen.", "design-tab-start", "media"],
    ["Grafik ausgeben", "Den Flyer als PNG oder Vektorgrafik exportieren.", "design-tab-file", "export"],
  ],
  motion: [
    ["Effekte", "Die Bewegung zweier vorbereiteter Ebenen abspielen und verändern.", "motion-tab-effects", "effects"],
    ["Bildrate und Dauer", "Die Laufzeit einer Animation am Beispiel abstimmen.", "motion-tab-project", "timing"],
    ["Video ausgeben", "Eine kurze Bewegung als Video oder Einzelbild ausgeben.", "motion-tab-file", "export"],
  ],
  pdf: [
    ["Passagen kommentieren", "Einen kurzen Text markieren und eine Anmerkung ergänzen.", "pdf-tab-annotate", "annotate"],
    ["Seiten organisieren", "Zwei Beispielseiten umsortieren oder eine Seite entnehmen.", "pdf-tab-edit", "pages"],
    ["Bilder einfügen", "Eine freie Fläche auf der PDF-Seite mit einem Bild füllen.", "pdf-tab-media", "media"],
  ],
  text: [
    ["Code bearbeiten", "Eine JavaScript-Funktion ändern und die Ausgabe im Beispiel anpassen.", "text-tab-home", "code"],
    ["Editoransicht", "Umbrüche und Zeilennummern an einer längeren Codezeile prüfen.", "text-tab-view", "view"],
    ["Quellen belegen", "Einem Markdown-Text einen Quellenbeleg hinzufügen.", "text-tab-references", "sources"],
  ],
  references: [
    ["Literatur erfassen", "Die vorbereiteten Angaben eines Buches ergänzen.", "refs-new", "book"],
    ["Bildquellen", "Urheber, Titel und Herkunft einer Beispielgrafik erfassen.", "refs-new-graphic", "graphic"],
    ["Literaturangabe kopieren", "Eine Beispielquelle erfassen und die Zitierweise wechseln.", "refs-new", "citation"],
  ],
  invoice: [
    ["Rechnung vorbereiten", "Zwei Leistungspositionen übernehmen und Beträge anpassen.", "invoice-new", "service"],
    ["Kundendaten übernehmen", "Eine Rechnung mit einem vorbereiteten Kunden öffnen.", "invoice-new", "customer"],
    ["Umsatzsteuer prüfen", "Nettobeträge und Umsatzsteuer an Beispielpositionen vergleichen.", "invoice-new", "tax"],
  ],
};

function toolkitWriterExample(kind) {
  if (kind === "layout") return vet("writer");
  const title = kind === "sources" ? "Automatische Quellen" : "Bericht mit Abbildungen";
  const picture = Xi();
  const figure = {type: "image", attrs: {src: picture.src, alt: picture.alt, frameShape: picture.frameShape,
    imageFit: picture.imageFit, width: 420, height: 236, placeholder: kind === "sources"}};
  const intro = kind === "sources" ?
    "Füg ein Bild ein. Wenn du es mit Quellenangabe einsetzt, wird die Quelle automatisch hinzugefügt." :
    "Bearbeite die Tabelle oder platziere rechts davon eine eigene Abbildung.";
  const content = [hc(1, title), figure, Mi(intro)];
  if (kind === "sources") {
    content.push({type: "paragraph", content: [
      {type: "text", text: "Als Beispiel ist diese Quelle bereits eingetragen: "},
      {type: "citation", attrs: {sourceId: "toolkit-example-stadtlabor",
        fallback: {id: "toolkit-example-stadtlabor", type: "report", title: "Einladung zum Stadtlabor (Beispielquelle)",
          author: [{literal: "Stadtlabor"}], issued: {"date-parts": [[2026]]}}}},
    ]});
  } else content.push(lE(["Monat", "Besuche"], [["Mai", "164"], ["Juni", "193"]], [200, 200]));
  return new File([JSON.stringify({format: "kulinna-writer", version: 1, title, presentation: {}, content: {type: "doc", content}})],
    title + ".kwrite", {type: "application/json"});
}

function toolkitSlidesExample(kind) {
  const deck = xD();
  const title = kind === "transition" ? "Kreative Übergänge" : kind === "animation" ? "Objekte animieren" : "Vortrag proben";
  const slides = [
    {name: "Stadtlabor", description: "Drei Ideen für eine lebendige Nachbarschaft", color: "#0f1728", ink: "#f8fafb",
      objects: [["ellipse", "#7d67fc", 755, 115, 290, 290], ["rectangle", "#04dea6", 850, 330, 220, 100]]},
    {name: "Eine Idee weiter", description: "Mehr Raum zum Lesen und Austauschen", color: "#f8fafb", ink: "#0f1728",
      objects: [["rectangle", "#0c7ffb", 740, 330, 52, 140], ["rectangle", "#fb0c7f", 820, 245, 52, 225],
        ["rectangle", "#7d67fc", 900, 165, 52, 305]]},
  ];
  deck.title = title;
  deck.slides = slides.map((slide, index) => {
    const frame = vx("blank", deck.theme, 675, deck.standard);
    frame.background = slide.color;
    frame.objects = [
      {type: "text", role: "heading", text: slide.name, x: 90, y: 170, w: 630, h: 140, size: 78, color: slide.ink, bold: true},
      {type: "text", text: slide.description, x: 95, y: 320, w: 530, h: 110, size: 38, color: slide.ink},
      ...slide.objects.map(([type, fill, x, y, w, h]) => ({type, fill, x, y, w, h})),
    ].map((object, position) => Ss({
      ...object,
      ...(kind === "animation" && {entrance: {preset: position < 2 ? "left" : "rise", duration: 450, delay: position * 160}}),
    }));
    if (index && kind === "transition") frame.motion = xb({transition: "push", duration: 780});
    if (kind === "rehearse") frame.notes = index ? "Die nächste Etappe in zwei Sätzen erklären." : "Die Ausgangsfrage stellen und eine kurze Pause einlegen.";
    return frame;
  });
  return new File([JSON.stringify({format: "kulinna-slides", version: 1, deck})], title + ".kpres", {type: "application/json"});
}

async function toolkitPdfExample(kind) {
  const {PDFDocument, rgb} = await Promise.resolve().then(() => (eP(), oBe));
  const pdf = await PDFDocument.create();
  const title = {annotate: "Lesen und kommentieren", pages: "Zwei Seiten ordnen", media: "Eine Abbildung ergänzen"}[kind];
  pdf.setTitle(title);
  const labels = kind === "pages" ? ["Planung", "Umsetzung"] : [title];
  for (const [index, label] of labels.entries()) {
    const sheet = pdf.addPage([595, 842]);
    sheet.drawText(label, {x: 54, y: 750, size: 26, color: rgb(.1, .14, .22)});
    const text = kind === "pages" ? "Benenne diese Seite oder schiebe sie an eine andere Position." :
      kind === "media" ? "Hier ist Platz für eine Abbildung." : "Diese Passage ist der Ausgangspunkt für deine erste Anmerkung.";
    sheet.drawText(text, {x: 54, y: 710, size: 13, color: rgb(.1, .14, .22)});
    if (kind === "media") sheet.drawRectangle({x: 54, y: 420, width: 430, height: 240, color: rgb(.94, .96, .98)});
    sheet.drawText(String(index + 1), {x: 54, y: 55, size: 12, color: rgb(.25, .3, .4)});
  }
  return new File([await pdf.save()], title + ".pdf", {type: "application/pdf"});
}

function toolkitCodeExample(kind) {
  if (kind === "sources") return new File([
    "# Stadtlabor\n\nKurze Notiz zur Recherche. Füge hier einen Quellenbeleg hinzu.\n\n## Ergebnisse\n\nDrei Quartiere im Vergleich.\n"
  ], "Stadtlabor.md", {type: "text/markdown"});
  const text = [
    "const projekte = [",
    '  { titel: "Lesegarten", mitwirkende: 12, bereit: true },',
    '  { titel: "Tauschregal", mitwirkende: 8, bereit: false },',
    '  { titel: "Werkstatt", mitwirkende: 19, bereit: true },',
    "];",
    "",
    "function zusammenfassung(liste) {",
    "  return liste.filter(({ bereit }) => bereit).map(({ titel, mitwirkende }) => `${titel} hat ${mitwirkende} Teilnehmende.`).join(\"\\n\");",
    "}",
    "",
    "console.log(zusammenfassung(projekte));",
  ].join("\n");
  return new File([text], kind === "view" ? "Zeilenumbruch.js" : "Stadtlabor.js", {type: "text/javascript"});
}

async function toolkitReferencesExample(kind) {
  us("references", {focus: false});
  document.getElementById("refs-ribbon-library").click();
  if (!await bC()) return;
  const graphic = kind === "graphic";
  const csl = {
    type: graphic ? "graphic" : "book",
    title: graphic ? "Farbskizze zum Stadtlabor" : "Ein Handbuch für offene Werkstätten",
    author: [{family: "Muster", given: "Nina"}],
    issued: {"date-parts": [[2026]]},
    ...(graphic ? {} : {publisher: "Beispielverlag"}),
  };
  Uat(graphic ? {csl, thumbnail: Cv(PFe[0].id), notes: "Illustration aus Bildmotive. Ergänze eine nachvollziehbare Angabe zur Herkunft."} : {csl});
  if (kind === "citation") document.getElementById("refs-preview-style").focus();
}

function toolkitInvoiceFeatureImage(kind) {
  const motifs = {
    service: '<path d="M66 31h52m-52 10h34m-34 10h46m-46 10h34" stroke="#0f1728" stroke-width="3"/><path d="M66 71h50" stroke="#fba529" stroke-width="4"/>',
    customer: '<circle cx="92" cy="43" r="10" fill="#7d67fc"/><path d="M75 66c4-17 30-17 34 0zm2 6h31v4H77z" fill="#0f1728"/>',
    tax: '<path d="M72 65h9v12h-9zm15-11h9v23h-9zm15-13h9v36h-9z" fill="#fba529"/><path d="M66 34h30" stroke="#0f1728" stroke-width="3"/>',
  };
  const art = '<svg xmlns="http://www.w3.org/2000/svg" width="184" height="100" viewBox="0 0 184 100">' +
    '<rect width="184" height="100" fill="#0f1728"/><path d="M59 16h66v70l-7-5-7 5-7-5-7 5-7-5-7 5-7-5-7 5-4-4-6 4z" fill="#f8fafb"/>' +
    motifs[kind] + '</svg>';
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(art);
}

async function toolkitOpenFeatureExample(area, [title, , tab, kind]) {
  if (area === "references") {
    return toolkitReferencesExample(kind);
  }
  let file;
  if (area === "writer") file = toolkitWriterExample(kind);
  if (area === "slides") file = toolkitSlidesExample(kind);
  if (area === "data") file = kind === "chart" ? new File([
    "Monat;Besuche;Ausleihen\nApril;135;61\nMai;164;80\nJuni;193;113\nJuli;226;145"
  ], "Besuche.csv", {type: "text/csv"}) : vet("data");
  if (area === "design") file = vet("design");
  if (area === "motion") file = ZGt();
  if (area === "pdf") file = await toolkitPdfExample(kind);
  if (area === "text") file = toolkitCodeExample(kind);
  if (area === "invoice") {
    const form = toolkitInvoiceTemplateForm(kind);
    if (kind === "tax") form.items[1].rate = "7";
    file = toolkitInvoiceDraftFile(title, form);
  }
  await UY[area];
  if (!file || await Ls[area].openFile(file, {recoveredDirty: true}) === false) throw new Error("Das Beispiel konnte nicht geöffnet werden.");
  us(area, {focus: false});
  if (area === "slides" && kind === "transition") document.querySelector("#slides-thumbnails [aria-label='Folie 2']")?.click();
  if (area !== "invoice") document.getElementById(tab)?.click();
  else document.querySelector("#invoice-editor [data-invoice-field='recipientName']")?.focus({preventScroll: true});
}

function toolkitExampleCards(area, section) {
  const rail = section?.querySelector(".overview-feature-rail");
  if (!rail) return;
  const cards = (toolkitFeatureExamples[area] || []).map(example => {
    const [title, description, tab, kind] = example;
    const button = document.createElement("button");
    button.className = "toolkit-overview-feature";
    button.type = "button";
    const poster = document.createElement("img");
    poster.src = area === "invoice" ? toolkitInvoiceFeatureImage(kind) : get(area, tab);
    poster.alt = "";
    const copy = document.createElement("span");
    copy.className = "toolkit-overview-feature-copy";
    const name = document.createElement("strong");
    name.textContent = title;
    const detail = document.createElement("small");
    detail.textContent = description;
    copy.append(name, detail);
    button.append(poster, copy);
    button.insertAdjacentHTML("beforeend", _t("arrow-right"));
    button.lastElementChild.setAttribute("aria-hidden", "true");
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await toolkitOpenFeatureExample(area, example);
      } catch (error) {
        e4(error.message || "Das Beispiel konnte nicht geöffnet werden.");
      } finally {
        button.disabled = false;
      }
    });
    return button;
  });
  rail.replaceChildren(...cards);
}
