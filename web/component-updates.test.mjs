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

const examplePatch = {from:"0.80.0",size:9,sha:"a".repeat(64),baseSha:"b".repeat(64)};
const release = {version:"0.82.0",bridge:5,compatibleBridges:[4],fullSha:"c".repeat(64),htmlSha:"d".repeat(64),
  fullSize:900,htmlSize:1900,patches:[examplePatch,{...examplePatch,from:"0.81.0"}]};
const v1 = {"X-Toolkit-Protocol":"1","X-Toolkit-Bridge":"5","X-Toolkit-From":"0.80.0"};
function manifestRequest(headers, {data=release,get=()=>null,method="GET"}={}) {
  const request = new Request("https://tools.kulinna.art/toolkit/components/v0.82.0/manifest.json",{method,headers});
  const kv = {
    get,
    getWithMetadata(key) {
      assert.equal(key,"component:v0.82.0:manifest.json");
      return {value:new Blob([JSON.stringify(data)]).stream()};
    }
  };
  return withComponentUpdates({}).fetch(request,{KT_COMPONENTS:kv});
}

test("legacy manifests stay intact and negotiated manifests isolate baselines", async () => {
  const legacy = await manifestRequest({});
  assert.deepEqual(await legacy.json(),release);
  assert.match(legacy.headers.get("vary"),/X-Toolkit-Protocol/);
  const response = await manifestRequest(v1);
  assert.match(response.headers.get("cache-control"),/no-store/);
  assert.match(response.headers.get("vary"),/X-Toolkit-From/);
  const result = await response.json();
  assert.deepEqual(result.patches,[examplePatch]);
  assert.equal(result.bridge,5);
  assert.equal(result.htmlSha,release.htmlSha);
  const other = await (await manifestRequest({...v1,"X-Toolkit-Bridge":"4","X-Toolkit-From":"0.81.0"})).json();
  assert.equal(other.bridge,4);
  assert.deepEqual(other.patches,[release.patches[1]]);
  const head = await manifestRequest(v1,{method:"HEAD"});
  assert.equal(head.body,null);
  assert.equal(head.headers.get("content-length"),response.headers.get("content-length"));
});

test("reject unknown hosts, downgrades, invalid versions and corrupt release identities", async () => {
  for (const from of ["0.82.0","0.100.0","0.082.0","0.1.1/../","0.1.65536"]) {
    assert.equal((await manifestRequest({...v1,"X-Toolkit-From":from})).status,400);
  }
  assert.equal((await manifestRequest({...v1,"X-Toolkit-Bridge":"2"})).status,409);
  assert.equal((await manifestRequest(v1,{data:{...release,htmlSha:"invalid"}})).status,502);
  assert.equal((await manifestRequest(v1,{data:{...release,version:"0.83.0"}})).status,502);
});

test("overflow metadata can only offer a delta to the same verified release", async () => {
  const data = {...release,patches:[]};
  const entry = {...examplePatch,htmlSha:release.htmlSha};
  let key;
  const result = await (await manifestRequest(v1,{data,get:k=>{key=k;return {...entry,url:"unused"};}})).json();
  assert.equal(key,"component:v0.82.0:bridge5:from-0.80.0.json");
  assert.deepEqual(result.patches,[examplePatch]);
  for (const invalid of [{htmlSha:"0".repeat(64)},{from:"0.77.0"},{size:900},{sha:"bad"},{baseSha:"bad"}]) {
    const fallback = await (await manifestRequest(v1,{data,get:()=>({...entry,...invalid})})).json();
    assert.deepEqual(fallback.patches,[]);
    assert.equal(fallback.fullSha,release.fullSha);
  }
  const offline = await (await manifestRequest(v1,{data,get:()=>{throw new Error("Missing KV entry");}})).json();
  assert.deepEqual(offline.patches,[]);
});

test("native staging requires explicit client capability and fixed artifact identity", async () => {
  const nativeSetup = {size:87000000,sha:"8".repeat(64),commit:"f".repeat(40)};
  const data = {...release,nativeSetup:{...nativeSetup,url:"https://example.org/other.exe"}};
  const native = {...v1,"X-Toolkit-Native":"1"};
  const legacy = await (await manifestRequest(v1,{data})).json();
  assert.equal(legacy.nativeSetup,undefined);
  assert.deepEqual(legacy.patches,[examplePatch]);
  const response = await manifestRequest(native,{data});
  assert.match(response.headers.get("vary"),/X-Toolkit-Native/);
  assert.deepEqual((await response.json()).nativeSetup,nativeSetup);
  for (const invalid of [{size:0},{size:268435457},{commit:"main"},{sha:"abc"}]) {
    const broken = {...data,nativeSetup:{...nativeSetup,...invalid}};
    assert.equal((await manifestRequest(native,{data:broken})).status,502);
  }
  assert.equal((await (await manifestRequest(native)).json()).nativeSetup,undefined);
});
