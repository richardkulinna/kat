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
  services: "Leistungen", totals: "Rechnungsbetrag", bank: "Überweisung", retention: "Aufbewahrung",
};
const toolkitInvoiceDefaultLayout = {
  order: Object.keys(toolkitInvoiceBlockTitles), accent: "#193046", font: "Helvetica", density: "normal",
  heading: "left", margin: "normal", logo: "",
};
const toolkitInvoiceRelations = {
  company: "companies", bank: "banks", customer: "customers", project: "projects", template: "templates",
};

function toolkitInvoiceLayout(layout = {}) {
  const validOrder = Array.isArray(layout?.order) ? layout.order.filter(key => Object.hasOwn(toolkitInvoiceBlockTitles, key)) : [];
  return {
    order: [...new Set([...validOrder, ...toolkitInvoiceDefaultLayout.order])],
    accent: typeof layout?.accent === "string" && /^#[\da-f]{6}$/iu.test(layout.accent) ? layout.accent : toolkitInvoiceDefaultLayout.accent,
    font: ["Helvetica", "TimesRoman", "Courier"].includes(layout?.font) ? layout.font : "Helvetica",
    density: layout?.density === "compact" ? "compact" : "normal",
    heading: layout?.heading === "right" ? "right" : "left",
    margin: layout?.margin === "wide" ? "wide" : "normal",
    logo: typeof layout?.logo === "string" && layout.logo.length <= 64000 &&
      /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/u.test(layout.logo) ? layout.logo : "",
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

function toolkitInvoiceEffectiveLayout(form) {
  const template = form.links?.template?.layout;
  const layout = toolkitInvoiceLayout(template);
  const companyLogo = toolkitInvoiceLogoData(form.links?.company?.logo);
  if (template?.logoMode === "none") return {...layout, logo: ""};
  const templateLogo = template?.logoMode === "inherit" ? "" : toolkitInvoiceLogoData(layout.logo);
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

const toolkitInvoiceEmptyRow = () => ({description: "", quantity: "1", unit: "Stk.", price: "", rate: "19"});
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
    const rate = form.smallBusiness ? 0 : Number(item.rate);
    if (!item.description.trim() || !item.unit.trim() || !(quantity > 0) || !(price >= 0)) {
      throw new Error("Ergänze bei jeder Position Leistung, Menge, Einheit und einen gültigen Nettopreis.");
    }
    if (!form.smallBusiness && rate !== 7 && rate !== 19) {
      throw new Error("Wähle für jede Position einen unterstützten Umsatzsteuersatz von 7 % oder 19 %.");
    }
    const net = Number((BigInt(quantity) * BigInt(price) + 50n) / 100n);
    taxes.set(rate, (taxes.get(rate) ?? 0) + net);
    return {...item, net, rate};
  });
  const groups = [...taxes].map(([rate, net]) => ({rate, net, tax: Number((BigInt(net) * BigInt(rate) + 50n) / 100n)}));
  const net = groups.reduce((sum, group) => sum + group.net, 0);
  const tax = groups.reduce((sum, group) => sum + group.tax, 0);
  return {lines, groups, net, tax, gross: net + tax};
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

async function toolkitInvoicePdf(title, sections) {
  const {PDFDocument, StandardFonts, rgb} = await Promise.resolve().then(() => (eP(), oBe));
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  const layout = toolkitInvoiceLayout(sections.layout);
  const font = await pdf.embedFont(StandardFonts[layout.font]);
  const bold = await pdf.embedFont(StandardFonts[layout.font + "Bold"]);
  const margin = layout.margin === "wide" ? 64 : 48;
  const pageWidth = 595.28;
  const contentWidth = pageWidth - 2 * margin;
  const spacing = layout.density === "compact" ? 3 : 5;
  const companyLogo = layout.logo ? await pdf.embedPng(layout.logo) : null;
  const colorDigits = toolkitInvoiceReadableAccent(layout.accent).slice(1).match(/.{2}/gu).map(value => parseInt(value, 16) / 255);
  const headingInk = rgb(...colorDigits);
  const image = new Image();
  image.src = IOe("invoice");
  await image.decode();
  const canvas = Po("canvas");
  canvas.width = canvas.height = 96;
  canvas.getContext("2d").drawImage(image, 0, 0, 96, 96);
  const logo = await pdf.embedPng(canvas.toDataURL("image/png"));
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
    for (const line of lines) add(line, 11, font);
    y -= layout.density === "compact" ? 7 : 11;
  }
  for (const [index, sheet] of pdf.getPages().entries()) {
    sheet.drawImage(logo, {x: 48, y: 23, width: 18, height: 18});
    sheet.drawText(toolkitInvoicePublisher, {x: 72, y: 29, font, size: 9, color: footerInk});
    sheet.drawText(String(index + 1) + " / " + pdf.getPageCount(), {x: 505, y: 29, font, size: 9, color: ink});
  }
  return new Blob([await pdf.save()], {type: "application/pdf"});
}

async function toolkitInvoiceDigest(blob) {
  const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, "0")).join("");
}

const toolkitInvoiceMaxDraftBytes = 3.25 * 1024 * 1024;
const toolkitInvoiceMaxXmlChars = 512 * 1024;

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

function toolkitInvoiceSections(form, issue, total) {
  const date = toolkitFormatDate(issue.date);
  const performanceDate = toolkitIsInvoiceDate(form.performanceDate) ? toolkitFormatDate(form.performanceDate) : "";
  const {company, bank: linkedBank, customer, project, template} = form.links ?? {};
  const bank = linkedBank?.iban === form.iban.replace(/\s/gu, "").toUpperCase() ? linkedBank : null;
  const blocks = {
    details: ["Rechnungsdatum: " + date, "Leistungsdatum/-zeitraum: " + form.service,
      ...(performanceDate ? ["Leistung ausgeführt am: " + performanceDate] : []),
      "Zahlbar bis: " + toolkitFormatDate(form.due),
      ...(customer?.customerNumber ? ["Kundennummer: " + customer.customerNumber] : []),
      ...(customer?.reference ? ["Bestellreferenz: " + customer.reference] : []),
      ...(project ? ["Projekt: " + [project.code, project.name].filter(Boolean).join(" · ")] : []),
      ...(form.reductionTerms?.trim() ? ["Vereinbarte Entgeltminderung: " + form.reductionTerms.trim()] : []),
      ...(issue.corrects ? ["Berichtigung zu Rechnung " + issue.corrects] : [])],
    issuer: [form.issuerName, form.issuerAddress, "Steuernummer / USt-IdNr.: " + form.taxNumber,
      ...[company?.owner, company?.registry, company?.email, company?.phone].filter(Boolean)],
    recipient: [form.recipientName, form.recipientAddress,
      ...(customer?.vatId ? ["USt-IdNr.: " + customer.vatId] : [])],
    services: total.lines.map((item, index) =>
      (index + 1) + ". " + item.description + "\n" + item.quantity + " " + item.unit + " × " +
      toolkitInvoiceMoney(toolkitInvoiceUnits(item.price)) + " netto = " + toolkitInvoiceMoney(item.net) +
      (form.smallBusiness ? "" : " · " + item.rate + " % USt.")),
    totals: ["Netto: " + toolkitInvoiceMoney(total.net),
      ...(form.smallBusiness ? ["Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG."] :
        total.groups.map(group => group.rate + " % USt. auf " + toolkitInvoiceMoney(group.net) + ": " + toolkitInvoiceMoney(group.tax))),
      "Gesamt: " + toolkitInvoiceMoney(total.gross)],
    bank: form.iban ? [bank?.holder, "IBAN: " + form.iban, bank?.bic && "BIC: " + bank.bic,
      "Verwendungszweck: " + (issue.number ?? "wird beim Ausstellen vergeben")].filter(Boolean) : [],
    retention: form.recipientType === "private" && form.privatePropertyWork ? [
      "Private Leistungsempfänger müssen die Rechnung, einen Zahlungsbeleg oder eine andere beweiskräftige Unterlage zwei Jahre aufbewahren (§ 14b UStG)."] : [],
  };
  const layout = toolkitInvoiceLayout(template?.layout);
  const sections = layout.order.filter(key => blocks[key].length).map(key => [toolkitInvoiceBlockTitles[key], ...blocks[key]]);
  return Object.assign(sections, {layout});
}

async function toolkitInvoiceWrite(revise) {
  const db = await Kv();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("decks", "readwrite");
    const store = tx.objectStore("decks");
    const lookup = store.get(toolkitInvoiceKey);
    let updated;
    let error;
    lookup.onsuccess = () => {
      try {
        updated = revise(lookup.result ?? {records: [], sequence: {}});
        store.put(updated, toolkitInvoiceKey);
      } catch (failure) {
        error = failure;
        tx.abort();
      }
    };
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
  let busy = false;
  let channel;
  let reload;
  try { channel = new BroadcastChannel("kulinna.invoices"); } catch {}

  function notify() {
    renderDashboard();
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

  async function write(operation) {
    register = await toolkitInvoiceWrite(operation);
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
        if (section === kind) { selectSection(kind, true); return; }
        const form = areaPanels.get(section)?.querySelector("form");
        leaveMaster(form, () => {
          if (form?.isConnected) { form.remove(); renderMaster(section); }
          selectSection(kind, true);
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
    head.after(bar);
    areaPanels.get("invoices").append(dashboard, ...(features ? [features] : []), editor);
    root.querySelector("#invoice-home")?.setAttribute("hidden", "");
    overviewActions?.querySelector("#invoice-new")?.replaceChildren(kv("plus"), "Neue Rechnung");
    root.querySelector("#invoice-template-toggle")?.setAttribute("hidden", "");
  }

  function selectSection(kind, fromTab = false) {
    if (!areaPanels.has(kind)) kind = "invoices";
    if (section !== kind) report("");
    if (fromTab && kind === "invoices" && active) {
      active = null;
      renderEditor();
      notify();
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
    if (overviewActions) overviewActions.hidden = kind !== "invoices" || !!active;
    if (kind !== "invoices") renderMaster(kind);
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

  function editInvoiceLayout(initial, onChange) {
    const section = Po("div", "", "invoice-template-editor");
    const settings = Po("fieldset", "", "invoice-template-options");
    settings.append(Po("legend", "Gestaltung"));
    const preview = Po("section", "", "invoice-template-preview");
    const sheet = Po("div", "", "invoice-template-sheet");
    const order = Po("ol", "", "invoice-template-order");
    const orderAnnouncement = Po("p", "", "invoice-template-announcement");
    orderAnnouncement.setAttribute("role", "status");
    let layout = initial;
    let uploadRevision = 0;
    function control(key, label, options) {
      const field = Po("label");
      const input = Po(options ? "select" : "input");
      if (options) for (const [value, text] of options) input.append(new Option(text, value));
      else input.type = "color";
      input.value = layout[key];
      input.name = key;
      input.addEventListener("input", () => update({[key]: input.value}));
      field.append(Po("span", label), input);
      return field;
    }
    const logoField = Po("div", "", "invoice-template-logo");
    const logo = Po("input");
    logo.type = "file";
    logo.accept = "image/png,image/jpeg,image/webp";
    logo.name = "logo";
    logo.hidden = true;
    const uploadLogo = iconAction("Logo auswählen", "upload", () => logo.click());
    const logoCaption = uploadLogo.lastChild;
    const logoActions = Po("div", "", "toolkit-inline-actions");
    logoField.append(Po("strong", "Firmenlogo"), logoActions, logo);
    logo.addEventListener("change", async () => {
      const file = logo.files[0];
      if (!file) return;
      const revision = ++uploadRevision;
      logo.value = "";
      try {
        if (file.size > 5 * 1024 * 1024 || !/^image\/(png|jpeg|webp)$/iu.test(file.type)) {
          throw new Error("Wähle ein PNG-, JPEG- oder WebP-Bild bis 5 MB.");
        }
        const src = URL.createObjectURL(file);
        try {
          const image = new Image();
          image.src = src;
          await image.decode();
          if (!image.width || !image.height) throw new Error("Dieses Bild ist leer.");
          const canvas = Po("canvas");
          let data;
          for (const limit of [320, 220, 160, 120]) {
            const scale = Math.min(1, limit / Math.max(image.width, image.height));
            canvas.width = Math.max(1, Math.round(image.width * scale));
            canvas.height = Math.max(1, Math.round(image.height * scale));
            canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
            data = canvas.toDataURL("image/png");
            if (data.length <= 64000) break;
          }
          if (revision !== uploadRevision) return;
          if (!toolkitInvoiceLayout({...layout, logo: data}).logo) throw new Error("Das Logo ist nach der Skalierung zu groß.");
          update({logo: data});
        } finally { URL.revokeObjectURL(src); }
      } catch (error) {
        if (revision === uploadRevision) errorMessage(error);
      }
    });
    const removeLogo = iconAction("", "x", () => { uploadRevision++; update({logo: ""}); });
    removeLogo.title = "Logo entfernen";
    removeLogo.setAttribute("aria-label", removeLogo.title);
    logoActions.append(uploadLogo, removeLogo);
    settings.append(
      control("accent", "Akzentfarbe"),
      control("font", "Schrift", [["Helvetica", "Helvetica"], ["TimesRoman", "Times"], ["Courier", "Courier"]]),
      control("density", "Zeilenabstand", [["normal", "Standard"], ["compact", "Kompakt"]]),
      control("margin", "Seitenrand", [["normal", "Standard"], ["wide", "Breit"]]),
      control("heading", "Titelausrichtung", [["left", "Linksbündig"], ["right", "Rechtsbündig"]]),
      logoField, Po("h3", "Reihenfolge der Bereiche"), order, orderAnnouncement,
    );
    preview.append(Po("h3", "Live-Vorschau"), sheet);
    section.append(settings, preview);
    const sample = {
      issuerName: "Studio Beispiel GmbH", issuerAddress: "Breite Straße 12\n38855 Wernigerode",
      taxNumber: "DE123456789", recipientName: "Büro Muster", recipientAddress: "Markt 4\n38855 Wernigerode",
      service: "Gestaltung und Beratung", due: toolkitInvoiceDueAfter(14),
      iban: "DE00 0000 0000 0000 0000 00", recipientType: "private", privatePropertyWork: true,
      items: [{description: "Entwurf und Gestaltung", quantity: "5", unit: "Std.", price: "85", rate: "19"}],
    };
    function update(values) {
      layout = toolkitInvoiceLayout({...layout, ...values});
      onChange(layout);
      renderPreview();
    }
    function renderOrder(key, step) {
      order.replaceChildren();
      for (const [index, block] of layout.order.entries()) {
        const name = toolkitInvoiceBlockTitles[block];
        const move = (offset, icon, direction) => {
          const button = iconAction("", icon, () => {
            const reordered = [...layout.order];
            const next = index + offset;
            [reordered[index], reordered[next]] = [reordered[next], reordered[index]];
            update({order: reordered});
            renderOrder(block, offset);
            orderAnnouncement.textContent = name + " steht jetzt an Position " + (next + 1) + ".";
          });
          button.title = name + " " + direction + " verschieben";
          button.setAttribute("aria-label", button.title);
          button.disabled = index + offset < 0 || index + offset >= layout.order.length;
          button.dataset.invoiceMove = block + offset;
          return button;
        };
        const item = Po("li");
        const moves = Po("div", "", "toolkit-inline-actions");
        moves.append(move(-1, "arrow-up", "nach oben"), move(1, "arrow-down", "nach unten"));
        item.append(Po("span", name), moves);
        order.append(item);
      }
      if (key) {
        const same = order.querySelector('[data-invoice-move="' + key + step + '"]:not(:disabled)');
        (same ?? order.querySelector('[data-invoice-move="' + key + -step + '"]'))?.focus();
      }
    }
    function renderPreview() {
      const form = {...sample, links: {template: {layout}}};
      const sections = toolkitInvoiceSections(form, {date: toolkitInvoiceDate(), number: "K-2026-00001"}, toolkitInvoiceTotals(form));
      sheet.dataset.heading = layout.heading;
      sheet.dataset.density = layout.density;
      sheet.dataset.margin = layout.margin;
      sheet.style.setProperty("--invoice-paper-accent", toolkitInvoiceReadableAccent(layout.accent));
      sheet.style.fontFamily = {Helvetica: "Arial, sans-serif", TimesRoman: "Times New Roman, serif", Courier: "Courier New, monospace"}[layout.font];
      const header = Po("div", "", "invoice-template-sheet-header");
      header.append(Po("strong", "Rechnung K-2026-00001"));
      if (layout.logo) {
        const image = Po("img");
        image.src = layout.logo;
        image.alt = "Firmenlogo";
        header.append(image);
      }
      const blocks = sections.map(([title, ...lines]) => {
        const block = Po("div", "", "invoice-template-sheet-block");
        block.append(Po("strong", title), ...lines.map(line => Po("div", line)));
        return block;
      });
      const footer = Po("div", "", "invoice-template-sheet-footer");
      const icon = Po("img");
      icon.src = IOe("invoice");
      icon.alt = "";
      footer.append(icon, Po("span", toolkitInvoicePublisher), Po("span", "1 / 1"));
      sheet.replaceChildren(header, ...blocks, footer);
      logoCaption.textContent = layout.logo ? "Logo ersetzen" : "Logo auswählen";
      removeLogo.hidden = !layout.logo;
    }
    renderOrder();
    renderPreview();
    return section;
  }

  function renderDashboard() {
    const list = root.querySelector("#invoice-list");
    const query = search.value.trim().toLocaleLowerCase("de");
    const records = register.records.filter(record => [record.issue?.number, record.form.recipientName, record.form.links?.project?.name,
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
      const metadata = Po("span", "", "invoice-document-metadata");
      const date = document.createElement("time");
      const savedDate = record.issue?.date ? new Date(record.issue.date + "T00:00:00Z") : new Date(record.modified);
      if (Number.isFinite(savedDate.getTime())) {
        date.dateTime = record.issue?.date ?? savedDate.toISOString();
        date.textContent = toolkitInvoiceStatus.format(savedDate);
      }
      metadata.append(Po("span", statusLabel(record, false)), Po("span", record.issue ? record.form.recipientName : "Lokales Rechnungsarchiv"),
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
    report("");
    renderEditor();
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
      active = null;
      editor.replaceChildren();
      const next = [...tabs.keys()].at(-1);
      if (next) openDocument(next);
      else renderEditor();
    }
    notify();
    return true;
  }

  function validateDraftFile(form) {
    if (!form || !Array.isArray(form.items) || form.items.length < 1 || form.items.length > 50 ||
      (form.smallBusiness !== undefined && typeof form.smallBusiness !== "boolean") ||
      !toolkitInvoiceFields.every(([key, , max]) => typeof form[key] === "string" && form[key].length <= (max || 10)) ||
      !form.items.every(item => item && ["description", "quantity", "unit", "price", "rate"].every(key =>
        typeof item[key] === "string" && item[key].length <= 300))) throw new Error("Das Dateiformat des Rechnungsentwurfs ist ungültig.");
    const delivery = Object.fromEntries(Object.keys(toolkitInvoiceDeliveryDefaults).map(key => [key, form[key] ?? toolkitInvoiceDeliveryDefaults[key]]));
    if (!["", "private", "business", "other"].includes(delivery.recipientType) ||
      !["", "electronic", "paper", "xrechnung"].includes(delivery.delivery) ||
      (delivery.performanceDate !== "" && !toolkitIsInvoiceDate(delivery.performanceDate)) ||
      typeof delivery.reductionTerms !== "string" || delivery.reductionTerms.length > 180 ||
      ![delivery.recipientConsent, delivery.within2027TurnoverLimit, delivery.privatePropertyWork].every(value => typeof value === "boolean")) {
      throw new Error("Die Angaben zu Empfänger und Versand im Rechnungsentwurf sind ungültig.");
    }
    return {...form, ...delivery, links: toolkitInvoiceDraftLinks(form)};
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

  async function issue(entry) {
    const form = draftExportForm(entry.form);
    const revision = entry.revision;
    const confirmedOn = toolkitInvoiceDate();
    const total = toolkitValidateInvoice(form, confirmedOn);
    const eligibility = toolkitInvoiceDeliveryMessage(form, total.gross, confirmedOn);
    if (eligibility) throw new Error(eligibility);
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
      const pdf = await toolkitInvoicePdf(pdfTitle, toolkitInvoiceSections(form, candidate, total));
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
    const exportStatus = action("Zahlungsstatus (PDF)", () => downloadPaymentStatus(record.id));
    exportStatus.prepend(kv("download"));
    actions.append(exportStatus);
    if (!record.supersededBy && !paid(record)) actions.append(action("Berichtigung erstellen", () => create(record)));
    if (!record.supersededBy && paid(record) < issue.gross) actions.append(action("Zahlung erfassen", () => capturePayment(record)));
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
    editor.append(Po("h2", "Rechnung " + issue.number),
      Po("p", record.form.recipientName + " · " + toolkitFormatDate(issue.date)),
      Po("p", "Rechnungsbetrag " + toolkitInvoiceMoney(issue.gross) + " · " + statusLabel(record)),
      actions, Po("h3", "Zahlungsverlauf"), payments);
  }

  function renderDraft(entry) {
    const form = entry.form;
    const fields = Po("div", "", "toolkit-invoice-fields");
    const deliveryFields = Po("fieldset", "", "toolkit-invoice-fields");
    deliveryFields.append(Po("legend", "Rechnungsformat und Versand"));
    const deliveryHint = Po("p", "", "invoice-delivery-hint");
    deliveryHint.setAttribute("role", "status");
    const customers = new Map(register.records.filter(item => item.form.recipientName && item.form.recipientAddress)
      .sort((a, b) => a.modified - b.modified).map(item => [item.form.recipientName, item.form.recipientAddress]));
    const choices = Po("datalist");
    choices.id = "invoice-customers";
    for (const name of customers.keys()) choices.append(new Option(name, name));
    const totals = Po("output");
    totals.setAttribute("aria-live", "polite");
    const items = Po("div", "", "toolkit-invoice-lines");
    function refreshTotals() {
      let gross;
      try {
        const calculated = toolkitInvoiceTotals(form);
        gross = calculated.gross;
        totals.textContent = "Netto " + toolkitInvoiceMoney(calculated.net) + " · Umsatzsteuer " +
          toolkitInvoiceMoney(calculated.tax) + " · Gesamt " + toolkitInvoiceMoney(calculated.gross);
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
      if (key === "recipientName") input.setAttribute("list", choices.id);
      input.addEventListener("input", () => { form[key] = input.value; change(); });
      input.addEventListener("change", () => {
        if (key !== "recipientName" || form.links?.customer || form.recipientAddress || !customers.has(input.value)) return;
        form.recipientAddress = customers.get(input.value);
        fields.querySelector('[data-invoice-field="recipientAddress"]').value = form.recipientAddress;
        change();
      });
      fields.append(label);
    }
    function selectDeliveryField(key, label, options) {
      const field = Po("label");
      const select = Po("select");
      select.dataset.invoiceField = key;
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
    function renderLines() {
      items.replaceChildren(...form.items.map((item, index) => {
        const row = Po("fieldset", "", "toolkit-invoice-line");
        row.append(Po("legend", "Position " + (index + 1)));
        for (const [key, name, max] of [["description", "Leistung", 260], ["quantity", "Menge", 9],
          ["unit", "Einheit", 24], ["price", "Nettopreis in Euro", 9], ["rate", "USt.", 0]]) {
          if (key === "rate" && form.smallBusiness) continue;
          const label = Po("label");
          label.append(Po("span", name));
          const input = Po(key === "rate" ? "select" : "input");
          if (key === "rate") input.append(new Option("19 %", "19"), new Option("7 %", "7"));
          else {
            input.maxLength = max;
            input.placeholder = toolkitInvoiceDraftExamples[key];
            if (key === "quantity" || key === "price") input.inputMode = "decimal";
          }
          input.value = item[key];
          input.addEventListener("input", () => { item[key] = input.value; change(); });
          label.append(input);
          row.append(label);
        }
        if (form.items.length > 1) row.append(action("Entfernen", () => {
          form.items.splice(index, 1);
          renderLines();
          change();
          (items.children[Math.min(index, form.items.length - 1)]?.querySelector("input")).focus();
        }));
        return row;
      }));
    }
    const tax = Po("label", "", "kit-setting-inline");
    const smallBusiness = Po("input");
    smallBusiness.type = "checkbox";
    smallBusiness.checked = form.smallBusiness;
    smallBusiness.addEventListener("change", () => {
      form.smallBusiness = smallBusiness.checked;
      renderLines();
      change();
    });
    tax.append(smallBusiness, Po("span", "Kleinunternehmerregelung nach § 19 UStG anwenden"));
    const add = action("Position hinzufügen", () => {
      if (form.items.length >= 50) throw new Error("Je Rechnung sind bis zu 50 Positionen möglich.");
      form.items.push(toolkitInvoiceEmptyRow());
      renderLines();
      change();
      items.lastElementChild.querySelector("input").focus();
    });
    const actions = Po("div", "", "toolkit-inline-actions");
    actions.append(action("Entwurf speichern", async () => { await saveLocal(entry.id); report("Entwurf gespeichert."); }),
      action("Kopie herunterladen", () => {
        const file = toolkitInvoiceDraftFile(titleFor(entry), form);
        Jf(file, file.name);
      }),
      action("Vorschau (PDF)", async () => {
        const total = toolkitValidateInvoice(form, toolkitInvoiceDate());
        const pdf = await toolkitInvoicePdf("Rechnungsentwurf", toolkitInvoiceSections(form, {
          date: toolkitInvoiceDate(), corrects: recordFor(form.correctsId)?.issue?.number,
        }, total));
        return toolkitPreview({workspace: "pdf", filename: "Rechnungsentwurf.pdf", title: "Rechnungsentwurf", blob: pdf});
      }),
      action("Rechnung ausstellen", () => issue(entry), "primary"));
    function draftRelations() {
      const group = Po("fieldset", "", "toolkit-invoice-fields invoice-draft-relations");
      group.append(Po("legend", "Stammdaten übernehmen"));
      const controls = new Map();
      function populate() {
        for (const [relation, select] of controls) {
          const linked = form.links?.[relation];
          const kind = toolkitInvoiceRelations[relation];
          const records = available(kind).filter(record => {
            if (relation === "project" && form.links?.customer) return form.links.customer.id === record.customerId;
            if (relation === "bank" && form.links?.company) return !record.companyId || form.links.company.id === record.companyId;
            return true;
          });
          const prefix = relation === "template" ? "Standardlayout" : "Ohne Zuordnung";
          select.replaceChildren(new Option(prefix, ""));
          if (linked && !records.some(record => record.id === linked.id)) {
            select.append(new Option(selectedName(kind, linked) + " (gespeichert)", linked.id));
          }
          for (const record of records) select.append(new Option(selectedName(kind, record), record.id));
          select.value = linked?.id ?? "";
        }
      }
      function assign(values) {
        for (const [key, value] of Object.entries(values)) {
          form[key] = value;
          editor.querySelector('[data-invoice-field="' + key + '"]').value = value;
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
        if (!select.value) {
          delete links[relation];
          if (relation === "customer") delete links.project;
          populate();
          change();
          return;
        }
        const detail = available(toolkitInvoiceRelations[relation]).find(record => record.id === select.value);
        if (!detail) return;
        if (relation === "project") {
          const customer = available("customers").find(record => record.id === detail.customerId);
          if (!customer) {
            populate();
            report("Aktiviere den zugehörigen Kunden, um dieses Projekt auszuwählen.");
            return;
          }
          if (links.customer?.id !== customer.id) {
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
        if (relation === "customer") {
          customerDetails(detail);
          if (links.project?.customerId !== detail.id) delete links.project;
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
        change();
      }
      for (const [relation, caption] of [
        ["customer", "Kunde"], ["project", "Projekt"], ["company", "Unternehmen"],
        ["bank", "Bankverbindung"], ["template", "Rechnungsvorlage"],
      ]) {
        const label = Po("label");
        const select = Po("select");
        select.dataset.invoiceRelation = relation;
        select.addEventListener("change", () => choose(relation, select));
        controls.set(relation, select);
        label.append(Po("span", caption), select);
        group.append(label);
      }
      populate();
      return group;
    }

    editor.append(Po("h2", form.correctsId ? "Rechnungsberichtigung" : "Rechnungsentwurf"), draftRelations(), fields, choices, tax,
      Po("h3", "Positionen"), items, add, totals, deliveryFields, deliveryHint, actions);
    renderLines();
    refreshTotals();
  }

  function renderEditor() {
    const entry = tabs.get(active);
    dashboard.hidden = !!entry;
    root.dataset.invoiceEditor = String(Boolean(entry));
    if (features) features.hidden = !!entry;
    if (overviewActions) overviewActions.hidden = section !== "invoices" || !!entry;
    editor.hidden = !entry;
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
    Jf(new Blob([JSON.stringify(backup)], {type: "application/json"}), "Rechnungsarchiv-" + toolkitInvoiceDate() + ".krech-archive");
  }

  async function restoreRegister(file) {
    if (file.size > 64 * 1024 * 1024) throw new Error("Die Archivdatei ist größer als 64 MB.");
    const backup = JSON.parse(await file.text());
    const invalid = () => new Error("Die Datei enthält kein gültiges Kulinna-Rechnungsarchiv.");
    if (backup?.kind !== "kulinna-invoice-archive" || backup.version !== 1 ||
      !Array.isArray(backup.records) || !backup.sequence || typeof backup.sequence !== "object") throw invalid();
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
  root.querySelector("#invoice-home").onclick = () => { active = null; selectSection("invoices"); renderEditor(); notify(); };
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
    name: "Rechnungen", icon: "receipt-text", create, openDocument, closeDocument, openFile, restoreSession, saveLocal,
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
