import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("./toolkit-v044-comment-review.js", import.meta.url), "utf8");
const context = {
  document: {getElementById: () => ({})},
  toolkitCommentAnchorRemoved: anchor => anchor.removed,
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

test("Removed anchors are excluded in both the editor and Documents", () => {
  const removed = {id:"removed", anchor:{kind:"artboard", removed:true}, text:"Bitte prüfen", anchorRemoved:true};
  const undone = {...removed, id:"clipboard", fromClipboard:true, resolved:true};
  const recovered = {...removed, id:"recovered", anchor:{kind:"artboard", removed:false}};
  const live = {...removed, id:"live", anchor:{kind:"artboard"}, anchorRemoved:false};
  const invalid = {...live, id:"blank", text:"   "};
  const notes = [removed, undone, recovered, live, invalid];
  assert.deepEqual([...review.records(notes, {area:"design"})], [recovered,live]);
  // Documents has no live editor model, so it uses the stored anchor state.
  assert.deepEqual([...review.records(notes, {area:"home"})], [live]);
});

test("Review order compares older numeric timestamps with ISO clipboard timestamps", () => {
  assert.equal(review.time("2026-12-08T12:00:00.000Z"), Date.UTC(2026,11,8,12));
  assert.equal(review.time(123), 123);
  assert.equal(review.time(undefined), 0);
});
