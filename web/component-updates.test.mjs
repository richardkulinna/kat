import { test } from "node:test";
import assert from "node:assert/strict";
import { withComponentUpdates } from "./component-updates.mjs";

test("publishes only exact versioned component assets and keeps release routes untouched", async () => {
  const calls = [];
  const worker = withComponentUpdates({fetch: request => new Response(new URL(request.url).pathname)});
  const env = {
    KT_COMPONENTS: {
      getWithMetadata(key) {
        calls.push(key);
        if (!key.endsWith("manifest.json") && !key.endsWith("interface.gz")) return {value:null};
        const body = key.endsWith(".json") ? '{"version":"0.50.0"}' : "fixture";
        return {value:new Blob([body]).stream(), metadata:{size:body.length}};
      }
    }
  };
  const fetch = (path, method, bindings = env) => worker.fetch(new Request("https://tools.kulinna.art" + path, {method}), bindings);
  const flash = "/toolkit/components/v0.50.0/";
  const manifest = await fetch(flash + "manifest.json");
  assert.match(manifest.headers.get("content-type"), /^application\/json/u);
  assert.deepEqual(await manifest.json(), {version:"0.50.0"});
  const gzip = await fetch(flash + "interface.gz", "HEAD");
  assert.equal(gzip.headers.get("content-length"), "7");
  assert.equal(gzip.body, null);
  const missing = await fetch(flash + "from-0.49.0.gz");
  assert.equal(missing.status, 404);
  assert.equal(missing.headers.get("cache-control"), "no-store");
  assert.equal((await fetch(flash + "../manifest.json")).status, 404);
  assert.equal((await fetch(flash + "release.exe")).status, 404);
  assert.equal((await fetch(flash + "manifest.json", "POST")).status, 405);
  assert.equal((await fetch(flash + "manifest.json", "GET", {})).status, 404);
  assert.equal(await (await fetch("/toolkit/updates/windows.json")).text(), "/toolkit/updates/windows.json");
  assert.deepEqual(calls, [
    "component:v0.50.0:manifest.json", "component:v0.50.0:interface.gz", "component:v0.50.0:from-0.49.0.gz",
  ]);
});
