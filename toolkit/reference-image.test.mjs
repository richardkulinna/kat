import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("./toolkit-v035-reference-image.js", import.meta.url), "utf8");
const {compare, grid, proposal, side} = vm.runInNewContext(source + `
  ;({compare: toolkitReferenceCompareImages, grid: toolkitReferenceMakeImageGrid,
    proposal: toolkitReferenceImageProposal, side: toolkitReferenceImageSide});`, {
  UB: credit => ({csl: {type:"graphic", URL:credit.sourceUrl}, credit}),
});
const id = value => JSON.parse(JSON.stringify(value));

function scene(x, y) {
  const hill = Math.exp(-((x - .32) ** 2 * 50 + (y - .64) ** 2 * 40));
  const light = Math.exp(-((x - .7) ** 2 * 75 + (y - .24) ** 2 * 95));
  const texture = Math.sin(x * 23 + y * 14) * Math.sin(y * 31 - x * 2);
  return [120 + hill * 100 - light * 70 + 30 * texture,
    126 - hill * 80 + light * 65 + 40 * texture, 118 + hill * 65 - light * 20 + 36 * texture];
}

function raster(sample, aspect = 1) {
  const data = new Uint8ClampedArray(side * side * 4);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    data.set([...sample((x + .5) / side, (y + .5) / side), 255], (y * side + x) * 4);
  }
  return grid(data, aspect);
}

test("recognizes strong matches after off-center crop, color grading and horizontal reflection", () => {
  const original = raster(scene);
  const crop = raster((x,y) => scene(.173 + .69*x, .184 + .72*y).map((value,index) => value * .8 + [68,38,53][index]), .69 / .72);
  const observed = compare(crop, original);
  assert.ok(observed?.score >= .91);
  assert.deepEqual(id(observed.changes),["crop","filter"]);
  const mirrored = raster((x,y) => scene(1-x,y));
  assert.deepEqual(id(compare(mirrored, original).changes),["transform"]);
  assert.deepEqual(id(compare(original, original).changes),[]);
});

test("avoids a provenance assertion for flat images and structurally unrelated subjects", () => {
  const original = raster(scene);
  const flat = raster(() => [80,80,80]);
  const other = raster((x,y) => [
    128 + 70 * Math.cos(13*x - 27*y),
    128 + 60 * Math.cos(62*x + 19*y),
    128 + 70 * Math.cos(36*x + 41*y),
  ]);
  assert.equal(compare(flat,flat),null);
  assert.equal(compare(other,original),null);
});

test("keeps image credits and the original source URL as distinct, reusable provenance", () => {
  const credit = {sourceUrl:"https://creator.example.org/image", title:"Original", author:"Ada",
    license:"CC BY 4.0", licenseUrl:"https://creativecommons.org/licenses/by/4.0/", imageIdentity:{sha1:"a".repeat(40),size:400}};
  const result = id(proposal(credit,{csl:{title:"Ausschnitt"}},["crop","filter"],.97));
  assert.equal(result.csl.type,"graphic");
  assert.equal(result.certainty,"review");
  assert.deepEqual(result.credit.imageProvenance.changes,["crop","filter"]);
  assert.equal(result.credit.imageProvenance.original.sourceUrl,credit.sourceUrl);
  assert.equal(result.credit.imageProvenance.original.author,"Ada");
  assert.equal(result.credit.imageProvenance.original.license,"CC BY 4.0");
  assert.deepEqual(result.credit.imageProvenance.originalIdentity,credit.imageIdentity);
});
