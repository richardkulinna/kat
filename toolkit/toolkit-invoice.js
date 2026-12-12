const toolkitInvoiceKey = "invoice-register-v1";
const toolkitInvoicePublisher = "kulinna.art";
const toolkitEuros = new Intl.NumberFormat("de-DE", {style: "currency", currency: "EUR"});
const toolkitInvoiceMoney = cents => toolkitEuros.format(cents / 100);
const toolkitInvoiceCalendar = new Intl.DateTimeFormat("sv-SE", {year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Europe/Berlin"});
const toolkitInvoiceDate = () => toolkitInvoiceCalendar.format(new Date());
const toolkitInvoiceStatus = new Intl.DateTimeFormat("de-DE", {dateStyle: "medium", timeZone: "UTC"});
const toolkitFormatDate = iso => iso ? toolkitInvoiceStatus.format(new Date(iso + "T00:00:00Z")) : "–";
const toolkitInvoiceFields = [
  ["issuerName", "Name des Ausstellers", 130], ["issuerAddress", "Anschrift des Ausstellers", 300, "textarea"],
  ["taxNumber", "Steuernummer oder USt-IdNr.", 36], ["iban", "IBAN für die Überweisung", 38],
  ["recipientName", "Kunde", 130], ["recipientAddress", "Anschrift des Kunden", 300, "textarea"],
  ["service", "Leistungsdatum oder Leistungszeitraum", 100], ["due", "Zahlbar bis", 0, "date"],
];
const toolkitInvoiceDraftExamples = {
  issuerName: "Studio Beispiel GmbH", issuerAddress: "Breite Straße 12, 38855 Wernigerode",
  taxNumber: "DE123456789", iban: "DE00 0000 0000 0000 0000 00",
  recipientName: "Büro Muster", recipientAddress: "Markt 4, 38855 Wernigerode",
  service: "1.–15. Dezember 2026", description: "Entwurf und Gestaltung", quantity: "2",
  unit: "Std.", price: "85,00", reductionTerms: "2 % Skonto bei Zahlung innerhalb von 10 Tagen",
};
const toolkitInvoiceCompanyFields = [
  ["issuerName", "Firma", 130], ["owner", "Inhaber / Geschäftsführung", 130],
  ["issuerAddress", "Anschrift", 300, "textarea"], ["iban", "IBAN", 38],
  ["bic", "BIC", 11], ["taxNumber", "Steuernummer", 36], ["vatId", "USt-IdNr.", 36],
];
const toolkitInvoiceMasterTabs = {
  customers: ["Kundenübersicht", "users", "Kunde", "Kunde hinzufügen"],
  projects: ["Projektübersicht", "folder", "Projekt", "Projekt hinzufügen"],
  companies: ["Unternehmensdaten", "building-2", "Unternehmen", "Unternehmen hinzufügen"],
  banks: ["Bankverbindungen", "landmark", "Bankverbindung", "Bankverbindung hinzufügen"],
  templates: ["Rechnungsvorlagen", "layout-template", "Rechnungsvorlage", "Vorlage hinzufügen"],
};

const toolkitInvoiceAddressFields = [
  ["street", "Straße", "Breite Straße", 100],
  ["number", "Hausnummer", "12a", 16],
  ["addressLine", "Adresszusatz", "2. Obergeschoss", 50],
  ["addressLine2", "Weitere Adresszeile", "Haus B", 50],
  ["postalCode", "Postleitzahl", "38855", 16],
  ["city", "Ort", "Wernigerode", 70],
  ["country", "Land", "Deutschland", 48],
];
const toolkitInvoiceContactFields = [
  ["contactName", "Kontaktperson", "Mara Beispiel", 130],
  ["email", "E-Mail", "mara@beispiel.de", 160, "email"],
  ["phone", "Telefon", "+49 3943 123456", 40, "tel"],
];
const toolkitInvoiceTaxFields = [
  ["taxNumber", "Steuernummer", "12/345/67890", 36],
  ["vatId", "USt-IdNr.", "DE123456789", 36],
];

const toolkitInvoiceElectronicFields = [
  ["endpointId", "Elektronische Adresse", "rechnung@beispiel.de", 120],
  ["endpointScheme", "Adressschema", "EM", 8],
];
const toolkitInvoiceCountryCodeField = ["countryCode", "Ländercode (ISO)", "DE", 2];

const toolkitInvoiceMasterGroups = {
  customers: [
    ["Kundendaten", [
      ["name", "Name oder Firma", "Studio Beispiel", 130, "text", true],
      ["customerNumber", "Kundennummer", "KD-1042", 40],
      ["recipientType", "Empfängertyp", "", 16, [
        ["", "Keine Vorgabe"], ["business", "Unternehmen (Deutschland)"], ["private", "Privatperson (Deutschland)"],
        ["other", "Öffentlicher Auftraggeber, Ausland oder Sonderfall"],
      ]],
    ]],
    ["Anschrift", [...toolkitInvoiceAddressFields, toolkitInvoiceCountryCodeField]],
    ["Kontakt", toolkitInvoiceContactFields],
    ["Steuern und Zahlung", [
      ...toolkitInvoiceTaxFields,
      ["paymentDays", "Zahlungsfrist in Tagen", "14", 3, "number"],
      ["reference", "Bestellreferenz", "PO-1234", 100],
    ]],
    ["E-Rechnung", [
      ...toolkitInvoiceElectronicFields,
      ["buyerReference", "Käuferreferenz oder Leitweg-ID", "991-12345-67", 120],
    ]],
  ],
  projects: [
    ["Projektdaten", [
      ["name", "Projektname", "Relaunch Unternehmenswebsite", 130, "text", true],
      ["code", "Projektcode", "WEB-2026-01", 40],
      ["customerId", "Kunde", "", 80, "customers", true],
      ["status", "Projektstatus", "", 16, [["active", "Aktiv"], ["planned", "Geplant"], ["completed", "Abgeschlossen"]]],
    ]],
    ["Leistung und Abrechnung", [
      ["description", "Standardleistung", "Gestaltung und Umsetzung der Website", 160],
      ["rate", "Nettopreis in Euro", "85,00", 9],
      ["unit", "Abrechnungseinheit", "", 8, [["Std.", "Stunde"], ["Tag", "Tag"], ["Stk.", "Stück"]]],
    ]],
  ],
  companies: [
    ["Unternehmen", [
      ["name", "Unternehmensname", "Studio Beispiel", 130, "text", true],
      ["legalForm", "Rechtsform", "GmbH", 29],
      ["owner", "Inhaber oder Geschäftsführung", "Mara Beispiel", 130],
    ]],
    ["Anschrift", [...toolkitInvoiceAddressFields, toolkitInvoiceCountryCodeField]],
    ["Kontakt", toolkitInvoiceContactFields],
    ["Steuern und Register", [
      ...toolkitInvoiceTaxFields,
      ["registry", "Registergericht und Registernummer", "Amtsgericht Stendal, HRB 12345", 110],
    ]],
    ["E-Rechnung", [
      ...toolkitInvoiceElectronicFields,
      ["sellerIdentifier", "Verkäuferkennung / Lieferantennummer für XRechnung", "LIEF-1042", 100],
      ["registrationId", "Registernummer für XRechnung", "HRB 12345", 100],
    ]],
  ],
  banks: [
    ["Kontodaten", [
      ["name", "Kontobezeichnung", "Geschäftskonto", 130, "text", true],
      ["companyId", "Unternehmen", "", 80, "companies"],
      ["holder", "Kontoinhaber", "Studio Beispiel GmbH", 130],
    ]],
    ["Bank und Überweisung", [
      ["bank", "Bank", "Beispielbank", 130],
      ["iban", "IBAN", "DE00 0000 0000 0000 0000 00", 38, "text", true],
      ["bic", "BIC", "BEISDE00XXX", 11],
    ]],
  ],
  templates: [["", [["name", "Vorlagenname", "Standardrechnung", 130, "text", true]]]],
};
const toolkitInvoiceMasterFields = Object.fromEntries(Object.entries(toolkitInvoiceMasterGroups)
  .map(([kind, groups]) => [kind, groups.flatMap(([, fields]) => fields)]));

const toolkitInvoiceBlockTitles = {
  details: "Rechnungsdaten", issuer: "Aussteller", recipient: "Rechnungsempfänger",
  services: "Leistungen", totals: "Rechnungsbetrag", bank: "Überweisung", retention: "Aufbewahrung", notes: "Weitere Hinweise",
};
const toolkitInvoiceDefaultLayout = {
  order: Object.keys(toolkitInvoiceBlockTitles), accent: "#193046", font: "Helvetica", density: "normal",
  heading: "left", margin: "normal", logo: "",
};
const toolkitInvoiceRelations = {
  company: "companies", bank: "banks", customer: "customers", project: "projects", template: "templates",
};

const toolkitInvoicePage = {width: 595.28, height: 841.89, inset: 18, bottom: 790};
const toolkitInvoiceFonts = [["Helvetica", "Helvetica"], ["TimesRoman", "Times"], ["Courier", "Courier"], ["Custom", "Eigene Schrift"]];
const toolkitInvoiceEditorialBlocks = {
  title: "Rechnungstitel", logo: "Firmenlogo", recipient: "Rechnungsempfänger",
  details: "Rechnungsdaten", issuer: "Aussteller", services: "Positionstabelle",
  totals: "Rechnungsbetrag", bank: "Überweisung", retention: "Aufbewahrung", notes: "Weitere Hinweise",
};
const toolkitInvoiceEditorialGeometry = {
  title: [38, 42, 370, 40], logo: [419, 36, 138, 50],
  recipient: [38, 105, 235, 124], details: [302, 105, 255, 124],
  issuer: [38, 239, 519, 116], services: [38, 369, 519, 169],
  totals: [302, 549, 255, 112], bank: [38, 549, 244, 103],
  retention: [38, 742, 519, 48], notes: [38, 675, 519, 60],
};
const toolkitInvoiceCustomFontLimit = 1024 * 1024;

function toolkitInvoiceBound(value, minimum, maximum, fallback) {
  return typeof value === "number" && Number.isFinite(value) ?
    Math.min(maximum, Math.max(minimum, Math.round(value * 100) / 100)) : fallback;
}

function toolkitInvoiceCustomFonts(source) {
  const validFace = data => typeof data === "string" && data.length <= 1_398_132 &&
    /^data:font\/(?:ttf|otf);base64,[A-Za-z0-9+/]+={0,2}$/u.test(data);
  if (!validFace(source?.regular)) return null;
  return {name: typeof source.name === "string" ? source.name.trim().slice(0, 100) : "",
    regular: source.regular, bold: validFace(source.bold) ? source.bold : ""};
}

let toolkitInvoiceBundledFontCache;

function toolkitInvoiceBundledFonts() {
  if (toolkitInvoiceBundledFontCache) return toolkitInvoiceBundledFontCache;
  const fonts = new Map();
  if (typeof document === "undefined") return fonts;
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of rules) {
      if (rule.type !== CSSRule.FONT_FACE_RULE) continue;
      const style = rule.style;
      if (style.getPropertyValue("font-style").trim() === "italic") continue;
      const family = style.getPropertyValue("font-family").trim().replace(/^["']|["']$/gu, "");
      if (!/^[\p{L}\p{N} ._'()-]{1,110}$/u.test(family)) continue;
      const source = /data:font\/(?:ttf|otf|woff2?);base64,[A-Za-z0-9+/]+={0,2}/u.exec(style.getPropertyValue("src"))?.[0];
      if (!source) continue;
      const weight = Number.parseInt(style.getPropertyValue("font-weight"), 10) || 400;
      const key = family.toLowerCase();
      if (!fonts.has(key)) fonts.set(key, {family, faces: []});
      fonts.get(key).faces.push({source, weight});
    }
  }
  toolkitInvoiceBundledFontCache = fonts;
  return fonts;
}

function toolkitInvoiceBundledFont(name) {
  return typeof name === "string" ? toolkitInvoiceBundledFonts().get(name.toLowerCase()) : undefined;
}

function toolkitInvoiceFontChoices() {
  return [...toolkitInvoiceFonts, ...[...toolkitInvoiceBundledFonts().values()]
    .map(({family}) => [family, family]).sort((a, b) => a[0].localeCompare(b[0], "de"))];
}

function toolkitInvoiceValidFont(value, customFont) {
  if (value === "Custom") return Boolean(customFont);
  return toolkitInvoiceFonts.some(([font]) => font === value) || Boolean(value && toolkitInvoiceBundledFont(value));
}

const toolkitInvoiceGridSteps = [5, 10, 15, 20, 25, 30];
const toolkitInvoiceResizeEdges = {
  nw: [-1, -1], n: [0, -1], ne: [1, -1],
  e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0],
};

function toolkitInvoiceRotation(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.round((((value + 180) % 360 + 360) % 360 - 180) * 100) / 100;
}

function toolkitInvoiceGrid(value) {
  return {enabled: value?.enabled === true, spacing: toolkitInvoiceGridSteps.includes(value?.spacing) ? value.spacing : 10};
}

function toolkitInvoiceBoxMinimum(key, type) {
  return {width: key === "services" ? 280 : 24, height: type === "rule" ? 2 : 16};
}

function toolkitInvoiceTurn(dx, dy, angle) {
  const radians = angle * Math.PI / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  return [dx * cosine - dy * sine, dx * sine + dy * cosine];
}

function toolkitInvoicePivot(box) {
  return {rotation: box.rotation ?? 0, pivotX: box.x + box.width / 2, pivotY: box.y + box.height / 2};
}

function toolkitInvoicePoint(x, y, transform) {
  if (!transform?.rotation) return [x, y];
  const {pivotX, pivotY, rotation} = transform;
  const [dx, dy] = toolkitInvoiceTurn(x - pivotX, y - pivotY, rotation);
  return [pivotX + dx, pivotY + dy];
}

function toolkitInvoiceTransformedBounds({x, y, width, height}, transform) {
  return [[x, y], [x + width, y], [x + width, y + height], [x, y + height]].map(
    ([left, top]) => toolkitInvoicePoint(left, top, transform));
}

function toolkitInvoiceOverlap(first, second) {
  // Adjacent edges do not cover one another. Test axes from both oriented rectangles.
  for (const shape of [first, second]) {
    for (const end of [1, 3]) {
      const dx = shape[end][0] - shape[0][0];
      const dy = shape[end][1] - shape[0][1];
      const length = Math.hypot(dx, dy);
      if (!length) continue;
      const projection = ([x, y]) => (x * dx + y * dy) / length;
      const a = first.map(projection);
      const b = second.map(projection);
      if (Math.max(...a) <= Math.min(...b) + .5 || Math.max(...b) <= Math.min(...a) + .5) return false;
    }
  }
  return true;
}

function toolkitInvoiceResize(box, key, dir, dx, dy, spacing, keepRatio = false) {
  const [sideX, sideY] = dir;
  const [localX, localY] = toolkitInvoiceTurn(dx, dy, -box.rotation);
  const minimum = toolkitInvoiceBoxMinimum(key, box.type);
  const snapDimension = value => spacing ? Math.round(value / spacing) * spacing : Math.round(value * 100) / 100;
  let width = sideX ? Math.max(minimum.width, snapDimension(box.width + sideX * localX)) : box.width;
  let height = sideY ? Math.max(minimum.height, snapDimension(box.height + sideY * localY)) : box.height;
  if (keepRatio) {
    const factorX = width / box.width;
    const factorY = height / box.height;
    const factor = Math.max(minimum.width / box.width, minimum.height / box.height,
      Math.abs(factorX - 1) >= Math.abs(factorY - 1) ? factorX : factorY);
    width = factor * box.width;
    height = factor * box.height;
  }
  const {inset, width: pageWidth, bottom} = toolkitInvoicePage;
  function geometry(w, h) {
    // Keep the opposite edge or corner fixed in page coordinates, even after rotation.
    const [offsetX, offsetY] = toolkitInvoiceTurn(sideX * (w - box.width) / 2, sideY * (h - box.height) / 2, box.rotation);
    return {x: box.x + offsetX + (box.width - w) / 2, y: box.y + offsetY + (box.height - h) / 2, width: w, height: h};
  }
  const fits = ({x, y, width, height}) => x >= inset - .001 && y >= inset - .001 && x + width <= pageWidth - inset + .001 && y + height <= bottom + .001;
  const proposed = geometry(width, height);
  if (fits(proposed)) return proposed;
  let lower = 0;
  let upper = 1;
  for (let iteration = 0; iteration < 16; iteration++) {
    const ratio = (lower + upper) / 2;
    if (fits(geometry(box.width + (width - box.width) * ratio, box.height + (height - box.height) * ratio))) lower = ratio;
    else upper = ratio;
  }
  return geometry(box.width + (width - box.width) * lower, box.height + (height - box.height) * lower);
}

function toolkitInvoiceEditorialBox(source, key, customFont) {
  const {width: pageWidth, inset, bottom} = toolkitInvoicePage;
  const [initialX, initialY, initialWidth, initialHeight] = toolkitInvoiceEditorialGeometry[key] ?? [38, 772, 162, 18];
  const {width: minimumWidth, height: minHeight} = toolkitInvoiceBoxMinimum(key, source?.type);
  const x = toolkitInvoiceBound(source?.x, inset, pageWidth - inset - minimumWidth, initialX);
  const y = toolkitInvoiceBound(source?.y, inset, bottom - minHeight, initialY);
  return {
    x, y, rotation: toolkitInvoiceRotation(source?.rotation), keepAspect: source?.keepAspect === true,
    ...(typeof source?.group === "string" && /^[a-z0-9-]{5,80}$/iu.test(source.group) && {group:source.group}),
    width: toolkitInvoiceBound(source?.width, minimumWidth, pageWidth - inset - x, Math.min(initialWidth, pageWidth - inset - x)),
    height: toolkitInvoiceBound(source?.height, minHeight, bottom - y, Math.min(initialHeight, bottom - y)),
    font: toolkitInvoiceValidFont(source?.font, customFont) ? source.font : "",
    fontSize: toolkitInvoiceBound(source?.fontSize, 7, 42, key === "title" ? 22 : key === "totals" ? 12 : 10),
    ...(["regular", "bold"].includes(source?.weight) && {weight: source.weight}),
    color: /^#[\da-f]{6}$/iu.test(source?.color ?? "") ? source.color : "",
    lineHeight: toolkitInvoiceBound(source?.lineHeight, 1.05, 2.2, 1.28),
    padding: toolkitInvoiceBound(source?.padding, 0, 14, 2),
    align: ["left", "center", "right"].includes(source?.align) ? source.align :
      ["totals", "logo"].includes(key) ? "right" : "left",
    showHeading: source?.showHeading === true || (source?.showHeading === undefined && ["details", "bank", "retention", "notes"].includes(key)),
  };
}

function toolkitInvoiceEditorial(source, customFont) {
  if (!source || typeof source !== "object" || Array.isArray(source)) return null;
  const blocks = Object.fromEntries(Object.keys(toolkitInvoiceEditorialBlocks).map(key =>
    [key, toolkitInvoiceEditorialBox(source.blocks?.[key], key, customFont)]));
  const decorations = [];
  const ids = new Set();
  for (const decoration of Array.isArray(source.decorations) ? source.decorations.slice(0, 12) : []) {
    if (!/^[a-z0-9-]{5,80}$/iu.test(decoration?.id ?? "") || ids.has(decoration.id) || !["rule", "text"].includes(decoration.type)) continue;
    ids.add(decoration.id);
    decorations.push({...toolkitInvoiceEditorialBox(decoration, decoration.id, customFont),
      id: decoration.id, type: decoration.type, text: decoration.type === "text" ? String(decoration.text ?? "").slice(0, 240) : ""});
  }
  return {blocks, decorations, grid: toolkitInvoiceGrid(source.grid)};
}

function toolkitInvoiceEditorialStart(layout) {
  const initial = toolkitInvoiceEditorial({}, layout.customFont);
  if (layout.heading === "right") {
    initial.blocks.title = {...initial.blocks.title, x: 187, align: "right"};
    initial.blocks.logo = {...initial.blocks.logo, x: 38, align: "left"};
  }
  if (layout.density === "compact") for (const block of Object.values(initial.blocks)) block.lineHeight = 1.12;
  if (layout.margin === "wide") {
    const difference = 18;
    const scale = (519 - difference * 2) / 519;
    for (const block of Object.values(initial.blocks)) {
      block.x = 38 + difference + (block.x - 38) * scale;
      block.width *= scale;
    }
  }
  return initial;
}

function toolkitInvoiceFontBytes(source) {
  return Uint8Array.from(atob(source.split(",", 2)[1]), char => char.charCodeAt(0));
}

const toolkitInvoicePdfFontkit = {
  create(bytes) {
    const font = toolkitInvoiceFontkit.create(bytes);
    if (String.fromCharCode(...bytes.subarray(0, 4)) !== "wOF2") return font;
    const createSubset = font.createSubset.bind(font);
    font.createSubset = () => {
      const subset = createSubset();
      if (!subset.glyphEncoder) return subset;
      // FontKit 1.1 cannot copy composite bytes out of a transformed WOFF2 glyf table.
      // It can rebuild a TrueType subset from the decoded glyph outlines.
      subset._addGlyph = function addWoffGlyph(id) {
        const glyph = this.font.getGlyph(id);
        const outline = glyph.path;
        const data = outline.commands.length ? this.glyphEncoder.encodeSimple(outline) : this.font._getTableStream("glyf").readBuffer(0);
        this.glyf.push(data);
        this.loca.offsets.push(this.offset);
        this.hmtx.metrics.push({advance: glyph.advanceWidth, bearing: glyph._getMetrics().leftBearing});
        this.offset += data.length;
        return this.glyf.length - 1;
      };
      return subset;
    };
    return font;
  },
};

async function toolkitInvoiceFaces(pdf, standard, layout) {
  const familyNames = new Set(["Helvetica", layout.font]);
  for (const block of [...Object.values(layout.editorial?.blocks ?? {}), ...layout.editorial?.decorations ?? []]) {
    if (block.font) familyNames.add(block.font);
  }
  const embedded = new Map();
  const faces = {};
  async function embed(source) {
    if (!embedded.has(source)) {
      if (typeof toolkitInvoiceFontkit === "undefined") throw new Error("Eigene Schriften sind in dieser Installation nicht verfügbar.");
      pdf.registerFontkit(toolkitInvoicePdfFontkit);
      embedded.set(source, pdf.embedFont(toolkitInvoiceFontBytes(source), {subset: true}));
    }
    return embedded.get(source);
  }
  for (const family of familyNames) {
    const bundled = toolkitInvoiceBundledFont(family);
    if (family === "Custom" || bundled) {
      const weights = bundled?.faces;
      const nearest = target => weights.reduce((best, face) =>
        Math.abs(face.weight - target) < Math.abs(best.weight - target) ? face : best).source;
      const regular = weights ? nearest(400) : layout.customFont.regular;
      const bold = weights ? nearest(700) : layout.customFont.bold || regular;
      try { faces[family] = {normal: await embed(regular), bold: await embed(bold)}; }
      catch { throw new Error("Die Schrift „" + (bundled?.family ?? layout.customFont.name) + "“ konnte nicht eingebettet werden."); }
    } else faces[family] = {normal: await pdf.embedFont(standard[family]), bold: await pdf.embedFont(standard[family + "Bold"])};
  }
  return faces;
}

function toolkitInvoiceLayout(layout = {}) {
  const customFont = toolkitInvoiceCustomFonts(layout?.customFont);
  const editorial = toolkitInvoiceEditorial(layout?.editorial, customFont);
  const validOrder = Array.isArray(layout?.order) ? layout.order.filter(key => Object.hasOwn(toolkitInvoiceBlockTitles, key)) : [];
  const logo = toolkitInvoiceLogoData(layout?.logo);
  const logoMode = (["inherit", "none"].includes(layout?.logoMode) || layout?.logoMode === "template" && logo)
    ? layout.logoMode : logo ? "template" : "inherit";
  return {
    order: [...new Set([...validOrder, ...toolkitInvoiceDefaultLayout.order])],
    accent: typeof layout?.accent === "string" && /^#[\da-f]{6}$/iu.test(layout.accent) ? layout.accent : toolkitInvoiceDefaultLayout.accent,
    font: toolkitInvoiceValidFont(layout?.font, customFont) ? layout.font : "Helvetica",
    density: layout?.density === "compact" ? "compact" : "normal",
    heading: layout?.heading === "right" ? "right" : "left",
    logoMode,
    ...(customFont && {customFont}), ...(editorial && {editorial}),
    ...(layout?.standard && typeof Xr === "function" && {standard: Xr(layout.standard)}),
    margin: layout?.margin === "wide" ? "wide" : "normal",
    defaultNotes: toolkitInvoiceTextInput(layout?.defaultNotes, 500),
    defaultTaxMode: ["regular", "small-business"].includes(layout?.defaultTaxMode) ? layout.defaultTaxMode : "",
    smallBusinessText: toolkitInvoiceTextInput(layout?.smallBusinessText, 230),
    logo,
  };
}

function toolkitInvoiceLogoData(value) {
  const prefix = "data:image/png;base64,";
  if (typeof value !== "string" || value.length < prefix.length + 32 || value.length > 64000 ||
      !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/u.test(value)) return "";
  const header = atob(value.slice(prefix.length, prefix.length + 32));
  if (!header.startsWith("\x89PNG\r\n\x1a\n") || header.slice(12, 16) !== "IHDR") return "";
  const dimension = offset => Array.from(header.slice(offset, offset + 4))
    .reduce((length, byte) => length * 256 + byte.charCodeAt(0), 0);
  const width = dimension(16);
  const height = dimension(20);
  return width > 0 && width <= 320 && height > 0 && height <= 320 ? value : "";
}

async function toolkitInvoiceNormalizeLogo(file) {
  if (file.size > 5 * 1024 * 1024) throw new Error("Wähle ein PNG-, JPEG- oder WebP-Bild bis 5 MB.");
  const header = Array.from(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  const startsWith = bytes => bytes.every((byte, index) => byte === header[index]);
  const type = startsWith([137, 80, 78, 71, 13, 10, 26, 10]) ? "image/png"
    : startsWith([255, 216, 255]) ? "image/jpeg"
    : startsWith([82, 73, 70, 70]) && header.slice(8).join() === "87,69,66,80" ? "image/webp" : "";
  if (!type) throw new Error("Wähle ein PNG-, JPEG- oder WebP-Bild bis 5 MB.");
  const src = URL.createObjectURL(new Blob([file], {type}));
  try {
    const image = new Image();
    image.src = src;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error("Dieses Bild ist leer.");
    const canvas = Po("canvas");
    for (const limit of [320, 220, 160, 120, 96]) {
      const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = toolkitInvoiceLogoData(canvas.toDataURL("image/png"));
      if (data) return data;
    }
    throw new Error("Das Logo ist nach der Skalierung zu groß.");
  } finally { URL.revokeObjectURL(src); }
}

function toolkitInvoiceDefaultEditorialLayout(source) {
  const layout = toolkitInvoiceLayout(source);
  return layout.editorial ? layout : toolkitInvoiceLayout({...layout, editorial: toolkitInvoiceEditorialStart(layout)});
}

function toolkitInvoiceDraftLayout(form) {
  const source = form.invoiceLayout ?? form.links?.template?.layout;
  return source ? toolkitInvoiceLayout(source) : toolkitInvoiceDefaultEditorialLayout();
}

const toolkitInvoiceResetFields = ["x", "y", "width", "height", "rotation", "keepAspect"];

function toolkitInvoiceResetGeometry(source) {
  if (!source || typeof source !== "object" || Array.isArray(source)) return {};
  return Object.fromEntries(Object.entries(source).slice(0, 24)
    .filter(([key, box]) => /^[a-z0-9-]{3,80}$/iu.test(key) && box &&
      toolkitInvoiceResetFields.slice(0, -1).every(field => Number.isFinite(box[field])))
    .map(([key, box]) => [key, Object.fromEntries(toolkitInvoiceResetFields.map(field =>
      [field, field === "keepAspect" ? box[field] === true : box[field]]))]));
}

function toolkitInvoiceEffectiveLayout(form) {
  const layout = toolkitInvoiceDraftLayout(form);
  const companyLogo = toolkitInvoiceLogoData(form.links?.company?.logo);
  if (layout.logoMode === "none") return {...layout, logo: ""};
  const templateLogo = layout.logoMode === "template" ? layout.logo : "";
  return {...layout, logo: templateLogo || companyLogo};
}

const toolkitInvoiceCountries = new Set((
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ " +
  "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR " +
  "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO " +
  "JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR " +
  "MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO " +
  "RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV " +
  "TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW").split(" "));
const toolkitInvoiceGermanCountries = new Intl.DisplayNames(["de"], {type:"region"});
let toolkitInvoiceCountryLookup;

function toolkitInvoiceCountryCode(value) {
  const text = value?.trim() || "";
  if (toolkitInvoiceCountries.has(text.toUpperCase())) return text.toUpperCase();
  if (!text) return "";
  if (!toolkitInvoiceCountryLookup) {
    const english = new Intl.DisplayNames(["en"], {type:"region"});
    toolkitInvoiceCountryLookup = new Map([...toolkitInvoiceCountries].flatMap(code =>
      [toolkitInvoiceGermanCountries.of(code), english.of(code)].map(name => [name.toLowerCase(), code])));
  }
  return toolkitInvoiceCountryLookup.get(text.toLowerCase()) ?? "";
}

function toolkitInvoiceMasterRecord(kind, source) {
  if (!source || typeof source.id !== "string" || !/^[a-z0-9-]{6,80}$/iu.test(source.id) ||
      !Number.isSafeInteger(source.revision) || source.revision < 1) throw new Error("Ein Stammdatensatz ist ungültig.");
  const record = {id: source.id, revision: source.revision, archived: source.archived === true};
  for (const [key, , , limit, type] of toolkitInvoiceMasterFields[kind]) {
    const value = key === "contactName" ? source.contactName ?? source.contact ?? "" : source[key] ?? "";
    if (typeof value !== "string" || value.length > limit || (Array.isArray(type) && value && !type.some(([option]) => option === value))) {
      throw new Error("Ein Feld in den Stammdaten ist ungültig.");
    }
    record[key] = value;
  }
  if (kind === "companies" || kind === "customers") {
    const countryCode = record.countryCode.trim().toUpperCase();
    if (countryCode && !toolkitInvoiceCountries.has(countryCode)) throw new Error("Der Ländercode ist ungültig.");
    record.countryCode = countryCode || toolkitInvoiceCountryCode(record.country);
    record.contact = record.contactName;
  }
  if (kind === "companies") record.logo = toolkitInvoiceLogoData(source.logo);
  if (kind === "companies" && typeof source.legacyAddress === "string") record.legacyAddress = source.legacyAddress.slice(0, 300);
  if (kind === "templates") record.layout = toolkitInvoiceLayout(source.layout);
  return record;
}

function toolkitInvoiceMasterData(stored) {
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) throw new Error("Die Stammdaten sind ungültig.");
  const result = {};
  for (const kind of Object.keys(toolkitInvoiceMasterTabs)) {
    const records = stored[kind] ?? [];
    if (!Array.isArray(records)) throw new Error("Die Stammdaten sind ungültig.");
    result[kind] = records.map(record => toolkitInvoiceMasterRecord(kind, record));
    if (new Set(result[kind].map(record => record.id)).size !== records.length) throw new Error("Die Stammdaten enthalten doppelte Einträge.");
  }
  return result;
}

function toolkitInvoiceDraftLinks(form) {
  const links = {};
  for (const [relation, kind] of Object.entries(toolkitInvoiceRelations)) {
    if (form.links?.[relation]) links[relation] = toolkitInvoiceMasterRecord(kind, form.links[relation]);
  }
  return links;
}

function toolkitInvoiceAddress(record) {
  return [
    [record.street, record.number].filter(Boolean).join(" "),
    record.addressLine, record.addressLine2,
    [record.postalCode, record.city].filter(Boolean).join(" "),
    record.country || (record.countryCode && toolkitInvoiceGermanCountries.of(record.countryCode)),
  ].filter(Boolean).join("\n") || record.legacyAddress || "";
}

function toolkitInvoiceJoinName(record) {
  return [record.name, record.legalForm].filter(Boolean).join(" ");
}

function toolkitInvoiceValidIban(iban) {
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/u.test(iban) || (iban.startsWith("DE") && iban.length !== 22)) return false;
  const rearranged = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/gu, letter => String(letter.charCodeAt(0) - 55));
  let remainder = 0;
  for (const digit of rearranged) remainder = (remainder * 10 + Number(digit)) % 97;
  return remainder === 1;
}

function toolkitInvoiceReadableAccent(accent) {
  const channels = accent.slice(1).match(/.{2}/gu).map(value => parseInt(value, 16));
  const linear = value => value <= 10.31 ? value / 3294.6 : Math.pow((value / 255 + .055) / 1.055, 2.4);
  while (channels.reduce((sum, channel, index) => sum + linear(channel) * [.2126, .7152, .0722][index], 0) > .183) {
    for (let index = 0; index < channels.length; index++) channels[index] = Math.floor(channels[index] * .92);
  }
  return "#" + channels.map(channel => channel.toString(16).padStart(2, "0")).join("");
}

function toolkitInvoiceDueAfter(days) {
  const date = new Date(toolkitInvoiceDate() + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + Number(days));
  return date.toISOString().slice(0, 10);
}

const toolkitInvoiceSmallBusinessText = "Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG.";
const toolkitInvoiceSolarText = "Nullsteuersatz gemäß § 12 Abs. 3 UStG.";
const toolkitInvoiceRateFormat = new Intl.NumberFormat("de-DE", {maximumFractionDigits: 2});
const toolkitInvoiceEmptyRow = () => ({description: "", quantity: "1", unit: "Stk.", price: "", rate: "19"});

function toolkitInvoiceTextInput(value, limit) {
  return typeof value === "string" ? value.replace(/\r\n?/gu, "\n").slice(0, limit) : "";
}

function toolkitInvoiceSmallBusinessNotice(form) {
  const proposed = (form.smallBusinessText ?? toolkitInvoiceDraftLayout(form).smallBusinessText)?.trim();
  if (!proposed) return toolkitInvoiceSmallBusinessText;
  return /§\s*19\b/u.test(proposed) && /steuerbefrei|steuerfrei|umsatzsteuer.{0,30}nicht|keine.{0,12}umsatzsteuer/iu.test(proposed)
    ? proposed : toolkitInvoiceSmallBusinessText + "\n" + proposed;
}

function toolkitInvoiceTaxReason(item) {
  if (item.taxMode === "solar") return toolkitInvoiceSolarText;
  return toolkitInvoiceTextInput(item.taxReason, 160).trim();
}

function toolkitInvoiceRate(value) {
  const input = toolkitInvoiceUnits(value);
  return input >= 0 && input <= 10_000 ? input : NaN;
}

function toolkitInvoiceRateLabel(rate) { return toolkitInvoiceRateFormat.format(rate) + " %"; }

const toolkitInvoiceDeliveryDefaults = {
  recipientType: "", delivery: "", performanceDate: "", reductionTerms: "",
  recipientConsent: false, within2027TurnoverLimit: false, privatePropertyWork: false,
};

function toolkitIsInvoiceDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function toolkitInvoiceUnits(value) {
  const string = String(value ?? "").trim().replace(",", ".");
  if (!/^\d{1,6}(?:\.\d{1,2})?$/.test(string)) return NaN;
  const [whole, decimals = ""] = string.split(".");
  return Number(whole) * 100 + Number(decimals.padEnd(2, "0"));
}

function toolkitInvoiceTotals(form) {
  const taxes = new Map();
  const lines = form.items.map(item => {
    const quantity = toolkitInvoiceUnits(item.quantity);
    const price = toolkitInvoiceUnits(item.price);
    const basisPoints = form.smallBusiness ? 0 : toolkitInvoiceRate(item.rate);
    if (!item.description.trim() || !item.unit.trim() || !(quantity > 0) || !(price >= 0)) {
      throw new Error("Ergänze bei jeder Position Leistung, Menge, Einheit und einen gültigen Nettopreis.");
    }
    if (!Number.isInteger(basisPoints)) {
      throw new Error("Verwende einen Umsatzsteuersatz von 0 bis 100 Prozent mit bis zu zwei Nachkommastellen.");
    }
    if (!form.smallBusiness && basisPoints === 0 && !toolkitInvoiceTaxReason(item)) {
      throw new Error("Ergänze den Steuergrund für jede Position mit 0 % Umsatzsteuer.");
    }
    const net = (BigInt(quantity) * BigInt(price) + 50n) / 100n;
    taxes.set(basisPoints, (taxes.get(basisPoints) ?? 0n) + net);
    return {...item, net: Number(net), rate: basisPoints / 100};
  });
  const groups = [...taxes].map(([rate, net]) => ({rate: rate / 100, net, tax: (net * BigInt(rate) + 5000n) / 10000n}));
  const net = groups.reduce((sum, group) => sum + group.net, 0n);
  const tax = groups.reduce((sum, group) => sum + group.tax, 0n);
  const gross = net + tax;
  if (gross > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Der Rechnungsbetrag liegt außerhalb des unterstützten Bereichs.");
  return {lines, groups: groups.map(group => ({rate: group.rate, net: Number(group.net), tax: Number(group.tax)})),
    net: Number(net), tax: Number(tax), gross: Number(gross)};
}

function toolkitValidateInvoice(form, today) {
  for (const [key, label] of toolkitInvoiceFields) {
    if (key !== "iban" && !form[key].trim()) throw new Error("Ergänze „" + label + "“.");
  }
  if (!toolkitIsInvoiceDate(form.due) || form.due < today) throw new Error("Das Zahlungsziel muss am Ausstellungstag oder danach liegen.");
  const total = toolkitInvoiceTotals(form);
  if (total.gross <= 0) throw new Error("Der Rechnungsbetrag muss größer als 0 € sein.");
  return total;
}

const toolkitInvoiceDraftInk = "#aa241d";

function toolkitInvoiceDraftReview(form, date = toolkitInvoiceDate()) {
  const missing = {};
  function mark(key, label, text) {
    missing[key] = {field: key, label, text, color: toolkitInvoiceDraftInk};
  }
  const fields = {
    issuerName: "Aussteller fehlt", issuerAddress: "Anschrift fehlt",
    taxNumber: "Steuernummer / USt-IdNr. fehlt", recipientName: "Empfänger fehlt",
    recipientAddress: "Anschrift fehlt", service: "Leistungsdatum/-zeitraum fehlt", due: "Zahlungsziel fehlt",
  };
  for (const [key, label] of toolkitInvoiceFields) {
    if (Object.hasOwn(fields, key) && !form[key].trim()) mark(key, label, fields[key]);
  }
  if (form.due.trim() && (!toolkitIsInvoiceDate(form.due) || form.due < date)) {
    mark("due", "Zahlbar bis", "Zahlungsziel prüfen");
  }

  const items = form.items.map((row, index) => {
    const labels = {description: "Leistung", quantity: "Menge", unit: "Einheit", price: "Nettopreis", rate: "USt.", taxReason: "Steuergrund"};
    const prefix = "items." + index + ".";
    function required(key, valid, short = labels[key]) {
      if (!valid) mark(prefix + key, "Position " + (index + 1) + " · " + labels[key],
        short + (String(row[key] ?? "").trim() ? " prüfen" : " fehlt"));
    }
    required("description", !!row.description.trim());
    required("quantity", toolkitInvoiceUnits(row.quantity) > 0);
    required("unit", !!row.unit.trim());
    required("price", toolkitInvoiceUnits(row.price) >= 0, "Preis");
    const rate = toolkitInvoiceRate(row.rate);
    const zero = !form.smallBusiness && rate === 0;
    if (!form.smallBusiness) required("rate", Number.isInteger(rate));
    if (zero) required("taxReason", !!toolkitInvoiceTaxReason(row));
    const value = (key, valid) => missing[prefix + key] ?? valid;
    const complete = !Object.keys(labels).some(key => missing[prefix + key]);
    return {
      position: String(index + 1), description: zero ?
        toolkitInvoiceDraftDescription(value("description", row.description), value("taxReason", toolkitInvoiceTaxReason(row))) :
        value("description", row.description),
      quantity: value("quantity", row.quantity), unit: value("unit", row.unit),
      price: value("price", toolkitInvoiceMoney(toolkitInvoiceUnits(row.price))),
      rate: form.smallBusiness ? "" : value("rate", toolkitInvoiceRateLabel(rate / 100)),
      net: complete ? toolkitInvoiceMoney(toolkitInvoiceTotals({...form, items: [row]}).net) : "–",
    };
  });
  let total = null;
  if (!Object.keys(missing).some(field => field.startsWith("items."))) {
    try { total = toolkitInvoiceTotals(form); }
    catch (error) { mark("gross", "Rechnungsbetrag", error.message); }
  }
  if (total?.gross === 0) mark("gross", "Rechnungsbetrag", "Betrag muss über 0 € liegen");
  return {missing, items, total};
}

function toolkitInvoiceMissingMessage(missing) {
  return missing.length ? "Fehlende oder ungültige Pflichtangaben sind im Entwurf rot markiert." : "";
}

function toolkitInvoiceDraftDescription(description, reason) {
  if (typeof description === "string" && typeof reason === "string") return description + "\n" + reason;
  return [description, reason];
}

function toolkitInvoiceQuantity(row) {
  if (typeof row.quantity === "string" && typeof row.unit === "string") return [row.quantity, row.unit].filter(Boolean).join(" ");
  return [row.quantity, row.unit];
}

function toolkitInvoiceNeedsB2bCheck(form, gross) {
  return form.recipientType === "business" && !form.smallBusiness && (gross === undefined || gross > 25000);
}

function toolkitInvoicePdfDeadline(form) {
  if (form.performanceDate < "2025-01-01") return "";
  if (form.within2027TurnoverLimit) return "2027-12-31";
  return form.performanceDate < "2027-01-01" ? "2027-06-30" : "2026-12-31";
}

function toolkitInvoiceDeliveryMessage(form, gross, today) {
  const domesticCountry = /^(?:d|de|deu|deutschland|germany|bundesrepublik deutschland|federal republic of germany)$/iu;
  const foreignAddress = [form.links?.company?.country, form.links?.customer?.country].some(country =>
    country?.trim() && !domesticCountry.test(country.trim().replace(/\s+/gu, " ")));
  if (foreignAddress) return "Für Rechnungen mit einer ausländischen Anschrift bietet das Toolkit noch kein unterstütztes Rechnungsformat.";
  if (!form.recipientType) return "Wähle den Empfängertyp für die Rechnungsprüfung.";
  if (form.recipientType === "other") return "Für diesen Steuer- oder Empfängerfall fehlt ein passendes Rechnungsformat im Toolkit.";
  if (form.delivery === "xrechnung") return toolkitXRechnungIssueMessage(form, today);
  if (toolkitInvoiceNeedsB2bCheck(form, gross)) {
    if (!toolkitIsInvoiceDate(form.performanceDate) || form.performanceDate > today) {
      return "Gib das Datum der ausgeführten Leistung an, damit die Übergangsfrist geprüft werden kann.";
    }
    const deadline = toolkitInvoicePdfDeadline(form);
    if (deadline && today > deadline) return "Für diesen inländischen B2B-Fall ist eine strukturierte E-Rechnung erforderlich. Wähle als Format XRechnung.";
  }
  if (!form.delivery) return "Wähle den Versandweg für die Rechnung.";
  if (form.delivery === "electronic" && !form.recipientConsent) {
    return "Für den Versand einer gewöhnlichen PDF-Rechnung ist die Zustimmung des Empfängers erforderlich.";
  }
  return "";
}

function toolkitInvoicePaymentHistoryValid(events, gross) {
  if (!Array.isArray(events)) return false;
  const entries = new Map();
  const corrected = new Set();
  let received = 0;
  for (const event of events) {
    if (!event || typeof event.id !== "string" || !event.id || entries.has(event.id) ||
      typeof event.reference !== "string" || !event.reference.trim() || !toolkitIsInvoiceDate(event.date) ||
      !Number.isSafeInteger(event.cents) || event.cents === 0) return false;
    if (event.reverses) {
      const original = entries.get(event.reverses);
      if (!original || original.cents <= 0 || event.cents !== -original.cents || corrected.has(event.reverses)) return false;
      corrected.add(event.reverses);
    } else if (event.cents < 0) return false;
    received += event.cents;
    if (!Number.isSafeInteger(received) || received < 0 || received > gross) return false;
    entries.set(event.id, event);
  }
  return true;
}

function toolkitInvoiceWrap(text, face, size, maximum) {
  function measure(line) {
    try { return face.widthOfTextAtSize(line, size); }
    catch { throw new Error("Die gewählte Schrift unterstützt ein Zeichen in „" + String(text).slice(0, 38) + "“ nicht."); }
  }
  const lines = [];
  for (const paragraph of String(text).split(/\r?\n/u)) {
    let line = "";
    for (const word of paragraph.split(/\s+/u)) {
      const proposed = line ? line + " " + word : word;
      if (measure(proposed) <= maximum) { line = proposed; continue; }
      if (line) lines.push(line);
      line = "";
      for (const char of word) {
        if (line && measure(line + char) > maximum) { lines.push(line); line = ""; }
        line += char;
      }
    }
    lines.push(line);
  }
  return lines;
}

function toolkitInvoiceArtworkBounds(operations, transform) {
  const edges = operations.map(operation => {
    const {x, y, width, kind} = operation;
    if (kind === "text") return [x, y - operation.size, x + width, y + operation.size * .26];
    if (kind === "rule") {
      const bleed = operation.thickness / 2;
      return [x - bleed, y - bleed, x + width + bleed, y + (operation.deltaY ?? 0) + bleed];
    }
    return [x, y, x + width, y + operation.height];
  });
  const x = Math.min(...edges.map(([left]) => left));
  const y = Math.min(...edges.map(([, top]) => top));
  const width = Math.max(...edges.map(([, , right]) => right)) - x;
  const height = Math.max(...edges.map(([, , , bottom]) => bottom)) - y;
  return toolkitInvoiceTransformedBounds({x, y, width, height}, transform);
}

function toolkitInvoiceHasWatermark() {
  return typeof ma !== "function" || !ma();
}

function toolkitInvoiceRenderPlan(title, sections, layout, faces, logoSize, watermarked = toolkitInvoiceHasWatermark()) {
  const {inset, bottom, width: pageWidth, height: pageHeight} = toolkitInvoicePage;
  const {blocks, decorations} = layout.editorial;
  const {blocks: content, columns, rows, gross} = sections.content;
  const paperInk = "#192630";
  const accent = toolkitInvoiceReadableAccent(layout.accent);
  const pages = [[]];
  const errors = [];
  const occupied = [];

  function style(box, options = {}) {
    const family = box.font || layout.font;
    const size = options.size ?? box.fontSize;
    const bold = box.weight ? box.weight === "bold" : options.bold ?? false;
    const face = faces[family][bold ? "bold" : "normal"];
    const color = options.color ?? (box.color ? toolkitInvoiceReadableAccent(box.color) : options.accent ? accent : paperInk);
    return {family, face, size, bold, color, spacing: size * box.lineHeight};
  }

  const glyphs = new Map();
  function text(box, value, options = {}) {
    const typed = style(box, options);
    if (!glyphs.has(typed.face)) glyphs.set(typed.face, new Set(typed.face.getCharacterSet()));
    const characters = glyphs.get(typed.face);
    const lines = [value].flat().flatMap(part => {
      const string = typeof part === "string" ? part : part.text;
      if (Array.from(string).some(character => character.trim() && !characters.has(character.codePointAt(0)))) {
        throw new Error("Die Schrift im Block „" + (options.label ?? "Rechnung") +
          "“ kann ein Zeichen in „" + string.slice(0, 30) + "“ nicht darstellen. Wähle eine andere Schrift.");
      }
      return toolkitInvoiceWrap(string, typed.face, typed.size, box.width)
        .map(line => ({line, color: typeof part === "string" ? typed.color : part.color}));
    });
    const align = options.align ?? box.align;
    return {
      height: lines.length * typed.spacing,
      operations: lines.flatMap(({line, color}, index) => {
        if (!line) return [];
        const width = typed.face.widthOfTextAtSize(line, typed.size);
        if (width > box.width + .01) throw new Error("Verbreitere „" + (options.label ?? "Rechnung") +
          "“ oder verkleinere die Schrift. Der Text ist zu breit.");
        const offset = align === "right" ? box.width - width : align === "center" ? (box.width - width) / 2 : 0;
        return [{kind: "text", text: line, x: box.x + Math.max(0, offset), y: box.y + typed.size + index * typed.spacing,
          width, size: typed.size, color, font: typed.family, bold: typed.bold}];
      }),
    };
  }

  function inner(box) {
    return {...box, x: box.x + box.padding, y: box.y + box.padding, width: box.width - 2 * box.padding};
  }

  function textBlock(box, key, values) {
    const label = toolkitInvoiceEditorialBlocks[key] ?? "Textfeld";
    const area = inner(box);
    const operations = [];
    let y = area.y;
    const add = (value, options = {}) => {
      const result = text({...area, y}, value, {...options, label});
      operations.push(...result.operations);
      y += result.height;
    };
    if (key === "title") add(title, {bold: true, accent: true});
    else if (key === "totals") {
      if (box.showHeading) add("Rechnungsbetrag", {bold: true, accent: true});
      for (const line of values.slice(0, -1)) add(line);
      y += 3;
      if (typeof gross === "string") add("Gesamt " + gross, {bold: true, accent: true, size: Math.min(42, box.fontSize * 1.65)});
      else add(gross, {bold: true});
    } else {
      if (box.showHeading) add(label, {bold: true, accent: true});
      for (const [index, line] of values.entries()) add(line, {bold: index === 0 && ["issuer", "recipient"].includes(key)});
    }
    return {operations, height: y - box.y + box.padding};
  }

  function renderTable(box, start) {
    const area = inner(box);
    const widths = columns.length === 6 ? [.08, .33, .13, .17, .10, .19] : [.08, .37, .16, .19, .20];
    const label = toolkitInvoiceEditorialBlocks.services;
    const tableStyle = toolkitTableDefaultStyle("invoice-template", layout.standard);
    const paperBorder = (border, x, y, width, deltaY) => border && border.style !== "none" ? [{
      kind:"rule", x, y, width, deltaY, color:border.color, thickness:border.width * .75,
      ...(border.style === "dotted" && {dash:[.2,border.width * 1.3]}),
      ...(border.style === "dashed" && {dash:[border.width * 2.6,border.width * 1.7]}),
    }] : [];
    const operations = [];
    let y = area.y;
    if (box.showHeading) {
      const heading = text(area, label, {bold: true, accent: true, label});
      operations.push(...heading.operations);
      y += heading.height + 3;
    }
    function makeRow(values, row) {
      const header = row === 0;
      const formattedCell = toolkitResolveTableCell(tableStyle, "invoice-template", row, true);
      let x = area.x;
      let height = 0;
      const cells = [];
      for (const [index, value] of values.entries()) {
        const colWidth = area.width * widths[index];
        const align = index < 2 ? "left" : "right";
        const formatted = text({...area, x: x + 3, y: y + 3, width: colWidth - 6}, value,
          {bold: header, align, color:formattedCell.text, label, size: header ? box.fontSize * .86 : box.fontSize});
        height = Math.max(height, formatted.height + 6);
        cells.push({x, width:colWidth, lines:formatted.operations});
        x += colWidth;
      }
      const {top,right,bottom,left} = formattedCell.borders;
      return {height, layers:cells.flatMap(cell => [
        ...formattedCell.fill ? [{kind:"cell-fill", x:cell.x, y, width:cell.width, height, color:formattedCell.fill}] : [],
        ...cell.lines,
        ...paperBorder(top,cell.x,y,cell.width,0),
        ...paperBorder(right,cell.x + cell.width,y,0,height),
        ...paperBorder(bottom,cell.x,y + height,cell.width,0),
        ...paperBorder(left,cell.x,y,0,height),
      ])};
    }
    const header = makeRow(columns.map(column => column.label), 0);
    if (y + header.height + box.padding > box.y + box.height) {
      return {operations: [], height: y - box.y + header.height + box.padding, end: start};
    }
    y += header.height;
    operations.push(...header.layers);
    let end = start;
    for (; end < rows.length; end++) {
      const result = makeRow(columns.map(({key}) => {
        const row = rows[end];
        return key === "quantity" ? toolkitInvoiceQuantity(row) : row[key];
      }), end + 1);
      if (y + result.height + box.padding > box.y + box.height) break;
      y += result.height;
      operations.push(...result.layers);
    }
    return {operations, height: y - box.y + box.padding, end};
  }

  function appendBox(target, footprints, key, box, result) {
    const name = toolkitInvoiceEditorialBlocks[key] ?? (box.type === "text" ? "Freitext" : "Trennlinie");
    if (result.height > box.height + .01) {
      errors.push("Vergrößere „" + name + "“ auf mindestens " + Math.ceil(result.height) + " pt Höhe oder verkleinere die Schrift.");
    }
    if (!result.operations.length) return;
    const transform = toolkitInvoicePivot(box);
    const polygon = toolkitInvoiceArtworkBounds(result.operations, transform);
    const outsidePage = polygon.some(([x, y]) => x < inset - .5 || x > pageWidth - inset + .5 || y < inset - .5 || y > bottom + .5);
    if (outsidePage) errors.push("Verschiebe „" + name + "“ in den druckbaren Bereich oder reduziere seine Drehung.");
    for (const other of footprints) {
      if (toolkitInvoiceOverlap(polygon, other.polygon)) {
        errors.push("Verschiebe „" + name + "“ oder „" + other.name + "“. Die Blöcke überlappen sich.");
      }
    }
    footprints.push({name, polygon});
    target.push(...result.operations.map(operation => transform.rotation ? {...operation, transform} : operation));
  }

  function addFirst(key, box, result) {
    appendBox(pages[0], occupied, key, box, result);
  }

  function addImage(box) {
    if (!logoSize) return;
    const area = inner(box);
    const scale = Math.min(area.width / logoSize.width, (box.height - 2 * box.padding) / logoSize.height);
    if (!(scale > 0)) { errors.push("Vergrößere „Firmenlogo“ oder reduziere seinen Innenabstand."); return; }
    const width = logoSize.width * scale;
    const height = logoSize.height * scale;
    const offset = box.align === "right" ? area.width - width : box.align === "center" ? (area.width - width) / 2 : 0;
    addFirst("logo", box, {height: height + 2 * box.padding, operations: [{kind: "image", x: area.x + offset, y: area.y, width, height}]});
  }

  const table = renderTable(blocks.services, 0);
  const needsContinuation = table.end < rows.length;
  if (needsContinuation && table.end === 0) {
    errors.push("Vergrößere „Positionstabelle“, bis Kopf und mindestens eine vollständige Position auf die erste Seite passen.");
  }

  addFirst("services", blocks.services, table);
  for (const [key, box] of Object.entries(blocks)) {
    if (key === "logo") addImage(box);
    else if (key !== "services" && !(key === "totals" && needsContinuation) && (key === "title" || content[key]?.length)) {
      addFirst(key, box, textBlock(box, key, content[key]));
    }
  }
  for (const decoration of decorations) {
    if (decoration.type === "rule") {
      addFirst(decoration.id, decoration, {height: decoration.height, operations: [{
        kind: "rule", x: decoration.x, y: decoration.y + decoration.height / 2,
        width: decoration.width, thickness: Math.min(5, decoration.height / 2), color: decoration.color || accent,
      }]});
    } else if (decoration.text.trim()) {
      addFirst(decoration.id, decoration, textBlock(decoration, decoration.id, [decoration.text]));
    }
  }
  if (needsContinuation && table.end > 0) {
    const amountBox = blocks.totals;
    const amount = textBlock(amountBox, "totals", content.totals);
    if (amount.height > amountBox.height + .01) {
      errors.push("Vergrößere „Rechnungsbetrag“ auf mindestens " + Math.ceil(amount.height) + " pt Höhe.");
    }
    let start = table.end;
    while (start < rows.length) {
      const continued = text({...blocks.title, x: 38, y: 38, width: pageWidth - 76}, title + " · Fortsetzung",
        {bold: true, accent: true, label: "Rechnungstitel", size: 17});
      const y = 52 + continued.height;
      const result = renderTable({...blocks.services, y, height: bottom - y - amount.height - 18}, start);
      if (result.end === start) {
        errors.push("Mindestens eine Position ist zu hoch. Verbreitere die Tabelle, kürze die Leistungsbeschreibung oder wähle eine kleinere Schrift.");
        break;
      }
      const operations = [...continued.operations];
      const footprints = [{name: "Fortsetzungstitel", polygon: toolkitInvoiceArtworkBounds(continued.operations)}];
      const tableBox = {...blocks.services, y, height: result.height};
      appendBox(operations, footprints, "services", tableBox, result);
      if (result.end === rows.length) {
        const tableBottom = Math.max(...footprints.at(-1).polygon.map(([, bottom]) => bottom));
        const totalBox = {...amountBox, y: Math.max(y + result.height, tableBottom) + 12};
        const totals = textBlock(totalBox, "totals", content.totals);
        appendBox(operations, footprints, "totals", totalBox, totals);
      }
      pages.push(operations);
      start = result.end;
    }
  }

  for (const [index, operations] of pages.entries()) {
    if (watermarked) operations.push({kind: "watermark", x: 48, y: pageHeight - 41, width: 18, height: 18},
      {kind: "text", text: toolkitInvoicePublisher, x: 72, y: pageHeight - 29, width: 40, size: 9, color: "#575f70", font: "Helvetica", bold: false});
    operations.push({kind: "text", text: String(index + 1) + " / " + pages.length, x: 505, y: pageHeight - 29,
        width: 24, size: 9, color: paperInk, font: "Helvetica", bold: false});
  }
  return {pages, errors: [...new Set(errors)]};
}

function toolkitInvoicePdfColor(rgb, hex) {
  return rgb(...hex.slice(1).match(/.{2}/gu).map(value => parseInt(value, 16) / 255));
}

function toolkitInvoicePaintPlan(pdf, plan, faces, companyLogo, watermark, rgb, degrees) {
  for (const operations of plan.pages) {
    const {width: pageWidth, height: pageHeight} = toolkitInvoicePage;
    const page = pdf.addPage([pageWidth, pageHeight]);
    for (const operation of operations) {
      const {x, y, width, height, transform} = operation;
      const [left, top] = toolkitInvoicePoint(x, y, transform);
      const rotate = degrees(-(transform?.rotation ?? 0));
      if (operation.kind === "text") {
        page.drawText(operation.text, {x: left, y: pageHeight - top, size: operation.size, rotate,
          font: faces[operation.font][operation.bold ? "bold" : "normal"], color: toolkitInvoicePdfColor(rgb, operation.color)});
      } else if (operation.kind === "rule") {
        const [right, endY] = toolkitInvoicePoint(x + width, y + (operation.deltaY ?? 0), transform);
        page.drawLine({start: {x: left, y: pageHeight - top}, end: {x: right, y: pageHeight - endY},
          thickness: operation.thickness, color: toolkitInvoicePdfColor(rgb, operation.color),
          ...(operation.dash && {dashArray:operation.dash})});
      } else if (operation.kind === "cell-fill") {
        const [boxX,boxY] = toolkitInvoicePoint(x,y + height,transform);
        page.drawRectangle({x:boxX,y:pageHeight - boxY,width,height,rotate,color:toolkitInvoicePdfColor(rgb,operation.color)});
      } else {
        const image = operation.kind === "watermark" ? watermark : companyLogo;
        const [imageX, imageY] = toolkitInvoicePoint(x, y + height, transform);
        page.drawImage(image, {x: imageX, y: pageHeight - imageY, width, height, rotate});
      }
    }
  }
}

async function toolkitInvoicePdf(title, sections, {watermarked = toolkitInvoiceHasWatermark()} = {}) {
  const {PDFDocument, StandardFonts, rgb, degrees} = await Promise.resolve().then(() => (eP(), oBe));
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  const layout = toolkitInvoiceLayout(sections.layout);
  const faces = await toolkitInvoiceFaces(pdf, StandardFonts, layout);
  const font = faces[layout.font].normal;
  const bold = faces[layout.font].bold;
  const margin = layout.margin === "wide" ? 64 : 48;
  const pageWidth = 595.28;
  const contentWidth = pageWidth - 2 * margin;
  const spacing = layout.density === "compact" ? 3 : 5;
  const companyLogo = layout.logoMode !== "none" && layout.logo ? await pdf.embedPng(layout.logo) : null;
  const colorDigits = toolkitInvoiceReadableAccent(layout.accent).slice(1).match(/.{2}/gu).map(value => parseInt(value, 16) / 255);
  const headingInk = rgb(...colorDigits);
  let logo;
  if (watermarked) {
    const image = new Image();
    image.src = IOe("invoice");
    await image.decode();
    const canvas = Po("canvas");
    canvas.width = canvas.height = 96;
    canvas.getContext("2d").drawImage(image, 0, 0, 96, 96);
    logo = await pdf.embedPng(canvas.toDataURL("image/png"));
  }
  if (layout.editorial && sections.content) {
    const plan = toolkitInvoiceRenderPlan(title, sections, layout, faces, companyLogo, watermarked);
    if (plan.errors.length) throw new Error(plan.errors[0]);
    toolkitInvoicePaintPlan(pdf, plan, faces, companyLogo, logo, rgb, degrees);
    return new Blob([await pdf.save()], {type: "application/pdf"});
  }
  const ink = rgb(0.10, 0.15, 0.19);
  const footerInk = rgb(0.34, 0.39, 0.44);
  let page;
  let y;
  function startPage() {
    page = pdf.addPage([pageWidth, 841.89]);
    y = 788;
    const titleX = layout.heading === "right" ? pageWidth - margin - bold.widthOfTextAtSize(title, 22) : margin;
    if (companyLogo) {
      const companyImage = companyLogo.scaleToFit(140, 62);
      const logoX = layout.heading === "right" ? margin : pageWidth - margin - companyImage.width;
      page.drawImage(companyLogo, {x: logoX, y: y + 22 - companyImage.height, ...companyImage});
    }
    page.drawText(title, {x: titleX, y, font: bold, size: 22, color: headingInk});
    y -= companyLogo ? 60 : 38;
  }
  function add(text, size, typeface, color = ink) {
    for (const paragraph of String(text).split(/\r?\n/)) {
      let line = "";
      for (const character of paragraph) {
        let width;
        try { width = typeface.widthOfTextAtSize(line + character, size); }
        catch { throw new Error("Das PDF kann ein Zeichen in den eingegebenen Daten nicht darstellen."); }
        if (width > contentWidth) {
          if (y < 56) startPage();
          page.drawText(line.trimEnd(), {x: margin, y, font: typeface, size, color});
          y -= size + spacing;
          line = "";
        }
        line += character;
      }
      if (y < 56) startPage();
      page.drawText(line, {x: margin, y, font: typeface, size, color});
      y -= size + spacing;
    }
  }
  startPage();
  for (const [heading, ...lines] of sections) {
    if (y < 96) startPage();
    add(heading, 12, bold, headingInk);
    for (const line of lines) for (const part of [line].flat()) {
      if (typeof part === "string") add(part, 11, font);
      else add(part.text, 11, font, toolkitInvoicePdfColor(rgb, part.color));
    }
    y -= layout.density === "compact" ? 7 : 11;
  }
  for (const [index, sheet] of pdf.getPages().entries()) {
    if (logo) {
      sheet.drawImage(logo, {x: 48, y: 23, width: 18, height: 18});
      sheet.drawText(toolkitInvoicePublisher, {x: 72, y: 29, font, size: 9, color: footerInk});
    }
    sheet.drawText(String(index + 1) + " / " + pdf.getPageCount(), {x: 505, y: 29, font, size: 9, color: ink});
  }
  return new Blob([await pdf.save()], {type: "application/pdf"});
}

async function toolkitInvoiceDigest(blob) {
  const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, "0")).join("");
}

const toolkitInvoiceMaxDraftBytes = 3.25 * 1024 * 1024;
const toolkitInvoiceMaxArchiveBytes = 64 * 1024 * 1024;
const toolkitInvoiceMaxXmlChars = 512 * 1024;
const toolkitInvoiceArchiveFacePrefix = "kulinna-archive-font:";

function toolkitInvoiceXmlBlob(text) {
  return new Blob([text], {type: "application/xml;charset=utf-8"});
}

async function toolkitInvoiceOriginalXml(issue) {
  const document = issue.xrechnung;
  if (!document || typeof document.text !== "string" ||
      document.text.length < 1 || document.text.length > toolkitInvoiceMaxXmlChars ||
      !/^[a-f0-9]{64}$/u.test(document.digest ?? "")) {
    throw new Error("Die gespeicherte XRechnung fehlt oder hat ein ungültiges Format.");
  }
  const xml = toolkitInvoiceXmlBlob(document.text);
  if (await toolkitInvoiceDigest(xml) !== document.digest) {
    throw new Error("Die Prüfsumme der gespeicherten XRechnung stimmt nicht.");
  }
  return xml;
}

function toolkitInvoiceEncodeArchive(backup) {
  const faces = new Map();
  const json = JSON.stringify(backup, (key, value) => {
    if ((key !== "regular" && key !== "bold") || !toolkitInvoiceCustomFonts({regular: value})) return value;
    if (!faces.has(value)) faces.set(value, faces.size);
    return toolkitInvoiceArchiveFacePrefix + faces.get(value);
  });
  const contents = faces.size ? json.slice(0, -1) + ',"fontAssets":' + JSON.stringify([...faces.keys()]) + "}" : json;
  const blob = new Blob([contents], {type: "application/json"});
  if (blob.size > toolkitInvoiceMaxArchiveBytes) throw new Error("Das Rechnungsarchiv überschreitet die Größe von 64 MB.");
  return blob;
}

function toolkitInvoiceRestoreArchiveFaces(backup, invalid) {
  if (backup.fontAssets === undefined) return;
  const faces = backup.fontAssets;
  if (!Array.isArray(faces) || faces.some(face => !toolkitInvoiceCustomFonts({regular: face}))) throw invalid();
  const layouts = [
    ...backup.records.flatMap(record => [record?.form?.links?.template?.layout, record?.form?.invoiceLayout]),
    ...(Array.isArray(backup.masterData?.templates) ? backup.masterData.templates.map(record => record?.layout) : []),
  ];
  for (const layout of layouts) {
    const font = layout?.customFont;
    if (!font || typeof font !== "object") continue;
    for (const key of ["regular", "bold"]) {
      const source = font[key];
      if (typeof source !== "string" || !source.startsWith(toolkitInvoiceArchiveFacePrefix)) continue;
      const index = source.slice(toolkitInvoiceArchiveFacePrefix.length);
      if (!/^(?:0|[1-9]\d*)$/u.test(index) || !Object.hasOwn(faces, index)) throw invalid();
      font[key] = faces[index];
    }
  }
}

function toolkitInvoiceSections(form, issue, total, draft) {
  const show = (field, value) => draft?.missing[field] ?? value;
  const gross = show("gross", draft && !draft.total ? "–" : toolkitInvoiceMoney(total.gross));
  const date = toolkitFormatDate(issue.date);
  const performanceDate = toolkitIsInvoiceDate(form.performanceDate) ? toolkitFormatDate(form.performanceDate) : "";
  const {company, bank: linkedBank, customer, project, template} = form.links ?? {};
  const bank = linkedBank?.iban === form.iban.replace(/\s/gu, "").toUpperCase() ? linkedBank : null;
  const notes = toolkitInvoiceTextInput(form.notes ?? toolkitInvoiceDraftLayout(form).defaultNotes, 500).trim();
  const lineDescription = item => !form.smallBusiness && item.rate === 0 ?
    toolkitInvoiceDraftDescription(item.description, toolkitInvoiceTaxReason(item)) : item.description;
  const blocks = {
    details: [...(issue.xrechnung && !draft ? ["Rechnungsnummer: " + issue.number] : []),
      (draft ? "Entwurfsstand: " : "Rechnungsdatum: ") + date,
      show("service", "Leistungsdatum/-zeitraum: " + form.service),
      ...(performanceDate ? ["Leistung ausgeführt am: " + performanceDate] : []),
      show("due", "Zahlbar bis: " + toolkitFormatDate(toolkitIsInvoiceDate(form.due) ? form.due : "")),
      ...(customer?.customerNumber ? ["Kundennummer: " + customer.customerNumber] : []),
      ...(customer?.reference ? ["Bestellreferenz: " + customer.reference] : []),
      ...(issue.xrechnung && customer?.buyerReference && customer.buyerReference !== customer.reference
        ? ["Käuferreferenz: " + customer.buyerReference] : []),
      ...(project ? ["Projekt: " + [project.code, project.name].filter(Boolean).join(" · ")] : []),
      ...(form.reductionTerms?.trim() ? ["Vereinbarte Entgeltminderung: " + form.reductionTerms.trim()] : []),
      ...(issue.corrects ? [draft ? "Vorgesehene Berichtigung zu Rechnung " + issue.corrects :
        toolkitIsInvoiceDate(issue.correctsDate) ? "Diese Rechnung ersetzt Rechnung " + issue.corrects + " vom " + toolkitFormatDate(issue.correctsDate) + " vollständig." :
        "Berichtigung zu Rechnung " + issue.corrects] : [])],
    issuer: [show("issuerName", form.issuerName), show("issuerAddress", form.issuerAddress),
      show("taxNumber", "Steuernummer / USt-IdNr.: " + form.taxNumber),
      ...[company?.owner, company?.registry, company?.email, company?.phone].filter(Boolean)],
    recipient: [show("recipientName", form.recipientName), show("recipientAddress", form.recipientAddress),
      ...(customer?.vatId ? ["USt-IdNr.: " + customer.vatId] : [])],
    services: draft && !draft.total ? draft.items.flatMap(row => [
      `${row.position}.`, row.description, toolkitInvoiceQuantity(row), row.price,
      ...form.smallBusiness ? [] : [row.rate],
    ]) : total.lines.map((item, index) =>
      (index + 1) + ". " + lineDescription(item) + "\n" + item.quantity + " " + item.unit + " × " +
      toolkitInvoiceMoney(toolkitInvoiceUnits(item.price)) + " netto = " + toolkitInvoiceMoney(item.net) +
      (form.smallBusiness ? "" : " · " + toolkitInvoiceRateLabel(item.rate) + " USt.")),
    totals: ["Netto: " + (draft && !draft.total ? "–" : toolkitInvoiceMoney(total.net)),
      ...(form.smallBusiness ? [toolkitInvoiceSmallBusinessNotice(form)] :
        total.groups.map(group => toolkitInvoiceRateLabel(group.rate) + " USt. auf " + toolkitInvoiceMoney(group.net) + ": " + toolkitInvoiceMoney(group.tax))),
      typeof gross === "string" ? "Gesamt: " + gross : gross],
    bank: form.iban ? [bank?.holder, "IBAN: " + form.iban, bank?.bic && "BIC: " + bank.bic,
      "Verwendungszweck: " + (issue.number ?? "wird beim Ausstellen vergeben")].filter(Boolean) : [],
    notes: notes ? [notes] : [],
    retention: form.recipientType === "private" && form.privatePropertyWork ? [
      "Private Leistungsempfänger müssen die Rechnung, einen Zahlungsbeleg oder eine andere beweiskräftige Unterlage zwei Jahre aufbewahren (§ 14b UStG)."] : [],
  };
  const layout = typeof toolkitInvoiceEffectiveLayout === "function" ?
    toolkitInvoiceEffectiveLayout(form) : toolkitInvoiceLayout(template?.layout);
  const sections = layout.order.filter(key => blocks[key].length).map(key => [toolkitInvoiceBlockTitles[key], ...blocks[key]]);
  const columns = [
    {key: "position", label: "Pos."}, {key: "description", label: "Leistung"}, {key: "quantity", label: "Menge"},
    {key: "price", label: "Einzelpreis"}, ...(!form.smallBusiness ? [{key: "rate", label: "USt."}] : []),
    {key: "net", label: "Netto"},
  ];
  const rows = draft?.items ?? total.lines.map((item, index) => ({
    position: String(index + 1), description: lineDescription(item), quantity: item.quantity, unit: item.unit,
    price: toolkitInvoiceMoney(toolkitInvoiceUnits(item.price)), rate: form.smallBusiness ? "" : toolkitInvoiceRateLabel(item.rate),
    net: toolkitInvoiceMoney(item.net),
  }));
  return Object.assign(sections, {layout, content: {blocks, columns, rows, gross}});
}


function toolkitInvoicePreviewInput(form, details = {}) {
  const date = toolkitInvoiceDate();
  const draft = toolkitInvoiceDraftReview(form, date);
  const total = draft.total ?? {lines: [], groups: [], net: 0, gross: 0};
  const issue = {...details, date, xrechnung: form.delivery === "xrechnung"};
  return {title: "Rechnungsentwurf", sections: toolkitInvoiceSections(form, issue, total, draft),
    missing: Object.values(draft.missing), date};
}

async function toolkitInvoiceWrite(revise, relatedKey) {
  const db = await Kv();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("decks", "readwrite");
    const store = tx.objectStore("decks");
    const lookup = store.get(toolkitInvoiceKey);
    const related = relatedKey ? store.get(relatedKey) : null;
    let updated;
    let error;
    function apply() {
      if (lookup.readyState !== "done" || related && related.readyState !== "done") return;
      try {
        updated = revise(lookup.result ?? {records: [], sequence: {}}, store, related?.result);
        store.put(updated, toolkitInvoiceKey);
      } catch (failure) {
        error = failure;
        tx.abort();
      }
    }
    lookup.onsuccess = apply;
    if (related) related.onsuccess = apply;
    tx.oncomplete = () => resolve(updated);
    tx.onabort = tx.onerror = () => reject(error ?? tx.error);
  });
}

function toolkitInvoiceTemplateForm(kind) {
  const form = Object.fromEntries(toolkitInvoiceFields.map(([key]) => [key, ""]));
  Object.assign(form, toolkitInvoiceDeliveryDefaults, {smallBusiness: false, correctsId: "", items: [toolkitInvoiceEmptyRow()]});
  if (kind === "customer") {
    form.recipientName = "Musterkunde Studio";
    form.recipientAddress = "Musterweg 1\n12345 Musterstadt";
  } else {
    form.service = "Projektleistung";
    form.items = [
      {description: "Konzeption", quantity: "2", unit: "Std.", price: "85,00", rate: "19"},
      {description: "Gestaltung", quantity: "1", unit: "Pauschale", price: "140,00", rate: "19"},
    ];
  }
  return form;
}

function toolkitInvoiceDraftFile(title, form, state = {}) {
  const snapshot = {kind: "kulinna-invoice-draft", version: 1, ...state, form,
    provenance: {publisher: toolkitInvoicePublisher, module: "Rechnungen"}};
  return new File([JSON.stringify(snapshot)], P8(title, "krech"), {type: "application/json"});
}

function createToolkitInvoiceApp() {
  const tabs = new Map();
  const root = document.getElementById("invoice-workspace");
  const dashboard = root.querySelector("#invoice-dashboard");
  const editor = root.querySelector("#invoice-editor");
  const status = root.querySelector("#invoice-feedback");
  const search = root.querySelector("#invoice-filter");
  const head = root.querySelector(".toolkit-invoice-content > header");
  const overviewActions = head.querySelector(".toolkit-inline-actions");
  const overview = root.querySelector("#invoice-home");
  const features = root.querySelector("#invoice-overview-features");
  const areaTabs = new Map();
  const areaPanels = new Map();
  const masterQueries = new Map();
  const archivedSections = new Set();
  const masterExit = new WeakMap();
  let section = "invoices";
  try { section = localStorage.getItem("kulinna.invoice.section") ?? section; } catch {}
  const archiving = Po("details");
  const rules = Po("a", "BMF-Hinweise zur E-Rechnung");
  rules.href = "https://www.bundesfinanzministerium.de/Content/DE/FAQ/e-rechnung.html";
  rules.target = "_blank";
  rules.rel = "noopener noreferrer";
  archiving.append(Po("summary", "Aufbewahrung und Belege"), Po("p",
    "Bewahre Rechnungen im Regelfall acht Jahre ab Jahresende auf. Sichere Originaldatei, Änderungen und die zugehörigen Belege in deiner Buchhaltung. Das lokale Toolkit-Archiv dient zur Sicherung in diesem Profil."), rules);
  dashboard.append(archiving);
  let register = {records: [], sequence: {}};
  let active = null;
  let invoiceScrollTop = 0;
  let refreshDraftCatalog;
  let busy = false;
  let channel;
  let reload;
  try { channel = new BroadcastChannel("kulinna.invoices"); } catch {}

  function notify() {
    if (section === "invoices" && !active) renderDashboard();
    if (section !== "invoices") renderMaster(section);
    document.dispatchEvent(new CustomEvent("kulinna:documents", {detail: {workspace: "invoice"}}));
  }

  function report(message) { status.textContent = message; }

  function errorMessage(error) { report(error.message || "Die Aktion konnte nicht abgeschlossen werden."); }

  function recordFor(id) { return register.records.find(record => record.id === id); }
  function titleFor(entry) { return recordFor(entry.id)?.issue?.number ?? (entry.form.recipientName || "Rechnungsentwurf"); }

  async function load() {
    if (reload) return reload;
    reload = (async () => {
      register = await Br("decks", toolkitInvoiceKey) ?? {records: [], sequence: {}};
      for (const entry of tabs.values()) {
        const saved = recordFor(entry.id);
        if (saved?.issue || (saved && !entry.dirty)) {
          if (entry.version !== saved.version && active === entry.id) editor.replaceChildren();
          const form = structuredClone(saved.form);
          Object.assign(entry, {form: saved.issue ? form : {...toolkitInvoiceDeliveryDefaults, ...form}, version: saved.version, dirty: false});
        }
      }
      if (active && !editor.childNodes.length) renderEditor();
      notify();
    })().finally(() => { reload = null; });
    return reload;
  }
  channel?.addEventListener("message", () => load().catch(errorMessage));
  window.addEventListener("focus", () => { if (!root.hidden) load().catch(errorMessage); });

  async function write(operation, relatedKey) {
    register = await toolkitInvoiceWrite(operation, relatedKey);
    channel?.postMessage("changed");
    return register;
  }

  function action(label, operation, className) {
    const button = Po("button", label, className);
    button.type = "button";
    button.addEventListener("click", async () => {
      if (busy) return;
      busy = true;
      button.disabled = true;
      try { report(""); await operation(); } catch (error) { errorMessage(error); }
      finally { busy = false; button.disabled = false; }
    });
    return button;
  }

  function paymentEvents(record) { return record.paymentEvents ?? []; }

  function paid(record) { return paymentEvents(record).reduce((sum, event) => sum + event.cents, 0); }

  function statusLabel(record, includeAmount = true) {
    if (!record.issue) return "Entwurf";
    if (record.supersededBy) return "Berichtigt durch " + record.supersededBy;
    if (paid(record) >= record.issue.gross) return "Bezahlt";
    if (paid(record) > 0) return "Teilbezahlt" + (includeAmount ? " · " + toolkitInvoiceMoney(record.issue.gross - paid(record)) + " offen" : "");
    return "Offen" + (includeAmount ? " · " + toolkitInvoiceMoney(record.issue.gross) : "");
  }

  function displayAmount(record) {
    if (record.issue) return toolkitInvoiceMoney(record.issue.gross);
    try { return toolkitInvoiceMoney(toolkitInvoiceTotals(record.form).gross); }
    catch { return "–"; }
  }

  function catalog(state = register) {
    if (state.masterData) return state.masterData;
    const base = toolkitInvoiceMasterData({});
    const legacy = state.organization ?? [...state.records].sort((a, b) => b.modified - a.modified).find(record =>
      record.form.issuerName || record.form.issuerAddress || record.form.taxNumber || record.form.iban)?.form;
    if (legacy?.issuerName || legacy?.issuerAddress || legacy?.taxNumber || legacy?.vatId) {
      base.companies.push(toolkitInvoiceMasterRecord("companies", {
        id: "legacy-company", revision: 1, name: (legacy.issuerName || "Unternehmen").slice(0, 130),
        legacyAddress: legacy.issuerAddress, owner: legacy.owner, taxNumber: legacy.taxNumber, vatId: legacy.vatId,
      }));
    }
    if (legacy?.iban) {
      base.banks.push(toolkitInvoiceMasterRecord("banks", {
        id: "legacy-bank", revision: 1, name: "Geschäftskonto", iban: legacy.iban, bic: legacy.bic,
        companyId: base.companies[0]?.id ?? "",
      }));
    }
    return base;
  }

  function available(kind) { return catalog()[kind].filter(record => !record.archived); }

  function selectedName(kind, record) {
    const name = kind === "companies" ? toolkitInvoiceJoinName(record) : record.name;
    return record.archived ? name + " (archiviert)" : name;
  }

  function iconAction(label, icon, operation, className) {
    const button = action("", operation, className);
    button.classList.add("invoice-icon-action");
    button.append(kv(icon, "invoice-action-glyph"));
    if (label) button.append(Po("span", label, "invoice-action-label"));
    return button;
  }

  function masterTabs() {
    const navigation = Po("div", "", "invoice-workspace-navigation");
    const bar = Po("div", "", "invoice-workspace-tabs");
    bar.setAttribute("role", "tablist");
    bar.setAttribute("aria-label", "Rechnungsbereiche");
    const order = ["invoices", "customers", "projects", "companies", "banks", "templates"];
    for (const [index, kind] of order.entries()) {
      const [label, icon] = toolkitInvoiceMasterTabs[kind] ?? ["Rechnungen", "receipt-text"];
      const tab = Po("button");
      tab.type = "button";
      tab.id = "invoice-tab-" + kind;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "invoice-panel-" + kind);
      tab.append(kv(icon), Po("span", label));
      tab.addEventListener("click", () => {
        if (section === kind) return;
        const form = areaPanels.get(section)?.querySelector("form");
        leaveMaster(form, () => {
          if (form?.isConnected) { form.remove(); renderMaster(section); }
          selectSection(kind);
        });
      });
      tab.addEventListener("keydown", event => {
        const last = order.length - 1;
        const nearby = {ArrowLeft: (index + last) % order.length, ArrowRight: (index + 1) % order.length, Home: 0, End: last};
        if (!Object.hasOwn(nearby, event.key)) return;
        event.preventDefault();
        areaTabs.get(order[nearby[event.key]]).focus();
      });
      areaTabs.set(kind, tab);
      bar.append(tab);
      const panel = Po("section", "", "invoice-area");
      panel.id = "invoice-panel-" + kind;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tab.id);
      areaPanels.set(kind, panel);
      status.before(panel);
    }
    navigation.append(bar, overview);
    head.after(navigation);
    head.hidden = true;
    overviewActions.classList.add("invoice-register-actions");
    areaPanels.get("invoices").append(overviewActions, dashboard, ...(features ? [features] : []), editor);
    root.querySelector("#invoice-template-toggle")?.setAttribute("hidden", "");
  }

  function updateSectionChrome() {
    const isInvoiceEditor = section === "invoices" && tabs.has(active);
    root.dataset.invoiceEditor = String(isInvoiceEditor);
    overview.hidden = !isInvoiceEditor;
    if (overviewActions) overviewActions.hidden = section !== "invoices" || isInvoiceEditor;
  }

  function selectSection(kind) {
    if (!areaPanels.has(kind)) kind = "invoices";
    const switching = section !== kind;
    if (switching) {
      report("");
      if (section === "invoices" && active) invoiceScrollTop = root.scrollTop;
    }
    section = kind;
    root.dataset.invoiceSection = kind;
    try { localStorage.setItem("kulinna.invoice.section", kind); } catch {}
    for (const [key, tab] of areaTabs) {
      const selected = key === kind;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute("aria-selected", String(selected));
      areaPanels.get(key).hidden = !selected;
    }
    updateSectionChrome();
    if (kind !== "invoices") renderMaster(kind);
    else if (switching && active) refreshDraftCatalog?.();
    else if (switching) renderDashboard();
    if (switching) root.scrollTop = kind === "invoices" && active ? invoiceScrollTop : 0;
  }

  async function copyMasterValue(value, label) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const field = Po("textarea");
      field.value = value;
      field.readOnly = true;
      field.className = "invoice-copy-buffer";
      root.append(field);
      const focused = document.activeElement;
      field.select();
      let copied;
      try { copied = document.execCommand("copy"); }
      finally { field.remove(); focused?.focus({preventScroll: true}); }
      if (!copied) throw new Error("Die Zwischenablage ist nicht verfügbar.");
    }
    report(label + " kopiert.");
  }

  function masterDescription(kind, record) {
    const short = values => values.filter(Boolean).join(" · ");
    switch (kind) {
      case "companies": return short([record.city, record.vatId || record.taxNumber]);
      case "customers": return short([record.customerNumber, record.city, record.email]);
      case "projects": return short([record.code, catalog().customers.find(customer => customer.id === record.customerId)?.name,
        toolkitInvoiceMasterFields.projects.find(([key]) => key === "status")[4].find(([value]) => value === record.status)?.[1]]);
      case "banks": return short([record.bank, record.iban]);
      default: return short([record.layout.font === "TimesRoman" ? "Times" : record.layout.font, record.layout.density === "compact" ? "Kompakt" : "Standard"]);
    }
  }

  function renderMaster(kind, focusId) {
    const panel = areaPanels.get(kind);
    // Keep an in-progress edit intact when the register refreshes from another window.
    if (panel.querySelector("form")) return;
    const [label, , singular, addLabel] = toolkitInvoiceMasterTabs[kind];
    const records = catalog()[kind];
    const header = Po("div", "", "invoice-master-header");
    const add = iconAction(addLabel, "plus", () => editMaster(kind), "primary");
    add.dataset.invoiceMasterAdd = "";
    header.append(Po("h2", label), add);
    const list = Po("ul", "", "invoice-master-list");
    const searchField = Po("label", "", "invoice-master-search");
    const filter = Po("input");
    filter.type = "search";
    filter.placeholder = singular + " suchen";
    filter.value = masterQueries.get(kind) ?? "";
    searchField.append(Po("span", "Suche"), filter);
    const archiveToggle = Po("label", "", "invoice-master-archived");
    const archived = Po("input");
    archived.type = "checkbox";
    archived.checked = archivedSections.has(kind);
    archiveToggle.append(archived, Po("span", "Archivierte anzeigen"));
    function showRecords() {
      const needle = filter.value.trim().toLocaleLowerCase("de");
      const rows = records.filter(record => (archived.checked || !record.archived) &&
        (selectedName(kind, record) + " " + masterDescription(kind, record)).toLocaleLowerCase("de").includes(needle));
      list.replaceChildren();
      for (const record of rows) {
        const entry = Po("li", "", "invoice-master-row");
        const edit = iconAction("", "pencil", () => editMaster(kind, record));
        edit.title = selectedName(kind, record) + " bearbeiten";
        edit.setAttribute("aria-label", edit.title);
        edit.dataset.invoiceMasterRecord = record.id;
        const detail = masterDescription(kind, record);
        const title = Po("div", "", "invoice-master-row-title");
        title.append(Po("strong", selectedName(kind, record)), ...(detail ? [Po("span", detail)] : []));
        if (kind === "companies" && toolkitInvoiceLogoData(record.logo)) {
          const logo = Po("img", "", "invoice-master-brand-thumbnail");
          logo.src = record.logo;
          logo.alt = "";
          entry.append(logo);
        }
        entry.append(title);
        if (!record.archived && (kind === "customers" || kind === "projects")) {
          const links = linkedInvoices(kind, record.id);
          const documents = iconAction("Rechnungen (" + links.length + ")", "receipt-text", () => editMaster(kind, record, true));
          entry.append(documents);
        }
        if (kind === "companies" || kind === "banks") {
          const value = kind === "companies" ? toolkitInvoiceAddress(record) : record.iban;
          const label = kind === "companies" ? "Anschrift" : "IBAN";
          if (value) {
            const copy = iconAction("", "copy", () => copyMasterValue(value, label));
            copy.title = label + " kopieren";
            copy.setAttribute("aria-label", copy.title + " · " + selectedName(kind, record));
            entry.append(copy);
          }
        }
        entry.append(edit);
        list.append(entry);
      }
      if (!rows.length) list.append(Po("li", needle ? "Keine passenden Einträge." : {
        customers: "Noch keine Kunden hinterlegt.", projects: "Noch keine Projekte angelegt.",
        companies: "Noch keine Unternehmensdaten hinterlegt.", banks: "Noch keine Bankverbindungen hinterlegt.",
        templates: "Noch keine eigenen Rechnungsvorlagen angelegt.",
      }[kind], "home-list-empty"));
    }
    showRecords();
    filter.addEventListener("input", () => { masterQueries.set(kind, filter.value); showRecords(); });
    archived.addEventListener("change", () => {
      if (archived.checked) archivedSections.add(kind);
      else archivedSections.delete(kind);
      showRecords();
    });
    const tools = Po("div", "", "invoice-master-tools");
    tools.append(searchField, archiveToggle);
    panel.replaceChildren(header);
    if (records.length) panel.append(tools);
    panel.append(list);
    if (focusId) panel.querySelector('[data-invoice-master-record="' + focusId + '"]')?.focus();
  }

  function linkedInvoices(kind, id) {
    const relation = kind === "customers" ? "customer" : "project";
    return register.records.filter(record => record.form.links?.[relation]?.id === id)
      .sort((left, right) => right.modified - left.modified);
  }

  function renderLinkedInvoices(kind, record, form) {
    const block = Po("section", "", "invoice-linked-records");
    block.append(Po("h3", "Zugeordnete Rechnungen"));
    const list = Po("ul");
    for (const bill of linkedInvoices(kind, record.id)) {
      const item = Po("li");
      const content = iconAction(bill.issue?.number ?? "Entwurf · " + bill.form.recipientName, "receipt-text", () => {
        leaveMaster(form, () => {
          if (form.isConnected) { form.remove(); renderMaster(kind, record.id); }
          openDocument(bill.id);
        });
      });
      item.append(content, Po("span", statusLabel(bill)), Po("span", displayAmount(bill)));
      list.append(item);
    }
    block.append(list.childElementCount ? list : Po("p", "Diesem Eintrag sind noch keine Rechnungen zugeordnet."));
    return block;
  }

  function leaveMaster(form, leave) {
    if (!masterExit.get(form)?.(leave)) leave();
  }

  function editMaster(kind, source, revealInvoices = false) {
    const panel = areaPanels.get(kind);
    const [, , singular, addLabel] = toolkitInvoiceMasterTabs[kind];
    const form = Po("form", "", "invoice-master-editor");
    form.dataset.masterKind = kind;
    const fields = Po("div", "", "invoice-master-form");
    let layout = toolkitInvoiceLayout(source?.layout);
    let companyLogo = toolkitInvoiceLogoData(source?.logo);
    let logoUpload;
    if (kind === "templates" && !source) layout = toolkitInvoiceDefaultEditorialLayout(layout);
    function close(focusId) {
      form.remove();
      renderMaster(kind, focusId);
      if (!focusId) panel.querySelector("[data-invoice-master-add]")?.focus();
    }
    const header = Po("div", "", "invoice-master-header");
    const back = iconAction("", "arrow-left", () => leaveMaster(form, () => close(source?.id)));
    back.title = "Zur Übersicht";
    back.setAttribute("aria-label", back.title);
    header.append(Po("h2", source ? singular + " bearbeiten" : addLabel));
    const controls = new Map();
    function group(title) {
      const container = Po(title ? "fieldset" : "div", "", "invoice-master-group");
      if (title) container.append(Po("legend", title));
      const body = Po("div", "", "invoice-master-group-fields");
      container.append(body);
      fields.append(container);
      return body;
    }
    function addField(parent, [key, label, placeholder, limit, type, required]) {
      const field = Po("label");
      field.dataset.invoiceMasterField = key;
      const isSelect = Array.isArray(type) || Object.hasOwn(toolkitInvoiceMasterTabs, type);
      const input = Po(isSelect ? "select" : "input");
      let defaultValue = source?.[key];
      if (key === "contactName" && defaultValue === undefined) defaultValue = source?.contact;
      if (key === "countryCode" && !defaultValue) defaultValue = toolkitInvoiceCountryCode(source?.country);
      defaultValue ??= "";
      if (isSelect) {
        const options = Array.isArray(type) ? type : [["", required ? label + " auswählen" : "Keine Zuordnung"],
          ...catalog()[type].filter(record => !record.archived || record.id === defaultValue).map(record => [record.id, selectedName(type, record)])];
        for (const [value, text] of options) input.append(new Option(text, value));
        if (!defaultValue && !options.some(([value]) => value === "")) defaultValue = options[0][0];
      } else {
        input.type = type ?? "text";
        input.placeholder = placeholder;
        input.maxLength = limit;
        if (type === "number") Object.assign(input, {min: "0", max: "365", step: "1"});
        if (key === "rate") input.inputMode = "decimal";
        if (key === "countryCode") {
          input.pattern = "[A-Za-z]{2}";
          input.autocapitalize = "characters";
        }
      }
      input.value = defaultValue;
      input.required = Boolean(required);
      input.name = key;
      controls.set(key, input);
      field.append(Po("span", label), input);
      parent.append(field);
    }
    for (const [heading, definitions] of toolkitInvoiceMasterGroups[kind]) {
      const parent = group(heading);
      for (const definition of definitions) addField(parent, definition);
      if (heading === "Anschrift" && kind === "companies" && source?.legacyAddress) {
        const previous = Po("label");
        previous.dataset.invoiceMasterField = "legacyAddress";
        const address = Po("textarea");
        address.name = "legacyAddress";
        address.value = source.legacyAddress;
        address.maxLength = 300;
        controls.set("legacyAddress", address);
        previous.append(Po("span", "Übernommene Anschrift"), address);
        parent.append(previous);
      }
    }
    let archive;
    function setDirty() {
      form.dataset.dirty = "true";
      if (archive) archive.disabled = true;
    }
    if (kind === "companies") {
      const logoGroup = group("Firmenlogo");
      const field = Po("div", "", "invoice-company-logo");
      const image = Po("img", "", "invoice-company-logo-preview");
      image.alt = "Hinterlegtes Firmenlogo";
      const input = Po("input");
      input.type = "file";
      input.name = "companyLogo";
      input.accept = "image/png,image/jpeg,image/webp";
      input.hidden = true;
      const select = iconAction("Logo auswählen", "upload", () => input.click());
      const remove = iconAction("", "x", () => {
        uploadRevision++;
        companyLogo = "";
        renderLogo();
        setDirty();
      });
      remove.title = "Firmenlogo entfernen";
      remove.setAttribute("aria-label", remove.title);
      let uploadRevision = 0;
      function renderLogo() {
        image.hidden = remove.hidden = !companyLogo;
        if (companyLogo) image.src = companyLogo;
        else image.removeAttribute("src");
        select.lastElementChild.textContent = companyLogo ? "Logo ersetzen" : "Logo auswählen";
      }
      input.addEventListener("change", () => {
        const file = input.files[0];
        if (!file) return;
        input.value = "";
        const revision = ++uploadRevision;
        logoUpload = toolkitInvoiceNormalizeLogo(file).then(data => {
          if (revision !== uploadRevision || !form.isConnected) return;
          companyLogo = data;
          renderLogo();
          setDirty();
        }, error => {
          if (revision === uploadRevision && form.isConnected) errorMessage(error);
        });
      });
      const logoActions = Po("div", "", "toolkit-inline-actions");
      logoActions.append(select, remove);
      field.append(image, logoActions, input);
      logoGroup.append(field);
      renderLogo();
    }
    form.addEventListener("input", event => { if (event.target.type !== "file") setDirty(); });
    const saveForm = async () => {
      await logoUpload;
      if (!form.isConnected) return false;
      if (!form.reportValidity()) return false;
      const changes = Object.fromEntries([...controls].map(([key, control]) => [key, control.value.trim()]));
      if (!changes.name) throw new Error("Gib einen Namen ein.");
      if (changes.countryCode) {
        changes.countryCode = changes.countryCode.toUpperCase();
        const inferred = toolkitInvoiceCountryCode(changes.country);
        if (inferred && inferred !== changes.countryCode) throw new Error("Land und Ländercode stimmen nicht überein.");
      }
      if (kind === "companies" && toolkitInvoiceJoinName(changes).length > 130) throw new Error("Unternehmensname und Rechtsform dürfen zusammen höchstens 130 Zeichen umfassen.");
      if ((kind === "companies" || kind === "customers") && toolkitInvoiceAddress(changes).length > 300) {
        throw new Error("Die vollständige Anschrift darf höchstens 300 Zeichen umfassen.");
      }
      if (kind === "banks") {
        changes.iban = changes.iban.replace(/\s/gu, "").toUpperCase();
        if (!toolkitInvoiceValidIban(changes.iban)) throw new Error("Prüfe die IBAN.");
      }
      if (kind === "projects" && changes.rate && !Number.isFinite(toolkitInvoiceUnits(changes.rate))) throw new Error("Gib einen gültigen Nettopreis ein.");
      const record = toolkitInvoiceMasterRecord(kind, {...source, ...changes,
        id: source?.id ?? $e(), revision: (source?.revision ?? 0) + 1, layout,
        ...(kind === "companies" && {logo:companyLogo})});
      await write(state => {
        const data = catalog(state);
        const current = data[kind].find(entry => entry.id === record.id);
        if (current?.revision !== source?.revision) throw new Error("Dieser Eintrag wurde in einem anderen Fenster geändert.");
        for (const [key, relation] of [["customerId", "customers"], ["companyId", "companies"]]) {
          if (record[key] && !data[relation].some(entry => entry.id === record[key] && (!entry.archived || source?.[key] === record[key]))) {
            throw new Error("Die gewählte Zuordnung ist nicht mehr verfügbar.");
          }
        }
        return {...state, masterData: {...data, [kind]: current ?
          data[kind].map(entry => entry === current ? record : entry) : [...data[kind], record]}};
      });
      close(record.id);
      report(singular + " gespeichert.");
      return true;
    };
    masterExit.set(form, toolkitMenuExit({
      dirty: () => form.dataset.dirty === "true",
      save: saveForm,
      name: () => source?.name || addLabel,
    }));
    const save = iconAction("Speichern", "save", saveForm, "primary");
    form.addEventListener("submit", event => { event.preventDefault(); save.click(); });
    const actions = Po("div", "", "toolkit-inline-actions");
    actions.append(back, save);
    if (source) {
      archive = iconAction(source.archived ? "Wiederherstellen" : "Archivieren", source.archived ? "rotate-ccw" : "archive", async () => {
        await write(state => {
          const data = catalog(state);
          const current = data[kind].find(record => record.id === source.id);
          if (current?.revision !== source.revision) throw new Error("Dieser Eintrag wurde in einem anderen Fenster geändert.");
          return {...state, masterData: {...data, [kind]: data[kind].map(record => record === current ?
            {...current, archived: !current.archived, revision: current.revision + 1} : record)}};
        });
        close(source.id);
        report(source.archived ? "Eintrag wiederhergestellt." : "Eintrag archiviert.");
      });
      actions.prepend(archive);
    }
    form.append(fields);
    if (kind === "templates") form.append(editInvoiceLayout(layout, proposed => {
      layout = proposed;
      setDirty();
    }));
    header.append(actions);
    const related = source && (kind === "customers" || kind === "projects") ? renderLinkedInvoices(kind, source, form) : null;
    if (related) form.append(related);
    panel.replaceChildren(header, form);
    if (revealInvoices && related) related.querySelector("button")?.focus();
    else controls.get("name")?.focus();
  }

  function editInvoiceLayout(initial, onChange, options = {}) {
    const section = Po("div", "", "invoice-template-editor invoice-editorial");
    if (options.inspectorHost) section.classList.add("invoice-inline-editorial");
    const toolbar = Po("div", "", "toolkit-inline-actions invoice-editorial-tools");
    const workspace = Po("div", "", "invoice-editorial-workspace");
    const inspector = Po("div", "", "invoice-editorial-inspector");
    const scroll = Po("div", "", "invoice-editorial-paper-scroll");
    const paper = yr("svg", {viewBox: "0 0 595.28 841.89", class: "invoice-editorial-paper",
      "aria-label": options.preview ? "Bearbeitbarer Rechnungsentwurf auf A4" : "Bearbeitbare A4-Musterrechnung"});
    const gridId = "invoice-grid-" + $e();
    const gridTile = yr("pattern", {id: gridId, patternUnits: "userSpaceOnUse"});
    const gridLine = yr("path", {class: "invoice-editorial-grid-line"});
    gridTile.append(gridLine);
    const gridDefinitions = yr("defs", {});
    gridDefinitions.append(gridTile);
    const gridLayer = yr("g", {"pointer-events": "none", "aria-hidden": "true"});
    const gridBackdrop = yr("rect", {fill: "url(#" + gridId + ")"});
    const guideX = yr("line", {class: "invoice-editorial-guide"});
    const guideY = yr("line", {class: "invoice-editorial-guide"});
    gridLayer.append(gridBackdrop, guideX, guideY);
    const artwork = yr("g", {"pointer-events": "none"});
    const handles = yr("g");
    const status = Po("p", "", "invoice-editorial-status");
    status.setAttribute("role", "status");
    const legacy = Po("article", "", "invoice-template-sheet");
    const nextPages = Po("div", "", "invoice-editorial-pages");
    const sample = {
      issuerName: "Studio Beispiel GmbH", issuerAddress: "Breite Straße 12\n38855 Wernigerode",
      taxNumber: "DE123456789", recipientName: "Büro Muster", recipientAddress: "Markt 4\n38855 Wernigerode",
      service: "1.–15. Dezember 2026", due: toolkitInvoiceDueAfter(14),
      iban: "DE89 3704 0044 0532 0130 00", recipientType: "private", privatePropertyWork: true,
      items: [
        {description: "Konzeption und Gestaltung", quantity: "5", unit: "Std.", price: "85", rate: "19"},
        {description: "Druckvorbereitung der Broschüre", quantity: "1", unit: "Stk.", price: "140", rate: "19"},
        {description: "Satz und Korrektur", quantity: "2", unit: "Std.", price: "65", rate: "19"},
      ],
    };
    const exampleIssue = {date: toolkitInvoiceDate(), number: "K-" + toolkitInvoiceDate().slice(0, 4) + "-00001"};
    const exampleTitle = "Rechnung " + exampleIssue.number;
    const exampleTotal = toolkitInvoiceTotals(sample);
    const cssFaces = {Helvetica: "Arial, sans-serif", TimesRoman: "Times New Roman, serif", Courier: "Courier New, monospace"};
    const customFaceName = "Invoice_" + $e().replace(/-/gu, "");
    const cssFont = family => family === "Custom" ? customFaceName : cssFaces[family] ?? '"' + family + '"';
    let customFaces = [];
    let faceCache;
    let logoCache;
    let gesture;
    let scheduled;
    let uploadRevision = 0;
    let layout = initial;
    let selected = options.inspectorHost ? "" : "recipient";
    let selection = new Set(selected ? layout.editorial ? groupedKeys(selected) : [selected] : []);
    let isolated = false;
    let geometryInputs = new Map();

    function update(values, refresh = false) {
      layout = toolkitInvoiceLayout({...layout, ...values});
      onChange(layout);
      if (refresh) renderInspector();
      schedule();
    }

    function svgText(value, properties) {
      const node = yr("text", properties);
      node.textContent = value;
      return node;
    }

    function paint(target, operations, logo) {
      target.replaceChildren(...operations.map(operation => {
        const {x, y, width, height, transform} = operation;
        const rotation = transform ? {transform: "rotate(" + transform.rotation + " " + transform.pivotX + " " + transform.pivotY + ")"} : {};
        if (operation.kind === "text") {
          return svgText(operation.text, {x, y, ...rotation, fill: operation.color, "font-size": operation.size,
            "font-family": cssFont(operation.font),
            "font-weight": operation.bold ? 700 : 400, ...(operation.width > 0 && {textLength: operation.width, lengthAdjust: "spacingAndGlyphs"})});
        }
        if (operation.kind === "rule") return yr("line", {x1:x,y1:y,x2:x + width,y2:y + (operation.deltaY ?? 0),...rotation,
          stroke:operation.color,"stroke-width":operation.thickness,...operation.dash && {"stroke-dasharray":operation.dash.join(" ")}});
        if (operation.kind === "cell-fill") return yr("rect", {x,y,width,height,...rotation,fill:operation.color});
        return yr("image", {x, y, width, height, ...rotation, href: operation.kind === "watermark" ? IOe("invoice") : logo});
      }));
    }

    async function prepareFonts(current) {
      const kinds = [...new Set([current.font, ...Object.values(current.editorial?.blocks ?? {}).map(item => item.font),
        ...(current.editorial?.decorations ?? []).map(item => item.font)])].sort().join(",");
      if (faceCache?.kinds === kinds && faceCache?.custom === current.customFont?.regular && faceCache?.bold === current.customFont?.bold) return faceCache.loading;
      const previous = faceCache;
      const loading = (async () => {
        const {PDFDocument, StandardFonts} = await Promise.resolve().then(() => (eP(), oBe));
        const pdf = await PDFDocument.create();
        const faces = await toolkitInvoiceFaces(pdf, StandardFonts, current);
        if (kinds.split(",").includes("Custom") && (previous?.custom !== current.customFont?.regular || previous?.bold !== current.customFont?.bold || !customFaces.length)) {
          const loaded = await Promise.all([[current.customFont.regular, "400"], [current.customFont.bold, "700"]]
            .filter(([source]) => source).map(([source, weight]) => new FontFace(customFaceName, toolkitInvoiceFontBytes(source), {weight}).load()));
          if (faceCache?.loading === loading && section.isConnected) {
            for (const font of customFaces) document.fonts.delete(font);
            customFaces = loaded;
            for (const font of customFaces) document.fonts.add(font);
          }
        }
        return faces;
      })();
      faceCache = {kinds, custom: current.customFont?.regular, bold: current.customFont?.bold, loading};
      return loading;
    }

    async function logoDimensions(logo) {
      if (!logo) return null;
      if (logoCache?.source === logo) return logoCache.result;
      const image = new Image();
      image.src = logo;
      const result = image.decode().then(() => ({width: image.naturalWidth, height: image.naturalHeight}));
      logoCache = {source: logo, result};
      return result;
    }

    let paintRevision = 0;
    function schedule() {
      if (scheduled) return;
      scheduled = requestAnimationFrame(() => { scheduled = 0; renderPreview(); });
    }

    function previewInput(current) {
      if (options.preview) return options.preview(current);
      const company = available("companies")[0];
      const form = {...sample, smallBusiness: current.defaultTaxMode === "small-business", links: {company, template: {layout: current}}};
      const total = form.smallBusiness ? toolkitInvoiceTotals(form) : exampleTotal;
      return {title: exampleTitle, sections: toolkitInvoiceSections(form, exampleIssue, total)};
    }

    async function renderPreview() {
      const revision = ++paintRevision;
      const watermarked = Boolean(options.preview) && toolkitInvoiceHasWatermark();
      const editable = Boolean(layout.editorial);
      scroll.hidden = !editable;
      legacy.hidden = editable;
      if (!editable) {
        const {title, sections} = previewInput(layout);
        legacy.style.fontFamily = cssFont(layout.font);
        legacy.dataset.heading = layout.heading;
        legacy.dataset.density = layout.density;
        legacy.dataset.margin = layout.margin;
        legacy.style.setProperty("--invoice-paper-accent", toolkitInvoiceReadableAccent(layout.accent));
        const header = Po("header", "", "invoice-template-sheet-header");
        header.append(Po("strong", title));
        if (sections.layout.logo && sections.layout.logoMode !== "none") {
          const image = Po("img");
          image.src = sections.layout.logo;
          image.alt = "Firmenlogo";
          header.append(image);
        }
        const groups = sections.map(([title, ...lines]) => {
          const block = Po("div", "", "invoice-template-sheet-block");
          block.append(Po("strong", title), ...lines.map(line => Po("div", line)));
          return block;
        });
        const footer = Po("div", "", "invoice-template-sheet-footer");
        const watermark = Po("img");
        watermark.src = IOe("invoice");
        watermark.alt = "";
        if (watermarked) footer.append(watermark, Po("span", toolkitInvoicePublisher));
        footer.append(Po("span", "1 / 1"));
        legacy.replaceChildren(header, ...groups, footer);
        status.textContent = "";
        return;
      }
      try {
        const current = gesture?.proposals ? withBoxes(gesture.proposals) : layout;
        const {title, sections} = previewInput(current);
        const effective = sections.layout;
        const faces = await prepareFonts(effective);
        const logo = effective.logoMode === "none" ? "" : effective.logo;
        const logoSize = await logoDimensions(logo);
        if (revision !== paintRevision) return;
        const plan = toolkitInvoiceRenderPlan(title, sections, effective, faces, logoSize, watermarked);
        paint(artwork, plan.pages[0], logo);
        nextPages.replaceChildren(...plan.pages.slice(1).map((operations, index) => {
          const page = yr("svg", {viewBox: "0 0 595.28 841.89", class: "invoice-editorial-paper", role: "img", "aria-label": "Seite " + (index + 2)});
          paint(page, operations, logo);
          return page;
        }));
        status.textContent = plan.errors[0] ?? "";
        options.onPreview?.(!plan.errors.length);
      } catch (error) {
        if (revision !== paintRevision) return;
        status.textContent = error.message || "Die Vorschau konnte nicht aufgebaut werden.";
        options.onPreview?.(false);
      }
    }

    function editableBox(key) {
      return layout.editorial?.blocks[key] ?? layout.editorial?.decorations.find(item => item.id === key);
    }

    function boxKeys() {
      return [...Object.keys(layout.editorial.blocks), ...layout.editorial.decorations.map(item => item.id)];
    }

    function groupedKeys(key) {
      const group = editableBox(key)?.group;
      return group ? boxKeys().filter(item => editableBox(item).group === group) : [key];
    }

    function selectedBoxes() {
      return new Map([...selection].filter(key => editableBox(key)).map(key => [key, editableBox(key)]));
    }

    function selectionBounds(boxes) {
      if (boxes.size < 2) return boxes.values().next().value;
      const points = [...boxes.values()].flatMap(box => toolkitInvoiceTransformedBounds(box, toolkitInvoicePivot(box)));
      const xs = points.map(([x]) => x);
      const ys = points.map(([, y]) => y);
      const x = Math.min(...xs);
      const y = Math.min(...ys);
      return {x, y, width:Math.max(...xs) - x, height:Math.max(...ys) - y, rotation:0,
        keepAspect:[...boxes.values()].some(box => box.keepAspect || box.rotation)};
    }

    function boxTitle(key) {
      return toolkitInvoiceEditorialBlocks[key] ?? (editableBox(key)?.type === "rule" ? "Trennlinie" : "Freitext");
    }

    function withBox(current, key, box) {
      const {blocks, decorations} = current.editorial;
      const changed = {...box, ...toolkitInvoiceEditorialBox(box, key, current.customFont)};
      const updated = Object.hasOwn(blocks, key) ? {blocks: {...blocks, [key]: changed}} :
        {decorations: decorations.map(item => item.id === key ? changed : item)};
      return {...current, editorial: {...current.editorial, ...updated}};
    }

    function withBoxes(boxes) {
      return [...boxes].reduce((current, [key, box]) => withBox(current, key, box), layout);
    }

    function applyBoxes(boxes) {
      update(withBoxes(boxes));
      syncGeometry();
      syncHandles();
      const reset = inspector.querySelector("[data-invoice-reset-position]");
      if (reset) reset.disabled = !resetTargets(selection).size;
    }

    function updateBox(key, values, refresh = false) {
      const source = editableBox(key);
      if (!source) return;
      update(withBox(layout, key, {...source, ...values}), refresh);
      syncGeometry();
      syncHandles();
    }

    function moved(box, dx, dy, spacing = 0) {
      const {width, inset, bottom} = toolkitInvoicePage;
      const snap = (value, delta) => delta && spacing ? inset + Math.round((value + delta - inset) / spacing) * spacing : value + delta;
      return {
        x: toolkitInvoiceBound(snap(box.x, dx), inset, width - inset - box.width, box.x),
        y: toolkitInvoiceBound(snap(box.y, dy), inset, bottom - box.height, box.y),
      };
    }

    function transformBoxes(boxes, bounds, changes) {
      if (boxes.size === 1) {
        const [key, box] = boxes.entries().next().value;
        const proposed = {...box, ...changes};
        return new Map([[key, {...proposed, ...toolkitInvoiceEditorialBox(proposed, key, layout.customFont)}]]);
      }
      const {inset, width:pageWidth, bottom} = toolkitInvoicePage;
      const target = {...bounds, ...changes};
      const {pivotX, pivotY} = toolkitInvoicePivot(bounds);
      function project(amount) {
        const scaleX = 1 + (target.width / bounds.width - 1) * amount;
        const scaleY = 1 + (target.height / bounds.height - 1) * amount;
        const centerX = bounds.x + (target.x - bounds.x) * amount + bounds.width * scaleX / 2;
        const centerY = bounds.y + (target.y - bounds.y) * amount + bounds.height * scaleY / 2;
        const rotation = (target.rotation - bounds.rotation) * amount;
        return new Map([...boxes].map(([key, box]) => {
          const [dx, dy] = toolkitInvoiceTurn((box.x + box.width / 2 - pivotX) * scaleX,
            (box.y + box.height / 2 - pivotY) * scaleY, rotation);
          const width = box.width * scaleX;
          const height = box.height * scaleY;
          return [key, {...box, x:centerX + dx - width / 2, y:centerY + dy - height / 2,
            width, height, rotation:toolkitInvoiceRotation(box.rotation + rotation)}];
        }));
      }
      const fits = candidates => [...candidates].every(([key, box]) => {
        const minimum = toolkitInvoiceBoxMinimum(key, box.type);
        return box.width >= minimum.width && box.height >= minimum.height &&
          box.x >= inset - .001 && box.y >= inset - .001 &&
          box.x + box.width <= pageWidth - inset + .001 && box.y + box.height <= bottom + .001;
      });
      const proposed = project(1);
      if (fits(proposed)) return proposed;
      let lower = 0;
      let upper = 1;
      for (let step = 0; step < 13; step++) {
        const amount = (lower + upper) / 2;
        if (fits(project(amount))) lower = amount;
        else upper = amount;
      }
      return project(lower);
    }

    function select(key, shouldFocus = false, mode = "replace") {
      if (!editableBox(key)) return;
      if (mode === "isolate") {
        isolated = true;
        selection = new Set([key]);
      } else if (mode === "extend") {
        const peers = groupedKeys(key);
        const active = selection.has(key);
        for (const peer of peers) active ? selection.delete(peer) : selection.add(peer);
        if (!selection.size) selection.add(key);
        isolated = false;
        if (!selection.has(key)) key = [...selection].at(-1);
      } else if (mode !== "retain" || !selection.has(key)) {
        isolated = false;
        selection = new Set(groupedKeys(key));
      }
      selected = key;
      renderInspector();
      syncHandles();
      if (shouldFocus) handles.querySelector('[data-box-key="' + CSS.escape(key) + '"]')?.focus({preventScroll: true});
      options.onSelect?.(key);
    }

    function deselect() {
      if (!options.inspectorHost || !selected || gesture) return false;
      selected = "";
      selection.clear();
      isolated = false;
      syncHandles();
      options.onSelect?.("");
      return true;
    }

    function resetTargets(keys) {
      return new Map([...keys].flatMap(key => {
        const original = options.originalGeometry?.[key];
        const current = editableBox(key);
        return original && current && toolkitInvoiceResetFields.some(field => original[field] !== current[field])
          ? [[key, {...current, ...original}]] : [];
      }));
    }

    function resetElements(keys, focus = false) {
      const boxes = resetTargets(keys);
      if (!boxes.size) return;
      applyBoxes(boxes);
      renderInspector();
      if (focus) handles.querySelector('[data-box-key="' + CSS.escape(selected) + '"]')?.focus({preventScroll: true});
      report(boxes.size > 1 ? "Elemente an den Vorlagenpositionen." : "Element an der Vorlagenposition.");
    }

    function grouppable() {
      return !isolated && selection.size > 1 && (!editableBox(selected)?.group ||
        [...selection].some(key => editableBox(key)?.group !== editableBox(selected).group));
    }

    function groupSelection(group) {
      if (group && !grouppable() || !group && groupedKeys(selected).length < 2) return;
      const keys = group ? [...selection] : groupedKeys(selected);
      const identity = group ? $e() : "";
      applyBoxes(new Map(keys.map(key => [key, {...editableBox(key), group:identity}])));
      select(selected, true);
    }

    function renderHandles() {
      handles.replaceChildren();
      if (!layout.editorial) return;
      const keys = boxKeys();
      for (const key of keys) {
        const rect = yr("rect", {tabindex: 0, role: "button", "data-box-key": key,
          "aria-label": boxTitle(key), "aria-haspopup":"menu",
          "aria-keyshortcuts":"ArrowUp ArrowDown ArrowLeft ArrowRight Alt+ArrowRight Alt+Shift+ArrowRight Control+G Control+Shift+G",
          class: "invoice-editorial-box"});
        const title = yr("title", {});
        title.textContent = boxTitle(key);
        rect.append(title);
        rect.addEventListener("keydown", event => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            select(key, false, event.shiftKey ? "extend" : "replace");
            return;
          }
          const direction = {ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0]}[event.key];
          if (!direction) return;
          event.preventDefault();
          if (selected !== key) select(key, false, "retain");
          const boxes = selectedBoxes();
          const box = selectionBounds(boxes);
          if (event.altKey && event.shiftKey && direction[0]) {
            applyBoxes(transformBoxes(boxes, box, {rotation:box.rotation + direction[0] * 5}));
            return;
          }
          const step = event.shiftKey ? 10 : 1;
          const [dx, dy] = direction.map(distance => distance * step);
          const [shiftX, shiftY] = toolkitInvoiceTurn(dx, dy, box.rotation);
          const change = event.altKey ? toolkitInvoiceResize(box, boxes.size === 1 ? key : "", toolkitInvoiceResizeEdges.se, shiftX, shiftY, 0, box.keepAspect) : moved(box, dx, dy);
          applyBoxes(transformBoxes(boxes, box, change));
        });
        handles.append(rect);
      }
      const overlay = yr("g", {"aria-hidden": "true", class: "invoice-editorial-grips"});
      overlay.append(yr("rect", {class:"invoice-editorial-group-outline"}));
      for (const edge of Object.keys(toolkitInvoiceResizeEdges)) {
        const grip = yr("g", {"data-size-grip": edge, class: "invoice-editorial-resize-handle"});
        grip.append(yr("circle", {class: "invoice-editorial-grab-area", r: 12}), yr("rect", {class: "invoice-editorial-grip", rx: 1.5}));
        overlay.append(grip);
      }
      const spin = yr("g", {"data-rotation-grip": "", class: "invoice-editorial-rotation-handle"});
      spin.append(yr("circle", {class: "invoice-editorial-grab-area", r: 12}),
        yr("circle", {class: "invoice-editorial-grip invoice-editorial-rotation-grip"}));
      overlay.prepend(yr("line", {class: "invoice-editorial-rotation-stem"}));
      overlay.append(spin);
      handles.append(overlay);
      syncHandles();
    }

    function syncHandles() {
      for (const child of handles.querySelectorAll("[data-box-key]")) {
        const key = child.dataset.boxKey;
        const box = gesture?.proposals?.get(key) ?? editableBox(key);
        if (!box) continue;
        for (const attr of ["x", "y", "width", "height"]) child.setAttribute(attr, box[attr]);
        const {rotation, pivotX, pivotY} = toolkitInvoicePivot(box);
        child.setAttribute("transform", "rotate(" + rotation + " " + pivotX + " " + pivotY + ")");
        child.setAttribute("aria-pressed", String(selection.has(key)));
      }
      const boxes = gesture?.proposals ?? selectedBoxes();
      const box = selectionBounds(boxes);
      const grips = handles.querySelector(".invoice-editorial-grips");
      if (grips) grips.style.display = box ? "" : "none";
      if (!box) {
        syncGuides(null);
        return;
      }
      const outline = handles.querySelector(".invoice-editorial-group-outline");
      const members = isolated ? new Map(groupedKeys(selected).map(key => [key, boxes.get(key) ?? editableBox(key)])) : boxes;
      outline.classList.toggle("invoice-editorial-isolated-group", isolated);
      handles.toggleAttribute("data-toolkit-invoice-group-selected", members.size > 1 && !isolated);
      outline.style.display = members.size < 2 ? "none" : "";
      if (members.size > 1) {
        const bounds = selectionBounds(members);
        for (const attr of ["x", "y", "width", "height"]) outline.setAttribute(attr, bounds[attr]);
      }
      const {width: pageWidth, height: pageHeight} = toolkitInvoicePage;
      const transform = toolkitInvoicePivot(box);
      const screenScale = paper.clientWidth / pageWidth || 1;
      const hit = (window.matchMedia("(pointer: coarse)").matches ? 15 : 10) / screenScale;
      const visual = 4.5 / screenScale;
      const cursorNames = ["ew", "nwse", "ns", "nesw"];
      for (const grip of handles.querySelectorAll("[data-size-grip]")) {
        const [dx, dy] = toolkitInvoiceResizeEdges[grip.dataset.sizeGrip];
        const pointX = transform.pivotX + dx * Math.max(box.width / 2, visual * 2.2);
        const pointY = transform.pivotY + dy * Math.max(box.height / 2, visual * 2.2);
        const [x, y] = toolkitInvoicePoint(pointX, pointY, transform);
        grip.setAttribute("transform", "translate(" + x + " " + y + ") rotate(" + box.rotation + ")");
        const cursorIndex = Math.round((Math.atan2(dy, dx) * 180 / Math.PI + box.rotation) / 45);
        grip.style.cursor = cursorNames[(cursorIndex % 4 + 4) % 4] + "-resize";
        grip.firstElementChild.setAttribute("r", hit);
        const marker = grip.lastElementChild;
        for (const [name, value] of Object.entries({x: -visual, y: -visual, width: visual * 2, height: visual * 2})) marker.setAttribute(name, value);
      }
      const rotationGrip = handles.querySelector("[data-rotation-grip]");
      const stem = handles.querySelector(".invoice-editorial-rotation-stem");
      const base = Math.max(box.height / 2, visual * 2.2);
      const above = toolkitInvoicePoint(transform.pivotX, transform.pivotY - base - visual * 5, transform);
      const side = above[0] >= hit && above[0] <= pageWidth - hit && above[1] >= hit && above[1] <= pageHeight - hit ? -1 : 1;
      const [x, y] = toolkitInvoicePoint(transform.pivotX, transform.pivotY + side * (base + visual * 5), transform);
      const [edgeX, edgeY] = toolkitInvoicePoint(transform.pivotX, transform.pivotY + side * base, transform);
      rotationGrip?.setAttribute("transform", "translate(" + x + " " + y + ")");
      rotationGrip?.firstElementChild.setAttribute("r", hit);
      rotationGrip?.lastElementChild.setAttribute("r", visual * 1.12);
      if (stem) for (const [name, value] of Object.entries({x1: edgeX, y1: edgeY, x2: x, y2: y})) stem.setAttribute(name, value);
      syncGuides(box);
    }

    function syncGuides(box) {
      const grid = layout.editorial?.grid;
      gridLayer.style.display = grid?.enabled ? "" : "none";
      gridToggle.setAttribute("aria-pressed", String(Boolean(grid?.enabled)));
      if (gridSpacing) {
        gridSpacing.value = grid?.spacing ?? 10;
        gridSpacing.disabled = !grid?.enabled;
      }
      if (!grid?.enabled) return;
      const {inset, width, bottom} = toolkitInvoicePage;
      const {spacing} = grid;
      for (const [name, value] of Object.entries({x: inset, y: inset, width: spacing, height: spacing})) gridTile.setAttribute(name, value);
      gridLine.setAttribute("d", "M " + spacing + " 0 H 0 V " + spacing);
      for (const [key, value] of Object.entries({x: inset, y: inset, width: width - 2 * inset, height: bottom - inset})) gridBackdrop.setAttribute(key, value);
      guideX.style.display = guideY.style.display = gesture && !gesture.rotate ? "" : "none";
      if (!box || !gesture || gesture.rotate) return;
      const angle = toolkitInvoicePivot(box);
      const target = gesture.edge ? toolkitInvoicePoint(box.x + (gesture.edge[0] + 1) * box.width / 2,
        box.y + (gesture.edge[1] + 1) * box.height / 2, angle) : [box.x, box.y];
      for (const [key, value] of Object.entries({x1: target[0], x2: target[0], y1: inset, y2: bottom})) guideX.setAttribute(key, value);
      for (const [key, value] of Object.entries({x1: inset, x2: width - inset, y1: target[1], y2: target[1]})) guideY.setAttribute(key, value);
    }

    function pagePoint(event) {
      const transform = paper.getScreenCTM();
      return transform ? new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse()) : null;
    }

    toolkitBindGroupClickGuard(paper,event=>event.target.closest("[data-box-key]")?.dataset.boxKey);
    paper.addEventListener("pointerdown", event => {
      const target = event.target.closest("[data-size-grip], [data-rotation-grip], [data-box-key]");
      if (event.button !== 0 || !event.isPrimary || gesture) return;
      if (!target) { deselect(); return; }
      const edge = toolkitInvoiceResizeEdges[target.dataset.sizeGrip];
      const rotate = target.hasAttribute("data-rotation-grip");
      const key = edge || rotate ? selected : target.dataset.boxKey;
      const point = pagePoint(event);
      if (!editableBox(key) || !point) return;
      event.preventDefault();
      if (!edge && !rotate && event.shiftKey) { select(key, true, "extend"); return; }
      select(key, true, "retain");
      const boxes = selectedBoxes();
      const box = selectionBounds(boxes);
      gesture = {key, box, boxes, edge, rotate, id: event.pointerId, point, clientX: event.clientX, clientY: event.clientY};
      paper.setPointerCapture(event.pointerId);
    });
    paper.addEventListener("touchstart", event => {
      // Chromium can start a scroll from an SVG shape despite touch-action on that shape.
      if (gesture && event.touches.length === 1 && event.cancelable) event.preventDefault();
    }, {passive: false});
    paper.addEventListener("pointermove", event => {
      if (gesture?.id !== event.pointerId) return;
      const {key, box, boxes, point, edge, rotate, clientX, clientY} = gesture;
      const current = pagePoint(event);
      if (!current || Math.hypot(event.clientX - clientX, event.clientY - clientY) < 2 && !gesture.proposals) return;
      const grid = layout.editorial.grid;
      const spacing = grid.enabled && !event.altKey ? grid.spacing : 0;
      const dx = current.x - point.x;
      const dy = current.y - point.y;
      let changes;
      if (rotate) {
        const {pivotX, pivotY} = toolkitInvoicePivot(box);
        const angle = item => Math.atan2(item.y - pivotY, item.x - pivotX) * 180 / Math.PI;
        const step = event.shiftKey ? 15 : 1;
        changes = {rotation: Math.round((box.rotation + angle(current) - angle(point)) / step) * step};
      } else if (edge) {
        changes = toolkitInvoiceResize(box, boxes.size === 1 ? key : "", edge, dx, dy, spacing, event.shiftKey || box.keepAspect);
      } else {
        changes = moved(box, dx, dy, spacing);
      }
      gesture.proposals = transformBoxes(boxes, box, changes);
      syncHandles();
      syncGeometry(selectionBounds(gesture.proposals));
      schedule();
    });
    function endGesture(event) {
      if (event.pointerId !== gesture?.id) return;
      const {boxes, proposals} = gesture;
      gesture = null;
      if (event.type === "pointerup" && proposals && [...proposals].some(([key, proposed]) =>
        ["x", "y", "width", "height", "rotation"].some(name => boxes.get(key)[name] !== proposed[name]))) applyBoxes(proposals);
      else { syncHandles(); syncGeometry(); schedule(); }
    }
    paper.addEventListener("pointerup", endGesture);
    paper.addEventListener("pointercancel", endGesture);
    paper.addEventListener("lostpointercapture", endGesture);
    paper.addEventListener("dblclick", event => {
      const target = event.target.closest("[data-box-key]") ??
        document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-box-key]");
      if (!target || !paper.contains(target)) return;
      const key = target.dataset.boxKey;
      if (groupedKeys(key).length > 1) {
        if (!toolkitConfirmGroupDoubleClick(paper, key)) return;
        event.preventDefault();
        select(key, true, "isolate");
      } else if (options.contentFields) {
        select(key);
        inspector.querySelector(".invoice-editorial-block-text input, .invoice-editorial-block-text textarea, [name=decoration-text]")?.focus();
      }
    });

    function elementMenu(event, target) {
      if (!target) return;
      event.preventDefault();
      const key = target.dataset.boxKey;
      if (selected !== key) select(key, false, "retain");
      const bounds = target.getBoundingClientRect();
      const items = [];
      if (grouppable()) items.push({label:"Gruppieren", icon:"group", action:() => groupSelection(true)});
      if (groupedKeys(selected).length > 1) {
        items.push({label:"Gruppierung aufheben", icon:"ungroup", action:() => groupSelection(false)});
        if (isolated) items.push({label:"Gruppe auswählen", icon:"group", action:() => select(key, true)});
      }
      if (options.originalGeometry?.[key]) items.push({label:"An Vorlagenposition zurücksetzen", icon:"rotate-ccw",
        disabled: !resetTargets([key]).size, action:() => resetElements([key])});
      if (items.length) sd({x:event.clientX || bounds.left, y:event.clientY || bounds.bottom, anchor:target, items});
    }

    paper.addEventListener("contextmenu", event => elementMenu(event, event.target.closest("[data-box-key]")));
    paper.addEventListener("keydown", event => {
      if (event.key === "Escape" && (gesture || isolated)) {
        event.preventDefault();
        event.stopPropagation();
        if (gesture) paper.releasePointerCapture(gesture.id);
        else select(selected, true);
      } else if (event.key === "Escape" && deselect()) {
        event.preventDefault();
        event.stopPropagation();
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "g") {
        event.preventDefault();
        event.stopPropagation();
        groupSelection(!event.shiftKey);
      } else if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") {
        elementMenu(event, event.target.closest("[data-box-key]"));
      }
    });

    function field(parent, label, name, input, value, change) {
      const wrap = Po("label");
      input.name = name;
      if (input.type === "checkbox") input.checked = value;
      else input.value = value;
      input.addEventListener(input.type === "color" ? "input" : "change", () =>
        change(input.type === "number" ? input.valueAsNumber : input.type === "checkbox" ? input.checked : input.value));
      wrap.append(Po("span", label), input);
      parent.append(wrap);
      return input;
    }

    function choice(parent, label, name, value, options, change) {
      const input = Po("select");
      for (const [key, caption] of options) input.append(new Option(caption, key));
      return field(parent, label, name, input, value, change);
    }

    function number(parent, label, name, value, minimum, maximum, step, change) {
      const input = Po("input");
      Object.assign(input, {type: "number", min: minimum, max: maximum, step});
      return field(parent, label, name, input, value, change);
    }

    function syncGeometry(box = selectionBounds(selectedBoxes())) {
      if (!box) return;
      for (const [key, input] of geometryInputs) input.value = Number(box[key].toFixed(2));
    }

    function uploadFile(accept, name) {
      const input = Po("input");
      input.type = "file";
      input.accept = accept;
      input.name = name;
      input.hidden = true;
      return input;
    }

    function tool(label, icon, operation, iconOnly = false) {
      const button = iconAction(iconOnly ? "" : label, icon, operation);
      if (iconOnly) {
        button.title = label;
        button.setAttribute("aria-label", label);
      }
      return button;
    }

    async function normalizeLogo(file) {
      if (typeof toolkitInvoiceNormalizeLogo === "function") return toolkitInvoiceNormalizeLogo(file);
      if (file.size > 5 * 1024 * 1024 || !/^image\/(png|jpeg|webp)$/iu.test(file.type)) throw new Error("Wähle ein PNG-, JPEG- oder WebP-Bild bis 5 MB.");
      const source = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = source;
        await image.decode();
        const canvas = Po("canvas");
        for (const limit of [320, 220, 160, 120]) {
          const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
          canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
          canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
          const result = canvas.toDataURL("image/png");
          if (result.length <= 64000) return result;
        }
        throw new Error("Das Logo ist nach der Skalierung zu groß.");
      } finally { URL.revokeObjectURL(source); }
    }

    async function importFont(file, weight) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const fileType = new TextDecoder().decode(bytes.subarray(0, 4));
      const kind = fileType === "OTTO" ? "otf" : bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0 ? "ttf" : "";
      if (!kind || bytes.length > toolkitInvoiceCustomFontLimit) throw new Error("Wähle eine statische TTF- oder OTF-Datei bis 1 MB.");
      if (typeof toolkitInvoiceFontkit === "undefined") throw new Error("Eigene Schriften sind in dieser Installation nicht verfügbar.");
      let font;
      try {
        font = toolkitInvoiceFontkit.create(bytes);
        if (typeof font.createSubset !== "function" || Object.keys(font.variationAxes ?? {}).length) throw new Error();
        await new FontFace(customFaceName, bytes, {weight: weight === "bold" ? "700" : "400"}).load();
      } catch { throw new Error("Die Datei ist keine unterstützte statische TTF- oder OTF-Schrift."); }
      const chunks = [];
      for (let offset = 0; offset < bytes.length; offset += 32768) chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 32768)));
      return {name: font.familyName || file.name.replace(/\.[^.]+$/u, ""), data: "data:font/" + kind + ";base64," + btoa(chunks.join(""))};
    }

    function fontTools() {
      const row = Po("div", "", "toolkit-inline-actions");
      const revisionFor = new Map();
      for (const [weight, label] of [["regular", layout.customFont ? "Schrift ersetzen" : "Schrift laden"], ["bold", "Fettschnitt laden"]]) {
        if (weight === "bold" && !layout.customFont) continue;
        const input = uploadFile(".ttf,.otf", "font-" + weight);
        input.addEventListener("change", async () => {
          const file = input.files[0];
          if (!file) return;
          if (file.size > toolkitInvoiceCustomFontLimit) { report("Wähle eine statische TTF- oder OTF-Datei bis 1 MB."); return; }
          const revision = Symbol();
          revisionFor.set(weight, revision);
          try {
            const face = await importFont(file, weight);
            if (revisionFor.get(weight) !== revision || !section.isConnected) return;
            const customFont = weight === "regular" ? {name: face.name, regular: face.data, bold: ""} : {...layout.customFont, bold: face.data};
            update({customFont, font: "Custom"}, true);
          } catch (error) { errorMessage(error); }
        });
        row.append(tool(label, "upload", () => input.click()), input);
      }
      if (layout.customFont) row.append(tool("Eigene Schrift entfernen", "x", () => update({font: "Helvetica", customFont: null}, true), true));
      return row;
    }

    function renderInspector() {
      const master = Po("details", "", "invoice-editorial-global");
      master.open = inspector.querySelector(".invoice-editorial-global")?.open ?? false;
      const controls = Po("div", "", "invoice-editorial-fields");
      const color = Po("input");
      color.type = "color";
      field(controls, "Akzentfarbe", "accent", color, layout.accent, accent => update({accent}));
      const fonts = toolkitInvoiceFontChoices().filter(([key]) => key !== "Custom" || layout.customFont)
        .map(([key, title]) => [key, key === "Custom" ? layout.customFont.name || title : title]);
      choice(controls, "Dokumentschrift", "font", layout.font, fonts, font => update({font}));
      controls.append(fontTools());
      const logo = uploadFile("image/png,image/jpeg,image/webp", "logo");
      const logoActions = Po("div", "", "toolkit-inline-actions");
      logo.addEventListener("change", async () => {
        const file = logo.files[0];
        if (!file) return;
        const revision = ++uploadRevision;
        try {
          const data = await normalizeLogo(file);
          if (revision === uploadRevision && section.isConnected) update({logo: data, logoMode: "template"}, true);
        } catch (error) { if (revision === uploadRevision) errorMessage(error); }
      });
      logoActions.append(tool(layout.logo ? "Logo ersetzen" : "Logo laden", "image-up", () => logo.click()), logo);
      if (layout.logo) logoActions.append(tool("Vorlagenlogo entfernen", "x", () => {
        uploadRevision++;
        update({logo: "", logoMode: layout.logoMode === "none" ? "none" : "inherit"}, true);
      }, true));
      const logoOptions = [["inherit", "Unternehmenslogo"], ...(layout.logo ? [["template", "Vorlagenlogo"]] : []), ["none", "Ohne Logo"]];
      choice(controls, "Firmenlogo", "logoMode", layout.logoMode, logoOptions,
        logoMode => update({logoMode}));
      controls.append(logoActions);
      master.append(Po("summary", "Schrift, Farbe und Logo"), controls);
      const texts = Po("details", "", "invoice-editorial-global");
      if (!options.preview) {
        texts.open = inspector.querySelector(".invoice-template-texts")?.open ?? false;
        texts.classList.add("invoice-template-texts");
        const textControls = Po("div", "", "invoice-editorial-fields");
        choice(textControls, "Umsatzsteuer der Vorlage", "defaultTaxMode", layout.defaultTaxMode,
          [["", "Einstellung der Rechnung übernehmen"], ["regular", "Einzelne Positionen versteuern"], ["small-business", "Kleinunternehmerregelung (§ 19 UStG)"]],
          defaultTaxMode => update({defaultTaxMode}));
        for (const [key, caption, placeholder, limit] of [
          ["defaultNotes", "Weitere Hinweise", "Vielen Dank für die Zusammenarbeit.", 500],
          ["smallBusinessText", "Kleinunternehmerhinweis", toolkitInvoiceSmallBusinessText, 230],
        ]) {
          const input = Po("textarea");
          Object.assign(input, {maxLength: limit, rows: 3, placeholder});
          field(textControls, caption, key, input, layout[key], value => update({[key]: value}));
        }
        texts.append(Po("summary", "Rechnungshinweise"), textControls);
      }

      inspector.replaceChildren(master, ...texts.childElementCount ? [texts] : []);
      geometryInputs = new Map();
      const box = editableBox(selected);
      if (!box) {
        if (layout.editorial || options.inspectorHost) return;
        inspector.prepend(tool("Freies Layout aktivieren", "layout-template", () => {
          setLayout({editorial: toolkitInvoiceEditorialStart(layout)});
        }));
        return;
      }
      const primary = Po("fieldset", "", "invoice-editorial-fields invoice-editorial-box-fields");
      const selectedGeometry = selectionBounds(selectedBoxes());
      const multiple = selection.size > 1;
      primary.append(Po("legend", multiple ? "Elementgruppe bearbeiten" : boxTitle(selected)));
      if (!options.inspectorHost) {
        const keys = boxKeys();
        choice(primary, "Element", "block", selected, keys.map(key => [key, boxTitle(key)]), key => select(key));
      }
      const content = options.contentFields?.(selected);
      if (content?.childElementCount) primary.append(content);
      if (box.type !== "rule" && selected !== "logo") {
        const typography = Po("div", "", "invoice-editorial-geometry invoice-editorial-type");
        number(typography, "Schriftgröße (pt)", "fontSize", box.fontSize, 7, 42, .1, fontSize => updateBox(selected, {fontSize}));
        choice(typography, "Schriftschnitt", "block-weight", box.weight ?? "",
          [["", "Automatisch"], ["regular", "Normal"], ["bold", "Fett"]], weight => {
            updateBox(selected, {weight});
          });
        primary.append(typography);
      }
      if (options.originalGeometry) {
        const reset = tool("An Vorlagenposition zurücksetzen", "rotate-ccw", () => resetElements(selection, true));
        reset.dataset.invoiceResetPosition = "";
        reset.disabled = !resetTargets(selection).size;
        primary.append(reset);
      }
      const dimensions = Po("div", "", "invoice-editorial-geometry");
      for (const [key, label] of [["x", "X"], ["y", "Y"], ["width", "Breite"], ["height", "Höhe"]]) {
        const coordinate = key === "x" || key === "y";
        const minimum = multiple && coordinate ? -1000 : 2;
        const maximum = multiple ? 1500 : 790;
        geometryInputs.set(key, number(dimensions, label + " (pt)", key,
          Number(selectedGeometry[key].toFixed(2)), minimum, maximum, .01, value => {
          const boxes = selectedBoxes();
          const current = selectionBounds(boxes);
          if (!Number.isFinite(value)) { syncGeometry(current); return; }
          let changes;
          if (coordinate) {
            changes = moved(current, key === "x" ? value - current.x : 0, key === "y" ? value - current.y : 0);
          } else if (current.keepAspect) {
            const [dx, dy] = toolkitInvoiceTurn(key === "width" ? value - current.width : 0,
              key === "height" ? value - current.height : 0, current.rotation);
            changes = toolkitInvoiceResize(current, multiple ? "" : selected, toolkitInvoiceResizeEdges.se, dx, dy, 0, true);
          } else changes = {[key]:value};
          applyBoxes(transformBoxes(boxes, current, changes));
        }));
      }
      primary.append(dimensions);
      const lockAspect = Po("input");
      lockAspect.type = "checkbox";
      const preserveDimensions = field(primary, "Proportionen sperren", "keepAspect", lockAspect, box.keepAspect,
        keepAspect => updateBox(selected, {keepAspect}));
      preserveDimensions.parentElement.classList.add("invoice-editorial-toggle");
      geometryInputs.set("rotation", number(primary, multiple ? "Drehung ändern (°)" : "Drehung (°)",
        "rotation", selectedGeometry.rotation, -180, 180, .01, rotation => {
          if (!Number.isFinite(rotation)) { syncGeometry(); return; }
          const boxes = selectedBoxes();
          applyBoxes(transformBoxes(boxes, selectionBounds(boxes), {rotation}));
        }));
      if (box.type === "text") {
        const input = Po("textarea");
        input.maxLength = 240;
        input.rows = 3;
        field(primary, "Freitext", "decoration-text", input, box.text, text => updateBox(selected, {text}));
      }
      if (selected !== "logo") {
        const ink = Po("input");
        ink.type = "color";
        field(primary, "Farbe", "color", ink, box.color || layout.accent, value => updateBox(selected, {color: value}));
        if (box.color) primary.append(tool("Standardfarbe verwenden", "rotate-ccw", () => updateBox(selected, {color: ""}, true)));
      }
      if (selected !== "logo" && box.type !== "rule") {
        choice(primary, "Schrift", "block-font", box.font, [["", "Dokumentschrift"], ...fonts], font => updateBox(selected, {font}));
        const typography = Po("div", "", "invoice-editorial-geometry");
        number(typography, "Zeilenabstand", "lineHeight", box.lineHeight, 1.05, 2.2, .01, lineHeight => updateBox(selected, {lineHeight}));
        primary.append(typography);
      }
      if (box.type !== "rule") {
        choice(primary, "Ausrichtung", "block-align", box.align, [["left", "Links"], ["center", "Mittig"], ["right", "Rechts"]],
          align => updateBox(selected, {align}));
        number(primary, "Innenabstand (pt)", "padding", box.padding, 0, 14, .25, padding => updateBox(selected, {padding}));
      }
      if (!box.type && !["title", "logo"].includes(selected)) {
        const toggle = Po("input");
        toggle.type = "checkbox";
        field(primary, "Überschrift anzeigen", "showHeading", toggle, box.showHeading, showHeading => updateBox(selected, {showHeading}));
      }
      if (box.type) primary.append(tool("Element entfernen", "trash-2", () => {
        update({editorial: {...layout.editorial, decorations: layout.editorial.decorations.filter(item => item.id !== selected)}});
        select("recipient");
        renderHandles();
      }));
      inspector.prepend(primary);
    }

    function decoration(type) {
      if (!layout.editorial || layout.editorial.decorations.length >= 12) {
        report("Eine Vorlage kann bis zu zwölf freie Elemente enthalten.");
        return;
      }
      const id = $e();
      const item = {id, type, text: type === "text" ? "Ergänzender Text" : "", x: 38, y: type === "rule" ? 764 : 728,
        width: type === "rule" ? 519 : 250, height: type === "rule" ? 3 : 38};
      update({editorial: {...layout.editorial, decorations: [...layout.editorial.decorations, item]}});
      select(id);
      renderHandles();
      if (type === "text") inspector.querySelector("[name=decoration-text]")?.select();
    }

    const addRule = tool("Trennlinie", "minus", () => decoration("rule"), Boolean(options.inspectorHost));
    const addText = tool("Freitext", "type", () => decoration("text"), Boolean(options.inspectorHost));
    const fitPage = tool("Ganze Seite einpassen", "maximize", () => {
      const fitted = scroll.toggleAttribute("data-fit-page");
      fitPage.setAttribute("aria-pressed", String(fitted));
      fitPage.title = fitted ? "Auf Seitenbreite zurücksetzen" : "Ganze Seite einpassen";
      fitPage.setAttribute("aria-label", fitPage.title);
    }, true);
    if (options.inspectorHost) scroll.setAttribute("data-fit-page", "");
    fitPage.setAttribute("aria-pressed", String(Boolean(options.inspectorHost)));
    if (options.inspectorHost) {
      fitPage.title = "Auf Seitenbreite zurücksetzen";
      fitPage.setAttribute("aria-label", fitPage.title);
    }
    const gridTools = Po("div", "", "invoice-editorial-grid-controls");
    const gridToggle = tool("Am Raster ausrichten", "grid-3x3", () => {
      const {grid} = layout.editorial;
      update({editorial: {...layout.editorial, grid: {...grid, enabled: !grid.enabled}}});
      syncHandles();
    }, Boolean(options.inspectorHost));
    gridToggle.title = "Rasterfang beim Ziehen mit Alt vorübergehend lösen";
    gridTools.append(gridToggle);
    const gridSpacing = choice(gridTools, "Rasterweite", "grid-spacing", layout.editorial?.grid.spacing ?? 10,
      toolkitInvoiceGridSteps.map(step => [String(step), step + " pt"]), spacing => {
        update({editorial: {...layout.editorial, grid: {...layout.editorial.grid, spacing: Number(spacing)}}});
        syncHandles();
      });
    if (options.inspectorHost) {
      const editing = Po("div", "", "invoice-editorial-edit-tools");
      editing.append(addRule, addText, fitPage, gridTools);
      toolbar.append(editing);
    } else {
      toolbar.append(addRule, addText, fitPage, gridTools);
    }
    function setLayout(values) {
      update(values);
      addRule.hidden = !layout.editorial;
      addText.hidden = !layout.editorial;
      fitPage.hidden = gridTools.hidden = !layout.editorial;
      if (selected && !editableBox(selected)) selected = options.inspectorHost ? "" : "recipient";
      selection = new Set(selected ? layout.editorial ? groupedKeys(selected) : [selected] : []);
      isolated = false;
      renderInspector();
      renderHandles();
      options.onSelect?.(selected);
      options.onMode?.(Boolean(layout.editorial));
    }
    const paperWatcher = new ResizeObserver(() => syncHandles());
    paperWatcher.observe(paper);
    const observer = new MutationObserver(() => {
      if (section.isConnected) return;
      cancelAnimationFrame(scheduled);
      paintRevision++;
      for (const font of customFaces) document.fonts.delete(font);
      customFaces = [];
      paperWatcher.disconnect();
      observer.disconnect();
    });
    observer.observe(root, {childList: true, subtree: true});
    paper.append(gridDefinitions, gridLayer, artwork, handles);
    scroll.append(paper, nextPages);
    workspace.append(scroll, legacy);
    if (options.inspectorHost) options.inspectorHost.append(inspector);
    else workspace.append(inspector);
    section.append(toolbar, status, workspace);
    options.setRefresh?.(schedule);
    options.setDeselect?.(deselect);
    options.setEnable?.(() => setLayout({editorial: toolkitInvoiceEditorialStart(layout)}));
    addRule.hidden = !layout.editorial;
    addText.hidden = !layout.editorial;
    fitPage.hidden = gridTools.hidden = !layout.editorial;
    renderInspector();
    renderHandles();
    schedule();
    document.dispatchEvent(new CustomEvent("kulinna:invoice-template-editor", {detail: {
      container: toolbar, getLayout: () => structuredClone(layout), setLayout, templateId: options.templateId,
    }}));
    return section;
  }

  const archiveFilter = Po("label", "", "invoice-archive-filter");
  const showArchived = Po("input");
  showArchived.type = "checkbox";
  archiveFilter.append(showArchived, Po("span", "Ausgeblendete Rechnungen anzeigen"));
  showArchived.addEventListener("change", renderDashboard);
  search.closest("label").after(archiveFilter);

  async function moveDraftToTrash(record) {
    const entry = tabs.get(record.id);
    const version = entry?.version ?? record.version;
    const form = structuredClone(entry?.form ?? record.form);
    const id = $e();
    const title = form.recipientName || "Rechnungsentwurf";
    const blob = toolkitInvoiceDraftFile(title, form);
    const timestamp = Date.now();
    const snapshot = {id, workspace: "invoice", invoiceDraftTrash: true, title, folder: "", filename: blob.name,
      blob, modified: timestamp, saveDestination: "library"};
    await write((state, store) => {
      const current = state.records.find(item => item.id === record.id);
      if (!current || current.issue || current.version !== version) {
        throw new Error("Der Rechnungsentwurf wurde inzwischen geändert. Öffne den aktuellen Stand erneut.");
      }
      store.put({record: snapshot, deletedAt: timestamp, draft: {...current, form, version: version + 1, modified: timestamp}},
        toolkitTrashPrefix + id);
      return {...state, records: state.records.filter(item => item !== current)};
    });
    if (entry) {
      closeDocument(record.id);
      toolkitNewDocuments.delete(toolkitDocumentKey("invoice", record.id));
      toolkitAfterClosing?.("invoice");
      await hk();
    }
    notify();
    document.dispatchEvent(new Event("kulinna:archive-changed"));
    toolkitUpdateTrash().catch(errorMessage);
    report("Rechnungsentwurf in den Papierkorb verschoben.");
  }

  async function restoreDraftFromTrash(id) {
    const key = toolkitTrashPrefix + id;
    await write((state, store, entry) => {
      if (!entry?.record.invoiceDraftTrash || !entry.draft || entry.draft.issue ||
          entry.deletedAt + toolkitTrashLifetime <= Date.now()) {
        throw new Error("Dieser Rechnungsentwurf ist im Papierkorb nicht mehr verfügbar.");
      }
      if (state.records.some(record => record.id === entry.draft.id)) throw new Error("Ein Entwurf mit dieser Kennung ist bereits vorhanden.");
      store.delete(key);
      return {...state, records: [...state.records, entry.draft]};
    }, key);
    notify();
    report("Rechnungsentwurf wiederhergestellt.");
  }

  async function toggleIssuedArchive(record) {
    const hiddenInRegister = record.hiddenInRegister !== true;
    await write(state => ({...state, records: state.records.map(item => item.id === record.id && item.issue ?
      {...item, hiddenInRegister} : item)}));
    notify();
    report(record.hiddenInRegister ? "Rechnung wieder eingeblendet." : "Rechnung ausgeblendet. Das Original bleibt im Archiv.");
  }

  function invoiceRecordMenu(event, record, trigger) {
    event.preventDefault();
    event.stopPropagation();
    const box = trigger.getBoundingClientRect();
    const archive = record.hiddenInRegister === true;
    sd({x: event.clientX || box.left, y: event.clientY || box.bottom, anchor: trigger, items: [
      {icon: "folder-open", label: "Öffnen", action: () => openDocument(record.id)},
      toolkitShareFileItem({workspace:"invoice", id:record.id, title:record.issue?.number || record.form.recipientName || "Rechnungsentwurf"},
        trigger, () => {
          if (!record.issue) return toolkitInvoiceDraftFile(record.form.recipientName || "Rechnungsentwurf", tabs.get(record.id)?.form ?? record.form);
          const title = "Rechnung-" + record.issue.number;
          return record.issue.pdf instanceof Blob ? new File([record.issue.pdf], P8(title,"pdf"), {type:"application/pdf"}) : null;
        }),
      record.issue ? {icon: archive ? "eye" : "eye-off", label: archive ? "Rechnung einblenden" : "Rechnung ausblenden",
        action: () => toggleIssuedArchive(record).catch(errorMessage)}
        : {icon: "trash-2", label: "In den Papierkorb verschieben", action: () => moveDraftToTrash(record).catch(errorMessage)},
    ]});
  }

  function renderDashboard() {
    const list = root.querySelector("#invoice-list");
    const query = search.value.trim().toLocaleLowerCase("de");
    archiveFilter.hidden = !register.records.some(record => record.hiddenInRegister === true);
    if (archiveFilter.hidden) showArchived.checked = false;
    const records = register.records.filter(record => (showArchived.checked || record.hiddenInRegister !== true) && [record.issue?.number, record.form.recipientName, record.form.links?.project?.name,
      record.form.links?.project?.code].some(value =>
      value?.toLocaleLowerCase("de").includes(query))).sort((left, right) => right.modified - left.modified);
    const buttons = records.map(record => {
      const row = Po("li", "", "home-document");
      const label = Po("span", "", "home-document-name");
      const title = record.issue ? "Rechnung-" + record.issue.number : record.form.recipientName || "Rechnungsentwurf";
      const name = Po("strong", title);
      name.dataset.toolkitFileName = "";
      label.append(name);
      const open = action("", () => openDocument(record.id), "home-document-open");
      open.classList.add("invoice-document-open");
      row.addEventListener("contextmenu", event => invoiceRecordMenu(event, record, open));
      open.setAttribute("aria-haspopup", "menu");
      open.addEventListener("keydown", event => {
        if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") invoiceRecordMenu(event, record, open);
      });
      const metadata = Po("span", "", "invoice-document-metadata");
      const date = document.createElement("time");
      const savedDate = record.issue?.date ? new Date(record.issue.date + "T00:00:00Z") : new Date(record.modified);
      if (Number.isFinite(savedDate.getTime())) {
        date.dateTime = record.issue?.date ?? savedDate.toISOString();
        date.textContent = toolkitInvoiceStatus.format(savedDate);
      }
      metadata.append(Po("span", record.hiddenInRegister === true ? "Ausgeblendet · " + statusLabel(record, false) : statusLabel(record, false)), Po("span", record.issue ? record.form.recipientName : "Lokales Rechnungsarchiv"),
        date, Po("span", displayAmount(record)));
      const icon = kv(record.issue ? "file-check" : "file-text");
      open.append(icon, label, metadata);
      if (typeof toolkitCompactDocumentVisual === "function" && typeof toolkitFileFormat === "function") {
        const filename = P8(title, record.issue?.xrechnung ? "xml" : record.issue ? "pdf" : "krech");
        const previewName = record.issue?.xrechnung ? P8(title, "pdf") : filename;
        toolkitCompactDocumentVisual(open, {workspace: "invoice", title, filename: previewName, blob: record.issue?.pdf},
          filename, icon, () => toolkitInvoiceDraftFile(title, record.form));
      }
      row.append(open);
      return row;
    });
    list.replaceChildren(...(buttons.length ? buttons : [Po("li", query ? "Keine passenden Rechnungen." : "Hier erscheinen gespeicherte Entwürfe und ausgestellte Rechnungen.", "home-list-empty")]));
  }

  function defaultForm() {
    const last = [...register.records].sort((a, b) => b.modified - a.modified)[0]?.form ?? {};
    const company = available("companies")[0];
    const bank = available("banks").find(record => record.companyId === company?.id) ??
      available("banks").find(record => !record.companyId);
    return {
      ...toolkitInvoiceDeliveryDefaults,
      issuerName: company ? toolkitInvoiceJoinName(company) : "", issuerAddress: company ? toolkitInvoiceAddress(company) : "",
      taxNumber: company?.vatId || company?.taxNumber || "", iban: bank?.iban ?? "",
      recipientName: "", recipientAddress: "", service: "", due: "", items: [toolkitInvoiceEmptyRow()],
      smallBusiness: last.smallBusiness ?? false, correctsId: "",
      links: structuredClone({...(company && {company}), ...(bank && {bank})}),
    };
  }

  function draftExportForm(source) {
    const form = structuredClone(source);
    const company = form.links?.company;
    const current = company && catalog().companies.find(record => record.id === company.id && !record.archived);
    if (current?.logo !== undefined) company.logo = current.logo;
    return form;
  }

  function create(from) {
    const id = $e();
    const form = from ? {...toolkitInvoiceDeliveryDefaults, ...structuredClone(from.form), due: "", correctsId: from.id} : defaultForm();
    tabs.set(id, {id, form, baseline: JSON.stringify(form), dirty: !!from, revision: 0, version: 0});
    return openDocument(id);
  }

  function openDocument(id) {
    if (!tabs.has(id)) {
      const saved = recordFor(id);
      if (!saved) return false;
      const form = structuredClone(saved.form);
      tabs.set(id, {id, form: saved.issue ? form : {...toolkitInvoiceDeliveryDefaults, ...form}, dirty: false, revision: 0, version: saved.version});
    }
    if (section !== "invoices") selectSection("invoices");
    if (active === id && editor.childNodes.length) return true;
    active = id;
    invoiceScrollTop = 0;
    report("");
    renderEditor();
    root.scrollTop = 0;
    notify();
    return true;
  }

  async function saveLocal(id) {
    const entry = tabs.get(id);
    if (!entry || recordFor(id)?.issue) return;
    const form = structuredClone(entry.form);
    const revision = entry.revision;
    await write(state => {
      const existing = state.records.find(item => item.id === id);
      if (existing?.issue || (existing?.version ?? 0) !== entry.version) throw new Error("Dieser Entwurf wurde in einem anderen Fenster geändert.");
      return {...state, records: state.records.filter(item => item !== existing).concat({
        id, form, version: entry.version + 1, modified: Date.now(),
      })};
    });
    entry.version = recordFor(id).version;
    entry.dirty = revision !== entry.revision;
    notify();
  }

  function closeDocument(id) {
    tabs.delete(id);
    if (active === id) {
      active = [...tabs.keys()].at(-1) ?? null;
      invoiceScrollTop = 0;
      renderEditor();
      if (section === "invoices") {
        root.scrollTop = 0;
        report("");
      }
    }
    notify();
    return true;
  }

  function validateDraftFile(form) {
    if (!form || !Array.isArray(form.items) || form.items.length < 1 || form.items.length > 50 ||
      (form.smallBusiness !== undefined && typeof form.smallBusiness !== "boolean") ||
      !toolkitInvoiceFields.every(([key, , max]) => typeof form[key] === "string" && form[key].length <= (max || 10)) ||
      !form.items.every(item => item && ["description", "quantity", "unit", "price", "rate"].every(key =>
        typeof item[key] === "string" && item[key].length <= 300) &&
        (item.taxReason === undefined || typeof item.taxReason === "string" && item.taxReason.length <= 160) &&
        (item.taxMode === undefined || ["", "solar"].includes(item.taxMode))) ||
      (form.notes !== undefined && (typeof form.notes !== "string" || form.notes.length > 500)) ||
      (form.smallBusinessText !== undefined && (typeof form.smallBusinessText !== "string" || form.smallBusinessText.length > 230))) throw new Error("Das Dateiformat des Rechnungsentwurfs ist ungültig.");
    const delivery = Object.fromEntries(Object.keys(toolkitInvoiceDeliveryDefaults).map(key => [key, form[key] ?? toolkitInvoiceDeliveryDefaults[key]]));
    if (!["", "private", "business", "other"].includes(delivery.recipientType) ||
      !["", "electronic", "paper", "xrechnung"].includes(delivery.delivery) ||
      (delivery.performanceDate !== "" && !toolkitIsInvoiceDate(delivery.performanceDate)) ||
      typeof delivery.reductionTerms !== "string" || delivery.reductionTerms.length > 180 ||
      ![delivery.recipientConsent, delivery.within2027TurnoverLimit, delivery.privatePropertyWork].every(value => typeof value === "boolean")) {
      throw new Error("Die Angaben zu Empfänger und Versand im Rechnungsentwurf sind ungültig.");
    }
    const {invoiceLayout, invoiceOriginalGeometry, recipientSource, ...draft} = form;
    const originalGeometry = toolkitInvoiceResetGeometry(invoiceOriginalGeometry);
    return {...draft, ...delivery, links: toolkitInvoiceDraftLinks(form),
      ...(Object.keys(originalGeometry).length && {invoiceOriginalGeometry: originalGeometry}),
      ...(invoiceLayout && typeof invoiceLayout === "object" && !Array.isArray(invoiceLayout) && {invoiceLayout: toolkitInvoiceLayout(invoiceLayout)}),
      ...(recipientSource === "company" && {recipientSource})};
  }

  function snapshot(id) {
    const entry = tabs.get(id);
    return entry && {kind: "kulinna-invoice-draft", version: 1, id, baseVersion: entry.version, form: entry.form};
  }

  async function openFile(file, options = {}) {
    if (/\.(krech-archive|kinv-archive)$/iu.test(file.name)) {
      await restoreRegister(file);
      return true;
    }
    if (file.size > toolkitInvoiceMaxDraftBytes) throw new Error("Der Rechnungsentwurf ist größer als 3,25 MB.");
    const data = JSON.parse(await file.text());
    if (data.kind !== "kulinna-invoice-draft" || data.version !== 1) return false;
    return restoreSession(data, options);
  }

  async function restoreSession(data, options = {}) {
    await load();
    const id = options.restoreId ?? $e();
    const saved = recordFor(id);
    if (saved?.issue) return openDocument(id);
    const source = validateDraftFile(data.form);
    const recovered = options.recoveredDirty && (!saved || saved.version === data.baseVersion);
    const form = {...toolkitInvoiceDeliveryDefaults, ...structuredClone(saved && !recovered ? saved.form : source)};
    if (!options.restoreId) form.correctsId = "";
    tabs.set(id, {id, form, dirty: !saved || !!recovered, version: saved?.version ?? 0, revision: 0});
    return openDocument(id);
  }

  async function issue(entry, continueDraft) {
    const form = draftExportForm(entry.form);
    const revision = entry.revision;
    const confirmedOn = toolkitInvoiceDate();
    let total;
    try {
      total = toolkitValidateInvoice(form, confirmedOn);
      const eligibility = toolkitInvoiceDeliveryMessage(form, total.gross, confirmedOn);
      if (eligibility) throw new Error(eligibility);
    } catch (error) {
      const {missing} = toolkitInvoiceDraftReview(form, confirmedOn);
      const messages = [error.message, ...Object.values(missing)
        .filter(item => !error.message.includes("„" + item.label + "“"))
        .map(item => item.label + " prüfen.")];
      const confirmed = await Kt("Rechnung noch unvollständig", [
        ...messages.map(message => ({message})),
        {message: "Du kannst den Entwurf mit den markierten Angaben exportieren. Eine Rechnungsnummer wird erst beim vollständigen Ausstellen vergeben."},
      ], "Mit Entwurf fortfahren");
      if (confirmed && tabs.get(entry.id) === entry && entry.revision === revision) return continueDraft();
      return;
    }
    const structured = form.delivery === "xrechnung";
    const deadline = !structured && toolkitInvoiceNeedsB2bCheck(form, total.gross) ? toolkitInvoicePdfDeadline(form) : "";
    const format = structured ? "XRechnung" : form.delivery === "paper" ? "Druckvorlage" : "PDF zum Versand";
    const confirmation = [{message: "Rechnung über " + toolkitInvoiceMoney(total.gross) +
      " für „" + form.recipientName + "“ verbindlich als " + format + " festschreiben?"}];
    if (deadline) confirmation.push({message: "Übermittle die Rechnung bis zum " + toolkitFormatDate(deadline) + "."});
    if (!await Kt("Rechnung ausstellen", confirmation, "Rechnung ausstellen")) return;
    for (let retry = 0; retry < 4; retry++) {
      const today = toolkitInvoiceDate();
      toolkitValidateInvoice(form, today);
      const eligibility = toolkitInvoiceDeliveryMessage(form, total.gross, today);
      if (eligibility) throw new Error(eligibility);
      const year = today.slice(0, 4);
      const state = await Br("decks", toolkitInvoiceKey) ?? {records: [], sequence: {}};
      const original = state.records.find(record => record.id === form.correctsId);
      if (form.correctsId && (!original?.issue || original.supersededBy || paid(original))) {
        throw new Error("Die Ausgangsrechnung ist bereits berichtigt oder hat einen Zahlungseingang.");
      }
      if (original?.issue?.xrechnung && !structured) {
        throw new Error("Wähle für die Berichtigung der ursprünglichen XRechnung erneut das Format XRechnung.");
      }
      if (structured && original) {
        const sameParty = (key, name) => original.form.links?.[key]?.id
          ? original.form.links[key].id === form.links?.[key]?.id
          : original.form[name].trim().normalize("NFC") === form[name].trim().normalize("NFC");
        if (!sameParty("company", "issuerName") || !sameParty("customer", "recipientName")) {
          throw new Error("Wähle für diese Berichtigung dieselben Vertragsparteien wie auf der ursprünglichen Rechnung.");
        }
      }
      const sequence = (state.sequence[year] ?? 0) + 1;
      const number = "K-" + year + "-" + String(sequence).padStart(5, "0");
      const candidate = {date: today, number, corrects: original?.issue.number, correctsDate: original?.issue.date, gross: total.gross};
      let xrechnung;
      if (structured) {
        const generated = await toolkitXRechnungCreate(form, candidate, total);
        const text = await generated.text();
        if (text.length > toolkitInvoiceMaxXmlChars) throw new Error("Die erzeugte XRechnung ist zu groß.");
        xrechnung = {text, digest: await toolkitInvoiceDigest(toolkitInvoiceXmlBlob(text))};
      }
      const pdfTitle = structured ? "XRechnung · Lesefassung" : "Rechnung " + number;
      const pdf = await toolkitInvoicePdf(pdfTitle, toolkitInvoiceSections(form, structured ? {...candidate, xrechnung: true} : candidate, total));
      const digest = await toolkitInvoiceDigest(pdf);
      try {
        await write(latest => {
          if (tabs.get(entry.id) !== entry || entry.revision !== revision) throw new Error("Der Entwurf wurde inzwischen geändert. Prüfe ihn vor dem Ausstellen erneut.");
          if (toolkitInvoiceDate() !== today) throw new Error("DATE_CHANGED");
          const stored = latest.records.find(record => record.id === entry.id);
          if (stored?.issue || (stored?.version ?? 0) !== entry.version) throw new Error("Die Rechnung wurde in einem anderen Fenster geändert.");
          if ((latest.sequence[year] ?? 0) !== sequence - 1) throw new Error("NUMBER_TAKEN");
          const currentOriginal = latest.records.find(record => record.id === form.correctsId);
          if (original && (currentOriginal?.version !== original.version || currentOriginal.supersededBy)) throw new Error("Die Ausgangsrechnung wurde inzwischen geändert.");
          const records = latest.records.filter(record => record !== stored).map(record => record === currentOriginal ?
            {...record, supersededBy: number, version: record.version + 1, modified: Date.now()} : record);
          records.push({id: entry.id, form, modified: Date.now(), version: entry.version + 1,
            issue: {...candidate, pdf, digest, ...(xrechnung && {xrechnung}), issuedAt: new Date().toISOString()}, paymentEvents: []});
          return {...latest, records, sequence: {...latest.sequence, [year]: sequence}};
        });
      } catch (error) {
        if (error.message === "NUMBER_TAKEN" || error.message === "DATE_CHANGED") continue;
        throw error;
      }
      Object.assign(entry, {form, version: recordFor(entry.id).version, dirty: false, revision: entry.revision + 1});
      renderEditor();
      notify();
      report("Rechnung " + number + " wurde ausgestellt.");
      return;
    }
    throw new Error("Die Rechnungsnummer konnte gerade nicht vergeben werden. Versuche es erneut.");
  }

  async function capturePayment(record) {
    const amountDue = record.issue.gross - paid(record);
    const details = await Kt("Zahlung erfassen", [
      {message: "Erfasse einen bestätigten Geldeingang für " + record.issue.number + ". Offen: " + toolkitInvoiceMoney(amountDue)},
      {name: "amount", label: "Eingegangener Betrag in Euro", value: (amountDue / 100).toFixed(2).replace(".", ","), required: true},
      {name: "date", label: "Datum des Geldeingangs", type: "date", value: toolkitInvoiceDate(), required: true},
      {name: "reference", label: "Belegreferenz, z. B. Kontoauszugsnummer", maxLength: 180, required: true},
    ], "Zahlung erfassen");
    if (!details) return;
    const cents = toolkitInvoiceUnits(details.amount);
    if (!(cents > 0) || !toolkitIsInvoiceDate(details.date) || details.date > toolkitInvoiceDate() || !details.reference.trim()) {
      throw new Error("Prüfe den Betrag, das Datum und die Belegreferenz.");
    }
    await appendPayment(record, current => {
      if (cents > current.issue.gross - paid(current)) throw new Error("Der Betrag übersteigt den aktuell offenen Betrag.");
      return {cents, date: details.date, reference: details.reference.trim()};
    });
    report("Zahlung wurde zugeordnet.");
  }

  async function appendPayment(record, eventFor) {
    await write(state => {
      const current = state.records.find(item => item.id === record.id);
      if (!current?.issue || current.supersededBy) throw new Error("Diese Rechnung nimmt keine Zahlungen mehr an.");
      const event = {...eventFor(current), id: $e(), capturedAt: new Date().toISOString()};
      const updated = {...current, paymentEvents: [...paymentEvents(current), event], version: current.version + 1, modified: Date.now()};
      return {...state, records: state.records.map(item => item === current ? updated : item)};
    });
    renderEditor();
    notify();
  }

  async function reversePayment(record, event) {
    const details = await Kt("Zahlungseintrag berichtigen", [
      {message: "Der ursprüngliche Eintrag bleibt im Verlauf sichtbar."},
      {name: "reason", label: "Grund der Berichtigung", maxLength: 180, required: true},
    ], "Berichtigung speichern");
    if (!details) return;
    if (!details.reason.trim()) throw new Error("Gib den Grund der Berichtigung an.");
    await appendPayment(record, current => {
      if (paymentEvents(current).some(item => item.reverses === event.id)) throw new Error("Diese Zahlung wurde bereits berichtigt.");
      return {cents: -event.cents, date: toolkitInvoiceDate(), reference: details.reason.trim(), reverses: event.id};
    });
  }

  async function downloadReceipt(record, event) {
    await load();
    record = recordFor(record.id);
    const current = record && paymentEvents(record).find(item => item.id === event.id);
    if (!current || current.cents <= 0 || paymentEvents(record).some(item => item.reverses === current.id)) {
      throw new Error("Dieser Zahlungseintrag kann nicht mehr als Eingang bestätigt werden.");
    }
    event = current;
    const total = paid(record);
    const title = "Zahlungsbestätigung " + record.issue.number;
    const pdf = await toolkitInvoicePdf(title, [
      ["Aussteller", record.form.issuerName, record.form.issuerAddress],
      ["Kunde", record.form.recipientName, record.form.recipientAddress],
      ["Bestätigter Zahlungseingang", "Rechnung " + record.issue.number,
        "Eingegangen am " + toolkitFormatDate(event.date) + ": " + toolkitInvoiceMoney(event.cents),
        "Ausgestellt am " + toolkitFormatDate(toolkitInvoiceDate()),
        "Bisher erhalten: " + toolkitInvoiceMoney(total), "Offener Restbetrag: " + toolkitInvoiceMoney(record.issue.gross - total)],
    ]);
    Jf(pdf, "Zahlungsbestaetigung-" + record.issue.number + "-" + event.id.slice(0, 8) + ".pdf");
  }

  async function downloadPaymentStatus(id) {
    await load();
    const record = recordFor(id);
    if (!record?.issue) throw new Error("Für einen Zahlungsstatus brauchst du eine ausgestellte Rechnung.");
    const {number, gross} = record.issue;
    const received = paid(record);
    const pdf = await toolkitInvoicePdf("Zahlungsstatus " + number, [
      ["Rechnung", "Rechnungsnummer " + number, "Stand " + toolkitFormatDate(toolkitInvoiceDate())],
      ["Aussteller", record.form.issuerName, record.form.issuerAddress],
      ["Rechnungsempfänger", record.form.recipientName, record.form.recipientAddress],
      ["Erfasster Status", statusLabel(record, false), "Rechnungsbetrag " + toolkitInvoiceMoney(gross),
        "Erfasste Zahlungseingänge " + toolkitInvoiceMoney(received),
        ...(record.supersededBy ? [] : ["Offener Betrag " + toolkitInvoiceMoney(gross - received)]),
        "Grundlage sind die vom Aussteller im Toolkit erfassten Einträge."],
    ]);
    Jf(pdf, "Zahlungsstatus-" + number + ".pdf");
  }

  function renderIssued(record) {
    const issue = record.issue;
    const actions = Po("div", "", "toolkit-inline-actions");
    actions.append(action("Original-PDF herunterladen", async () => {
      if (await toolkitInvoiceDigest(issue.pdf) !== issue.digest) throw new Error("Die gespeicherte Originaldatei stimmt nicht mit ihrer Prüfsumme überein.");
      Jf(issue.pdf, "Rechnung-" + issue.number + ".pdf");
    }, "primary"));
    const paymentActions = Po("div", "", "toolkit-inline-actions invoice-payment-actions");
    paymentActions.setAttribute("role", "group");
    paymentActions.setAttribute("aria-label", "Zahlungen");
    const exportStatus = action("Zahlungsstatus (PDF)", () => downloadPaymentStatus(record.id));
    exportStatus.prepend(kv("download"));
    paymentActions.append(exportStatus);
    if (!record.supersededBy && !paid(record)) actions.append(iconAction("Berichtigung erstellen", "file-pen-line", () => create(record)));
    if (!record.supersededBy && paid(record) < issue.gross) {
      paymentActions.prepend(iconAction("Zahlung erfassen", "wallet", () => capturePayment(record)));
    }
    const payments = Po("ul", "", "home-document-list");
    const events = paymentEvents(record);
    for (const event of events) {
      const reversed = events.some(item => item.reverses === event.id);
      const row = Po("li", "", "home-document");
      const description = Po("span", "", "home-document-name");
      const label = event.reverses ? "Berichtigung" : reversed ? "Zahlung · berichtigt" : "Zahlung";
      description.append(Po("strong", label + " · " + toolkitInvoiceMoney(event.cents)),
        Po("small", toolkitFormatDate(event.date) + " · " + event.reference));
      row.append(description);
      if (!event.reverses && !reversed) {
        row.append(action("Zahlungsbestätigung (PDF)", () => downloadReceipt(record, event)),
          action("Eintrag berichtigen", () => reversePayment(record, event)));
      }
      payments.append(row);
    }
    if (!payments.children.length) payments.append(Po("li", "Für diese Rechnung wurden noch keine Zahlungen erfasst.", "home-list-empty"));
    const layout = Po("div", "", "invoice-document-layout invoice-issued-layout");
    const header = Po("header", "", "invoice-draft-header");
    const heading = Po("h2", "Rechnung " + issue.number);
    heading.dataset.toolkitCommentInvoiceIssued = "number";
    header.append(heading, actions);
    const sidebar = Po("aside", "", "invoice-document-ingredients");
    sidebar.setAttribute("aria-label", "Rechnungsangaben und Zahlungen");
    const metadata = Po("dl", "", "invoice-issued-metadata");
    for (const [key, label, value] of [["recipient", "Kunde", record.form.recipientName], ["date", "Ausgestellt am", toolkitFormatDate(issue.date)],
      ["total", "Rechnungsbetrag", toolkitInvoiceMoney(issue.gross)], ["status", "Zahlungsstatus", statusLabel(record)]]) {
      const field = Po("div");
      const data = Po("dd", value);
      data.dataset.toolkitCommentInvoiceIssued = key;
      field.append(Po("dt", label), data);
      metadata.append(field);
    }
    const history = Po("section", "", "invoice-issued-history");
    history.append(Po("h3", "Zahlungsverlauf"), paymentActions, payments);
    sidebar.append(metadata, history);
    const paper = invoicePaper(() => toolkitPreview({workspace: "pdf", filename: "Rechnung-" + issue.number + ".pdf",
      title: "Rechnung " + issue.number, blob: issue.pdf}));
    layout.append(header, paper.pane, sidebar);
    editor.append(layout);
    (async () => {
      try {
        const original = await originalPdf(issue);
        if (!paper.pane.isConnected) return;
        const pages = await renderInvoicePaper(original, () => paper.pane.isConnected);
        if (!pages.length || !paper.pane.isConnected) return;
        paper.pages.replaceChildren(...pages);
        paper.enlarge.disabled = false;
      } catch (error) {
        if (paper.pane.isConnected) paper.feedback.textContent = error.message || "Die Rechnungsvorschau konnte nicht geladen werden.";
      }
    })();
  }

  function draftPreviewInput(form) {
    const original = recordFor(form.correctsId)?.issue;
    return toolkitInvoicePreviewInput(form, {corrects: original?.number, correctsDate: original?.date});
  }

  function invoicePaper(showPreview, label = "Vorschau") {
    const pane = Po("section", "", "invoice-live-preview");
    const head = Po("header", "", "invoice-live-preview-head");
    if (label) {
      const heading = Po("h3", label);
      heading.id = "invoice-live-preview-title";
      pane.setAttribute("aria-labelledby", heading.id);
      head.append(heading);
    } else {
      pane.setAttribute("aria-label", "Bearbeitbare Rechnung");
    }
    const pages = Po("div", "", "invoice-live-pages");
    pages.tabIndex = 0;
    pages.setAttribute("role", "region");
    pages.setAttribute("aria-label", "Vorschauseiten");
    const feedback = Po("p", "", "invoice-live-feedback");
    feedback.setAttribute("role", "status");
    const enlarge = iconAction("", "expand", showPreview);
    enlarge.setAttribute("aria-label", "PDF-Vorschau vergrößern");
    enlarge.title = "PDF-Vorschau vergrößern";
    enlarge.disabled = true;
    const initialPaper = Po("div", "", "invoice-live-paper");
    initialPaper.setAttribute("aria-hidden", "true");
    pages.append(initialPaper);
    head.append(enlarge);
    pane.append(head, feedback, pages);
    return {pane, head, pages, feedback, enlarge, initialPaper};
  }

  async function renderInvoicePaper(pdf, current) {
    const reader = new Tc();
    try {
      const count = await reader.open(pdf);
      const pages = [];
      for (let index = 1; index <= count; index++) {
        if (!current()) return [];
        const canvas = await reader.renderRegion(index, {x: 0, y: 0, w: 1, h: 1}, 1000);
        canvas.className = "invoice-live-paper";
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", "Rechnungsvorschau · Seite " + index + " von " + count);
        pages.push(canvas);
      }
      return pages;
    } finally { reader.close(); }
  }

  function draftPreview(entry) {
    let prepared;
    let refreshLayout;
    let deselectLayout;
    let enableEditorial;
    let toolbar;
    let rasterFeedback = false;

    function documentPdf(form, draft = draftPreviewInput(form)) {
      const watermarked = toolkitInvoiceHasWatermark();
      const key = JSON.stringify([draft.date, watermarked, form, draft.sections.content.blocks.details]);
      if (prepared?.key === key) return prepared.work;
      const build = {key};
      build.work = toolkitInvoicePdf(draft.title, draft.sections, {watermarked}).then(pdf => ({pdf})).catch(error => {
        if (prepared === build) prepared = undefined;
        throw error;
      });
      prepared = build;
      return build.work;
    }
    const {pane, head, pages, feedback, enlarge, initialPaper} = invoicePaper(async () => {
      const form = draftExportForm(entry.form);
      const draft = draftPreviewInput(form);
      const {pdf} = await documentPdf(form, draft);
      return toolkitPreview({
        workspace: "pdf", filename: "Rechnungsentwurf.pdf", title: "Rechnungsentwurf", blob: pdf,
        previewNotice: toolkitInvoiceMissingMessage(draft.missing),
      });
    }, "");
    enlarge.classList.add("invoice-draft-expand");
    enlarge.setAttribute("aria-haspopup", "dialog");
    const mount = Po("div", "", "invoice-inline-layout-frame");
    const activateLayout = iconAction("Freies Layout aktivieren", "layout-template", () => enableEditorial?.());
    activateLayout.setAttribute("aria-label", "Freies Layout aktivieren");
    activateLayout.title = "Freies Layout aktivieren";
    head.insertBefore(activateLayout, enlarge);
    pane.append(mount);

    let timer;
    let revision = 0;
    let rendering = false;
    const usesEditorial = () => Boolean(toolkitInvoiceDraftLayout(entry.form).editorial);

    async function paint() {
      clearTimeout(timer);
      timer = undefined;
      if (rendering || !pane.isConnected || usesEditorial()) return;
      rendering = true;
      const version = revision;
      try {
        const {pdf} = await documentPdf(draftExportForm(entry.form));
        if (version !== revision || !pane.isConnected) return;
        const next = await renderInvoicePaper(pdf, () => version === revision && pane.isConnected);
        if (version === revision && pane.isConnected && next.length) {
          pages.replaceChildren(...next);
          rasterFeedback = true;
          enlarge.disabled = false;
          feedback.textContent = "";
        }
      } catch (error) {
        if (version === revision && pane.isConnected) {
          rasterFeedback = false;
          enlarge.disabled = true;
          pages.replaceChildren(initialPaper);
          feedback.textContent = error.message || "Die Rechnungsvorschau konnte nicht geladen werden.";
        }
      } finally {
        rendering = false;
        if (version !== revision && pane.isConnected && timer === undefined && !usesEditorial()) timer = setTimeout(paint, 140);
      }
    }

    function schedule() {
      revision++;
      clearTimeout(timer);
      timer = undefined;
      refreshLayout?.();
      if (!usesEditorial()) timer = setTimeout(paint, rasterFeedback ? 140 : 0);
    }

    function syncMode() {
      const editorial = usesEditorial();
      pane.toggleAttribute("data-invoice-inline-editorial", editorial);
      const actions = editorial && toolbar ? toolbar : head;
      if (enlarge.parentElement !== actions) actions.append(enlarge);
      head.hidden = actions !== head;
      if (editorial) feedback.textContent = "";
    }

    function bindLayout(inspector, controls, onEdit, contentFields) {
      enlarge.disabled = true;
      inspector.hidden = true;
      controls.replaceChildren();
      const form = entry.form;
      const template = form.links?.template;
      const source = template && (available("templates").find(item => item.id === template.id)?.layout ?? template.layout);
      const original = toolkitInvoiceDefaultEditorialLayout(source).editorial;
      const stored = toolkitInvoiceResetGeometry(form.invoiceOriginalGeometry);
      const originalGeometry = Object.keys(stored).length ? stored :
        toolkitInvoiceResetGeometry({...original.blocks, ...Object.fromEntries(original.decorations.map(box => [box.id, box]))});
      const layoutEditor = editInvoiceLayout(toolkitInvoiceDraftLayout(entry.form), next => {
        form.invoiceOriginalGeometry = originalGeometry;
        if (form.links?.template) {
          form.links.template = {...form.links.template, layout: next};
          delete form.invoiceLayout;
        } else form.invoiceLayout = next;
        syncMode();
        onEdit();
      }, {
        preview: invoiceLayout => draftPreviewInput({...draftExportForm(entry.form), invoiceLayout}),
        templateId: "invoice-draft-" + entry.id,
        inspectorHost: controls,
        originalGeometry,
        contentFields,
        setRefresh: refresh => { refreshLayout = refresh; },
        setDeselect: clear => { deselectLayout = clear; },
        setEnable: enable => { enableEditorial = enable; },
        onSelect(key) {
          inspector.hidden = !key;
          if (key && !mount.hasAttribute("data-invoice-selection")) {
            inspector.parentElement.scrollTop = 0;
          }
          mount.toggleAttribute("data-invoice-selection", Boolean(key));
        },
        onPreview(valid) { if (layoutEditor.isConnected && usesEditorial()) enlarge.disabled = !valid; },
      });
      mount.removeAttribute("data-invoice-selection");
      mount.replaceChildren(layoutEditor);
      toolbar = layoutEditor.querySelector(".invoice-editorial-tools");
      syncMode();
      schedule();
    }

    const connection = new MutationObserver(() => {
      if (pane.isConnected) return;
      clearTimeout(timer);
      document.removeEventListener("kulinna:account-change", schedule);
      connection.disconnect();
    });
    document.addEventListener("kulinna:account-change", schedule);
    connection.observe(editor, {childList: true, subtree: true});
    return {pane, schedule, documentPdf, bindLayout, deselect: () => deselectLayout?.()};
  }

  function renderDraft(entry) {
    const form = entry.form;
    const fields = Po("div", "", "toolkit-invoice-fields");
    const edits = new Map();
    const preview = draftPreview(entry);
    const layoutControls = Po("section", "", "invoice-inline-layout-controls");
    layoutControls.hidden = true;
    layoutControls.setAttribute("aria-label", "Layout und Gestaltung");
    const layoutFields = Po("div");
    layoutControls.append(Po("h3", "Layout und Gestaltung"), layoutFields);
    function rebuildLayout() { preview.bindLayout(layoutControls, layoutFields, change, contentFields); }

    function contentFields(block) {
      const inputs = {
        issuer: () => ["issuerName", "issuerAddress", "taxNumber"].map(key => edits.get(key).input),
        recipient: () => ["recipientName", "recipientAddress"].map(key => edits.get(key).input),
        details: () => ["service", "due"].map(key => edits.get(key).input),
        bank: () => [edits.get("iban").input],
        notes: () => [notesInput, ...(form.smallBusiness ? [smallBusinessInput] : [])],
        services: () => [...items.querySelectorAll('[data-toolkit-comment-invoice-column="description"]')],
      }[block]?.() ?? [];
      const fields = Po("div", "", "invoice-editorial-block-text");
      for (const [index, source] of inputs.entries()) {
        const copy = source.cloneNode(false);
        copy.removeAttribute("id");
        copy.removeAttribute("data-invoice-field");
        copy.removeAttribute("data-toolkit-comment-invoice-column");
        copy.value = source.value;
        const label = Po("label");
        const caption = block === "services" ? "Leistung " + (index + 1) : source.parentElement.querySelector("span").textContent;
        label.append(Po("span", caption), copy);
        fields.append(label);
        for (const type of ["input", "change"]) copy.addEventListener(type, () => {
          source.value = copy.value;
          source.dispatchEvent(new Event(type, {bubbles: true}));
        });
      }
      return fields;
    }

    const deliveryFields = Po("fieldset", "", "toolkit-invoice-fields");
    deliveryFields.setAttribute("aria-labelledby", "invoice-draft-delivery-title");
    const deliveryHint = Po("p", "", "invoice-delivery-hint");
    deliveryHint.setAttribute("role", "status");
    const customers = new Map(register.records.filter(item => item.form.recipientName && item.form.recipientAddress)
      .sort((a, b) => a.modified - b.modified).map(item => [item.form.recipientName, item.form.recipientAddress]));
    const choices = Po("datalist");
    choices.id = "invoice-customers";
    for (const name of customers.keys()) choices.append(new Option(name, name));
    const totals = Po("output", "", "invoice-draft-total");
    totals.setAttribute("aria-live", "polite");
    function renderTotals(calculated) {
      const amounts = Object.entries({net: "Netto", tax: "Umsatzsteuer", gross: "Gesamt"}).map(([key, label]) => {
        const row = Po("span", "", "invoice-draft-total-" + key);
        row.append(Po("span", label), Po("strong", toolkitInvoiceMoney(calculated[key])));
        return row;
      });
      totals.replaceChildren(...amounts);
    }
    const items = Po("div", "", "toolkit-invoice-lines");
    function refreshTotals() {
      let gross;
      try {
        const calculated = toolkitInvoiceTotals(form);
        gross = calculated.gross;
        renderTotals(calculated);
      } catch { totals.textContent = "Ergänze die Positionen, um den Gesamtbetrag zu berechnen."; }
      const today = toolkitInvoiceDate();
      const needsTransition = toolkitInvoiceNeedsB2bCheck(form, gross);
      const structured = form.delivery === "xrechnung";
      performance.hidden = !needsTransition && !structured;
      turnover.hidden = structured || !needsTransition || !today.startsWith("2027-");
      fields.querySelector('[data-invoice-field="service"]').placeholder = structured
        ? "15.11.2026 oder 01.11.2026 – 15.11.2026" : toolkitInvoiceDraftExamples.service;
      propertyWork.hidden = form.recipientType !== "private";
      consent.hidden = form.delivery !== "electronic";
      const message = toolkitInvoiceDeliveryMessage(form, gross, today);
      if (deliveryHint.textContent !== message) deliveryHint.textContent = message;
      preview.schedule();
    }
    function change() {
      entry.dirty = true;
      entry.revision++;
      refreshTotals();
      notify();
    }
    for (const [key, name, limit, type] of toolkitInvoiceFields) {
      const label = Po("label");
      const input = Po(type === "textarea" ? "textarea" : "input");
      if (input.tagName === "INPUT") input.type = type ?? "text";
      if (limit) input.maxLength = limit;
      input.value = form[key];
      if (toolkitInvoiceDraftExamples[key]) input.placeholder = toolkitInvoiceDraftExamples[key];
      label.append(Po("span", name), input);
      input.dataset.invoiceField = key;
      edits.set(key, {label, input});
      if (key === "recipientName") input.setAttribute("list", choices.id);
      input.addEventListener("input", () => {
        form[key] = input.value;
        if (key === "iban" && form.links?.bank) form.links.bank.iban = input.value.replace(/\s/gu, "").toUpperCase();
        change();
      });
      input.addEventListener("change", () => {
        if (key !== "recipientName" || form.links?.customer || form.recipientAddress || !customers.has(input.value)) return;
        form.recipientAddress = customers.get(input.value);
        edits.get("recipientAddress").input.value = form.recipientAddress;
        change();
      });
      if (key === "service" || key === "due") fields.append(label);
    }
    function selectDeliveryField(key, label, options) {
      const field = Po("label");
      const select = Po("select");
      select.dataset.invoiceField = key;
      edits.set(key, {field, input: select});
      for (const [value, text] of options) select.append(new Option(text, value));
      select.value = form[key] ?? "";
      select.addEventListener("change", () => { form[key] = select.value; change(); });
      field.append(Po("span", label), select);
      return field;
    }
    function deliveryCheck(key, label) {
      const field = Po("label", "", "kit-setting-inline");
      const input = Po("input");
      input.type = "checkbox";
      input.checked = !!form[key];
      input.dataset.invoiceField = key;
      input.addEventListener("change", () => { form[key] = input.checked; change(); });
      field.append(input, Po("span", label));
      return field;
    }
    const performance = Po("label");
    const performanceInput = Po("input");
    performanceInput.type = "date";
    performanceInput.dataset.invoiceField = "performanceDate";
    performanceInput.value = form.performanceDate ?? "";
    performanceInput.max = toolkitInvoiceDate();
    performanceInput.addEventListener("input", () => { form.performanceDate = performanceInput.value; change(); });
    performance.append(Po("span", "Datum der ausgeführten Leistung"), performanceInput);
    const reduction = Po("label");
    const reductionInput = Po("input");
    reductionInput.dataset.invoiceField = "reductionTerms";
    reductionInput.maxLength = 180;
    reductionInput.placeholder = toolkitInvoiceDraftExamples.reductionTerms;
    reductionInput.value = form.reductionTerms ?? "";
    reductionInput.addEventListener("input", () => { form.reductionTerms = reductionInput.value; change(); });
    reduction.append(Po("span", "Vereinbarte Entgeltminderung, falls sie im Preis noch fehlt"), reductionInput);
    const turnover = deliveryCheck("within2027TurnoverLimit", "Vorjahresumsatz höchstens 800.000 €");
    const propertyWork = deliveryCheck("privatePropertyWork", "Leistung im Zusammenhang mit einem Grundstück");
    const consent = deliveryCheck("recipientConsent", "Der Empfänger stimmt dem Versand als PDF zu");
    const pdfDelivery = recordFor(form.correctsId)?.issue?.xrechnung ? [] : [
      ["paper", "Papier (PDF als Druckvorlage)"], ["electronic", "PDF zum elektronischen Versand"],
    ];
    deliveryFields.append(selectDeliveryField("recipientType", "Empfängertyp", [["", "Bitte wählen"],
      ["private", "Privatperson"], ["business", "Unternehmen in Deutschland"], ["other", "Behörde, Ausland oder anderer Sonderfall"]]),
      selectDeliveryField("delivery", "Rechnungsformat und Versandweg", [["", "Bitte wählen"],
        ...pdfDelivery, ["xrechnung", "XRechnung (XML)"]]), performance, turnover, propertyWork, consent, reduction);
    function taxInputs(row, item) {
      const field = Po("label");
      const select = Po("select");
      select.dataset.invoiceTaxRate = "";
      const rates = ["19", "7", "0"];
      for (const rate of rates) select.append(new Option(rate + " %", rate));
      select.append(new Option("Eigener Satz", "custom"));
      select.value = rates.includes(item.rate) ? item.rate : "custom";
      field.append(Po("span", "USt."), select);
      const custom = Po("label", "", "invoice-line-tax-custom");
      const rateInput = Po("input");
      Object.assign(rateInput, {inputMode: "decimal", maxLength: 6, placeholder: "z. B. 12,5", value: item.rate});
      custom.append(Po("span", "Eigener Steuersatz (%)"), rateInput);
      const reason = Po("div", "", "invoice-line-tax-reason");
      const kind = Po("label");
      const category = Po("select");
      category.append(new Option("Eigene Begründung", ""), new Option("Photovoltaik (§ 12 Abs. 3 UStG)", "solar"));
      category.value = item.taxMode ?? "";
      kind.append(Po("span", "Grund für 0 %"), category);
      const free = Po("label");
      const reasonInput = Po("input");
      Object.assign(reasonInput, {maxLength: 160, placeholder: "Konkreten Steuergrund angeben", value: item.taxReason ?? ""});
      free.append(Po("span", "Steuergrund"), reasonInput);
      const preset = Po("p", toolkitInvoiceSolarText);
      reason.append(kind, free, preset);
      function syncTaxFields() {
        custom.hidden = select.value !== "custom";
        reason.hidden = toolkitInvoiceRate(item.rate) !== 0;
        free.hidden = category.value === "solar";
        preset.hidden = !free.hidden;
      }
      select.addEventListener("change", () => {
        item.rate = select.value === "custom" ? "" : select.value;
        rateInput.value = item.rate;
        syncTaxFields();
        change();
        if (!custom.hidden) rateInput.focus();
      });
      rateInput.addEventListener("input", () => { item.rate = rateInput.value; syncTaxFields(); change(); });
      category.addEventListener("change", () => { item.taxMode = category.value; syncTaxFields(); change(); });
      reasonInput.addEventListener("input", () => { item.taxReason = reasonInput.value; change(); });
      syncTaxFields();
      row.append(field, custom, reason);
    }

    function renderLines() {
      items.replaceChildren(...form.items.map((item, index) => {
        const row = Po("fieldset", "", "toolkit-invoice-line");
        row.append(Po("legend", "Position " + (index + 1)));
        for (const [key, name, max] of [["description", "Leistung", 260], ["quantity", "Menge", 9],
          ["unit", "Einheit", 24], ["price", "Nettopreis in Euro", 9]]) {
          const label = Po("label");
          label.append(Po("span", name));
          const input = Po("input");
          input.maxLength = max;
          input.placeholder = toolkitInvoiceDraftExamples[key];
          if (key === "quantity" || key === "price") input.inputMode = "decimal";
          input.value = item[key];
          input.addEventListener("input", () => { item[key] = input.value; change(); });
          label.append(input);
          row.append(label);
        }
        if (!form.smallBusiness) taxInputs(row, item);
        row.dataset.invoiceDraftLine = String(index + 1);
        if (form.items.length > 1) {
          const remove = iconAction("", "trash-2", () => {
            form.items.splice(index, 1);
            renderLines();
            change();
            items.children[Math.min(index, form.items.length - 1)]?.querySelector("input").focus();
          });
          remove.setAttribute("aria-label", "Position " + (index + 1) + " entfernen");
          remove.title = "Position entfernen";
          row.append(remove);
        }
        return row;
      }));
    }
    const tax = Po("label", "", "kit-setting-inline");
    const smallBusiness = Po("input");
    smallBusiness.type = "checkbox";
    smallBusiness.checked = form.smallBusiness;
    smallBusiness.addEventListener("change", () => {
      form.smallBusiness = smallBusiness.checked;
      syncNoticeFields();
      renderLines();
      change();
    });
    tax.append(smallBusiness, Po("span", "Kleinunternehmerregelung nach § 19 UStG anwenden"));
    const noticeFields = Po("div", "", "invoice-draft-notices");
    function noticeField(key, caption, placeholder, maxLength) {
      const label = Po("label");
      const input = Po("textarea");
      Object.assign(input, {placeholder, maxLength, rows: 2});
      input.dataset.invoiceField = key;
      input.addEventListener("input", () => { form[key] = input.value; change(); });
      label.append(Po("span", caption), input);
      noticeFields.append(label);
      return input;
    }
    const notesInput = noticeField("notes", "Weitere Rechnungshinweise", "Vielen Dank für die Zusammenarbeit.", 500);
    const smallBusinessInput = noticeField("smallBusinessText", "Kleinunternehmerhinweis", toolkitInvoiceSmallBusinessText, 230);
    function syncNoticeFields() {
      const layout = toolkitInvoiceDraftLayout(form);
      notesInput.value = form.notes ?? layout.defaultNotes;
      smallBusinessInput.value = form.smallBusinessText ?? layout.smallBusinessText;
      smallBusinessInput.parentElement.hidden = !form.smallBusiness;
    }

    const add = iconAction("Position hinzufügen", "plus", () => {
      if (form.items.length >= 50) throw new Error("Je Rechnung sind bis zu 50 Positionen möglich.");
      form.items.push(toolkitInvoiceEmptyRow());
      renderLines();
      change();
      items.lastElementChild.querySelector("input").focus();
    });
    const actions = Po("div", "", "toolkit-inline-actions");
    actions.setAttribute("role", "group");
    actions.setAttribute("aria-label", "Datei");
    function exportDraft() {
      const snapshot = draftExportForm(form);
      const draft = draftPreviewInput(snapshot);
      const recipient = snapshot.recipientName.trim();
      const title = recipient ? "Rechnungsentwurf – " + recipient : "Rechnungsentwurf";
      const warning = toolkitInvoiceMissingMessage(draft.missing);
      return toolkitExportDocument({title, fields: warning ? [{message: warning}] : [], formats: {
        krech: {label: "Rechnungsentwurf", type: "application/json", write: ({title}) =>
          toolkitInvoiceDraftFile(title, snapshot, {annotations: draft.missing})},
        pdf: {label: "Entwurf als PDF", type: "application/pdf", write: async () => (await preview.documentPdf(snapshot, draft)).pdf},
        kwrite: {label: "Entwurf für Write", type: "application/json", write: () => toolkitInvoiceWriteExport(snapshot, null, null, draft.sections)},
      }});
    }
    function printDraft() {
      return toolkitRunPrint(async () => {
        const snapshot = draftExportForm(form);
        const draft = draftPreviewInput(snapshot);
        const warning = toolkitInvoiceMissingMessage(draft.missing);
        if (warning && !await Kt("Entwurf drucken", [{message: warning}], "Entwurf drucken")) return;
        return toolkitPrintPdf((await preview.documentPdf(snapshot, draft)).pdf);
      });
    }
    actions.append(iconAction("Entwurf speichern", "save", async () => { await saveLocal(entry.id); report("Entwurf gespeichert."); }),
      iconAction("Exportieren", "download", exportDraft),
      iconAction("Drucken", "printer", printDraft),
      iconAction("Rechnung ausstellen", "receipt-text", () => issue(entry, exportDraft), "primary"));
    function draftRelations() {
      const selectors = Po("section", "", "invoice-draft-selectors");
      selectors.setAttribute("aria-label", "Stammdaten auswählen");
      const drawer = Po("details", "", "invoice-draft-details invoice-draft-relations");
      const summary = Po("summary");
      summary.append(kv("sliders-horizontal"), Po("strong", "Erweiterte Angaben für diese Rechnung"),
        kv("chevron-down", "invoice-draft-chevron"));
      const group = Po("div", "", "invoice-draft-relations-body");
      drawer.append(summary, group);
      drawer.addEventListener("keydown", event => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        const target = event.target.closest("details[open]");
        if (target && drawer.contains(target)) {
          event.preventDefault();
          event.stopPropagation();
          target.open = false;
          target.querySelector("summary").focus();
        }
      });
      const controls = new Map();
      const relationEditors = new Map();
      const captions = new Map([
        ["company", "Unternehmen"], ["customer", "Empfänger"], ["bank", "Konto"],
        ["project", "Projekt"], ["template", "Layout"],
      ]);
      const basicFields = {
        company: ["issuerName", "issuerAddress", "taxNumber"], customer: ["recipientName", "recipientAddress"], bank: ["iban"],
      };
      const draftKeys = {
        company: ["name", "legalForm", ...toolkitInvoiceAddressFields.map(([key]) => key), "countryCode", "taxNumber", "vatId", "owner",
          "registry", "contactName", "email", "phone", "endpointId", "endpointScheme", "sellerIdentifier", "registrationId"],
        customer: ["name", ...toolkitInvoiceAddressFields.map(([key]) => key), "countryCode", "customerNumber", "vatId", "reference",
          "buyerReference", "endpointId", "endpointScheme", "contactName", "email", "phone"],
        project: ["name", "code"], bank: ["holder", "bank", "bic"],
      };
      function populate() {
        for (const [relation, select] of controls) {
          const linked = form.links?.[relation];
          const kind = toolkitInvoiceRelations[relation];
          const records = available(kind).filter(record => {
            if (relation === "project" && form.links?.customer) return form.recipientSource !== "company" && form.links.customer.id === record.customerId;
            if (relation === "bank" && form.links?.company) return !record.companyId || form.links.company.id === record.companyId;
            return true;
          });
          const placeholder = {
            project: "Ohne Projekt", template: "Standardlayout",
          }[relation] ?? "Auswählen";
          select.replaceChildren(new Option(placeholder, ""));
          let value = linked?.id ?? "";
          if (relation === "customer") {
            const companies = available("companies");
            const companyRecipient = form.recipientSource === "company" && linked;
            if (companyRecipient) value = "company:" + linked.id;
            const source = companyRecipient ? companies : records;
            if (linked && !source.some(record => record.id === linked.id)) select.append(new Option(linked.name + " (gespeichert)", value));
            for (const [label, entries] of [["Kunden", records], ["Unternehmen", companies]]) {
              if (!entries.length) continue;
              const options = Po("optgroup");
              options.label = label;
              for (const record of entries) options.append(new Option(label === "Unternehmen" ? toolkitInvoiceJoinName(record) : record.name,
                label === "Unternehmen" ? "company:" + record.id : record.id));
              select.append(options);
            }
          } else {
            if (linked && !records.some(record => record.id === linked.id)) select.append(new Option(selectedName(kind, linked) + " (gespeichert)", value));
            for (const record of records) select.append(new Option(selectedName(kind, record), record.id));
          }
          select.value = value;
          if (relationEditors.has(relation)) renderSnapshot(relation, linked);
        }
      }
      function assign(values) {
        for (const [key, value] of Object.entries(values)) {
          form[key] = value;
          edits.get(key).input.value = value;
        }
      }
      function renderSnapshot(relation, linked) {
        const controls = relationEditors.get(relation);
        const editorFields = controls.lastElementChild;
        editorFields.replaceChildren();
        controls.hidden = !linked;
        if (relation === "project") controls.parentElement.hidden = !linked;
        if (!linked) return;
        const fields = draftKeys[relation].map(key => toolkitInvoiceMasterFields[toolkitInvoiceRelations[relation]].find(field => field[0] === key));
        for (const [key, name, example, limit, type] of fields) {
          const label = Po("label");
          const input = Po(Array.isArray(type) ? "select" : "input");
          if (Array.isArray(type)) {
            for (const [value, text] of type) input.append(new Option(text, value));
          } else {
            input.type = type ?? "text";
            input.maxLength = limit;
            input.placeholder = example;
          }
          input.value = linked[key] || "";
          input.dataset.invoiceDraftOverride = relation + "." + key;
          input.addEventListener("input", () => {
            linked[key] = input.value;
            if (key === "contactName") linked.contact = input.value;
            if (key === "name" || key === "legalForm") {
              if (relation === "company") assign({issuerName: toolkitInvoiceJoinName(linked)});
              if (relation === "customer") assign({recipientName: linked.name});
            }
            if (key === "country") linked.countryCode = toolkitInvoiceCountryCode(linked.country);
            if (key === "countryCode") {
              const code = linked.countryCode.toUpperCase();
              if (toolkitInvoiceCountries.has(code)) {
                linked.countryCode = code;
                linked.country = toolkitInvoiceGermanCountries.of(code);
                editorFields.querySelector('[data-invoice-draft-override="' + relation + '.country"]').value = linked.country;
              }
            }
            if (key === "country") editorFields.querySelector('[data-invoice-draft-override="' + relation + '.countryCode"]').value = linked.countryCode;
            if (key === "countryCode" || toolkitInvoiceAddressFields.some(([addressKey]) => addressKey === key)) {
              const address = {...linked, countryCode: toolkitInvoiceCountries.has(linked.countryCode) ? linked.countryCode : ""};
              assign({[relation === "company" ? "issuerAddress" : "recipientAddress"]: toolkitInvoiceAddress(address)});
            }
            if (relation === "company" && (key === "vatId" || key === "taxNumber")) assign({taxNumber: linked.vatId || linked.taxNumber});
            change();
          });
          label.append(Po("span", name), input);
          editorFields.append(label);
        }
      }
      function customerDetails(customer) {
        const details = {recipientName: customer.name, recipientAddress: toolkitInvoiceAddress(customer)};
        if (customer.paymentDays) details.due = toolkitInvoiceDueAfter(customer.paymentDays);
        if (customer.recipientType) details.recipientType = customer.recipientType;
        assign(details);
      }
      function choose(relation, select) {
        const links = form.links ?? (form.links = {});
        if (relation === "template") {
          delete form.invoiceLayout;
          delete form.invoiceOriginalGeometry;
        }
        if (!select.value) {
          delete links[relation];
          if (relation === "customer") {
            delete links.project;
            delete form.recipientSource;
          }
          populate();
          syncNoticeFields();
          if (relation === "template") rebuildLayout();
          change();
          return;
        }
        const companyRecipient = relation === "customer" && select.value.startsWith("company:");
        const id = companyRecipient ? select.value.slice(8) : select.value;
        const record = available(companyRecipient ? "companies" : toolkitInvoiceRelations[relation]).find(record => record.id === id);
        if (!record) return;
        const detail = companyRecipient ? toolkitInvoiceMasterRecord("customers", {...record, name: toolkitInvoiceJoinName(record),
          recipientType: record.countryCode && record.countryCode !== "DE" ? "other" : "business"}) : record;
        if (relation === "project") {
          const customer = available("customers").find(record => record.id === detail.customerId);
          if (!customer) {
            populate();
            report("Aktiviere den zugehörigen Kunden, um dieses Projekt auszuwählen.");
            return;
          }
          if (links.customer?.id !== customer.id || form.recipientSource === "company") {
            delete form.recipientSource;
            links.customer = structuredClone(customer);
            customerDetails(customer);
          }
          const row = form.items[0];
          if (detail.description && !row.description && !row.price) {
            Object.assign(row, {description: detail.description, unit: detail.unit, price: detail.rate});
            renderLines();
          }
        }
        links[relation] = structuredClone(detail);
        if (relation === "template" && detail.layout?.defaultTaxMode) {
          form.smallBusiness = detail.layout.defaultTaxMode === "small-business";
          smallBusiness.checked = form.smallBusiness;
          renderLines();
        }
        if (relation === "customer") {
          if (companyRecipient) form.recipientSource = "company";
          else delete form.recipientSource;
          customerDetails(detail);
          if (companyRecipient || links.project?.customerId !== detail.id) delete links.project;
        }
        if (relation === "company") {
          assign({issuerName: toolkitInvoiceJoinName(detail), issuerAddress: toolkitInvoiceAddress(detail), taxNumber: detail.vatId || detail.taxNumber});
          if (links.bank?.companyId && links.bank.companyId !== detail.id) {
            if (form.iban === links.bank.iban) assign({iban: ""});
            delete links.bank;
          }
        }
        if (relation === "bank") assign({iban: detail.iban});
        populate();
        syncNoticeFields();
        if (relation === "template") rebuildLayout();
        change();
      }
      for (const [relation, caption] of captions) {
        const label = Po("label");
        const select = Po("select");
        select.dataset.invoiceRelation = relation;
        select.addEventListener("change", () => choose(relation, select));
        controls.set(relation, select);
        label.append(Po("span", caption), select);
        selectors.append(label);
        if (relation === "template") continue;

        const slot = Po("section", "", "invoice-draft-relation");
        slot.dataset.invoiceDraftRelationDetails = relation;
        slot.append(Po("h4", caption));
        for (const key of basicFields[relation] ?? []) slot.append(edits.get(key).label);
        const override = Po("div", "", "invoice-draft-override");
        override.append(Po("div", "", "invoice-draft-override-fields"));
        relationEditors.set(relation, override);
        slot.append(override);
        group.append(slot);
      }
      populate();
      return {selectors, drawer, refresh: populate};
    }

    const relations = draftRelations();
    refreshDraftCatalog = relations.refresh;
    const layout = Po("div", "", "invoice-document-layout invoice-draft-layout");
    const header = Po("header", "", "invoice-draft-header");
    header.append(Po("h2", form.correctsId ? "Rechnungsberichtigung" : "Rechnungsentwurf"), actions);
    const body = Po("aside", "", "invoice-document-ingredients invoice-draft-body");
    body.setAttribute("aria-label", "Rechnungsangaben");

    const parties = Po("section", "", "invoice-draft-parties");
    const partiesTitle = Po("h3", "Stammdaten");
    parties.append(partiesTitle, relations.selectors, relations.drawer);
    const lineHead = Po("header", "", "invoice-draft-line-head");
    const linesTitle = Po("h3", "Positionen");
    lineHead.append(linesTitle, add);
    const lineSection = Po("section", "", "invoice-draft-positions");
    lineSection.append(lineHead, items, totals);
    const delivery = Po("section", "", "invoice-draft-delivery");
    const deliveryTitle = Po("h3", "Leistung und Versand");
    deliveryTitle.id = "invoice-draft-delivery-title";
    delivery.append(deliveryTitle, fields, deliveryFields, deliveryHint);
    const notices = Po("section", "", "invoice-draft-tax");
    const noticesTitle = Po("h3", "Steuer und Hinweise");
    notices.append(noticesTitle, tax, noticeFields);

    const sectionNav = Po("nav", "", "invoice-draft-section-nav");
    sectionNav.setAttribute("aria-label", "Rechnungsabschnitte");
    const sections = [
      [partiesTitle, "Daten", "building-2"],
      [linesTitle, "Positionen", "list"],
      [deliveryTitle, "Versand", "send"],
      [noticesTitle, "Hinweise", "file-text"],
    ];
    for (const [heading, label, icon] of sections) {
      heading.tabIndex = -1;
      const jump = iconAction(label, icon, () => {
        heading.focus({preventScroll: true});
        heading.scrollIntoView({block: "start", inline: "nearest"});
      });
      jump.title = heading.textContent;
      sectionNav.append(jump);
    }
    body.append(sectionNav, layoutControls, parties, lineSection, delivery, notices, choices);
    layout.append(header, preview.pane, body);
    layout.addEventListener("pointerdown", event => {
      if (!event.target.closest(".invoice-editorial-paper, .invoice-editorial-tools, .invoice-inline-layout-controls, .invoice-live-preview-head")) preview.deselect();
    });
    editor.append(layout);
    rebuildLayout();
    syncNoticeFields();
    renderLines();
    refreshTotals();
  }

  function renderEditor() {
    const entry = tabs.get(active);
    dashboard.hidden = !!entry;
    if (features) features.hidden = !!entry;
    editor.hidden = !entry;
    refreshDraftCatalog = undefined;
    updateSectionChrome();
    editor.replaceChildren();
    if (!entry) return;
    const record = recordFor(active);
    if (record?.issue) renderIssued(record);
    else renderDraft(entry);
  }

  async function exportRegister() {
    await load();
    const masterData = catalog();
    if (!register.records.length && !Object.values(masterData).some(entries => entries.length)) throw new Error("Das Rechnungsarchiv ist leer.");
    const records = [];
    for (const record of register.records) {
      if (!record.issue) {
        records.push(record);
        continue;
      }
      const {pdf, ...issue} = record.issue;
      if (await toolkitInvoiceDigest(pdf) !== issue.digest) throw new Error("Die Prüfsumme zu " + issue.number + " stimmt nicht.");
      if (issue.xrechnung) await toolkitInvoiceOriginalXml(issue);
      const bytes = new Uint8Array(await pdf.arrayBuffer());
      const chunks = [];
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 0x8000)));
      }
      records.push({...record, issue: {...issue, pdf: btoa(chunks.join(""))}});
    }
    const backup = {kind: "kulinna-invoice-archive", version: 1, records, sequence: register.sequence,
      organization: register.organization, masterData};
    Jf(toolkitInvoiceEncodeArchive(backup), "Rechnungsarchiv-" + toolkitInvoiceDate() + ".krech-archive");
  }

  async function restoreRegister(file) {
    if (file.size > toolkitInvoiceMaxArchiveBytes) throw new Error("Die Archivdatei ist größer als 64 MB.");
    const backup = JSON.parse(await file.text());
    const invalid = () => new Error("Die Datei enthält kein gültiges Kulinna-Rechnungsarchiv.");
    if (backup?.kind !== "kulinna-invoice-archive" || backup.version !== 1 ||
      !Array.isArray(backup.records) || !backup.sequence || typeof backup.sequence !== "object") throw invalid();
    toolkitInvoiceRestoreArchiveFaces(backup, invalid);
    let organization;
    if (backup.organization !== undefined) {
      if (!backup.organization || typeof backup.organization !== "object" || Array.isArray(backup.organization) ||
        !toolkitInvoiceCompanyFields.every(([key, , max]) =>
          typeof backup.organization[key] === "string" && backup.organization[key].length <= max)) throw invalid();
      organization = Object.fromEntries(toolkitInvoiceCompanyFields.map(([key]) => [key, backup.organization[key]]));
    }
    const incomingMaster = backup.masterData === undefined ? null : toolkitInvoiceMasterData(backup.masterData);
    const seenIds = new Set();
    const seenNumbers = new Set();
    const sequence = {};
    for (const [year, value] of Object.entries(backup.sequence)) {
      if (!/^\d{4}$/.test(year) || !Number.isSafeInteger(value) || value < 0) throw invalid();
      sequence[year] = value;
    }
    for (const record of backup.records) {
      if (!record || typeof record.id !== "string" || !/^[a-z0-9-]{6,80}$/i.test(record.id) || seenIds.has(record.id) ||
        !Number.isFinite(record.modified) || !Number.isSafeInteger(record.version) || record.version < 1) throw invalid();
      seenIds.add(record.id);
      record.form = validateDraftFile(record.form);
      if (!record.issue) continue;
      const issue = record.issue;
      const number = /^K-(\d{4})-(\d{5,})$/.exec(issue.number);
      if (!number || seenNumbers.has(issue.number) || typeof issue.pdf !== "string" ||
        !/^[a-f0-9]{64}$/.test(issue.digest) || !toolkitIsInvoiceDate(issue.date) ||
        !Number.isSafeInteger(issue.gross) || issue.gross <= 0 || !toolkitInvoicePaymentHistoryValid(record.paymentEvents, issue.gross)) throw invalid();
      const numbered = Number(number[2]);
      if (!Number.isSafeInteger(numbered)) throw invalid();
      sequence[number[1]] = Math.max(sequence[number[1]] ?? 0, numbered);
      seenNumbers.add(issue.number);
      const bytes = Uint8Array.from(atob(issue.pdf), character => character.charCodeAt(0));
      if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") throw invalid();
      issue.pdf = new Blob([bytes], {type: "application/pdf"});
      if (await toolkitInvoiceDigest(issue.pdf) !== issue.digest) throw new Error("Die Prüfsumme zu " + issue.number + " stimmt nicht.");
      if (record.form.delivery === "xrechnung" || issue.xrechnung !== undefined) {
        if (record.form.delivery !== "xrechnung") throw invalid();
        await toolkitInvoiceOriginalXml(issue);
      }
    }
    if (!await Kt("Rechnungsarchiv wiederherstellen", [{message: backup.records.length +
      " Rechnungen und " + (incomingMaster ? Object.values(incomingMaster).flat().length : 0) +
      " Stammdatensätze gefunden. Vorhandene Einträge bleiben erhalten."}], "Einträge wiederherstellen")) return;
    let inserted;
    let restoredMaster = 0;
    await write(state => {
      const ids = new Map(state.records.map(record => [record.id, record]));
      const numbers = new Map(state.records.filter(record => record.issue).map(record => [record.issue.number, record]));
      const restored = backup.records.filter(record => {
        const idMatch = ids.get(record.id);
        const numberMatch = numbers.get(record.issue?.number);
        if (numberMatch && (numberMatch.id !== record.id || numberMatch.issue.digest !== record.issue.digest ||
            numberMatch.issue.xrechnung?.digest !== record.issue.xrechnung?.digest)) {
          throw new Error("Die Rechnungsnummer " + record.issue.number + " ist hier bereits anders belegt.");
        }
        if (idMatch?.issue && record.issue && (idMatch.issue.digest !== record.issue.digest ||
            idMatch.issue.xrechnung?.digest !== record.issue.xrechnung?.digest)) throw invalid();
        return !idMatch;
      });
      inserted = restored.length;
      const counters = {...state.sequence};
      for (const [year, count] of Object.entries(sequence)) counters[year] = Math.max(counters[year] ?? 0, count);
      const companyData = state.organization ?? organization;
      const nextState = {...state, records: [...state.records, ...restored], sequence: counters,
        ...(companyData && {organization: companyData})};
      if (!incomingMaster) return nextState;
      const localMaster = catalog(state);
      const masterData = Object.fromEntries(Object.entries(incomingMaster).map(([kind, records]) => {
        const ids = new Set(localMaster[kind].map(record => record.id));
        const newRecords = records.filter(record => !ids.has(record.id));
        restoredMaster += newRecords.length;
        return [kind, [...localMaster[kind], ...newRecords]];
      }));
      return {...nextState, masterData};
    });
    notify();
    report(inserted + (inserted === 1 ? " Rechnung und " : " Rechnungen und ") + restoredMaster +
      (restoredMaster === 1 ? " Stammdatensatz wiederhergestellt." : " Stammdatensätze wiederhergestellt."));
  }

  masterTabs();
  selectSection(section);
  overview.onclick = () => {
    active = null;
    invoiceScrollTop = 0;
    renderEditor();
    selectSection("invoices");
    root.scrollTop = 0;
    notify();
    search.focus({preventScroll: true});
  };
  root.querySelector("#invoice-new").onclick = () => create();
  root.querySelector("#invoice-backup").onclick = () => exportRegister().catch(errorMessage);
  const backupInput = root.querySelector("#invoice-backup-file");
  root.querySelector("#invoice-restore").onclick = () => backupInput.click();
  backupInput.onchange = () => {
    const file = backupInput.files[0];
    backupInput.value = "";
    if (file) restoreRegister(file).catch(errorMessage);
  };
  search.addEventListener("input", renderDashboard);
  return {
    name: "Rechnungen", icon: "receipt-text", create, openDocument, closeDocument, openFile, restoreSession, saveLocal, restoreDraftFromTrash,
    trashDraft(id) {
      const draft = register.records.find(record => record.id === id);
      if (!draft || draft.issue) throw new Error("Ausgestellte Rechnungen bleiben im Rechnungsarchiv.");
      return moveDraftToTrash(draft);
    },
    initialize: () => load().catch(errorMessage),
    focus: () => root.querySelector("h1").focus({preventScroll: true}),
    documents: () => [...tabs.values()].map(entry => ({id: entry.id, title: titleFor(entry), active: entry.id === active,
      dirty: entry.dirty, revision: entry.revision + entry.version})),
    documentFile: id => {
      const entry = tabs.get(id);
      return recordFor(id)?.issue || !entry ? null : toolkitInvoiceDraftFile(titleFor(entry), entry.form, {
        id, baseVersion: entry.version,
      });
    },
    speechFile: id => {
      const saved = recordFor(id);
      if (saved?.issue) return new File([saved.issue.pdf], "Rechnung-" + saved.issue.number + ".pdf", {type: "application/pdf"});
      const entry = tabs.get(id);
      return entry ? toolkitInvoiceDraftFile(titleFor(entry), entry.form) : null;
    },
    sessionData: snapshot,
    isEmpty: id => {
      const entry = tabs.get(id);
      return !!entry?.baseline && !recordFor(id) && JSON.stringify(entry.form) === entry.baseline;
    },
  };
}
