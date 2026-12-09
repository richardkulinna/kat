import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import vm from "node:vm";

const scripts = await Promise.all(["toolkit-v042-comment-history.js", "toolkit-v040-comment-inline.js", "toolkit-v037-comments.js"]
  .map(name => readFile(new URL(name, import.meta.url), "utf8")));
const styles = await readFile(new URL("./toolkit-v037-comments.css", import.meta.url), "utf8");
const {color, match, target, invoiceRow, clip, spans, boxes, mix, snapshot, same, reverse, removed, anchorState, activeRecord} = vm.runInNewContext(scripts.join("\n") + `
  ;({color: toolkitCommentColor, match: toolkitCommentMatchText, target: toolkitCommentTextTarget,
    invoiceRow: toolkitCommentInvoiceRow, clip: toolkitCommentBoxIntersection,
    spans: toolkitCommentColorSpans, boxes: toolkitCommentMixedBoxes, mix: toolkitCommentMixColor,
    snapshot: toolkitCommentApplySnapshot, same: toolkitCommentSameContents, reverse: toolkitCommentReverseStep,
    removed: toolkitCommentAnchorRemoved, anchorState: toolkitCommentSetAnchorRemoved, activeRecord: toolkitCommentActiveRecord});`, {queueMicrotask: () => {}});

test("Legacy comments derive color from the underlying app, including in Documents", () => {
  const colors = {home: "mint", writer: "yellow", slides: "cyan", data: "rose", design: "lime",
    motion: "blue", pdf: "cyan", text: "yellow", references: "lime", invoice: "blue"};
  for (const [area, expected] of Object.entries(colors)) assert.equal(color({area}, undefined), expected);
  assert.equal(color({area: "home", workspace: "writer"}, "auto"), "yellow");
  assert.equal(color({area: "writer"}, "violet"), "violet");
  assert.equal(color({area: "writer"}, "<invalid>"), "yellow");
  assert.equal(color({area: "constructor"}, "auto"), "yellow");
});

test("Changed or ambiguous text anchors do not move silently", () => {
  const before = "Ein erstes Ereignis. Ein zweites Ereignis mit Marker.";
  const start = before.lastIndexOf("Ereignis");
  const anchor = target(before, start, start + "Ereignis".length);
  assert.ok(anchor.repeated);
  assert.equal(match("Vorspann. " + before, anchor), "Vorspann. ".length + start);
  assert.equal(match("t Ereignis 0 oder x Ereignis 1", anchor), -1);
  assert.equal(match(before.replaceAll("Ereignis", "anderes Thema"), anchor), -1);
  const unique = target("Quelle auswählen", 0, "Quelle".length);
  assert.equal(match("Neue Quelle prüfen", unique), 5);
});

test("Only a missing quote retires the note and restoration keeps its history identity", () => {
  const anchor = target("Stelle A", 0, 6);
  const note = {id:"note", text:"Bitte prüfen", resolved:true, color:"mint", anchor, modified:123};
  assert.equal(removed(anchor, {}, null), undefined);
  assert.equal(removed(anchor, {text:"Stelle B. Stelle C."}, null), false);
  assert.equal(removed(anchor, {text:"Andere Passage."}, null), true);
  const retired = anchorState(note, true);
  assert.equal(retired.anchorRemoved, true);
  assert.equal(JSON.stringify(activeRecord(retired)), JSON.stringify(note));
  assert.equal(JSON.stringify(anchorState(retired, false)), JSON.stringify(note));
});

test("Reused invoice descriptions require an unambiguous original line fingerprint", () => {
  const line = fee => ({querySelector(selector) {
    const values = {description: "Textsatz", quantity: "1", unit: "Std.", price: fee};
    return {value: values[selector.match(/="([^"]+)"/u)[1]]};
  }});
  const first = line("25,00"), second = line("50,00");
  const anchor = {description:"Textsatz", fingerprint: JSON.stringify(["Textsatz", "1", "Std.", "50,00"])};
  assert.equal(invoiceRow([first, second], anchor), second);
  assert.equal(invoiceRow([first, second], {description: "Textsatz"}), null);
});

test("Only the visible portion of a selected region can be used as a hover trigger", () => {
  const a = {left:20, top:10, right:50, bottom:40};
  const b = {left:0, top:25, right:40, bottom:60};
  assert.deepEqual({...clip(a,b)}, {left:20, top:25, right:40, bottom:40});
  assert.equal(clip(a,{...b,right:19}), null);
});

test("Overlapping spans receive one equal blend while touching marks keep their own colors", () => {
  const interval = (from, to, color) => [{point:from, color, change:1}, {point:to, color, change:-1}];
  const result = spans([...interval(0, 5, "yellow"), ...interval(3, 8, "violet"), ...interval(8, 9, "mint")], (a,b) => a - b);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), [
    {from:0, to:3, colors:["yellow"]}, {from:3, to:5, colors:["violet","yellow"]},
    {from:5, to:8, colors:["violet"]}, {from:8, to:9, colors:["mint"]},
  ]);
  assert.equal(mix(["violet","yellow"]), "color-mix(in srgb,var(--comment-violet) 50%,var(--comment-yellow))");
});

test("Textarea overlays blend their shared line segment without affecting the next line", () => {
  const item = (color, left, right, top) => ({color, scope:{key:"doc"},
    rects:[{left, right, top, bottom:top + 20}]});
  const paint = boxes([item("cyan", 10, 55, 20), item("yellow", 35, 75, 20), item("violet", 10, 55, 40)]);
  assert.deepEqual(JSON.parse(JSON.stringify(paint)), [
    {left:10, right:35, top:20, bottom:40, colors:["cyan"]},
    {left:35, right:55, top:20, bottom:40, colors:["cyan","yellow"]},
    {left:55, right:75, top:20, bottom:40, colors:["yellow"]},
    {left:10, right:55, top:40, bottom:60, colors:["violet"]},
  ]);
});

test("Unchanged edits preserve legacy defaults instead of adding an undo event", () => {
  const saved = {id:"comment", text:"Beleg", anchor:{kind:"text", quote:"Hallo"}};
  assert.ok(same(saved, {...saved, color:"auto", resolved:false, modified:123}));
  assert.equal(same(saved, {...saved, color:"mint"}), false);
  assert.equal(same(saved, {...saved, anchor:{kind:"text", quote:"Neue Stelle"}}), false);
});

test("Comment history restores a precise record and its order among unrelated notes", () => {
  const notes = [{id:"a"}, {id:"b", text:"Alt", created:1}, {id:"c", text:"In anderem Fenster"}];
  const updated = {...notes[1], text:"Neu", modified:2};
  const applied = snapshot(notes, 1, "b", updated);
  assert.deepEqual([...applied], [notes[0], updated, notes[2]]);
  const removed = snapshot(applied, 1, "b", null);
  assert.deepEqual([...snapshot(removed, 1, "b", notes[1])], notes);
  const undo = reverse({toolkitCommentHistory:"id", initial:true, forward:true});
  assert.deepEqual({...undo}, {toolkitCommentHistory:"id", forward:false});
  assert.deepEqual({...reverse(undo)}, {toolkitCommentHistory:"id", forward:true});
});

test("Highlight fills retain readable ink in the light and dark brand palettes", () => {
  const rgb = hex => hex.match(/../gu).map(component => parseInt(component,16) / 255);
  const luminance = channels => channels.map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4)
    .reduce((sum, channel, index) => sum + channel * [.2126,.7152,.0722][index], 0);
  const paints = [...styles.matchAll(/--comment-\w+: #([a-f\d]{6});/giu)];
  const [light, dark] = [...styles.matchAll(/--comment-wash: (\d+)%/gu)].map(match => Number(match[1]) / 100);
  assert.equal(paints.length, 8);
  for (const [,hex] of paints) {
    for (const [ink,sheet,alpha] of [["0f1728","f8fafb",light],["f8fafb","0f1728",dark]]) {
      const base = rgb(sheet);
      const fill = rgb(hex).map((channel,index) => alpha * channel + (1 - alpha) * base[index]);
      const values = [luminance(rgb(ink)), luminance(fill)].sort((a,b) => b - a);
      assert.ok((values[0] + .05) / (values[1] + .05) >= 4.5, hex + "/" + sheet);
    }
  }
});
