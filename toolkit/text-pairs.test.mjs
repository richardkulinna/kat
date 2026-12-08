import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import vm from "node:vm";

const source = (await Promise.all(["toolkit-v042-quote-language.js", "toolkit-v038-text-pairs.js"]
  .map(name => readFile(new URL("./" + name, import.meta.url), "utf8")))).join("\n");

function fixture(stored = {}, legacy = false) {
  return vm.runInNewContext(`${source}\n;({action: toolkitTextPairAction, settings: toolkitTextPairSettings, targets: toolkitTextPairTargets, quoteStyle: toolkitTextPairQuoteStyle,
      detect: toolkitQuoteLanguage, samples: toolkitQuoteSamples, markdown: toolkitQuoteMarkdownText});`, {
    localStorage: {getItem: key => JSON.stringify(stored[key.split(".").at(-1)] ?? null)},
    jf: {closeBrackets: legacy},
    or: {define: () => {}},
    Oa: {define: () => {}},
    Dt: {inputHandler: {of: () => {}}},
    queueMicrotask: () => {},
  });
}

test("Only the existing Code brackets migrate, and a saved app can override them", () => {
  const {settings} = fixture({}, true);
  assert.deepEqual([...settings("text")], ["round", "square", "curly"]);
  assert.deepEqual([...settings("writer")], []);
  assert.deepEqual([...fixture({text: []}, true).settings("text")], []);
  assert.deepEqual([...fixture({slides: ["angle", "german", "unknown"]}).settings("slides")], ["german"]);
});

test("Pair insertion is scoped and checks the text before and after the caret", () => {
  const {action} = fixture({writer: ["round", "single", "german", "backticks"]});
  assert.equal(action("writer", "(", "", "", "")?.pair.close, ")");
  assert.equal(action("writer", "(", "", "", "x"), null);
  assert.equal(action("writer", "(", "", "Text", "x")?.pair.close, ")");
  assert.equal(action("writer", "'", "geht", "", " "), null);
  assert.equal(action("writer", "„", "", "", "")?.pair.close, "“");
  assert.equal(action("writer", "`", " ", "", "")?.pair.close, "`");
  assert.equal(action("slides", "(", "", "", ""), null);
});

test("Typing a closing character skips only a tracked, enabled and unescaped one", () => {
  const {action} = fixture({text: ["double"]});
  const paired = action("text", '"', "", "", "")?.pair;
  assert.equal(action("text", '"', '"abc', "", '"', paired)?.skip, true);
  assert.equal(action("text", '"', '"abc\\', "", '"', paired), null);
  assert.equal(action("text", '"', '"abc\\\\', "", '"', paired)?.skip, true);
  assert.equal(action("text", '"', '"abc', "", '"'), null);
  assert.equal(action("text", '"', '"abc', "", ')', paired), null);
});

test("Straight quotes produce German marks from context with pairing off", () => {
  const {action} = fixture({writer: ["smartDouble"], text: ["double"]});
  assert.equal(action("writer", '"', "", "", "")?.insert, "„");
  assert.equal(action("writer", '"', "Er sagte: ", "", "")?.insert, "„");
  assert.equal(action("writer", '"', "Er sagte: „Hallo", "", "")?.insert, "“");
  assert.equal(action("writer", '"', "Er sagte: „Hallo ", "", "")?.insert, "“");
  assert.equal(action("writer", '"', "„Hallo“ ", "", "")?.insert, "„");
  assert.equal(action("writer", '"', "„Hallo\n", "", "")?.insert, "„");
  assert.equal(action("writer", '"', "abc\\", "", ""), null);
  assert.equal(action("text", '"', "", "", "")?.pair.close, '"');
});

test("Smart quotes reuse quote pairing and can preserve straight syntax in formulas", () => {
  const {action} = fixture({writer: ["smartDouble", "german"], data: ["smartDouble", "double"]});
  const smart = action("writer", '"', "", "", "")?.pair;
  assert.equal(smart?.open + smart?.close, "„“");
  assert.equal(action("writer", '"', "„Hallo", "", "“", smart)?.skip, true);
  assert.equal(action("writer", '"', "", "Text", "X")?.pair.open, "„");
  assert.equal(action("data", '"', "=", "", "", null, false)?.pair.close, '"');
  assert.equal(action("data", '"', "", "", "")?.pair.key, "double");
});

test("All-app changes target each app that offers the selected option", () => {
  const {targets} = fixture();
  assert.equal(targets("all", "smartDouble").length, 10);
  assert.deepEqual([...targets("all", "angle")], ["writer", "text"]);
  assert.deepEqual([...targets("text", "smartDouble")], ["text"]);
  assert.deepEqual([...targets("slides", "angle")], []);
});


test("Automatic quotes use the document language, while explicit settings remain independent", () => {
  const {action, quoteStyle} = fixture({writer: ["autoDouble", "double"], slides: ["smartDouble"], text: ["autoDouble"]});
  assert.equal(quoteStyle("writer"), "auto");
  assert.equal(quoteStyle("slides"), "german");
  assert.equal(quoteStyle("references"), "straight");
  const german = action("writer", '"', "She then said: ", "", "", null, true, () => "de-DE")?.pair;
  assert.equal(german?.open + german?.close, "„“");
  const english = action("writer", '"', "Dann sagt sie: ", "", "", null, true, () => "en-US")?.pair;
  assert.equal(english?.open + english?.close, '""');
  assert.equal(action("slides", '"', "The project states: ", "", "", null, true, () => "en-US")?.insert, "„");
  assert.equal(action("text", '"', "const label = ", "", "", null, false, () => "de-DE"), null);
  assert.equal(action("writer", '"', "„Beleg", "", "“", german, true, () => "en-US")?.skip, true);
});

test("Document language is aggregate, Markdown code is excluded and long samples span the document", () => {
  const {detect, samples, markdown} = fixture();
  const english = "The team works with the customer and they all have their own documents. This is how we make a decision.";
  const german = "Die Kundin liest die Unterlagen und die Kollegen werden ihre Texte heute noch ergänzen. Das hat sie mit uns besprochen.";
  assert.equal(detect([german.repeat(6), english]), "de-DE");
  assert.equal(detect([german, english.repeat(6)], "de-DE"), "en-US");
  assert.equal(detect(["XYZ 123"], "en-US"), "en-US");
  assert.equal(detect([markdown(german + "\n\n```text\n" + english.repeat(20) + "\n```\n" + german)]), "de-DE");
  const large = german.repeat(5) + [english, english.toUpperCase()].join("\n").repeat(300);
  const excerpts = samples(large.length, (from, to) => large.slice(from, to));
  assert.equal(excerpts.length, 11);
  assert.equal(excerpts[0], large.slice(0, 2000));
  assert.equal(excerpts.at(-1), large.slice(-2000));
  assert.equal(detect(excerpts), "en-US");
});
