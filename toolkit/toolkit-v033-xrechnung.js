// XRechnung 3.0.2 CIUS, UBL 2.1, ordinary domestic EUR invoices.
const toolkitXRechnungCustomization = "urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0";
const toolkitXRechnungProfile = "urn:fdc:peppol.eu:2017:poacc:billing:01:1.0";
const toolkitXRechnungExemption = "Kein Ausweis von Umsatzsteuer, da Kleinunternehmer gemäß § 19 UStG";
const toolkitXRechnungDomestic = /^(d|de|deu|deutschland|germany|bundesrepublik deutschland|federal republic of germany)$/iu;
const toolkitXRechnungEmail = /^[^@\s]+@([^@.\s]+\.)+[^@.\s]+$/u;
const toolkitXRechnungUnitCodes = new Map([
  ["stk.", "H87"], ["stk", "H87"], ["stück", "H87"], ["h87", "H87"],
  ["std.", "HUR"], ["std", "HUR"], ["h", "HUR"], ["stunde", "HUR"], ["stunden", "HUR"], ["hur", "HUR"],
  ["tag", "DAY"], ["tage", "DAY"], ["day", "DAY"], ["pauschale", "LS"], ["pauschal", "LS"], ["ls", "LS"],
  ["einheit", "C62"], ["c62", "C62"], ["kg", "KGM"], ["kgm", "KGM"], ["m", "MTR"], ["mtr", "MTR"],
]);

function toolkitXRechnungRequire(condition, message) {
  if (!condition) throw new Error(message);
}

function toolkitXRechnungText(value, label, max = 300) {
  if (value == null) return "";
  toolkitXRechnungRequire(typeof value === "string" && value.length <= max &&
    !/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(value),
    "Prüfe Länge und Zeichen bei „" + label + "“.");
  return value.trim().normalize("NFC");
}

function toolkitXRechnungRequiredText(value, label, max) {
  const result = toolkitXRechnungText(value, label, max);
  toolkitXRechnungRequire(result, "Ergänze „" + label + "“.");
  return result;
}

function toolkitXRechnungComparable(value) {
  return value.trim().normalize("NFC").replace(/\s+/gu, " ");
}

function toolkitXRechnungCompact(value) {
  return value.replace(/\s/gu, "").toUpperCase();
}

function toolkitXRechnungMod97(value) {
  let remainder = 0;
  for (const digit of value.replace(/[A-Z]/gu, letter => String(letter.charCodeAt(0) - 55))) {
    remainder = (remainder * 10 + Number(digit)) % 97;
  }
  return remainder;
}

function toolkitXRechnungVAT(value) {
  if (!/^DE[1-9]\d{8}$/u.test(value)) return false;
  let product = 10;
  for (const digit of value.slice(2, -1)) product = (((Number(digit) + product) % 10 || 10) * 2) % 11;
  return (11 - product) % 10 === Number(value.at(-1));
}

function toolkitXRechnungEndpoint(record, label) {
  const id = toolkitXRechnungRequiredText(record.endpointId, "Elektronische Adresse " + label, 160);
  const scheme = toolkitXRechnungRequiredText(record.endpointScheme, "Adressschema " + label, 8).toUpperCase();
  const value = scheme === "EM" ? id : id.toUpperCase();
  toolkitXRechnungRequire(["EM", "0204", "0088", "9930"].includes(scheme),
    "Wähle für " + label + " eines der unterstützten Adressschemata EM, 0204, 0088 oder 9930.");
  let valid;
  if (scheme === "EM") valid = toolkitXRechnungEmail.test(value);
  else if (scheme === "0204") valid = /^\d{2,12}-[A-Z0-9]{0,30}-\d{2}$/u.test(value) && toolkitXRechnungMod97(value.replaceAll("-", "")) === 1;
  else if (scheme === "0088") valid = /^\d{13}$/u.test(value) && [...value].reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1), 0) % 10 === 0;
  else valid = toolkitXRechnungVAT(value);
  toolkitXRechnungRequire(valid, "Prüfe die elektronische Adresse " + label + " und das gewählte Schema.");
  return {scheme, value};
}

function toolkitXRechnungParty(record, name, printedAddress, seller) {
  const label = seller ? "des Unternehmens" : "des Kunden";
  toolkitXRechnungRequire(record && typeof record === "object", "Wähle einen Stammdatensatz " + label + ".");
  const linkedName = toolkitXRechnungRequiredText(record.name, "Name " + label, 130);
  const legalForm = seller ? toolkitXRechnungText(record.legalForm, "Rechtsform", 40) : "";
  const legalName = [linkedName, legalForm].filter(Boolean).join(" ");
  const street = [toolkitXRechnungRequiredText(record.street, "Straße " + label, 100),
    toolkitXRechnungText(record.number, "Hausnummer " + label, 20)].filter(Boolean).join(" ");
  const addition = toolkitXRechnungText(record.addressLine, "Adresszusatz " + label, 100);
  const thirdLine = toolkitXRechnungText(record.addressLine2, "Weitere Adresszeile " + label, 100);
  const city = toolkitXRechnungRequiredText(record.city, "Ort " + label, 70);
  const postalCode = toolkitXRechnungRequiredText(record.postalCode, "Postleitzahl " + label, 16);
  const country = toolkitXRechnungText(record.country, "Land " + label, 60);
  const countryCode = toolkitXRechnungText(record.countryCode, "Ländercode " + label, 3).toUpperCase();
  toolkitXRechnungRequire((countryCode === "DE" || !countryCode && toolkitXRechnungDomestic.test(country)) &&
    (!country || toolkitXRechnungDomestic.test(country)) && /^\d{5}$/u.test(postalCode),
    "Hinterlege eine deutsche Anschrift mit Land und fünfstelliger Postleitzahl " + label + ".");
  const address = [street, addition, thirdLine, postalCode + " " + city, country || "Deutschland"].filter(Boolean).join("\n");
  toolkitXRechnungRequire(toolkitXRechnungComparable(legalName) === toolkitXRechnungComparable(toolkitXRechnungRequiredText(name, "Rechnungsname " + label)) &&
    toolkitXRechnungComparable(address) === toolkitXRechnungComparable(toolkitXRechnungRequiredText(printedAddress, "Rechnungsanschrift " + label)),
    "Der Name oder die Anschrift " + label + " weicht von den Stammdaten ab. Übernimm den passenden Stammdatensatz erneut.");
  const endpoint = toolkitXRechnungEndpoint(record, label);
  const vat = toolkitXRechnungCompact(toolkitXRechnungText(record.vatId, "USt-IdNr. " + label, 36));
  toolkitXRechnungRequire(!vat || toolkitXRechnungVAT(vat), "Prüfe die deutsche USt-IdNr. " + label + ".");
  if (!seller) return {legalName, street, addition, thirdLine, postalCode, city, endpoint, vat};

  const contact = toolkitXRechnungRequiredText(record.contactName || record.contact, "Kontaktperson des Unternehmens", 130);
  const phone = toolkitXRechnungRequiredText(record.phone, "Telefon des Unternehmens", 40);
  const email = toolkitXRechnungRequiredText(record.email, "Kontakt-E-Mail des Unternehmens", 160);
  toolkitXRechnungRequire((phone.match(/\d/gu)?.length ?? 0) >= 3 && toolkitXRechnungEmail.test(email),
    "Prüfe die Telefonnummer und die Kontakt-E-Mail des Unternehmens.");
  const owner = toolkitXRechnungText(record.owner, "Inhaber oder Geschäftsführung", 130);
  const registry = toolkitXRechnungText(record.registry, "Handelsregister", 130);
  const sellerIdentifier = toolkitXRechnungText(record.sellerIdentifier, "Verkäuferkennung / Lieferantennummer", 100);
  const registrationId = toolkitXRechnungText(record.registrationId, "Rechtliche Registriernummer des Unternehmens", 100);
  toolkitXRechnungRequire(vat || sellerIdentifier || registrationId,
    "Hinterlege beim Unternehmen eine USt-IdNr., eine Verkäuferkennung (z. B. Lieferantennummer) oder eine rechtliche Registriernummer.");
  return {legalName, street, addition, thirdLine, postalCode, city, endpoint, vat, contact, phone, email, owner, registry, sellerIdentifier, registrationId};
}

function toolkitXRechnungDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function toolkitXRechnungService(form, today) {
  const date = toolkitXRechnungText(form.performanceDate, "Datum der ausgeführten Leistung", 10);
  const printed = toolkitXRechnungRequiredText(form.service, "Leistungsdatum oder Leistungszeitraum", 100);
  toolkitXRechnungRequire(toolkitXRechnungDate(date) && date <= today,
    "Gib ein Leistungsdatum am oder vor dem Ausstellungsdatum an.");
  const iso = value => {
    const de = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/u.exec(value);
    return de ? de[3] + "-" + de[2].padStart(2, "0") + "-" + de[1].padStart(2, "0") : value;
  };
  const values = printed.split(/\s*(?:–|—)\s*|\s+(?:bis|-)\s+/iu).map(iso);
  const [start, end = start] = values;
  toolkitXRechnungRequire(values.length <= 2 && values.every(toolkitXRechnungDate) && start <= end && end === date,
    "Gib das Leistungsdatum als TT.MM.JJJJ oder den Zeitraum als TT.MM.JJJJ – TT.MM.JJJJ ein. Der letzte Tag muss mit dem Datum der ausgeführten Leistung übereinstimmen.");
  return {start, end};
}

function toolkitXRechnungPayment(form, company, seller, today) {
  const visibleTax = toolkitXRechnungCompact(toolkitXRechnungRequiredText(form.taxNumber, "Steuernummer oder USt-IdNr.", 36));
  const companyTax = toolkitXRechnungCompact(toolkitXRechnungText(company.taxNumber, "Steuernummer des Unternehmens", 36));
  if (seller.vat) {
    toolkitXRechnungRequire(visibleTax === seller.vat, "Übernimm die USt-IdNr. aus dem Unternehmensstammdatensatz erneut.");
  } else {
    const digits = companyTax.replaceAll("/", "");
    toolkitXRechnungRequire((/^\d{10,11}$/u.test(digits) || /^\d{13}$/u.test(digits)) && /^\d+(?:\/\d+)*$/u.test(companyTax),
      "Hinterlege eine deutsche Steuernummer oder USt-IdNr. beim Unternehmen.");
    toolkitXRechnungRequire(visibleTax === companyTax, "Übernimm die Steuernummer aus dem Unternehmensstammdatensatz erneut.");
  }
  const iban = toolkitXRechnungCompact(toolkitXRechnungRequiredText(form.iban, "IBAN für die Überweisung", 38));
  toolkitXRechnungRequire(/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/u.test(iban) && (!iban.startsWith("DE") || /^DE\d{20}$/u.test(iban)) &&
    toolkitXRechnungMod97(iban.slice(4) + iban.slice(0, 4)) === 1, "Prüfe die IBAN für die Überweisung.");
  const bank = form.links?.bank;
  if (bank) {
    toolkitXRechnungRequire(iban === toolkitXRechnungCompact(toolkitXRechnungText(bank.iban, "Hinterlegte IBAN", 38)) &&
      (!bank.companyId || bank.companyId === company.id), "Wähle die zum Unternehmen und zur IBAN passende Bankverbindung erneut.");
  }
  const accountName = toolkitXRechnungText(bank?.holder, "Kontoinhaber", 130);
  const bic = toolkitXRechnungCompact(toolkitXRechnungText(bank?.bic, "BIC", 11));
  toolkitXRechnungRequire(!bic || /^[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/u.test(bic), "Prüfe den BIC der ausgewählten Bankverbindung.");
  const due = toolkitXRechnungText(form.due, "Zahlungsziel", 10);
  toolkitXRechnungRequire(toolkitXRechnungDate(due) && due >= today, "Das Zahlungsziel muss am Ausstellungstag oder danach liegen.");
  const terms = toolkitXRechnungText(form.reductionTerms, "Vereinbarte Entgeltminderung", 180);
  let skonto = "";
  if (terms) {
    const match = /^(\d{1,2}(?:[.,]\d{1,2})?)\s*%\s+Skonto bei Zahlung innerhalb von\s+(\d{1,3})\s+Tag(?:en)?[.!]?$/iu.exec(terms);
    const percentage = match ? toolkitXRechnungHundredths(match[1]) : 0n;
    const days = match ? Number(match[2]) : 0;
    const termInDays = (Date.parse(due) - Date.parse(today)) / 86_400_000;
    toolkitXRechnungRequire(match && percentage > 0n && percentage < 10000n && days > 0 && days <= termInDays,
      "Gib Skonto zum Beispiel als „2 % Skonto bei Zahlung innerhalb von 10 Tagen“ ein. Die Skontofrist darf das Zahlungsziel nicht überschreiten.");
    skonto = "#SKONTO#TAGE=" + days + "#PROZENT=" + toolkitXRechnungAmount(percentage) + "#\n";
  }
  return {taxRegistration: seller.vat ? "" : companyTax, iban, accountName, bic, due, skonto};
}

function toolkitXRechnungHundredths(value) {
  const text = String(value ?? "").trim();
  if (!/^\d{1,6}(?:[.,]\d{1,2})?$/u.test(text)) return null;
  const [whole, fraction = ""] = text.split(/[.,]/u);
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
}

function toolkitXRechnungTotals(form) {
  toolkitXRechnungRequire(Array.isArray(form.items) && form.items.length > 0 && form.items.length <= 100,
    "Ergänze zwischen einer und 100 Rechnungspositionen.");
  const netByRate = new Map();
  const lines = form.items.map((item, index) => {
    const description = toolkitXRechnungRequiredText(item?.description, "Bezeichnung von Position " + (index + 1), 300);
    const unit = toolkitXRechnungUnitCodes.get(toolkitXRechnungText(item.unit, "Einheit", 30).toLowerCase());
    const quantity = toolkitXRechnungHundredths(item.quantity), price = toolkitXRechnungHundredths(item.price);
    const rateValue = toolkitXRechnungHundredths(item.rate);
    const rate = form.smallBusiness ? 0 : rateValue === null ? NaN : Number(rateValue) / 100;
    const validVat = form.smallBusiness || rate === 7 || rate === 19 || rate === 0 && item.taxMode === "solar";
    toolkitXRechnungRequire(validVat,
      "Dieser Umsatzsteuersatz ist für XRechnung nicht unterstützt. Wähle 7 %, 19 %, die Kleinunternehmerregelung oder den Nullsteuersatz nach § 12 Abs. 3 UStG.");
    toolkitXRechnungRequire(unit && quantity !== null && quantity > 0n && price !== null,
      "Prüfe Menge, Nettopreis und Einheit von Position " + (index + 1) + ". Verwende z. B. Stk., Std., Tag oder Pauschale.");
    const net = (quantity * price + 50n) / 100n;
    netByRate.set(rate, (netByRate.get(rate) ?? 0n) + net);
    return {description, unit, quantity, price, net, rate};
  });
  const groups = [...netByRate].map(([rate, net]) => ({rate, net, tax: (net * BigInt(rate) + 50n) / 100n}));
  const net = groups.reduce((sum, group) => sum + group.net, 0n);
  const tax = groups.reduce((sum, group) => sum + group.tax, 0n);
  const gross = net + tax;
  toolkitXRechnungRequire(gross > 0n && gross <= BigInt(Number.MAX_SAFE_INTEGER), "Der Rechnungsbetrag liegt außerhalb des unterstützten Bereichs.");
  return {lines, groups, net, tax, gross};
}

function toolkitXRechnungModel(form, today) {
  toolkitXRechnungRequire(form?.delivery === "xrechnung", "Wähle XRechnung als Rechnungsformat.");
  toolkitXRechnungRequire(form.recipientType === "business" && !form.privatePropertyWork &&
    (!form.links?.customer?.recipientType || form.links.customer.recipientType === "business"),
    "Für XRechnung sind derzeit reguläre Rechnungen zwischen inländischen Unternehmen vorgesehen.");
  toolkitXRechnungRequire(typeof form.smallBusiness === "boolean", "Prüfe die Einstellung für die Kleinunternehmerregelung.");
  toolkitXRechnungRequire(typeof today === "string" && toolkitXRechnungDate(today), "Prüfe das Ausstellungsdatum.");
  const company = form.links?.company;
  const customer = form.links?.customer;
  const seller = toolkitXRechnungParty(company, form.issuerName, form.issuerAddress, true);
  const buyer = toolkitXRechnungParty(customer, form.recipientName, form.recipientAddress, false);
  const purchaseOrder = toolkitXRechnungText(customer.reference, "Bestellreferenz", 100);
  const buyerReference = toolkitXRechnungRequiredText(customer.buyerReference || purchaseOrder, "Käuferreferenz des Kunden", 100);
  const service = toolkitXRechnungService(form, today);
  const payment = toolkitXRechnungPayment(form, company, seller, today);
  const totals = toolkitXRechnungTotals(form);
  const projectReference = toolkitXRechnungText(form.links?.project?.code || form.links?.project?.name, "Projektreferenz", 130);
  return {seller, buyer, buyerReference, purchaseOrder, projectReference, service, payment, totals};
}

function toolkitXRechnungIssueMessage(form, today) {
  try { toolkitXRechnungModel(form, today); return ""; }
  catch (error) { return error.message; }
}

function toolkitXRechnungAmount(value) {
  return String(value / 100n) + "." + String(value % 100n).padStart(2, "0");
}

function toolkitXRechnungNode(name, content, attributes = {}) {
  const escape = value => String(value).replace(/[&<>"']/gu, character => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&apos;"}[character]));
  const attrs = Object.entries(attributes).map(([key, value]) => " " + key + '="' + escape(value) + '"').join("");
  const body = Array.isArray(content) ? content.filter(Boolean).join("") : escape(content);
  return "<" + name + attrs + ">" + body + "</" + name + ">";
}

function toolkitXRechnungPartyXml(party, taxRegistration = "", legalInformation = "") {
  const node = toolkitXRechnungNode;
  const address = node("cac:PostalAddress", [
    node("cbc:StreetName", party.street), party.addition && node("cbc:AdditionalStreetName", party.addition),
    node("cbc:CityName", party.city), node("cbc:PostalZone", party.postalCode),
    party.thirdLine && node("cac:AddressLine", [node("cbc:Line", party.thirdLine)]),
    node("cac:Country", [node("cbc:IdentificationCode", "DE")]),
  ]);
  const tax = (id, scheme) => id && node("cac:PartyTaxScheme", [node("cbc:CompanyID", id), node("cac:TaxScheme", [node("cbc:ID", scheme)])]);
  const contact = party.contact && node("cac:Contact", [node("cbc:Name", party.contact), node("cbc:Telephone", party.phone), node("cbc:ElectronicMail", party.email)]);
  return node("cac:Party", [
    node("cbc:EndpointID", party.endpoint.value, {schemeID:party.endpoint.scheme}),
    party.sellerIdentifier && node("cac:PartyIdentification", [node("cbc:ID", party.sellerIdentifier)]), address,
    tax(party.vat, "VAT"), tax(taxRegistration, "FC"),
    node("cac:PartyLegalEntity", [node("cbc:RegistrationName", party.legalName),
      party.registrationId && node("cbc:CompanyID", party.registrationId), legalInformation && node("cbc:CompanyLegalForm", legalInformation)]), contact,
  ]);
}

function toolkitXRechnungCreate(form, issue, total) {
  const {seller, buyer, buyerReference, purchaseOrder, projectReference, service, payment, totals} = toolkitXRechnungModel(form, issue?.date);
  const number = toolkitXRechnungRequiredText(issue.number, "Rechnungsnummer", 80);
  const prior = toolkitXRechnungText(issue.corrects, "Nummer der ursprünglichen Rechnung", 80);
  const priorDate = toolkitXRechnungText(issue.correctsDate, "Datum der ursprünglichen Rechnung", 10);
  const correction = Boolean(form.correctsId);
  toolkitXRechnungRequire(correction ? prior && prior !== number && toolkitXRechnungDate(priorDate) && priorDate <= issue.date : !prior && !priorDate,
    "Die vollständige Berichtigung braucht Nummer und Datum der ursprünglichen Rechnung sowie eine neue Rechnungsnummer.");
  const matchesAmount = (value, expected) => Number.isSafeInteger(value) && BigInt(value) === expected;
  const matches = total && ["net", "tax", "gross"].every(key => matchesAmount(total[key], totals[key])) &&
    matchesAmount(issue.gross, totals.gross) && total.lines?.length === totals.lines.length && total.groups?.length === totals.groups.length &&
    totals.lines.every((line, index) => {
      const printed = total.lines[index];
      return matchesAmount(printed?.net, line.net) && printed.rate === line.rate &&
        ["description", "quantity", "unit", "price"].every(key => printed[key] === form.items[index][key]);
    }) &&
    totals.groups.every(group => total.groups.some(entry => entry.rate === group.rate && matchesAmount(entry.net, group.net) && matchesAmount(entry.tax, group.tax)));
  toolkitXRechnungRequire(matches, "Die Beträge im Rechnungsregister stimmen nicht mit der XRechnung überein.");
  const node = toolkitXRechnungNode;
  const amount = (name, value) => node("cbc:" + name, toolkitXRechnungAmount(value), {currencyID:"EUR"});
  const hasCustomExemption = form.smallBusinessText?.trim() ||
    typeof toolkitInvoiceDraftLayout === "function" && toolkitInvoiceDraftLayout(form).smallBusinessText?.trim();
  const exempt = form.smallBusiness ? (hasCustomExemption && typeof toolkitInvoiceSmallBusinessNotice === "function" ?
    toolkitInvoiceSmallBusinessNotice(form) : toolkitXRechnungExemption) : "";
  const notes = toolkitXRechnungText(form.notes ??
    (typeof toolkitInvoiceDraftLayout === "function" ? toolkitInvoiceDraftLayout(form).defaultNotes : ""), "Weitere Rechnungshinweise", 500);
  const usesSolarRate = !form.smallBusiness && totals.groups.some(group => group.rate === 0);
  const invoiceNote = [
    correction && "Diese Rechnung ersetzt Rechnung " + prior + " vom " + priorDate + " vollständig.",
    usesSolarRate && "Positionen mit 0 % Umsatzsteuer unterliegen dem Nullsteuersatz gemäß § 12 Abs. 3 UStG.",
    notes,
  ].filter(Boolean).join("\n");
  const taxCategory = (name, rate, subtotal) => node("cac:" + name, [
    node("cbc:ID", exempt ? "E" : rate === 0 ? "Z" : "S"), node("cbc:Percent", rate), subtotal && exempt && node("cbc:TaxExemptionReason", exempt),
    node("cac:TaxScheme", [node("cbc:ID", "VAT")]),
  ]);
  const sellerLegal = [seller.registry, seller.owner, exempt].filter(Boolean).join("\n");
  const period = service.start !== service.end;
  const content = [
    node("cbc:CustomizationID", toolkitXRechnungCustomization), node("cbc:ProfileID", toolkitXRechnungProfile),
    node("cbc:ID", number), node("cbc:IssueDate", issue.date), node("cbc:DueDate", payment.due),
    node("cbc:InvoiceTypeCode", correction ? "384" : "380"),
    invoiceNote && node("cbc:Note", invoiceNote),
    node("cbc:DocumentCurrencyCode", "EUR"), node("cbc:BuyerReference", buyerReference),
    period && node("cac:InvoicePeriod", [node("cbc:StartDate", service.start), node("cbc:EndDate", service.end)]),
    purchaseOrder && node("cac:OrderReference", [node("cbc:ID", purchaseOrder)]),
    correction && node("cac:BillingReference", [node("cac:InvoiceDocumentReference", [node("cbc:ID", prior), node("cbc:IssueDate", priorDate)])]),
    projectReference && node("cac:ProjectReference", [node("cbc:ID", projectReference)]),
    node("cac:AccountingSupplierParty", [toolkitXRechnungPartyXml(seller, payment.taxRegistration, sellerLegal)]),
    node("cac:AccountingCustomerParty", [toolkitXRechnungPartyXml(buyer)]),
    !period && node("cac:Delivery", [node("cbc:ActualDeliveryDate", service.end)]),
    node("cac:PaymentMeans", [node("cbc:PaymentMeansCode", "30"), node("cbc:PaymentID", number),
      node("cac:PayeeFinancialAccount", [node("cbc:ID", payment.iban), payment.accountName && node("cbc:Name", payment.accountName),
        payment.bic && node("cac:FinancialInstitutionBranch", [node("cbc:ID", payment.bic)])]),
    ]),
    payment.skonto && node("cac:PaymentTerms", [node("cbc:Note", payment.skonto)]),
    node("cac:TaxTotal", [amount("TaxAmount", totals.tax), ...totals.groups.map(group => node("cac:TaxSubtotal", [
      amount("TaxableAmount", group.net), amount("TaxAmount", group.tax), taxCategory("TaxCategory", group.rate, true),
    ]))]),
    node("cac:LegalMonetaryTotal", [amount("LineExtensionAmount", totals.net), amount("TaxExclusiveAmount", totals.net),
      amount("TaxInclusiveAmount", totals.gross), amount("PayableAmount", totals.gross)]),
    ...totals.lines.map((line, index) => node("cac:InvoiceLine", [
      node("cbc:ID", index + 1), node("cbc:InvoicedQuantity", toolkitXRechnungAmount(line.quantity), {unitCode:line.unit}),
      amount("LineExtensionAmount", line.net),
      node("cac:Item", [node("cbc:Name", line.description), taxCategory("ClassifiedTaxCategory", line.rate, false)]),
      node("cac:Price", [amount("PriceAmount", line.price)]),
    ])),
  ];
  const xml = node("Invoice", content, {
    xmlns:"urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
    "xmlns:cac":"urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
    "xmlns:cbc":"urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
  });
  return new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n', xml, "\n"], {type:"application/xml;charset=utf-8"});
}
