import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createContext, runInContext} from "node:vm";
import {webcrypto} from "node:crypto";
import {test} from "node:test";

const source = await readFile(new URL("./toolkit-v044-payments.js", import.meta.url), "utf8");
const invoice = await readFile(new URL("./toolkit-invoice.js", import.meta.url), "utf8");
const invoiceHelpers = ["toolkitInvoiceValidIban", "toolkitIsInvoiceDate", "toolkitInvoiceDigest"].map(name => {
  const start = invoice.indexOf(`function ${name}(`);
  const end = invoice.indexOf("\n}\n", start) + 2;
  return (name.endsWith("Digest") ? "async " : "") + invoice.slice(start, end);
}).join("\n");
const context = createContext({Blob, TextDecoder, Intl, crypto:webcrypto, toolkitInvoiceDate:() => "2026-02-01"});
runInContext(invoiceHelpers + "\n" + source, context);
const {toolkitBankParseStatement:parse, toolkitBankPrepareStatement:load, toolkitBankMoney:money,
  toolkitBankSuggest:suggest, toolkitBankPaymentIdentity:fingerprint, toolkitBankImportIndex:index,
  toolkitBankMarkInvoicePayment:mark, toolkitBankRestoreGuard:restore} = context;
const header = "Buchungstag;Betrag;Währung;Begünstigter/Zahlungspflichtiger;Verwendungszweck;Transaktions-ID";
const create = (sequence, options = {}) => ({
  id:`fixture-${sequence}`, version:1, issue:{number:`K-2026-${String(sequence).padStart(5,"0")}`, gross:11900,
    date:"2026-01-01", digest:"a".repeat(64), ...options.issue},
  form:{recipientName:`Firma ${sequence}`, ...options.form}, paymentEvents:[], ...options.record,
});

function entries(...rows) { return parse([header, ...rows].join("\r\n")); }

const partial = '15.01.2026;40,00;EUR;Beispiel GmbH;"Rechnung K-2026-00001; Teilzahlung";bank-302';

test("German bank CSV, quoted fields, multiline text and EUR metadata", async () => {
  const parsed = parse(['"Kontoname:";"Geschäftsbank"',
    '"Buchungsdatum";"Betrag (€)";"Zahlungspflichtige/r";"Verwendungszweck";"Status"',
    '"5.1.2026";"+1.234,56";"Jörg Beispiel";"Doppelte ""Anführungszeichen""; und\nZeilenumbruch";"Gebucht"'].join("\r\n"));
  const [row] = parsed;
  assert.equal(row.line, 3);
  assert.equal(row.date, "2026-01-05");
  assert.equal(row.cents, 123456);
  assert.equal(row.currency, "EUR");
  assert.equal(row.party, "Jörg Beispiel");
  assert.equal(row.purpose, 'Doppelte "Anführungszeichen"; und Zeilenumbruch');
  assert.equal(row.problem, "");
  assert.equal(parse('Date,Amount,Currency,Payer\n2026-01-15,"1,234.56",EUR,Example')[0].cents, 123456);
  const csv = new Blob([Uint8Array.of(...Buffer.from("Buchungstag;Betrag (€);Auftraggeber\n15.01.2026;10,00;Jörg", "latin1").map(byte=>byte===0xac?0x80:byte))]);
  assert.equal((await load(csv))[0].party, "Jörg");
});

test("rejects unsafe statement structure and marks irrelevant or unconfirmed rows", () => {
  assert.throws(() => parse('Buchungstag;Buchungsdatum;Betrag (€)\n01.01.2026;01.01.2026;10,00'), /Mehrdeutige Spalten/u);
  assert.throws(() => parse(header + '\n"unclosed'), /Trennung ist ungültig/u);
  assert.equal(money("1.234"), null);
  assert.equal(money("1,234"), null);
  assert.equal(money("1 234,50").cents, 123450);
  assert.match(entries('31.02.2026;50,00;EUR;Firma;Beleg;id1')[0].problem, /Buchungsdatum/u);
  assert.match(entries('10.02.2026;50,00;EUR;Firma;Beleg;id1')[0].problem, /Buchungsdatum/u);
  assert.match(entries('10.01.2026;-50,00;EUR;Firma;Beleg;id1')[0].problem, /Kein Zahlungseingang/u);
  assert.match(entries('10.01.2026;50,00;CHF;Firma;Beleg;id1')[0].problem, /Fremdwährung/u);
  assert.match(entries('10.01.2026;50,00 EUR;CHF;Firma;Beleg;id1')[0].problem, /widersprechen/u);
  assert.match(entries('10.01.2026;50,00;;Firma;Beleg;id1')[0].problem, /Währung ist nicht angegeben/u);
  assert.match(parse('Buchungstag;Betrag (€);Buchungsstatus;Auftraggeber\n01.01.2026;10,00;Vorgemerkt;Firma')[0].problem, /nicht als abgeschlossen/u);
});

test("matches an exact invoice reference and never guesses a tie, correction, country or early date", () => {
  const first = create(1), other = create(2);
  const [row, tied, multi] = entries(partial, '15.01.2026;119,00;EUR;Firma;Ohne Nummer;bank-304',
    '15.01.2026;50,00;EUR;Firma;K-2026-00001 und K-2026-00002;bank-305');
  assert.equal(suggest(row, [first, other]).proposed, first.id);
  assert.equal(suggest(row, [first, other]).choices.length, 1);
  assert.equal(suggest(tied, [first, other]).proposed, undefined);
  assert.equal(suggest(tied, [first]).proposed, first.id);
  assert.equal(suggest(multi, [first, other]).choices.length, 0);
  for (const blocked of [create(1,{issue:{corrects:"K-2025-00001"}}), create(1,{record:{supersededBy:"K-2026-00003"}}),
    create(1,{form:{links:{customer:{countryCode:"AT"}}}}), create(1,{issue:{date:"2026-01-16"}}),
    create(1,{form:{iban:"DE75512108001245126199"}})]) {
    const candidate = blocked.form.iban ? {...row, account:"DE89370400440532013000"} : row;
    assert.equal(suggest(candidate, [blocked, other]).choices.length, 0);
  }
});

test("stable transaction and content fingerprints detect repeat imports and reject conflicts atomically", async () => {
  const [row] = await load(new Blob([header + "\n" + partial]));
  assert.equal(row.problem, "");
  const altered = {...row, purpose:"Revised statement description"};
  const newIdentity = await fingerprint(altered);
  assert.equal(index([row.identity]).has(newIdentity), true);
  assert.equal(index([row.identity]).has(await fingerprint({...row, transaction:""})), true);
  assert.equal(index([row.identity]).has(await fingerprint({...row, transaction:"a-distinct-transaction"})), false);
  const duplicates = await load(new Blob([header + "\n" + partial + "\n" + partial]));
  assert.ok(duplicates.every(item => /Mehrfach/u.test(item.problem)));
  const record = create(1);
  const event = mark(record, record, {records:[record]}, row);
  assert.equal(event.cents, 4000);
  const booked = {...record, version:2, paymentEvents:[event]};
  assert.throws(() => mark(booked, record, {records:[booked]}, row), /zwischenzeitlich geändert/u);
  assert.throws(() => mark(booked, booked, {records:[booked]}, row), /bereits mit einer Rechnung/u);
  assert.throws(() => restore([booked], [{...create(2), paymentEvents:[event]}]), /bereits einer Rechnung/u);
  const priorManual = {...record, paymentEvents:[{cents:row.cents,date:row.date,reference:"Kontoauszug"}]};
  assert.throws(() => mark(priorManual, priorManual, {records:[priorManual]}, row), /gleichem Betrag/u);
});
