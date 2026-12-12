import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:1366,height:800},reducedMotion:"reduce"});
 const errors=[];
 page.on("pageerror",error=>{errors.push(error.message);console.log(error.message)});
 const site="https://tools.kulinna.art/toolkit/studio/";
 const body=readFileSync(process.argv[2]);
 await page.route("**/*",route=>route.request().url().startsWith(site)?
   route.fulfill({body,contentType:"text/html; charset=utf-8"}):route.abort());
 await page.addInitScript(()=>{ if(window===window.top)localStorage.setItem("kulinna-tour-v1","done"); });
 await page.goto(site);
 page.setDefaultTimeout(5000);
 await page.locator('#at-rail [data-go=toolkit-options]').click();
 await page.locator('#toolkit-pref-tab-files').click();
 const panel=page.locator("#kt-check75");
 const run=panel.locator("#kt-check75-run"),download=panel.locator("#kt-check75-download");
 assert.ok(await download.isHidden());
 async function check() {
   await run.click();
   await download.waitFor();
   const [file]=await Promise.all([page.waitForEvent("download"),download.click()]);
   const report=JSON.parse(readFileSync(await file.path(),"utf8"));
   assert.deepEqual(Object.keys(report),["environment","settings","database","restore","history","quota","persistence"]);
   assert.doesNotMatch(JSON.stringify(report),/secret|\.txt|Prüfung|private/);
   console.log(report);
   return report;
 }
 const result=await check();
 assert.equal(result.settings,"ok");
 assert.equal(result.database,"ok");
 assert.equal(result.restore,"ok");
 assert.equal(result.environment,"browser");
 assert.equal(result.history,"empty");
 const fixture=async present=>page.evaluate(present=>new Promise((resolve,reject)=>{
   const open=indexedDB.open("kulinna-toolkit");
   open.onsuccess=()=>{
     const db=open.result,tx=db.transaction("decks","readwrite"),store=tx.objectStore("decks");
     const documentKey="shared:writer:private",id="secret";
     const probe=store.count(IDBKeyRange.bound("kt-check75:","kt-check75:\uffff"));
     store.put({documentKey,id,created:Date.now(),title:"secret.txt"},"document-versions:v1:index:"+documentKey+":"+id);
     if(present)store.put({data:"private"},"document-versions:v1:history:"+documentKey+":"+id);
     tx.oncomplete=()=>{db.close();resolve(probe.result===0&&!Object.keys(localStorage).some(k=>k.startsWith("kt-check75:")));};
     tx.onabort=()=>reject(tx.error);
   };
 }),present);
 assert.ok(await fixture(false));
 assert.equal((await check()).history,"incomplete");
 assert.ok(await fixture(true));
 await page.setViewportSize({width:390,height:760});
 await page.evaluate(()=>{
   const set=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){
     if(key.startsWith("kt-check75:"))throw new DOMException("secret.txt","QuotaExceededError");
     return set.call(this,key,value);
   };
 });
 const last=await check();
 assert.equal(last.history,"present");
 assert.equal(last.settings,"full");
 assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 assert.ok(await fixture(true));
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
