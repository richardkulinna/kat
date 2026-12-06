import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import {patchToolkitDownloadProgress} from "./cloudflare-download-progress.mjs";

// The deployed module can also be supplied here to verify all adapter anchors and routes.
const fixture = `const root = "/toolkit/updates/", siteOrigin = "https://tools.kulinna.art", limit = 24 * 1024 * 1024;
const assetNames = tag => ["kulinna-ui-v8.html.gz", "Kulinna-Toolkit-" + tag.slice(1) + "-Setup-win-x64.exe", "kulinna-toolkit.html"];
const assetKey = (tag,name) => "release:" + tag + ":" + name;
const currentRelease = env => env.KT_STORE.get("release:latest", "json");
const currentBrowserTag = async () => "v0.33.0";
const currentWindowsSetup = async () => ({tag:"v0.34.0",browser_download_url:root+"v0.34.0/"+assetNames("v0.34.0")[1]});
const json = (request,value,status) => Response.json(value,{status});
const page = (request,name,body) => new Response(body,{headers:{"content-type":"text/html"}});
async function servePublic(request, env, url) {
  const {pathname:path} = url;
  if (path === root) {
    const latest = await currentRelease(env);
    const setup = await currentWindowsSetup(env, latest);
    const browserTag = await currentBrowserTag(env, latest);
    return page(request,"Toolkit-Updates",\`<h1>Kulinna Toolkit</h1><div class="actions"><a class="primary" href="\${setup.browser_download_url}">Windows-Setup \${setup.tag.slice(1)}</a><a class="secondary" href="/toolkit/studio/">Im Browser öffnen \${browserTag.slice(1)}</a><a class="secondary" href="\${root+browserTag+"/kulinna-toolkit.html"}" download>HTML-Datei \${browserTag.slice(1)}</a></div>\`);
  }
  if (path === "/toolkit/studio/") return serveAsset(request,env,"v0.33.0","kulinna-toolkit.html",true);
  const [tag,name] = path.slice(root.length).split("/");
  return serveAsset(request,env,tag,name);
}
async function serveAsset(request,env,tag,name,studio=false) {
  const {value,metadata} = await env.KT_STORE.getWithMetadata(assetKey(tag,name),{type:"stream"});
  if (!value || !metadata) return json(request,null,404);
  const headers = {"content-type":studio?"text/html; charset=utf-8":name.endsWith(".gz")?"application/gzip":"application/octet-stream",
    "content-length":String(metadata.size),"cache-control":studio?"no-cache":"public, max-age=31536000, immutable",
    "x-content-type-options":"nosniff","content-security-policy":"frame-ancestors 'none'","referrer-policy":"no-referrer"};
  if (!studio && !name.endsWith(".gz")) headers["content-disposition"] = \`attachment; filename="\${name}"\`;
  return new Response(request.method === "HEAD" ? null : value,{headers});
}
export function withToolkit() { return {fetch(request,env){return servePublic(request,env,new URL(request.url));}}; }
`;

// Node tests also enforce the byte count that workerd's FixedLengthStream supplies to the HTTP server.
globalThis.FixedLengthStream ??= class extends TransformStream {
  constructor(length) {
    let total = 0;
    super({transform(value, controller) {
      total += value.byteLength;
      if (total > length) throw new Error("Response exceeds fixed length");
      controller.enqueue(value);
    }, flush() { if (total !== length) throw new Error("Response is shorter than its fixed length"); }});
  }
};

const source = process.env.KULINNA_TOOLKIT_WORKER_FIXTURE
  ? await readFile(process.env.KULINNA_TOOLKIT_WORKER_FIXTURE, "utf8") : fixture;
const {withToolkit} = await import("data:text/javascript;base64," + Buffer.from(patchToolkitDownloadProgress(source)).toString("base64"));
const adapter = withToolkit({fetch: () => new Response(null,{status:404})}, () => false);
const url = "https://tools.kulinna.art/toolkit/updates/";
const setup = "v0.34.0/Kulinna-Toolkit-0.34.0-Setup-win-x64.exe";
const data = Uint8Array.from({length:64}, (_,index) => index === 0 ? 77 : index === 1 ? 90 : index);
const digest = "sha256:" + "a".repeat(64);
const etag = '"' + digest + '"';

function send({method = "GET", headers, path = setup, metadata = {size:data.byteLength,digest}} = {}) {
  const state = {reads:0, cancels:0};
  const request = new Request(path.startsWith("/") ? new URL(path,url) : url+path, {method,headers});
  const response = adapter.fetch(request,{KT_STORE:{
    get: async key => key === "release:latest" ? {tag_name:"v0.33.0",assets:[]} : key === "release:windows-setup" ? {tag_name:"v0.34.0"} : null,
    getWithMetadata: async key => {
      state.reads++;
      const size = key.endsWith(".exe") ? metadata.size : 5;
      const content = key.endsWith(".exe") ? data : new TextEncoder().encode("hello");
      let position = 0;
      const value = new ReadableStream({pull(controller) {
        if (position === content.length) return controller.close();
        const end = Math.min(content.length, position + 7);
        controller.enqueue(content.subarray(position, end));
        position = end;
      }, cancel() { state.cancels++; }}, {highWaterMark:0});
      return {value, metadata:{size, digest:metadata.digest}};
    },
  }});
  return {response,state};
}

test("ordinary Setup download keeps its attachment, exact bytes and range discovery", async () => {
  const reply = await send().response;
  assert.equal(reply.status, 200);
  assert.equal(reply.headers.get("content-length"), String(data.byteLength));
  assert.equal(reply.headers.get("content-disposition"), 'attachment; filename="Kulinna-Toolkit-0.34.0-Setup-win-x64.exe"');
  assert.equal(reply.headers.get("accept-ranges"), "bytes");
  assert.equal(reply.headers.get("etag"), etag);
  assert.equal(reply.headers.get("x-content-type-options"), "nosniff");
  assert.match(reply.headers.get("cache-control"), /no-transform/);
  assert.deepEqual(new Uint8Array(await reply.arrayBuffer()), data);
  const {response,state} = send({method:"HEAD",headers:{range:"bytes=0-31"}});
  const head = await response;
  assert.equal(head.status,200);
  assert.equal(head.headers.get("content-length"),String(data.length));
  assert.equal(head.headers.get("accept-ranges"),"bytes");
  assert.equal(await head.text(),"");
  assert.equal(state.cancels,1);
});

test("resumes, suffix requests and bounded slices return correct 206 bytes", async () => {
  for (const [range,start,end] of [["bytes=4-27",4,27],["bytes=22-",22,63],["bytes=-12",52,63],["bytes=1-99999999999",1,63],["bytes=-999",0,63]]) {
    const {response,state}=send({headers:{range,"if-range":etag}});
    const reply=await response;
    assert.equal(reply.status,206);
    assert.equal(reply.headers.get("content-range"),`bytes ${start}-${end}/${data.length}`);
    assert.equal(reply.headers.get("content-length"),String(end-start+1));
    assert.equal(reply.headers.get("etag"),etag);
    assert.deepEqual(new Uint8Array(await reply.arrayBuffer()),data.subarray(start,end+1));
    assert.equal(state.cancels,1);
  }
});

test("stale validators cannot splice releases, unsatisfiable and unsupported ranges are safe", async () => {
  for (const range of ["bytes=100-", "bytes=12-1", "bytes=-0"]) {
    const reply=await send({headers:{range}}).response;
    assert.equal(reply.status,416);
    assert.equal(reply.headers.get("content-range"),"bytes */64");
    assert.equal(reply.headers.get("content-disposition"),null);
    assert.equal(await reply.text(),"");
  }
  for (const headers of [{range:"bytes=1-2,3-4"},{range:"bytes=10-", "if-range":'"stale"'},{range:"bytes=10-", "if-range":`W/${etag}`}]) {
    const reply=await send({headers}).response;
    assert.equal(reply.status,200);
    assert.deepEqual(new Uint8Array(await reply.arrayBuffer()),data);
  }
  const cached=await send({headers:{"if-none-match":`"other", W/${etag}`,range:"bytes=6-12"}}).response;
  assert.equal(cached.status,304);
  assert.equal(cached.headers.get("etag"),etag);
  assert.equal(await cached.text(),"");
});

test("update page announces actual size and keeps the original download URL, other routes stay stable", async () => {
  const setupPage=send({path:"",metadata:{size:11_150_848,digest}});
  const html=await (await setupPage.response).text();
  assert.match(html,/href="\/toolkit\/updates\/v0\.34\.0\/Kulinna-Toolkit-0\.34\.0-Setup-win-x64\.exe"/);
  assert.match(html,/Windows-Setup 0\.34\.0 · 11,2 MB/);
  assert.match(html,/Downloadmanager deines Browsers/);
  assert.equal(setupPage.state.reads,1);
  assert.equal(setupPage.state.cancels,1);
  const browser=await send({path:"/toolkit/studio/",headers:{range:"bytes=2-"}}).response;
  assert.equal(browser.status,200);
  assert.equal(browser.headers.get("cache-control"),"no-cache");
  assert.equal(browser.headers.has("accept-ranges"),false);
  assert.equal(await browser.text(),"hello");
  const update=await send({path:"v0.26.0/kulinna-ui-v8.html.gz",headers:{range:"bytes=2-"}}).response;
  assert.equal(update.status,200);
  assert.equal(update.headers.get("content-type"),"application/gzip");
  assert.equal(update.headers.has("accept-ranges"),false);
  assert.equal(await update.text(),"hello");
});
