import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const moduleSource = readFileSync(new URL("./toolkit-v041-clipboard.js", import.meta.url), "utf8");
const commentsSource = readFileSync(new URL("./toolkit-v037-comments.js", import.meta.url), "utf8");
const anchors = commentsSource.slice(commentsSource.indexOf("function toolkitCommentTextTarget"), commentsSource.indexOf("function toolkitCommentInvoiceRow"));
const id = "10101010-1010-4010-8010-101010101010";

function fixture(initialComments = []) {
  const values = new Map();
  let current = initialComments;
  const scope = {key: "synthetic origin"};
  const context = {
    queueMicrotask() {}, Br: async () => current, setTimeout, clearTimeout,
    $e: () => id, crypto: {randomUUID: () => id}, toolkitCommentColorChoice: value => value ?? "default",
    toolkitCommentUpdate: async (target, merge) => values.set(target.key, merge(values.get(target.key) ?? [])),
    setData: data => {current = data;},
  };
  const helper = vm.runInNewContext(anchors + moduleSource + `
    ({
      note: toolkitCommentTextTarget,
      collect: toolkitClipboardSelectedNotes,
      map: toolkitClipboardPasteMap,
      clean: toolkitClipboardUntagPacket,
      copy: toolkitClipboardRecordCopy,
      restore: toolkitClipboardRestoreNotes,
    });`, context);
  return {helper, values, scope, setData: context.setData};
}

test("collects contained, correctly scoped text annotations only", () => {
  const {helper} = fixture();
  const text = "Ein rotes Haus und ein rotes Schloss";
  const comments = [
    {text: "mitnehmen", anchor: helper.note(text, 4, 9)},
    {text: "überschneidet sich", anchor: helper.note(text, 0, 9)},
    {text: "anderer Texttyp", anchor: helper.note(text, 4, 9, "latex")},
    {text: "mehrdeutig", anchor: {kind: "text", quote: "rotes", prefix: "", suffix: "", offset: 4, repeated: true}},
  ];
  const payload = helper.collect({text, from: 4, to: 14, anchor: {kind: "text"}}, comments);
  assert.equal(payload.text, "rotes Haus");
  assert.deepEqual(JSON.parse(JSON.stringify(payload.notes)), [{from: 0, to: 5, text: "mitnehmen", resolved: false}]);
});

test("maps an insertion exactly and rejects edited or ambiguous matching text", () => {
  const {helper} = fixture();
  assert.equal(helper.map("vor ORT nach", 4, 7, "vor \nrotes Haus\n nach", "rotes Haus"), 5);
  assert.equal(helper.map("vor ORT nach", 4, 7, "vor rotes Haus rotes Haus nach", "rotes Haus"), null);
  assert.equal(helper.map("vor ORT nach", 4, 7, "geändert rotes Haus nach", "rotes Haus"), null);
  assert.equal(helper.map("vor ORT nach", 4, 7, "vor rot geschriebenes Haus nach", "rotes Haus"), null);
});

test("a local copy maps offsets onto the destination without persisting the opaque clipboard identifier", async () => {
  const {helper, scope, values, setData} = fixture();
  setData([{id: "origin-note", text: "internes Detail", color: "red", resolved: false,
    anchor: helper.note("Der Text steht hier.", 4, 8)}]);
  assert.equal(helper.copy({scope, text: "Der Text steht hier.", from: 4, to: 8, anchor: {kind: "text"}}), id);
  const target = {key: "synthetic destination"};
  const before = "oben Links unten";
  const after = "oben Text unten";
  await helper.restore({scope: target, anchor: {kind: "latex"}, from: 5, to: 10, text: before, current: () => after}, id);
  const [note] = values.get(target.key);
  assert.equal(note.text, "internes Detail");
  assert.equal(note.anchor.kind, "latex");
  assert.equal(note.anchor.offset, 5);
  assert.equal(note.anchor.quote, "Text");
  assert.notEqual(note.id, "origin-note");
  const packet = {clipboardCopyId: id, items: [{text: "Text"}]};
  assert.equal(helper.clean(packet).clipboardCopyId, undefined);
  assert.equal(packet.clipboardCopyId, id);
  assert.ok(!JSON.stringify(packet).includes(note.text));
});

test("changing the destination before notes are ready prevents the metadata write", async () => {
  const {helper, scope, values, setData} = fixture();
  setData([{text: "intern", anchor: helper.note("Der Text", 4, 8)}]);
  helper.copy({scope, text: "Der Text", from: 4, to: 8, anchor: {kind: "text"}});
  let after = "Der Text";
  const restoring = helper.restore({scope, text: "Der ", from: 4, to: 4, anchor: {kind: "text"}, current: () => after}, id);
  after = "Der ".trimEnd();
  await restoring;
  assert.equal(values.size, 0);
});
