import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
try {
 const p=await browser.newPage({viewport:{width:1280,height:740},reducedMotion:"reduce"});
 const errors=[];
 p.on("pageerror",error=>{errors.push(error.message);console.log(error.message)});
 const site="https://tools.kulinna.art/toolkit/studio/";
 const body=readFileSync(process.argv[2],"utf8").replace('trigger.id="refs-audit";','trigger.id="refs-audit";window.testReview91={writeEditor:()=>writeEditor(),fa,dl};');
 let requests=0;
 await p.route("**/*",route=>{
   if(route.request().url().startsWith(site))return route.fulfill({body,contentType:"text/html; charset=utf-8"});
   if(route.request().url().startsWith("https://api.crossref.org/works/")){
     requests++;
     return route.fulfill({json:{message:{DOI:"10.1234/abc","updated-by":[{type:"retraction",DOI:"10.1234/note"}]}}});
   }
   return route.abort();
 });
 await p.addInitScript(()=>{ if(window===window.top)localStorage.setItem("kulinna-tour-v1","done"); });
 await p.goto(site+"#app=writer&editor=1");
 p.setDefaultTimeout(15000);
 await p.locator("#writer-workspace .ProseMirror:visible").first().waitFor();
 await p.evaluate(()=>location.hash="app=references");
 const open=p.locator("#refs-audit"), modal=p.locator("#refs-audit-dialog");
 await open.click();
 const [zip]=await Promise.all([p.waitForEvent("download"),modal.getByText("Browser-Erweiterung laden").click()]);
 assert.equal(readFileSync(await zip.path()).toString("ascii",0,2),"PK");
 await p.keyboard.press("Escape");
 await p.locator("#refs-import-file").setInputFiles({name:"quelle.ris",mimeType:"application/x-research-info-systems",buffer:Buffer.from("TY  - JOUR\r\nTI  - Seestadt\r\nAU  - Wolff, Nora\r\nPY  - 2022\r\nDO  - 10.1234/abc\r\nER  - \r\n")});
 await p.locator("#refs-records [data-ref-source]").first().waitFor();
 await p.locator("#refs-records [data-ref-source]").first().click();
 await p.locator("#refs-write83").click();
 await p.locator(".writer-citation:visible").first().waitFor();
 await p.evaluate(async()=>{
   const {fa,dl,writeEditor}=testReview91,src=fa()[0],editor=writeEditor();
   await dl({...src,id:"second91",csl:{...src.csl,id:"second91"}});
   editor.commands.insertContentAt(editor.state.doc.content.size,[{type:"paragraph",content:[{type:"text",text:"[Quelle fehlt]"}]},{type:"bibliography"}]);
 });
 await p.locator(".writer-bibliography p:visible").first().click();
 await modal.getByText("Zum Zitat 1").click();
 await p.locator("#writer-menu-references").click();
 await p.locator("#writer-review91").click();
 await modal.getByText(/Offener Verweis/).first().waitFor();
 await modal.getByText("Zum Quellenverzeichnis").click();
 await p.locator(".writer-bibliography p:visible").first().click();
 await modal.locator("summary").first().click();
 p.on("dialog", d=>d.accept());
 await modal.getByText("Eintrag 2 mit Auswahl zusammenführen").first().click();
 await modal.getByText(/Zusammenführung rückgängig/).waitFor();
 assert.equal(await p.evaluate(()=>testReview91.fa().length),1);
 await modal.getByText(/Zusammenführung rückgängig/).click();
 await modal.locator("summary").first().waitFor();
 assert.equal(await p.evaluate(()=>testReview91.fa().length),2);
 assert.deepEqual(errors,[]);
 console.log("Bibliography, back-link, submission check, merge and undo passed");
} finally { await browser.close(); }
