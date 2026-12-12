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
 const body=readFileSync(process.argv[2]);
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
 p.setDefaultTimeout(5000);
 await p.locator("#writer-workspace .ProseMirror:visible").first().waitFor();
 await p.evaluate(()=>location.hash="app=references");
 const open=p.locator("#refs-audit"), modal=p.locator("#refs-audit-dialog");
 await open.click();
 const [zip]=await Promise.all([p.waitForEvent("download"),modal.getByText("Browser-Erweiterung laden").click()]);
 assert.equal(readFileSync(await zip.path()).toString("ascii",0,2),"PK");
 await p.keyboard.press("Escape");
 await p.locator("#refs-import-file").setInputFiles({name:"quelle.ris",mimeType:"application/x-research-info-systems",buffer:Buffer.from("TY  - JOUR\r\nTI  - Seestadt\r\nAU  - Wolff, Nora\r\nPY  - 2022\r\nDO  - 10.1234/abc\r\nER  - \r\n")});
 await p.locator("#refs-records [data-ref-source]").first().waitFor();
 await open.click();
 assert.equal(requests,0);
 await modal.locator("[name=style]").selectOption("harvard1");
 assert.match(await modal.locator("output").first().textContent(),/Seestadt/);
 await modal.getByText("DOI an Crossref senden").click();
 await modal.getByText(/Warnhinweis bei Crossref/).waitFor();
 assert.equal(requests,1);
 await modal.getByText("Seitenbeleg anlegen").click();
 const form=p.locator("dialog:modal");
 await form.locator('input[type="number"]').fill("3");
 await form.locator("textarea").first().fill("Hafenkante");
 await form.getByRole("button",{name:"Speichern",exact:true}).click();
 await p.locator("#refs-annotations article").first().waitFor({state:"attached"});
 await open.click();
 await modal.locator("[name=note]").selectOption({index:1});
 assert.match(await modal.locator("blockquote").textContent(),/Hafenkante/);
 await modal.getByText("In Write zitieren").click();
 await p.locator(".writer-citation:visible").first().waitFor();
 await p.locator(".writer-citation:visible").first().dblclick();
 await open.click();
 await modal.locator(".ra-write button").first().waitFor();
 await p.setViewportSize({width:390,height:760});
 assert.ok(await modal.locator(".ra-scroll").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 assert.deepEqual(errors,[]);
 console.log("RIS, ZIP, styles, opt-in mocked Crossref, live Write citation, backlink and mobile layout passed.");
} finally { await browser.close(); }
