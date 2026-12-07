import assert from "node:assert/strict";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {join} from "node:path";
import {test} from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("./toolkit-v033-xrechnung.js", import.meta.url), "utf8");
const invoice = await readFile(new URL("./toolkit-invoice.js", import.meta.url), "utf8");
const calculation = invoice.slice(invoice.indexOf("const toolkitInvoiceSmallBusinessText"), invoice.indexOf("function toolkitValidateInvoice("));
const {ready, exportXml, totals} = vm.runInNewContext(calculation + "\n" + source +
  "\n({ready:toolkitXRechnungIssueMessage, exportXml:toolkitXRechnungCreate, totals:toolkitInvoiceTotals})", {Blob});
const today = "2026-12-06";
const fixtures = process.env.KULINNA_XRECHNUNG_FIXTURES;

function form() {
  const company = {
    id:"example-supplier", name:"Werkstatt & Entwurf", legalForm:"GmbH", street:"Straße <Nord>", number:"3a", addressLine:"Haus B",
    addressLine2:"2. Stock", postalCode:"38855", city:"Wernigerode", country:"Deutschland", countryCode:"DE",
    endpointScheme:"EM", endpointId:"verkauf@example.invalid", contactName:"Muster Kontakt", phone:"+49 3943 123456",
    email:"abrechnung@example.invalid", vatId:"DE123456788", taxNumber:"12/345/67890", owner:"Kim Beispiel", registry:"AG Beispiel HRB 555",
  };
  const customer = {
    id:"example-recipient", name:"Büro Beispiel GmbH", street:"Markt", number:"2", postalCode:"06295", city:"Lutherstadt Eisleben",
    country:"Deutschland", countryCode:"DE", endpointScheme:"EM", endpointId:"einkauf@example.invalid",
    buyerReference:"Einkauf & Service", reference:"PO-0001", vatId:"DE987654328", recipientType:"business",
  };
  const bank = {companyId:company.id, iban:"DE79000000001234567890", bic:"GENODEF1XXX", holder:"Werkstatt & Entwurf GmbH"};
  return {
    delivery:"xrechnung", recipientType:"business", issuerName:"Werkstatt & Entwurf GmbH",
    issuerAddress:"Straße <Nord> 3a\nHaus B\n2. Stock\n38855 Wernigerode\nDeutschland", taxNumber:company.vatId, iban:bank.iban,
    recipientName:customer.name, recipientAddress:"Markt 2\n06295 Lutherstadt Eisleben\nDeutschland",
    service:"30.11.2026", performanceDate:"2026-11-30", due:"2026-12-27", reductionTerms:"",
    smallBusiness:false, correctsId:"", links:{company, customer, bank, project:{customerId:customer.id, code:"PR-1"}},
    items:[
      {description:"Konzept & <Entwurf>", quantity:"1,17", unit:"Std.", price:"80,15", rate:"19"},
      {description:"Publikation – Überarbeitung", quantity:"2", unit:"Stk.", price:"40,50", rate:"7"},
      {description:"Freigabe", quantity:"1", unit:"Pauschale", price:"20,00", rate:"19"},
    ],
  };
}

async function serialize(invoice, label, options = {}) {
  assert.equal(ready(invoice, today), "");
  const expected = totals(invoice);
  const blob = exportXml(invoice, {date:today, number:"K-2026-00020", gross:expected.gross, ...options}, expected);
  assert.equal(blob.type, "application/xml;charset=utf-8");
  const xml = await blob.text();
  if (fixtures) {
    await mkdir(fixtures, {recursive:true});
    await writeFile(join(fixtures,label+".xml"), xml);
  }
  return xml;
}

test("XRechnung 380 preserves mixed 7/19 cents, buyer/order references, exact dates and escaped names", async () => {
  const original = form();
  const xml = await serialize(original, "mixed-vat");
  assert.match(xml, /xrechnung_3\.0<\/cbc:CustomizationID>/u);
  assert.match(xml, /<cbc:BuyerReference>Einkauf &amp; Service<\/cbc:BuyerReference>/u);
  assert.match(xml, /<cbc:Name>Konzept &amp; &lt;Entwurf&gt;<\/cbc:Name>/u);
  assert.match(xml, /<cbc:ActualDeliveryDate>2026-11-30<\/cbc:ActualDeliveryDate>/u);
  assert.match(xml, /<cbc:Percent>7<\/cbc:Percent>/u);
  assert.match(xml, /<cbc:Percent>19<\/cbc:Percent>/u);
  assert.match(xml, /<cbc:InvoiceTypeCode>380<\/cbc:InvoiceTypeCode>/u);
  assert.match(xml, /<cbc:PayableAmount currencyID="EUR">222\.07<\/cbc:PayableAmount>/u);
  assert.equal(xml, await serialize(original, "mixed-vat"));
});

test("small business uses documented E/0 exemption text and local tax registration", async () => {
  const original = form();
  original.smallBusiness = true;
  original.links.company.vatId = "";
  original.links.company.sellerIdentifier = "LIEF-1042";
  original.taxNumber = original.links.company.taxNumber;
  const xml = await serialize(original, "small-business");
  assert.match(xml, /<cbc:TaxExemptionReason>Kein Ausweis von Umsatzsteuer, da Kleinunternehmer gemäß § 19 UStG<\/cbc:TaxExemptionReason>/u);
  assert.match(xml, /<cac:ClassifiedTaxCategory><cbc:ID>E<\/cbc:ID><cbc:Percent>0<\/cbc:Percent>/u);
  assert.match(xml, /<cac:TaxScheme><cbc:ID>FC<\/cbc:ID>/u);
  assert.match(xml, /<cac:PartyIdentification><cbc:ID>LIEF-1042<\/cbc:ID>/u);
  assert.match(xml, /<cbc:TaxAmount currencyID="EUR">0\.00<\/cbc:TaxAmount>/u);
});

test("structured Skonto and a two-day period preserve visible inputs and a validated Leitweg endpoint", async () => {
  const original = form();
  original.service = "29.11.2026 – 30.11.2026";
  original.reductionTerms = "2,5 % Skonto bei Zahlung innerhalb von 10 Tagen";
  original.links.customer.endpointScheme = "0204";
  original.links.customer.endpointId = "04011000-12345-03";
  const xml = await serialize(original, "service-period-skonto");
  assert.match(xml, /<cbc:StartDate>2026-11-29<\/cbc:StartDate><cbc:EndDate>2026-11-30<\/cbc:EndDate>/u);
  assert.match(xml, /#SKONTO#TAGE=10#PROZENT=2\.50#\n/u);
  assert.match(xml, /<cbc:EndpointID schemeID="0204">04011000-12345-03<\/cbc:EndpointID>/u);
});

test("full replacement 384 unambiguously references the original invoice and date", async () => {
  const draft = form();
  draft.correctsId = "prior-record";
  const xml = await serialize(draft, "full-replacement", {corrects:"K-2026-00019", correctsDate:"2026-12-03"});
  assert.match(xml, /<cbc:InvoiceTypeCode>384<\/cbc:InvoiceTypeCode>/u);
  assert.match(xml, /Diese Rechnung ersetzt Rechnung K-2026-00019 vom 2026-12-03 vollständig/u);
  assert.match(xml, /<cac:InvoiceDocumentReference><cbc:ID>K-2026-00019<\/cbc:ID><cbc:IssueDate>2026-12-03<\/cbc:IssueDate>/u);
  const expected = totals(draft);
  assert.throws(() => exportXml(draft, {date:today, number:"K-2026-00020", gross:expected.gross}, expected), /ursprünglichen Rechnung/u);
});

test("non-VAT domestic tax registration has a seller legal ID and checks other endpoint schemes", async () => {
  const draft = form();
  draft.links.company.vatId = "";
  draft.links.company.registrationId = "HRB 555 AG Beispiel";
  draft.taxNumber = draft.links.company.taxNumber;
  draft.links.company.endpointScheme = "0088";
  draft.links.company.endpointId = "4000001000005";
  draft.links.customer.endpointScheme = "9930";
  draft.links.customer.endpointId = "DE987654328";
  const xml = await serialize(draft, "tax-registration");
  assert.match(xml, /<cbc:CompanyID>HRB 555 AG Beispiel<\/cbc:CompanyID>/u);
  assert.match(xml, /<cbc:EndpointID schemeID="0088">4000001000005<\/cbc:EndpointID>/u);
  assert.match(xml, /<cbc:EndpointID schemeID="9930">DE987654328<\/cbc:EndpointID>/u);
});

test("readiness rejects printed/XML mismatches, unsupported scope, missing statutory data and unsafe text", () => {
  for (const [breakForm, message] of [
    [draft => {draft.issuerName = "Abweichender Aussteller";}, /Stammdaten/u],
    [draft => {draft.recipientAddress = "Abweichende Anschrift";}, /Stammdaten/u],
    [draft => {draft.taxNumber = "DE111111117";}, /Unternehmensstammdatensatz/u],
    [draft => {draft.iban = "DE00000000000000000000";}, /IBAN/u],
    [draft => {draft.links.bank.iban = "DE12500105170648489890";}, /passende Bankverbindung/u],
    [draft => {draft.links.company.email = "";}, /Kontakt-E-Mail/u],
    [draft => {draft.links.company.vatId = ""; draft.taxNumber = draft.links.company.taxNumber;}, /Verkäuferkennung/u],
    [draft => {draft.links.customer = {...draft.links.customer, buyerReference:"", reference:""};}, /Käuferreferenz/u],
    [draft => {draft.links.customer.endpointId = "falsche-mail";}, /elektronische Adresse/u],
    [draft => {draft.links.customer.countryCode = "AT";}, /deutsche Anschrift/u],
    [draft => {draft.links.customer.countryCode = ""; draft.links.customer.country = "";}, /deutsche Anschrift/u],
    [draft => {draft.performanceDate = "2026-12-01";}, /letzte Tag/u],
    [draft => {draft.due = "2026-12-01";}, /Zahlungsziel/u],
    [draft => {draft.items[0].rate = "0";}, /Umsatzsteuersatz/u],
    [draft => {draft.items[0].unit = "Kiste";}, /Einheit/u],
    [draft => {draft.items[0].description += "\u0000";}, /Zeichen/u],
    [draft => {draft.recipientType = "private";}, /inländischen Unternehmen/u],
  ]) {
    const draft = form();
    breakForm(draft);
    assert.match(ready(draft,today),message);
  }
  const draft = form();
  draft.links.company.country = "";
  assert.equal(ready(draft, today), "");
  const expected = totals(draft);
  const issue = {date:today, number:"K-2026-00020", gross:expected.gross};
  assert.throws(() => exportXml(draft, issue, {...expected, tax:expected.tax+1}), /Rechnungsregister/u);
  expected.lines[0].description = "Unterschiedlicher PDF-Text";
  assert.throws(() => exportXml(draft, issue, expected), /Rechnungsregister/u);
});


test("explicit German solar zero rate uses category Z and combines legal and free notes", async () => {
  const draft = form();
  draft.notes = "Freitext mit & Zeichen";
  draft.items[0].rate = "0,00";
  draft.items[0].taxMode = "solar";
  const xml = await serialize(draft, "solar-zero-rate");
  assert.match(xml, /<cbc:Note>Positionen mit 0 % Umsatzsteuer unterliegen dem Nullsteuersatz gemäß § 12 Abs\. 3 UStG\.\nFreitext mit &amp; Zeichen<\/cbc:Note>/u);
  assert.match(xml, /<cac:ClassifiedTaxCategory><cbc:ID>Z<\/cbc:ID><cbc:Percent>0<\/cbc:Percent>/u);
  assert.match(xml, /<cbc:PayableAmount currencyID="EUR">204\.25<\/cbc:PayableAmount>/u);
  delete draft.items[0].taxMode;
  draft.items[0].taxReason = "Eigene juristische Einordnung";
  assert.match(ready(draft, today), /Umsatzsteuersatz/u);
});

test("PDF calculation rounds custom rates in integer minor units and requires a reason for zero", () => {
  const draft = form();
  draft.items = [
    {description: "Handarbeit", quantity: "1,17", unit: "Std.", price: "80,15", rate: "12,35"},
    {description: "Nullsatz", quantity: "1", unit: "Stk.", price: "5,01", rate: "0", taxReason: "Konkreter Steuergrund"},
  ];
  const calculated = totals(draft);
  assert.equal(calculated.lines[0].net, 9378);
  assert.equal(calculated.tax, 1158);
  assert.equal(calculated.gross, 11037);
  assert.match(ready(draft, today), /Umsatzsteuersatz/u);
  draft.items[1].taxReason = "";
  assert.throws(() => totals(draft), /Steuergrund/u);
  draft.items[1].rate = "101";
  assert.throws(() => totals(draft), /100 Prozent/u);
});
