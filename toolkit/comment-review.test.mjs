import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("./toolkit-v044-comment-review.js", import.meta.url), "utf8");
const context = {
  document: {getElementById: () => ({})},
  toolkitCommentDetached: (_scope, anchor) => anchor.detached,
};
const review = vm.runInNewContext(source + `
  ;({title:toolkitCommentStatusTitle, toggle:toolkitCommentToggleStatus,
     records:toolkitCommentReviewRecords, time:toolkitCommentReviewTime});`, context);

test("Legacy comments start open and re-opening changes only the status", async () => {
  const scope = {key:"legacy-document"};
  const note = {id:"legacy", anchor:{kind:"artboard"}, text:"Bitte prüfen", fromClipboard:true};
  const changes = [];
  context.toolkitCommentChange = (actualScope, comment, patch) => {
    assert.equal(actualScope, scope);
    changes.push({note:comment, patch:{...patch}});
  };
  assert.equal(review.title(note), "Kommentar als erledigt markieren");
  await review.toggle(scope, note);
  const completed = {...note, resolved:true};
  assert.equal(review.title(completed), "Kommentar wieder öffnen");
  await review.toggle(scope, completed);
  assert.deepEqual(changes, [{note, patch:{resolved:true}}, {note:completed, patch:{resolved:false}}]);
});

test("The list retains editable orphan comments and excludes undone clipboard anchors", () => {
  const note = {id:"original", anchor:{kind:"artboard", detached:true}, text:"Bitte neu verankern"};
  const undone = {...note, id:"clipboard", fromClipboard:true, resolved:true};
  const pasted = {...undone, id:"intact", anchor:{kind:"artboard", detached:false}};
  const invalid = {...note, id:"blank", text:"   "};
  assert.deepEqual([...review.records([note, undone, pasted, invalid], {area:"design"})], [note,pasted]);
  // Documents can inspect a closed file's saved comments without projecting editor anchors.
  assert.deepEqual([...review.records([note, undone, pasted, invalid], {area:"home"})], [note,undone,pasted]);
});

test("Review order compares older numeric timestamps with ISO clipboard timestamps", () => {
  assert.equal(review.time("2026-12-08T12:00:00.000Z"), Date.UTC(2026,11,8,12));
  assert.equal(review.time(123), 123);
  assert.equal(review.time(undefined), 0);
});
