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
  return {
    async check(language, words) {
      const fixture = suffix => gzipSync(readFileSync(new URL(`./spelling/${language}/hunspell.${suffix}`, import.meta.url))).toString("base64");
      await self.onmessage({data: {kind: "load", language, aff: fixture("aff"), dic: fixture("dic")}});
      await self.onmessage({data: {kind: "check", language, words, id: 9}});
      assert.equal(events.at(-1)?.kind, "result");
      assert.equal(events.at(-1).id, 9);
      return Array.from(events.at(-1).misspelled);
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
