import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("./toolkit-v037-avif.js", import.meta.url), "utf8");
const {header, validate} = vm.runInNewContext(source + "\n;({header: toolkitAvifHeader, validate: toolkitAvifValidate});", {});
const bytes = (...values) => Buffer.concat(values.map(value => Buffer.isBuffer(value) ? value : Buffer.from(value)));
const uint = value => {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32BE(value);
  return buffer;
};
const box = (type, ...contents) => {
  const content = bytes(...contents);
  return bytes(uint(content.length + 8), type, content);
};
const ftyp = (major, ...compatible) => box("ftyp", major, uint(0), ...compatible);
const dimensions = (width, height) => box("ispe", uint(0), uint(width), uint(height));
const meta = (...items) => box("meta", uint(0), box("iprp", box("ipco", ...items)));
const view = data => new DataView(data.buffer, data.byteOffset, data.byteLength);
const limit = (width, height) => {
  if (!width || !height || width > 32768 || height > 32768 || width * height > 80_000_000) throw Error("Image dimensions");
};

test("AVIF magic recognizes major and compatible brands without trusting a file extension", () => {
  assert.equal(header(view(ftyp("avif", "mif1"))), true);
  assert.equal(header(view(ftyp("mif1", "mif1", "avif"))), true);
  assert.equal(header(view(ftyp("avis", "msf1"))), true);
  assert.equal(header(view(ftyp("mif1", "heic"))), false);
  assert.equal(header(view(bytes("fake avif magic"))), false);
  assert.equal(header(view(ftyp("avif", "mif1").subarray(0, 12))), false);
});

test("AVIF metadata preflight validates all declared extents before image decode", async () => {
  const sizes = [];
  const image = new Blob([ftyp("avif", "mif1"), box("mdat", Buffer.alloc(4096)), meta(dimensions(24, 16), dimensions(16, 8))]);
  await validate(image, (width, height) => sizes.push([width, height]));
  assert.deepEqual(sizes, [[24, 16], [16, 8]]);
  for (const extent of [dimensions(0, 20), dimensions(40000, 50), dimensions(10000, 10000)]) {
    await assert.rejects(() => validate(new Blob([ftyp("avif"), meta(extent)]), limit), /Image dimensions/u);
  }
});

test("AVIF metadata rejects invalid layout, unsupported brand and missing extents", async () => {
  await assert.rejects(() => validate(new Blob([ftyp("heic"), meta(dimensions(24, 16))]), limit), /AVIF-Kopf/u);
  await assert.rejects(() => validate(new Blob([ftyp("avif"), box("mdat", "ispe fake")]), limit), /Bildgröße/u);
  await assert.rejects(() => validate(new Blob([ftyp("avif"), box("meta", uint(0), uint(100), "iprp")]), limit), /Dateistruktur/u);
  await assert.rejects(() => validate(new Blob([ftyp("avif"), meta(box("ispe", uint(0)))]), limit), /AVIF-Größe/u);
});
