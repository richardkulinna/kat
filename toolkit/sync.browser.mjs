// node toolkit/sync.browser.mjs /path/to/assembled-toolkit.html
// Inject a test-only reference into a private, in-memory copy of the bundle.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const source=readFileSync(process.argv[2],"utf8");
const anchor="const sync74 = (() => {";
assert.equal(source.split(anchor).length,2);
const html=source.replace(anchor,"const sync74 = globalThis.__testSync74 = (() => {");
const url="https://tools.kulinna.art/toolkit/studio/";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox"]});
const errors=[];
async function tab(context){
  const page=await context.newPage();
  page.on("pageerror",error=>errors.push(error.message));
  await page.route("**/*",route=>route.request().url()===url?
    route.fulfill({body:html,contentType:"text/html; charset=utf-8"}):route.abort());
  await page.goto(url,{timeout:60000});
  return page;
}
const call=(page,method,...args)=>page.evaluate(([method,args])=>globalThis.__testSync74[method](...args),[method,args]);
const flip=value=>(value[0]==="A"?"B":"A")+value.slice(1);
try{
  const c1=await browser.newContext(),c2=await browser.newContext();
  const [a,b]=await Promise.all([tab(c1),tab(c2)]);
  const candidates=await Promise.all(Array.from({length:5},()=>call(a,"identity")));
  const first=candidates[0],second=await call(b,"identity");
  assert.ok(candidates.every(c=>c.id===first.id));
  assert.notEqual(first.id,second.id);
  const fingerprint=card=>createHash("sha256").update(Buffer.from(card.sign,"base64")).update(Buffer.from(card.exchange,"base64")).digest("hex");
  assert.equal(first.id,fingerprint(first));
  assert.deepEqual(await call(b,"verifyCard",first),first);
  await a.reload({timeout:60000});
  assert.deepEqual(await call(a,"identity"),first);
  const locked=await a.evaluate(async()=>{
    const db=await new Promise((ok,no)=>{
      const r=indexedDB.open("kulinna.sync74.keys");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);
    });
    try{
      const data=await new Promise((ok,no)=>{
        const req=db.transaction("devices").objectStore("devices").get("local");
        req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
      });
      return Promise.all([data.signingKey,data.exchangeKey].map(async key=>{
        if(key.type!=="private"||key.extractable)return false;
        try{await crypto.subtle.exportKey("jwk",key);return false}catch{return true}
      }));
    }finally{db.close()}
  });
  assert.deepEqual(locked,[true,true]);
  const payload={project:"Vertraulicher Projekttext 🔐",version:7,changes:[{title:"Grüße",tags:["a","b"]}]};
  const packet=await call(a,"pack",second,payload);
  const wire=JSON.parse(packet);
  assert.ok(!packet.includes(payload.project));
  assert.notEqual(wire.ciphertext,JSON.parse(await call(a,"pack",second,payload)).ciphertext);
  assert.deepEqual(await call(b,"unpack",packet),{sender:first,payload});
  assert.deepEqual(await call(a,"unpack",await call(b,"pack",first,payload)),{sender:second,payload});
  await assert.rejects(call(a,"unpack",packet),/anderen Gerät/);
  const swap={...first,exchange:second.exchange};
  swap.id=fingerprint(swap);
  for(const card of [{...first,id:flip(first.id)}, {...first,proof:flip(first.proof)},swap,
    {...first,sign:second.sign},{...first,extra:true},{...first,v:2},{...first,exchange:"AA=="}]){
    await assert.rejects(call(b,"verifyCard",card));
    await assert.rejects(call(b,"pack",card,payload));
  }
  for(const field of ["ciphertext","iv","salt","signature"]){
    await assert.rejects(call(b,"unpack",JSON.stringify({...wire,[field]:flip(wire[field])})),/Paketsignatur/);
  }
  for(const patch of [{v:2},{sender:second},{recipient:first.id},{unexpected:1},{sender:swap},{signature:""}]){
    await assert.rejects(call(b,"unpack",JSON.stringify({...wire,...patch})));
  }
  await assert.rejects(call(a,"pack",second,[]));
  await call(b,"destroy");
  assert.notEqual((await call(b,"identity")).id,second.id);
  await assert.rejects(call(b,"unpack",packet),/anderen Gerät/);
  assert.deepEqual(await call(a,"identity"),first);
  assert.deepEqual(errors,[]);
  console.log("Sync 0.74 · isolated identities, concurrent creation, reload, private keys, bidirectional exchange, tampering, wrong recipient and device reset passed");
}finally{await browser.close()}
