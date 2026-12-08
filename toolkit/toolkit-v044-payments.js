const toolkitBankStatementLimit = 2 * 1024 * 1024;
const toolkitBankStatementRows = 800;
const toolkitBankIsoCurrency = /^[A-Z]{3}$/u;
const toolkitBankDigestPattern = /^[a-f0-9]{64}$/u;
const toolkitBankInvoiceNumber = /(?<![\p{L}\p{N}])K-\d{4}-\d{5,}(?![\p{L}\p{N}])/giu;
const toolkitBankHeaders = {
  date: ["buchungsdatum", "buchungstag", "datum", "bookingdate", "transactiondate", "date"],
  valueDate: ["wertstellung", "wertstellungsdatum", "valutadatum", "valuta", "valuedate"],
  amount: ["betrag", "betrageur", "betragineur", "amount", "amounteur"],
  currency: ["wahrung", "waehrung", "currency", "isowahrung", "isowaehrung"],
  party: ["zahlungspflichtiger", "zahlungspflichtige", "zahlungspflichtigeoderempfanger", "begunstigterzahlungspflichtiger",
    "beguenstigterzahlungspflichtiger", "begunstigterzahlungspflichtige", "beguenstigterzahlungspflichtige",
    "auftraggeber", "auftraggeberbegunstigter", "auftraggeberbeguenstigter", "auftraggeberempfanger", "auftraggeberempfaenger",
    "name", "gegenpartei", "counterparty", "payer", "sender"],
  purpose: ["verwendungszweck", "verwendungszweck1", "zahlungsreferenz", "purpose", "description", "remittanceinformation"],
  purposeFallback: ["buchungstext", "bookingtext", "transaktionstext"],
  reference: ["kundenreferenz", "kundenreferenzendtoend", "endtoendreferenz", "endtoendid", "reference"],
  transaction: ["transaktionsid", "umsatzid", "buchungsid", "transactionid", "transactionidentifier", "fitid"],
  account: ["auftragskonto", "auftragskontoiban", "auftragsiban", "eigeneiban", "kontoiban", "accountiban"],
  status: ["status", "buchungsstatus", "transactionstatus"],
};

function toolkitBankHeader(value) {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replaceAll("€", "eur").replace(/[^a-z0-9]/gu, "");
}

function toolkitBankText(value) {
  return value.normalize("NFKC").replace(/[‐‑‒–—−]/gu, "-").replace(/\s+/gu, " ").trim().toLowerCase();
}

function toolkitBankSafeLabel(value) {
  return value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, " ").replace(/\s+/gu, " ").trim();
}

function toolkitBankStatementDecode(bytes) {
  if (bytes[0] === 255 && bytes[1] === 254) return new TextDecoder("utf-16le", {fatal:true}).decode(bytes);
  if (bytes[0] === 254 && bytes[1] === 255) return new TextDecoder("utf-16be", {fatal:true}).decode(bytes);
  try { return new TextDecoder("utf-8", {fatal:true}).decode(bytes); }
  catch { return new TextDecoder("windows-1252").decode(bytes); }
}

function toolkitBankCsvRows(text, separator) {
  const rows = [];
  let fields = [], part = "", quoted = false, closed = false, line = 1, start = 1;
  function field() {
    fields.push(part);
    part = "";
    closed = false;
    if (fields.length > 100) throw new Error("Zu viele CSV-Spalten.");
  }
  function row() {
    field();
    if (fields.some(value => value.trim())) rows.push({line:start, fields});
    fields = [];
    if (rows.length > toolkitBankStatementRows + 25) throw new Error("Die CSV enthält mehr als 800 Buchungen.");
  }
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') { part += '"'; index++; }
        else { quoted = false; closed = true; }
      } else {
        part += character;
        if (character === "\n" || (character === "\r" && text[index + 1] !== "\n")) line++;
      }
      continue;
    }
    if (character === separator) field();
    else if (character === "\r" || character === "\n") {
      row();
      if (character === "\r" && text[index + 1] === "\n") index++;
      start = ++line;
    } else if (character === '"') {
      if (part.trim() || closed) throw new Error("Anführungszeichen in Zeile " + line + " prüfen.");
      part = "";
      quoted = true;
    } else if (!closed) part += character;
    else if (!/^[\t ]$/u.test(character)) throw new Error("CSV-Trennung in Zeile " + line + " prüfen.");
  }
  if (quoted) throw new Error("Ein CSV-Textfeld wurde nicht geschlossen.");
  row();
  return rows;
}

function toolkitBankFindHeader(rows) {
  for (const [position, row] of rows.slice(0, 25).entries()) {
    const parts = row.fields.map(toolkitBankHeader);
    const indexes = {};
    const missing = [];
    for (const [key, names] of Object.entries(toolkitBankHeaders)) {
      const matches = parts.flatMap((part, index) => names.includes(part) ? [index] : []);
      if (matches.length > 1) missing.push(row.fields[matches[0]]);
      indexes[key] = matches[0];
    }
    if (indexes.amount === undefined || (indexes.date === undefined && indexes.valueDate === undefined)) continue;
    if (missing.length) throw new Error("Mehrdeutige Spalten in Zeile " + row.line + ": " + missing.join(", ") + ".");
    return {position, indexes, width:parts.length, euro:["betrageur", "betragineur", "amounteur"].includes(parts[indexes.amount])};
  }
  return null;
}

function toolkitBankCalendarDate(value) {
  const german = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/u.exec(value);
  const candidate = german ? `${german[3]}-${german[2].padStart(2, "0")}-${german[1].padStart(2, "0")}` : value;
  return toolkitIsInvoiceDate(candidate) ? candidate : "";
}

function toolkitBankCurrency(value) {
  const currency = value.trim().toUpperCase();
  return ["€", "EURO"].includes(currency) ? "EUR" : toolkitBankIsoCurrency.test(currency) ? currency : "";
}

function toolkitBankMoney(value) {
  let clean = value.normalize("NFKC").replaceAll("−", "-").trim();
  const prefix = /^(€|[A-Za-z]{3})\s*(?=[+-]?\d)/u.exec(clean);
  const suffix = /\s*(€|[A-Za-z]{3})$/u.exec(clean);
  if (prefix && suffix) return null;
  const unit = toolkitBankCurrency(prefix?.[1] ?? suffix?.[1] ?? "");
  clean = clean.slice(prefix?.[0].length ?? 0, suffix?.index ?? clean.length).trim();
  const sign = clean.startsWith("-") ? -1 : 1;
  clean = clean.replace(/^[+-]/u, "");
  let integer, fraction;
  if (/^\d+(?:[,.]\d{1,2})?$/u.test(clean)) [integer, fraction] = clean.split(/[,.]/u);
  else if (/^\d{1,3}(?:\.\d{3})+,\d{1,2}$/u.test(clean)) [integer, fraction] = clean.split(",");
  else if (/^\d{1,3}(?:,\d{3})+\.\d{1,2}$/u.test(clean)) [integer, fraction] = clean.split(".");
  else if (/^\d{1,3}(?: \d{3})+(?:[,.]\d{1,2})?$/u.test(clean)) [integer, fraction] = clean.split(/[,.]/u);
  else return null;
  const cents = sign * (Number(integer.replace(/[., ]/gu, "")) * 100 + Number((fraction ?? "").padEnd(2, "0")));
  return Number.isSafeInteger(cents) ? {cents, unit} : null;
}

function toolkitBankAccount(value) {
  const compact = value.replace(/\s+/gu, "").toUpperCase();
  return toolkitInvoiceValidIban(compact) ? compact : "";
}

function toolkitBankParseStatement(text, today = toolkitInvoiceDate()) {
  if (!text.trim() || /\u0000/u.test(text)) throw new Error("Die Datei ist leer oder kein lesbarer CSV-Kontoauszug.");
  const options = [], failures = [];
  for (const separator of [";", ",", "\t"]) {
    try {
      const rows = toolkitBankCsvRows(text, separator);
      const header = toolkitBankFindHeader(rows);
      if (header) options.push({rows, ...header});
    } catch (error) { failures.push(error.message); }
  }
  if (options.length > 1) throw new Error("Das Trennzeichen der CSV ist mehrdeutig.");
  if (!options.length) throw new Error(failures.find(error => error.startsWith("Mehrdeutige") || error.startsWith("Die CSV enthält")) ??
    "Buchungsdatum und Betrag fehlen oder die CSV-Trennung ist ungültig. Verwende einen CSV-Export deiner Bank.");
  const [{rows, position, indexes, width, euro}] = options;
  const entries = rows.slice(position + 1);
  if (!entries.length) throw new Error("Der Kontoauszug enthält keine Buchungen.");
  if (entries.length > toolkitBankStatementRows) throw new Error("Teile den Kontoauszug in CSV-Dateien mit höchstens 800 Buchungen auf.");
  return entries.map(({line, fields}) => {
    const raw = key => (fields[indexes[key]] ?? "").trim();
    const get = key => toolkitBankSafeLabel(raw(key));
    const date = toolkitBankCalendarDate(raw(indexes.date === undefined ? "valueDate" : "date"));
    const amount = toolkitBankMoney(raw("amount"));
    const rawCurrency = raw("currency");
    const fromColumn = toolkitBankCurrency(rawCurrency);
    const currency = fromColumn || amount?.unit || (euro ? "EUR" : "");
    const purpose = get("purpose") || get("purposeFallback");
    const externalReference = get("reference").replace(/^(?:notprovided|nicht angegeben)$/iu, "");
    const party = get("party");
    const transaction = get("transaction").replace(/^(?:notprovided|nicht angegeben)$/iu, "");
    const account = toolkitBankAccount(get("account"));
    const state = toolkitBankText(get("status"));
    let problem = "";
    if (fields.length !== width) problem = "Die Zahl der Spalten stimmt nicht mit der Kopfzeile überein.";
    else if (!date || date > today) problem = "Das Buchungsdatum fehlt, liegt in der Zukunft oder ist ungültig.";
    else if (!amount) problem = "Der Betrag fehlt oder ist mehrdeutig.";
    else if (amount.cents <= 0) problem = "Kein Zahlungseingang.";
    else if ((rawCurrency && !fromColumn) || (amount.unit && fromColumn && amount.unit !== fromColumn) || (euro && currency !== "EUR")) problem = "Die Währungsangaben widersprechen sich oder sind ungültig.";
    else if (currency !== "EUR") problem = currency ? "Fremdwährung. Nur bestätigte Euro-Zahlungen sind zuordenbar." : "Die Währung ist nicht angegeben.";
    else if (state && !/^(?:gebucht|booked|abgeschlossen|completed)$/u.test(state)) problem = "Die Buchung ist nicht als abgeschlossen erkennbar.";
    else if (!purpose && !party && !externalReference && !transaction) problem = "Die Angaben reichen nicht aus, um doppelte Buchungen zu erkennen.";
    return {line, date, cents:amount?.cents, currency, party, purpose, externalReference, transaction, account, problem};
  });
}

async function toolkitBankPaymentIdentity(row) {
  const hash = async (label, value) => toolkitInvoiceDigest(new Blob([JSON.stringify([label, value])]));
  const [signature, transaction, account] = await Promise.all([
    hash("payment", [row.date, row.cents, row.currency, toolkitBankText(row.party), toolkitBankText(row.purpose || row.externalReference)]),
    row.transaction ? hash("transaction", toolkitBankText(row.transaction)) : undefined,
    row.account ? hash("account", row.account) : undefined,
  ]);
  return {version:1, signature, ...(transaction && {transaction}), ...(account && {account})};
}

function toolkitBankImportValid(value) {
  const digest = token => typeof token === "string" && toolkitBankDigestPattern.test(token);
  return value?.version === 1 && digest(value.signature) &&
    (value.transaction === undefined || digest(value.transaction)) && (value.account === undefined || digest(value.account));
}

function toolkitBankImportIndex(values) {
  const bySignature = new Map(), byTransaction = new Map();
  function insert(map, key, value) {
    if (!key) return;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  }
  function add(value) {
    if (!toolkitBankImportValid(value)) return;
    insert(bySignature, value.signature, value);
    insert(byTransaction, value.transaction, value);
  }
  for (const value of values) add(value);
  return {add, has(value, exclude) {
    const sameAccount = item => item !== exclude && (!value.account || !item.account || value.account === item.account);
    return (byTransaction.get(value.transaction) ?? []).some(sameAccount) ||
      (bySignature.get(value.signature) ?? []).some(item => sameAccount(item) && (!value.transaction || !item.transaction));
  }};
}

function toolkitBankRecordedImports(records) {
  return toolkitBankImportIndex(records.flatMap(record => (record.paymentEvents ?? []).map(event => event.bankImport)));
}

function toolkitBankOutstanding(record) {
  return record.issue.gross - (record.paymentEvents ?? []).reduce((total, event) => total + event.cents, 0);
}

function toolkitBankEligibleInvoice(record, row) {
  const {issue, form} = record;
  if (!issue || !form || !Number.isSafeInteger(issue.gross) || issue.gross <= 0 || record.supersededBy ||
      issue.corrects || form.correctsId || record.hiddenInRegister || !toolkitIsInvoiceDate(issue.date) ||
      row.currency !== "EUR" || (issue.currency && issue.currency !== "EUR") || (form.currency && form.currency !== "EUR") ||
      row.date < issue.date || !(row.cents > 0)) return false;
  const outstanding = toolkitBankOutstanding(record);
  if (!Number.isSafeInteger(outstanding) || row.cents > outstanding) return false;
  const customer = form.links?.customer;
  const company = form.links?.company;
  if (customer?.recipientType === "other" || form.recipientType === "other" || [customer, company].some(party => {
    const country = party?.countryCode || party?.country;
    return country && !["de", "deu", "deutschland", "germany"].includes(toolkitBankText(country));
  })) return false;
  return !row.account || toolkitBankAccount(form.iban ?? "") === row.account;
}

function toolkitBankSuggest(row, records) {
  const references = new Set((toolkitBankText(row.purpose + " " + row.externalReference).match(toolkitBankInvoiceNumber) ?? [])
    .map(reference => reference.toUpperCase()));
  const choices = records.filter(record => toolkitBankEligibleInvoice(record, row));
  if (references.size > 1) return {choices:[], label:"Mehrere Rechnungsnummern. Erfasse die Verteilung im Zahlungsverlauf."};
  if (references.size === 1) {
    const number = [...references][0];
    const known = records.find(record => record.issue?.number === number);
    if (known && !choices.includes(known)) return {choices:[], label:"Die genannte Rechnung nimmt diesen Zahlungseingang nicht an."};
    if (known) return {choices:[known], proposed:known.id, label:"Rechnungsnummer erkannt"};
    return {choices, label:"Rechnungsnummer hier unbekannt"};
  }
  const exact = choices.filter(record => toolkitBankOutstanding(record) === row.cents);
  return exact.length === 1 ? {choices, proposed:exact[0].id, label:"Betrag und Datum passen · bitte prüfen"} :
    {choices, label:exact.length > 1 ? "Mehrere passende offene Beträge" : "Keine eindeutige Rechnung erkannt"};
}

function toolkitBankPaymentConflict(current, records, row) {
  if (toolkitBankRecordedImports(records).has(row.identity)) return "Diese Buchung wurde bereits mit einer Rechnung verknüpft.";
  if ((current.paymentEvents ?? []).some(event => event.cents === row.cents && event.date === row.date &&
      (!event.bankImport?.transaction || !row.identity.transaction))) {
    return "Für diese Rechnung gibt es bereits einen Zahlungseintrag mit gleichem Betrag und Datum. Prüfe den Zahlungsverlauf.";
  }
  return "";
}

async function toolkitBankPrepareStatement(file) {
  if (file.size > toolkitBankStatementLimit) throw new Error("Die CSV-Datei darf höchstens 2 MB groß sein.");
  const rows = toolkitBankParseStatement(toolkitBankStatementDecode(new Uint8Array(await file.arrayBuffer())));
  const pending = rows.filter(row => !row.problem);
  await Promise.all(pending.map(async row => { row.identity = await toolkitBankPaymentIdentity(row); }));
  const imported = toolkitBankImportIndex(pending.map(row => row.identity));
  for (const row of pending) {
    if (imported.has(row.identity, row.identity)) {
      row.problem = "Mehrfach oder uneindeutig in dieser CSV enthalten.";
    }
  }
  return rows;
}

function toolkitBankRestoreGuard(records, restored) {
  const previous = toolkitBankRecordedImports(records);
  for (const record of restored) for (const event of record.paymentEvents ?? []) {
    if (!event.bankImport) continue;
    if (previous.has(event.bankImport)) throw new Error("Das Archiv enthält eine Bankbuchung, die bereits einer Rechnung zugeordnet ist.");
    previous.add(event.bankImport);
  }
}

function toolkitBankMarkInvoicePayment(record, expected, state, row) {
  if (record.version !== expected.version || record.issue.number !== expected.issue.number || record.issue.digest !== expected.issue.digest) {
    throw new Error("Die Rechnung wurde zwischenzeitlich geändert. Prüfe den offenen Betrag erneut.");
  }
  if (row.date > toolkitInvoiceDate() || !toolkitBankImportValid(row.identity) || !toolkitBankEligibleInvoice(record, row) ||
      !toolkitBankSuggest(row, state.records).choices.some(choice => choice.id === record.id)) {
    throw new Error("Dieser Zahlungseingang kann der ausgewählten Rechnung nicht mehr zugeordnet werden.");
  }
  const conflict = toolkitBankPaymentConflict(record, state.records, row);
  if (conflict) throw new Error(conflict);
  return {cents:row.cents, date:row.date, reference:("Bank-CSV · " + (row.purpose || row.externalReference || row.transaction || row.party)).slice(0, 180),
    bankImport:row.identity};
}

function toolkitInvoiceBankReconcile({getRecords, book, trigger}) {
  const dialog = Po("dialog", "", "toolkit-dialog toolkit-bank-reconcile");
  dialog.setAttribute("aria-labelledby", "toolkit-bank-title");
  const heading = Po("h2", "Zahlungen abgleichen");
  heading.id = "toolkit-bank-title";
  const close = Po("button");
  close.type = "button";
  close.dataset.uiIcon = "x";
  close.setAttribute("aria-label", "Zahlungsabgleich schließen");
  close.title = "Zahlungsabgleich schließen";
  close.append(kv("x"));
  const header = Po("header", "", "toolkit-bank-header");
  header.append(heading, close);
  const chooser = Po("button", "CSV-Kontoauszug auswählen");
  chooser.type = "button";
  chooser.prepend(kv("folder-open"));
  chooser.setAttribute("aria-describedby", "toolkit-bank-help");
  const input = Po("input");
  input.type = "file";
  input.accept = ".csv,.tsv,text/csv,text/tab-separated-values";
  input.hidden = true;
  const filename = Po("span", "", "toolkit-bank-filename");
  const help = Po("p", "Der Kontoauszug bleibt lokal. Prüfe jede Zuordnung, bevor du sie speicherst.", "muted");
  help.id = "toolkit-bank-help";
  const toolbar = Po("div", "", "toolkit-bank-toolbar");
  toolbar.append(chooser, filename, input);
  const outcome = Po("p", "", "toolkit-bank-outcome");
  outcome.setAttribute("role", "status");
  outcome.tabIndex = -1;
  const list = Po("ul", "", "toolkit-bank-list");
  list.setAttribute("aria-label", "Buchungen im Kontoauszug");
  const paging = Po("div", "", "toolkit-bank-paging");
  const previous = Po("button", "Vorherige");
  const next = Po("button", "Nächste");
  const pageInfo = Po("span");
  for (const [button, icon] of [[previous, "chevron-left"], [next, "chevron-right"]]) {
    button.type = "button";
    button.prepend(kv(icon));
  }
  paging.append(previous, pageInfo, next);
  paging.hidden = true;
  let entries = [], records = [], page = 0, generation = 0, assigning = false;
  const pageSize = 25;

  function render(focusLine) {
    const imported = toolkitBankRecordedImports(records);
    const ready = entries.map(row => ({row, already:row.identity && imported.has(row.identity)}));
    const pages = Math.ceil(ready.length / pageSize);
    const unavailable = ready.filter(item => item.row.problem).length;
    const booked = ready.filter(item => item.already).length;
    const fragment = document.createDocumentFragment();
    for (const {row, already} of ready.slice(page * pageSize, (page + 1) * pageSize)) {
      const item = Po("li", "", "toolkit-bank-row");
      item.dataset.bankLine = String(row.line);
      const date = Po("span", row.date ? toolkitFormatDate(row.date) : "Zeile " + row.line, "toolkit-bank-date");
      const detail = Po("div", "", "toolkit-bank-detail");
      const signature = [row.purpose, row.externalReference].filter(Boolean).join(" · ");
      detail.append(Po("strong", row.party || "Gegenpartei nicht angegeben"));
      if (signature || row.transaction) detail.append(Po("span", signature || row.transaction));
      const money = row.cents === undefined ? "–" : row.currency === "EUR" ? toolkitInvoiceMoney(row.cents) :
        new Intl.NumberFormat("de-DE", {minimumFractionDigits:2}).format(row.cents / 100) + (row.currency ? " " + row.currency : "");
      const amount = Po("span", money, "toolkit-bank-amount");
      const match = row.problem || already ? null : toolkitBankSuggest(row, records);
      const suggested = match?.choices.find(record => record.id === match.proposed);
      const statusText = row.problem || (already ? "Bereits zugeordnet" : suggested ?
        suggested.issue.number + " · " + match.label : match.label);
      const status = Po("p", statusText, "toolkit-bank-match");
      item.append(date, detail, amount, status);
      if (match?.choices.length) {
        const assign = Po("button", "Zuordnen", "toolkit-bank-assign");
        assign.type = "button";
        assign.prepend(kv("link"));
        assign.setAttribute("aria-label", "Zahlung aus Zeile " + row.line + " zuordnen");
        assign.addEventListener("click", () => choose(row));
        item.append(assign);
      }
      fragment.append(item);
    }
    list.replaceChildren(fragment);
    paging.hidden = pages < 2;
    previous.disabled = page === 0;
    next.disabled = page + 1 >= pages;
    pageInfo.textContent = pages ? `${page + 1} / ${pages}` : "";
    if (focusLine) (list.querySelector(`[data-bank-line="${focusLine}"] button`) ?? outcome).focus({preventScroll:true});
    return `${ready.length} ${ready.length === 1 ? "Buchung" : "Buchungen"} · ${booked} zugeordnet · ${unavailable} vom Abgleich ausgenommen`;
  }

  async function choose(row) {
    if (assigning) return;
    assigning = true;
    chooser.disabled = close.disabled = true;
    try {
      records = await getRecords();
      if (toolkitBankRecordedImports(records).has(row.identity)) throw new Error("Diese Buchung wurde bereits mit einer Rechnung verknüpft.");
      const {choices, proposed, label} = toolkitBankSuggest(row, records);
      if (!choices.length) throw new Error(label);
      const review = [toolkitFormatDate(row.date), toolkitInvoiceMoney(row.cents), row.party, row.purpose || row.externalReference || row.transaction]
        .filter(Boolean).join(" · ");
      const choice = await Kt("Zahlung zuordnen", [{message:review}, {
        name:"invoice", label:"Rechnung", value:proposed || "", required:true,
        options:[{value:"", label:"Rechnung auswählen"}, ...choices.map(record => ({value:record.id,
          label:[record.issue.number, record.form.recipientName, toolkitInvoiceMoney(toolkitBankOutstanding(record)) + " offen"].filter(Boolean).join(" · ")}))],
      }], "Zahlung zuordnen");
      if (!choice) return;
      const invoice = choices.find(record => record.id === choice.invoice);
      if (!invoice) { outcome.textContent = "Wähle eine Rechnung für diese Zahlung aus."; return; }
      records = await book(invoice, row);
      outcome.textContent = "Zahlung zugeordnet. " + render(row.line);
    } catch (error) {
      try { records = await getRecords(); } catch {}
      render(row.line);
      outcome.textContent = error.message || "Die Zahlung konnte nicht zugeordnet werden.";
      outcome.focus({preventScroll:true});
    } finally { assigning = false; chooser.disabled = close.disabled = false; }
  }

  chooser.addEventListener("click", () => input.click());
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const token = ++generation;
    entries = [];
    filename.textContent = toolkitBankSafeLabel(file.name);
    render();
    outcome.textContent = "Kontoauszug wird gelesen …";
    try {
      const [rows, latest] = await Promise.all([toolkitBankPrepareStatement(file), getRecords()]);
      if (token !== generation || !dialog.open) return;
      records = latest;
      entries = rows;
      page = 0;
      outcome.textContent = render();
    } catch (error) {
      if (token === generation && dialog.open) outcome.textContent = error.message || "Die CSV-Datei konnte nicht gelesen werden.";
    }
  });
  previous.addEventListener("click", () => { if (page > 0) { page--; render(); } });
  next.addEventListener("click", () => { if ((page + 1) * pageSize < entries.length) { page++; render(); } });
  close.addEventListener("click", () => { if (!assigning) dialog.close(); });
  dialog.addEventListener("cancel", event => { if (assigning) event.preventDefault(); });
  dialog.append(header, toolbar, help, outcome, list, paging);
  document.body.append(dialog);
  dialog.showModal();
  chooser.focus({preventScroll:true});
  return new Promise(resolve => dialog.addEventListener("close", () => {
    generation++;
    dialog.remove();
    resolve();
    queueMicrotask(() => trigger?.focus({preventScroll:true}));
  }, {once:true}));
}
