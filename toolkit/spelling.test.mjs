import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { gzipSync } from "node:zlib";

const source = readFileSync(new URL("./spelling/worker.min.js", import.meta.url), "utf8");

function checker() {
  const events = [];
  const self = {postMessage(event) { events.push(event); }};
  vm.runInNewContext(source, {self, atob, Blob, Uint8Array, DecompressionStream, Response});
  const loaded = new Set();
  async function load(mode) {
    for (const language of mode === "document" ? ["de-DE", "en-US"] : [mode]) {
      if (loaded.has(language)) continue;
      const fixture = suffix => gzipSync(readFileSync(new URL(`./spelling/${language}/hunspell.${suffix}`, import.meta.url))).toString("base64");
      await self.onmessage({data: {kind: "load", language, aff: fixture("aff"), dic: fixture("dic")}});
      assert.notEqual(events.at(-1)?.kind, "error");
      loaded.add(language);
    }
  }
  return {
    async check(language, words) {
      await load(language);
      await self.onmessage({data: {kind: "check", language, words, id: 9}});
      assert.equal(events.at(-1)?.kind, "result");
      assert.equal(events.at(-1).id, 9);
      return Array.from(events.at(-1).misspelled);
    },
    async contexts(groups) {
      await load("document");
      await self.onmessage({data: {kind: "check", language: "document", hint: "de-DE", groups, id: 10}});
      assert.equal(events.at(-1)?.kind, "result");
      return Array.from(events.at(-1).errors, (errors, group) => Array.from(errors,
        ({index, language}) => [groups[group][index], language]));
    },
    async suggest(word, preferred, mode = "document") {
      await load(mode);
      await self.onmessage({data: {kind: "suggest", language: mode, preferred, word, id: "suggest-7"}});
      assert.equal(events.at(-1)?.kind, "suggestions");
      assert.equal(events.at(-1).id, "suggest-7");
      return Array.from(events.at(-1).choices);
    },
  };
}

test("the English dictionary checks offline and accepts typographic apostrophes", async () => {
  const wrong = await checker().check("en-US", ["invoice", "doesn’t", "spelling", "Spellling", "recomend"]);
  assert.deepEqual(wrong, ["Spellling", "recomend"]);
});

test("the German dictionary checks Umlauts, decomposed accents and noun compounds", async () => {
  const wrong = await checker().check("de-DE", [
    "Rechnung", "Donaudampfschiff", "Dateiendung", "Schreibweise", "scho\u0308ne", "Gebäude", "Rechung", "rictig",
  ]);
  assert.deepEqual(wrong, ["Rechung", "rictig"]);
});


test("automatic mode handles language changes, foreign phrases and Anglicisms", async () => {
  const spell = checker();
  const errors = await spell.contexts([
    ["Wir", "prüfen", "die", "Rechung", "für", "das", "Meeting", "und", "das", "Team"],
    ["The", "customer", "recieves", "the", "invoice", "and", "opens", "the", "download"],
    ["Heute", "steht", "bonjour", "les", "enfants", "und", "morgen", "ein", "Feler"],
    ["Hola", "cómo", "estás", "y", "muchas", "gracias"],
    ["Buongiorno", "vorrei", "una", "grande", "pizza"],
    ["Olá", "você", "pode", "fazer", "isso"],
    ["Мы", "читаем", "русский", "текст"],
    ["これは日本語の文章です"],
    ["这是中文的一句话"],
    ["Wir", "werden", "morgen", "mit", "fragn", "beginnen"],
  ]);
  assert.deepEqual(errors, [
    [["Rechung", "de-DE"]], [["recieves", "en-US"]], [["Feler", "de-DE"]], [], [], [], [], [], [], [["fragn", "de-DE"]],
  ]);
  assert.deepEqual(await spell.check("document", ["InvoiceEntwurf", "EntwurfInvoice", "meetingAgenda", "InvoceEntwurf", "InvoiceEntwuf", "invoiceentwurf"]),
    ["InvoceEntwurf", "InvoiceEntwuf", "invoiceentwurf"]);
  assert.deepEqual(await spell.check("de-DE", ["smiling", "invoice", "InvoiceEntwurf"]), ["smiling", "invoice", "InvoiceEntwurf"]);
  assert.deepEqual(await spell.check("en-US", ["Rechnung", "schöne", "InvoiceEntwurf"]), ["Rechnung", "schöne", "InvoiceEntwurf"]);
});

test("offline corrections are ranked by contextual language and preserve typographic apostrophes", async () => {
  const spell = checker();
  assert.equal((await spell.suggest("Rechung", "de-DE"))[0], "Rechnung");
  assert.equal((await spell.suggest("recieves", "en-US"))[0], "receives");
  assert.ok((await spell.suggest("does’nt", "en-US")).includes("doesn’t"));
});
