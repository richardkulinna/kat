import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox"]});
try{
  const p=await browser.newPage();
  const url="https://tools.kulinna.art/toolkit/studio/";
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  const html=readFileSync(process.argv[2]);
  await p.route("**/*",route=>route.request().url()===url?route.fulfill({body:html,contentType:"text/html; charset=utf-8"}):route.abort());
  await p.addInitScript(()=>{if(top===window)localStorage.setItem("kulinna-tour-v1","done")});
  p.setDefaultTimeout(15000);
  await p.goto(url+"#app=documents");
  await p.locator("#home-workspace[data-docs-explorer]").waitFor();
  await p.evaluate(async()=>{
    const db=await new Promise(resolve=>{const r=indexedDB.open("kulinna-toolkit");r.onsuccess=()=>resolve(r.result)});
    const tx=db.transaction("documents","readwrite");
    for(const id of ["one","two"])tx.objectStore("documents").add({id,filename:id+".txt",title:id,workspace:"text",modified:Date.now(),folder:"",saveDestination:"library",blob:new Blob([id])},id);
    await new Promise(resolve=>tx.oncomplete=resolve);
    db.close();document.dispatchEvent(new Event("kulinna:archive-changed"));
  });
  const doc=p.locator('[data-toolkit-selectable-file="one"] .home-document-open');
  for(const key of ["Delete","Backspace","Control+Backspace"]){
    await doc.click();
    await p.keyboard.press(key);
    await doc.waitFor({state:"detached"});
    await p.locator('#home-trash-list [data-id="one"]').waitFor({state:"attached"});
    await p.keyboard.press("Control+z");
    await doc.waitFor();
    await p.keyboard.press(key==="Delete"?"Control+y":"Control+Shift+z");
    await doc.waitFor({state:"detached"});
    await p.locator('#home-trash-list [data-id="one"]').waitFor({state:"attached"});
    await p.keyboard.press("Control+z");
    await doc.waitFor();
  }
  assert.equal(await p.locator("dialog:modal").count(),0);
  const filter=p.locator("#home-filter");
  await filter.click();
  await p.keyboard.type("drei");
  await p.keyboard.press("Control+a");
  await p.keyboard.press("Backspace");
  await p.keyboard.press("Control+z");
  assert.equal(await filter.inputValue(),"drei");
  await filter.fill("");
  await filter.blur();
  const smooth=()=>p.evaluate(()=>document.documentElement.hasAttribute("data-toolkit-smooth-scroll"));
  assert.equal(await smooth(),true);
  await p.locator("#at-rail [data-go=toolkit-options]").click();
  await p.locator('[name=smoothScroll]').evaluate(el=>el.click());
  await p.locator('#toolkit-preferences [type=submit]').click();
  await p.locator('#toolkit-preferences').waitFor({state:"hidden"});
  assert.equal(await smooth(),false);
  await p.keyboard.press("Control+z");
  assert.equal(await smooth(),true);
  await p.keyboard.press("Control+y");
  assert.equal(await smooth(),false);
  for(const area of ["writer","text"]){
    await p.evaluate(a=>location.hash="app="+a+"&editor=1",area);
    const editor=p.locator((area==="writer"?".writer-paper .ProseMirror":"#editor .cm-content")+":visible").first();
    await editor.click();
    await p.keyboard.type(area);
    await p.keyboard.press("Shift+ArrowLeft");
  }
  for(const index of [0,1,0,1]){
    await p.locator(".global-document-tab [role=tab]").nth(index).click();
    const editor=p.locator((index===0?".writer-paper .ProseMirror":"#editor .cm-content")+":visible").first();
    assert.ok(await editor.evaluate(el=>el.contains(document.activeElement)));
    await p.keyboard.type("X");
    assert.ok((await editor.innerText()).includes(index===0?"writeX":"texX"));
  }
  assert.deepEqual(errors,[]);
  console.log("Trash, restore, redo, smooth scroll defaults and settings history passed");
}finally{await browser.close()}
