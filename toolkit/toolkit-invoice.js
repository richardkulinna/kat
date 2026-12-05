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
const toolkitInvoiceCompanyFields = [
  ["issuerName", "Firma", 130], ["owner", "Inhaber / Geschäftsführung", 130],
  ["issuerAddress", "Anschrift", 300, "textarea"], ["iban", "IBAN", 38],
  ["bic", "BIC", 11], ["taxNumber", "Steuernummer", 36], ["vatId", "USt-IdNr.", 36],
];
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
  if (!form.recipientType) return "Wähle den Empfängertyp für die Rechnungsprüfung.";
  if (form.recipientType === "other") return "Für diesen Steuer- oder Empfängerfall fehlt ein passendes Rechnungsformat im Toolkit.";
  if (toolkitInvoiceNeedsB2bCheck(form, gross)) {
    if (!toolkitIsInvoiceDate(form.performanceDate) || form.performanceDate > today) {
      return "Gib das Datum der ausgeführten Leistung an, damit die Übergangsfrist geprüft werden kann.";
    }
    const deadline = toolkitInvoicePdfDeadline(form);
    if (deadline && today > deadline) return "Für diesen inländischen B2B-Fall ist eine strukturierte E-Rechnung erforderlich. Das Toolkit erstellt derzeit PDF-Rechnungen.";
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
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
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
    page = pdf.addPage([595.28, 841.89]);
    y = 788;
    page.drawText(title, {x: 48, y, font: bold, size: 22, color: ink});
    y -= 38;
  }
  function add(text, size, typeface) {
    for (const paragraph of String(text).split(/\r?\n/)) {
      let line = "";
      for (const character of paragraph) {
        let width;
        try { width = typeface.widthOfTextAtSize(line + character, size); }
        catch { throw new Error("Das PDF kann ein Zeichen in den eingegebenen Daten nicht darstellen."); }
        if (width > 495) {
          if (y < 56) startPage();
          page.drawText(line.trimEnd(), {x: 48, y, font: typeface, size, color: ink});
          y -= size + 5;
          line = "";
        }
        line += character;
      }
      if (y < 56) startPage();
      page.drawText(line, {x: 48, y, font: typeface, size, color: ink});
      y -= size + 5;
    }
  }
  startPage();
  for (const [heading, ...lines] of sections) {
    if (y < 96) startPage();
    add(heading, 12, bold);
    for (const line of lines) add(line, 11, font);
    y -= 11;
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

function toolkitInvoiceSections(form, issue, total) {
  const date = toolkitFormatDate(issue.date);
  const performanceDate = toolkitIsInvoiceDate(form.performanceDate) ? toolkitFormatDate(form.performanceDate) : "";
  return [
    ["Rechnungsdaten", "Rechnungsdatum: " + date, "Leistungsdatum/-zeitraum: " + form.service,
      ...(performanceDate ? ["Leistung ausgeführt am: " + performanceDate] : []),
      "Zahlbar bis: " + toolkitFormatDate(form.due),
      ...(form.reductionTerms?.trim() ? ["Vereinbarte Entgeltminderung: " + form.reductionTerms.trim()] : []),
      ...(issue.corrects ? ["Berichtigung zu Rechnung " + issue.corrects] : [])],
    ["Aussteller", form.issuerName, form.issuerAddress, "Steuernummer / USt-IdNr.: " + form.taxNumber],
    ["Rechnungsempfänger", form.recipientName, form.recipientAddress],
    ["Leistungen", ...total.lines.map((item, index) =>
      (index + 1) + ". " + item.description + "\n" + item.quantity + " " + item.unit + " × " +
      toolkitInvoiceMoney(toolkitInvoiceUnits(item.price)) + " netto = " + toolkitInvoiceMoney(item.net) +
      (form.smallBusiness ? "" : " · " + item.rate + " % USt."))],
    ["Rechnungsbetrag", "Netto: " + toolkitInvoiceMoney(total.net),
      ...(form.smallBusiness ? ["Steuerbefreiung für Kleinunternehmer gemäß § 19 UStG."] :
        total.groups.map(group => group.rate + " % USt. auf " + toolkitInvoiceMoney(group.net) + ": " + toolkitInvoiceMoney(group.tax))),
      "Gesamt: " + toolkitInvoiceMoney(total.gross)],
    ...(form.iban ? [["Überweisung", "IBAN: " + form.iban, "Verwendungszweck: " + (issue.number ?? "wird beim Ausstellen vergeben")]] : []),
    ...(form.recipientType === "private" && form.privatePropertyWork ? [["Aufbewahrung",
      "Private Leistungsempfänger müssen die Rechnung, einen Zahlungsbeleg oder eine andere beweiskräftige Unterlage zwei Jahre aufbewahren (§ 14b UStG)."]] : []),
  ];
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
  const company = Po("section", "", "invoice-company");
  company.setAttribute("aria-labelledby", "invoice-company-title");
  dashboard.prepend(company);
  const archiving = Po("details");
  const rules = Po("a", "BMF-Hinweise zur E-Rechnung");
  rules.href = "https://www.bundesfinanzministerium.de/Content/DE/FAQ/e-rechnung.html";
  rules.target = "_blank";
  rules.rel = "noopener noreferrer";
  archiving.append(Po("summary", "Aufbewahrung und Belege"), Po("p",
    "Bewahre Rechnungen im Regelfall acht Jahre ab Jahresende auf. Sichere Originaldatei, Änderungen und die zugehörigen Belege in deiner Buchhaltung. Das lokale Toolkit-Archiv dient zur Sicherung in diesem Profil."), rules);
  dashboard.append(archiving);
  let register = {records: [], sequence: {}};
  let visibleCompany;
  let active = null;
  let busy = false;
  let channel;
  let reload;
  try { channel = new BroadcastChannel("kulinna.invoices"); } catch {}

  function notify() {
    renderDashboard();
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

  function companyDetails() {
    if (register.organization) return register.organization;
    const records = [...register.records].sort((a, b) => b.modified - a.modified);
    return records.find(record => toolkitInvoiceCompanyFields.some(([key]) => record.form[key]?.trim()))?.form ?? {};
  }

  async function editCompany() {
    const details = companyDetails();
    const fields = toolkitInvoiceCompanyFields.map(([name, label, maxLength, type]) =>
      ({name, label, maxLength, type, value: details[name] ?? ""}));
    const values = await Kt("Unternehmensdaten bearbeiten", fields, "Speichern");
    if (!values) return;
    const organization = Object.fromEntries(toolkitInvoiceCompanyFields.map(([key]) => [key, values[key].trim()]));
    await write(state => ({...state, organization}));
    renderCompany();
    report("Unternehmensdaten gespeichert.");
    company.querySelector("button")?.focus({preventScroll: true});
  }

  async function copyCompany(label, value, button) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const field = Po("textarea");
      field.value = value;
      field.setAttribute("readonly", "");
      field.className = "invoice-copy-buffer";
      dashboard.append(field);
      field.select();
      let copied;
      try { copied = document.execCommand("copy"); }
      finally {
        field.remove();
        button.focus({preventScroll: true});
      }
      if (!copied) throw new Error("Die Zwischenablage ist nicht verfügbar.");
    }
    report(label + " kopiert.");
  }

  function renderCompany() {
    const details = companyDetails();
    const values = toolkitInvoiceCompanyFields.map(([key, label]) => [label, details[key]?.trim()]);
    const signature = JSON.stringify(values);
    if (visibleCompany === signature) return;
    visibleCompany = signature;
    const header = Po("div", "", "invoice-company-header");
    const title = Po("h2", "Unternehmensdaten");
    title.id = "invoice-company-title";
    const edit = action("", editCompany, "invoice-company-edit");
    edit.title = "Unternehmensdaten bearbeiten";
    edit.setAttribute("aria-label", edit.title);
    edit.append(kv("pencil"));
    header.append(title);
    const fields = Po("dl", "", "invoice-company-fields");
    for (const [label, value] of values) {
      if (!value) continue;
      const field = Po("div");
      const definition = Po("dd");
      const copy = action("", () => copyCompany(label, value, copy), "invoice-company-value");
      copy.title = label + " kopieren";
      copy.setAttribute("aria-label", copy.title + ": " + value);
      copy.append(Po("span", value), kv("copy"));
      definition.append(copy);
      field.append(Po("dt", label), definition);
      fields.append(field);
    }
    company.replaceChildren(header);
    if (fields.childElementCount) {
      header.append(edit);
      company.append(fields);
    } else {
      const add = action("Unternehmensdaten hinterlegen", editCompany, "invoice-company-add");
      add.prepend(kv("plus"));
      company.append(add);
    }
  }

  function renderDashboard() {
    renderCompany();
    const list = root.querySelector("#invoice-list");
    const query = search.value.trim().toLocaleLowerCase("de");
    const records = register.records.filter(record => [record.issue?.number, record.form.recipientName].some(value =>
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
        const filename = P8(title, record.issue ? "pdf" : "krech");
        toolkitCompactDocumentVisual(open, {workspace: "invoice", title, filename, blob: record.issue?.pdf},
          filename, icon, () => toolkitInvoiceDraftFile(title, record.form));
      }
      row.append(open);
      return row;
    });
    list.replaceChildren(...(buttons.length ? buttons : [Po("li", query ? "Keine passenden Rechnungen." : "Hier erscheinen gespeicherte Entwürfe und ausgestellte Rechnungen.", "home-list-empty")]));
  }

  function defaultForm() {
    const last = [...register.records].sort((a, b) => b.modified - a.modified)[0]?.form ?? {};
    const organization = companyDetails();
    return {
      ...toolkitInvoiceDeliveryDefaults,
      issuerName: organization.issuerName ?? "", issuerAddress: organization.issuerAddress ?? "",
      taxNumber: organization.taxNumber || organization.vatId || "", iban: organization.iban ?? "",
      recipientName: "", recipientAddress: "", service: "", due: "", items: [toolkitInvoiceEmptyRow()],
      smallBusiness: last.smallBusiness ?? false, correctsId: "",
    };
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
      !["", "electronic", "paper"].includes(delivery.delivery) ||
      (delivery.performanceDate !== "" && !toolkitIsInvoiceDate(delivery.performanceDate)) ||
      typeof delivery.reductionTerms !== "string" || delivery.reductionTerms.length > 180 ||
      ![delivery.recipientConsent, delivery.within2027TurnoverLimit, delivery.privatePropertyWork].every(value => typeof value === "boolean")) {
      throw new Error("Die Angaben zu Empfänger und Versand im Rechnungsentwurf sind ungültig.");
    }
    return {...form, ...delivery};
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
    if (file.size > 100000) throw new Error("Der Rechnungsentwurf ist zu groß.");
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
    const form = structuredClone(entry.form);
    const revision = entry.revision;
    const confirmedOn = toolkitInvoiceDate();
    const total = toolkitValidateInvoice(form, confirmedOn);
    const eligibility = toolkitInvoiceDeliveryMessage(form, total.gross, confirmedOn);
    if (eligibility) throw new Error(eligibility);
    const deadline = toolkitInvoiceNeedsB2bCheck(form, total.gross) ? toolkitInvoicePdfDeadline(form) : "";
    const confirmation = [{message: "Rechnung über " + toolkitInvoiceMoney(total.gross) +
      " für „" + form.recipientName + "“ verbindlich als " + (form.delivery === "paper" ? "Druckvorlage" : "PDF zum Versand") + " festschreiben?"}];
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
      const sequence = (state.sequence[year] ?? 0) + 1;
      const number = "K-" + year + "-" + String(sequence).padStart(5, "0");
      const candidate = {date: today, number, corrects: original?.issue.number, gross: total.gross};
      const pdf = await toolkitInvoicePdf("Rechnung " + number, toolkitInvoiceSections(form, candidate, total));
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
            issue: {...candidate, pdf, digest, issuedAt: new Date().toISOString()}, paymentEvents: []});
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
      performance.hidden = !needsTransition;
      turnover.hidden = !needsTransition || !today.startsWith("2027-");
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
      label.append(Po("span", name), input);
      input.dataset.invoiceField = key;
      if (key === "recipientName") input.setAttribute("list", choices.id);
      input.addEventListener("input", () => { form[key] = input.value; change(); });
      input.addEventListener("change", () => {
        if (key !== "recipientName" || form.recipientAddress || !customers.has(input.value)) return;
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
    performance.append(Po("span", "Datum der ausgeführten Leistung für die Übergangsfrist"), performanceInput);
    const reduction = Po("label");
    const reductionInput = Po("input");
    reductionInput.dataset.invoiceField = "reductionTerms";
    reductionInput.maxLength = 180;
    reductionInput.value = form.reductionTerms ?? "";
    reductionInput.addEventListener("input", () => { form.reductionTerms = reductionInput.value; change(); });
    reduction.append(Po("span", "Vereinbarte Entgeltminderung, falls sie im Preis noch fehlt"), reductionInput);
    const turnover = deliveryCheck("within2027TurnoverLimit", "Vorjahresumsatz höchstens 800.000 €");
    const propertyWork = deliveryCheck("privatePropertyWork", "Leistung im Zusammenhang mit einem Grundstück");
    const consent = deliveryCheck("recipientConsent", "Der Empfänger stimmt dem Versand als PDF zu");
    deliveryFields.append(selectDeliveryField("recipientType", "Empfängertyp", [["", "Bitte wählen"],
      ["private", "Privatperson"], ["business", "Unternehmen in Deutschland"], ["other", "Behörde, Ausland oder anderer Sonderfall"]]),
      selectDeliveryField("delivery", "Versandweg", [["", "Bitte wählen"], ["paper", "Papier (PDF als Druckvorlage)"],
        ["electronic", "PDF zum elektronischen Versand"]]), performance, turnover, propertyWork, consent, reduction);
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
          else { input.maxLength = max; if (key === "quantity" || key === "price") input.inputMode = "decimal"; }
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
    editor.append(Po("h2", form.correctsId ? "Rechnungsberichtigung" : "Rechnungsentwurf"), fields, choices, tax,
      Po("h3", "Positionen"), items, add, totals, deliveryFields, deliveryHint, actions);
    renderLines();
    refreshTotals();
  }

  function renderEditor() {
    const entry = tabs.get(active);
    dashboard.hidden = !!entry;
    editor.hidden = !entry;
    editor.replaceChildren();
    if (!entry) return;
    const record = recordFor(active);
    if (record?.issue) renderIssued(record);
    else renderDraft(entry);
  }

  async function exportRegister() {
    await load();
    if (!register.records.length && !register.organization) throw new Error("Das Rechnungsarchiv ist leer.");
    const records = [];
    for (const record of register.records) {
      if (!record.issue) {
        records.push(record);
        continue;
      }
      const {pdf, ...issue} = record.issue;
      if (await toolkitInvoiceDigest(pdf) !== issue.digest) throw new Error("Die Prüfsumme zu " + issue.number + " stimmt nicht.");
      const bytes = new Uint8Array(await pdf.arrayBuffer());
      const chunks = [];
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 0x8000)));
      }
      records.push({...record, issue: {...issue, pdf: btoa(chunks.join(""))}});
    }
    const backup = {kind: "kulinna-invoice-archive", version: 1, records, sequence: register.sequence,
      organization: register.organization};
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
      validateDraftFile(record.form);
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
    }
    if (!await Kt("Rechnungsarchiv wiederherstellen", [{message: backup.records.length +
      " Einträge gefunden. Vorhandene Rechnungen und Zahlungen werden beibehalten."}], "Einträge wiederherstellen")) return;
    let inserted;
    await write(state => {
      const ids = new Map(state.records.map(record => [record.id, record]));
      const numbers = new Map(state.records.filter(record => record.issue).map(record => [record.issue.number, record]));
      const restored = backup.records.filter(record => {
        const idMatch = ids.get(record.id);
        const numberMatch = numbers.get(record.issue?.number);
        if (numberMatch && (numberMatch.id !== record.id || numberMatch.issue.digest !== record.issue.digest)) {
          throw new Error("Die Rechnungsnummer " + record.issue.number + " ist hier bereits anders belegt.");
        }
        if (idMatch?.issue && record.issue && idMatch.issue.digest !== record.issue.digest) throw invalid();
        return !idMatch;
      });
      inserted = restored.length;
      const counters = {...state.sequence};
      for (const [year, count] of Object.entries(sequence)) counters[year] = Math.max(counters[year] ?? 0, count);
      const companyData = state.organization ?? organization;
      return {...state, records: [...state.records, ...restored], sequence: counters,
        ...(companyData && {organization: companyData})};
    });
    renderDashboard();
    report(inserted + (inserted === 1 ? " Eintrag wiederhergestellt." : " Einträge wiederhergestellt."));
  }

  root.querySelector("#invoice-home").onclick = () => { active = null; renderEditor(); notify(); };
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
