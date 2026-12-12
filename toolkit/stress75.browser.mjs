// node stress75.browser.mjs kulinna-toolkit.html [templates|recovery|windows]
// Linux Chromium only. Does not exercise Windows/WebView2 window positions,
// native file handles, installer, updater, OS reboot or power loss.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox"]});
const site="https://tools.kulinna.art/toolkit/studio/";
const html=readFileSync(process.argv[2]||"kulinna-toolkit.html");
const errors=[];
async function setup(){
  const c=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  c.setDefaultTimeout(10000);
  await c.route("**/*",route=>route.request().url()===site?route.fulfill({body:html,contentType:"text/html; charset=utf-8"}):route.abort());
  await c.addInitScript(()=>{if(top===window&&location.origin==="https://tools.kulinna.art")localStorage.setItem("kulinna-tour-v1","done")});
  c.on("page",p=>p.on("pageerror",e=>errors.push(e.message)));
  return c;
}
async function open(c,hash=""){
  const p=await c.newPage();
  await p.goto(site+hash,{waitUntil:"domcontentloaded",timeout:30000});
  await p.locator("#at-rail .kt-rail-divider").first().waitFor();
  return p;
}
async function report(p){
  return p.evaluate(()=>[location.hash,document.body.dataset.activeWorkspace,...[...document.querySelectorAll("dialog:modal,.global-document-tab,.toast")].filter(e=>e.getBoundingClientRect().width).map(e=>e.innerText.slice(0,100))]);
}
async function templates(){
  const c=await setup();
  const p=await open(c,"#app=documents");
  await p.locator("#docs-template").click();
  const areas=await p.locator("#template-area").evaluate(el=>[...el.options].map(o=>o.value).filter(Boolean));
  const checked=[];
  for(const area of areas){
    async function gallery(){
      if(!await p.locator("#template-library").isVisible())await p.locator("#home-template-gallery").evaluate(el=>el.click());
      await p.locator("#template-area").selectOption(area);
      await p.locator('.template-quick[data-template-area="'+area+'"]').first().waitFor();
    }
    await gallery();
    const ids=await p.locator(".template-quick").evaluateAll(els=>els.map(e=>e.dataset.templateId));
    for(const id of ids){
      try{
        await gallery();
        const tabs=p.locator(".global-document-tab:visible");
        const before=await tabs.count();
        await p.locator('.template-quick[data-template-id="'+id+'"]').click();
        await p.locator("#template-library").waitFor({state:"hidden"});
        await p.waitForFunction(a=>document.body.dataset.activeWorkspace===a,area);
        if(area!=="references")await tabs.nth(before).waitFor();
        const selector={writer:".writer-paper .ProseMirror",slides:"#slides-stage .slide-object",data:"#data-workspace .data-grid-cell",text:"#editor .cm-content",references:"#refs-records [data-ref-source]",pdf:"#pdf-workspace canvas",motion:"#motion-workspace canvas",invoice:"#invoice-workspace",design:"#design-workspace"}[area];
        await p.locator(selector+":visible").first().waitFor();
        checked.push(id);
        console.log("Opened",id);
      }catch(e){console.error("Template",id,await report(p));throw e;}
    }
  }
  assert.ok(checked.length>=42);
  assert.equal(checked.length,new Set(checked).size);
  console.log(checked.length,"templates in",areas.length,"areas");
  await c.close();
}
async function main(){
  const mode=process.argv[3];
  assert.ok(!mode||["templates","recovery","windows"].includes(mode));
  if(!mode||mode==="templates")await templates();
  if(!mode||mode==="recovery"||mode==="windows")await recovery(mode);
  assert.deepEqual(errors,[]);
}
try{await main()}finally{await browser.close()}
async function recovery(mode){
  const c=await setup();
  await c.grantPermissions(["clipboard-read","clipboard-write"],{origin:site});
  const p=await open(c,"#app=text&editor=1");
  const quick=mode==="windows";
  const editor="#editor .cm-content:visible";
  const code=p=>p.locator(editor).first();
  const tabs=p=>p.locator(".global-document-tab:visible [role=tab]");
  const tab=(p,name)=>tabs(p).filter({hasText:name}).first();
  const hash=s=>createHash("sha256").update(s).digest("hex");
  const source="ANFANG\n"+"Zwischenstand mit Unicode äöü und 🌼. ".repeat(3).concat("\n").repeat(quick?3:40000)+"ENDE";
  const expected="KOPF"+source+"FUSS";
  const buffer=Buffer.from(source);
  const started=Date.now();
  await code(p).waitFor();
  await p.locator("#file-input").setInputFiles({name:"Quelle.txt",mimeType:"text/plain",buffer});
  await tab(p,"Quelle").waitFor();
  await code(p).getByText("ANFANG",{exact:true}).waitFor();
  console.log("Imported",buffer.length,"bytes in",Date.now()-started,"ms");
  await code(p).focus();
  await p.keyboard.press("Control+Home");
  await p.keyboard.insertText("KOPF");
  await p.keyboard.press("Control+End");
  await p.keyboard.insertText("FUSS");
  await code(p).getByText("ENDEFUSS",{exact:true}).waitFor();
  const writer=".writer-paper .ProseMirror:visible";
  if(!quick){
    await p.evaluate(()=>location.hash="app=writer&editor=1");
    await p.locator(writer).first().click();
    await p.keyboard.insertText("Schreibprobe75");
    const writerTab=tabs(p).last();
    for(let i=0;i<3;i++){
      await tab(p,"Quelle").click();
      await code(p).getByText("ENDEFUSS",{exact:true}).waitFor();
      await writerTab.click();
      await p.locator(writer).first().getByText("Schreibprobe75").first().waitFor();
    }
    await tab(p,"Quelle").click();
  }
  const verify=async(p,expected)=>{
    await p.bringToFront();
    await code(p).focus();
    await p.keyboard.press("Control+a");
    await p.evaluate(()=>navigator.clipboard.writeText("unused"));
    await p.keyboard.press("Control+c");
    await p.waitForFunction(async()=>await navigator.clipboard.readText()!=="unused");
    const result=await p.evaluate(()=>navigator.clipboard.readText());
    assert.equal(hash(result),hash(expected),"Unexpected full Code text "+result.length+" vs "+expected.length);
    await p.keyboard.press("Control+Home");
  };
  await verify(p,expected);
  if(!quick)console.log("All Code bytes after three switches to Write and back",hash(expected));
  const saved=async p=>p.evaluate(async()=>{
    const db=await new Promise((ok,fail)=>{const r=indexedDB.open("kulinna-toolkit");r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)});
    const items=await new Promise((ok,fail)=>{const r=db.transaction("decks").objectStore("decks").getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)});
    db.close();
    return items.filter(v=>v.slot||v.originalId).map(v=>[v.slot||v.title,v.rows?.length||v.data?.text?.slice?.(0,20),v.data?.text?.slice?.(-10)]);
  });
  const waitSave=async(p,marker)=>{
    const start=Date.now();
    for(;;){
      const rows=await saved(p);
      if(rows.some(r=>r[1]?.toString().startsWith(marker)))return rows;
      assert.ok(Date.now()-start<12000,"Missing save "+JSON.stringify(rows));
      await p.waitForTimeout(250);
    }
  };
  console.log("Snapshot",await waitSave(p,"KOPF"));
  async function crash(page){
    const cdp=await c.newCDPSession(page);
    const crashed=page.waitForEvent("crash");
    void cdp.send("Page.crash").catch(()=>{});
    await crashed;
    await page.close();
  }
  let q=p;
  try{
    if(!quick){
      await crash(p);
      q=await open(c);
      await tab(q,"Quelle").waitFor();
      await tab(q,"Quelle").click();
      await verify(q,expected);
      await tabs(q).filter({hasNotText:"Quelle"}).last().click();
      await q.locator(writer).first().getByText("Schreibprobe75").first().waitFor();
      await tab(q,"Quelle").click();
      console.log("Chromium renderer crash: Code and Write restored");
    }
    const second=await open(c);
    await second.waitForTimeout(1000);
    console.log("Second window",await report(second));
    if(!(await code(second).isVisible())){
      await second.evaluate(()=>location.hash="app=text&editor=1");
      await code(second).waitFor();
    }else await tab(second,"Quelle").click();
    await code(second).focus();
    await second.keyboard.press("Control+Home");
    await second.keyboard.insertText("FENSTER2");
    console.log("Second save",await waitSave(second,"FENSTER2"));
    await q.bringToFront();
    await code(q).focus();
    await q.keyboard.press("Control+Home");
    await q.keyboard.insertText("FENSTER1");
    const rows=await waitSave(q,"FENSTER1");
    console.log("Shared storage",rows);
    const lost=!rows.some(r=>String(r[1]).startsWith("FENSTER2"));
    await verify(q,"FENSTER1"+expected);
    await crash(second);
    await crash(q);
    q=await open(c);
    await tab(q,"Quelle").waitFor();
    const seen=new Set();
    for(const entry of await tabs(q).all()){
      await entry.click();
      if(await code(q).isVisible()){
        await code(q).focus();
        await q.keyboard.press("Control+Home");
        const line=await code(q).locator(".cm-line").first().innerText();
        console.log("Recovered first line",line.slice(0,30));
        for(const marker of ["FENSTER1","FENSTER2"])if(line.startsWith(marker))seen.add(marker);
      }
    }
    assert.ok(!lost,"Second window's saved snapshot lost after first window wrote");
    assert.equal(seen.size,2,"Both windows must survive restart");
    await c.close();
  }catch(e){if(!q.isClosed())console.error("Recovery",await report(q),await saved(q));throw e;}
}
