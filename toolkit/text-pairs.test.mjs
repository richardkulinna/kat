import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("./toolkit-v038-text-pairs.js", import.meta.url), "utf8");

function fixture(stored = {}, legacy = false) {
  return vm.runInNewContext(source + "\n;({action: toolkitTextPairAction, settings: toolkitTextPairSettings});", {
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
