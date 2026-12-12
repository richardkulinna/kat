// node toolkit/workflow.browser.mjs toolkit/kulinna-toolkit.html
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
try {
  const page = await browser.newPage({viewport:{width:1366,height:850}});
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  const url = "https://tools.kulinna.art/toolkit/studio/";
  const body = readFileSync(process.argv[2]);
  await page.route("**/*",route=>route.request().url()===url ?
    route.fulfill({body,contentType:"text/html; charset=utf-8"}) : route.abort());
  await page.addInitScript(()=>{window.showSaveFilePicker=async()=>{throw new DOMException("blocked","SecurityError")}});
  await page.context().addInitScript(()=>window===window.top&&localStorage.setItem("kulinna-tour-v1","done"));
  await page.goto(url);
  const search = page.locator("#home-filter");
  await page.selectOption("#home-format","references");
  assert.equal(await page.locator("#at-samples > button:visible").count(),1);
  await search.fill("unauffindbar");
  await page.getByText("Filter zurücksetzen",{exact:true}).filter({visible:true}).click();
  assert.equal(await page.locator("#at-samples > button:visible").count(),8);
  await search.fill("Projektseite");
  await search.press("Enter");
  const editor = page.locator("#editor .cm-content");
  await editor.waitFor();
  await editor.click();
  await page.keyboard.press("Control+a");
  await page.keyboard.insertText("a");
  await page.keyboard.press("Control+s");
  const dialog=page.locator("dialog[open]").last();
  await dialog.locator('[name="title"]').fill("Zeilenprobe");
  await dialog.locator('[name="destination"]').selectOption("browser-file");
  await dialog.getByRole("button",{name:"Speichern",exact:true}).click();
  await page.getByText(/Dateiauswahl blockiert/).first().waitFor();
  assert.equal(await dialog.locator('[name="title"]').inputValue(),"Zeilenprobe");
  assert.equal(await dialog.locator('[name="destination"]').inputValue(),"library");
  await dialog.getByRole("button",{name:"Speichern",exact:true}).click();
  await dialog.waitFor({state:"hidden"});
  await page.waitForFunction(()=>document.querySelector(".global-document-tab")?.textContent.includes("Zeilenprobe"));
  await editor.click();
  for (const lines of [1,9,10,99,100,999,1000,1]) {
    await page.keyboard.press("Control+a");
    await page.keyboard.insertText(Array(lines).fill("a").join("\n"));
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const [left,width,right,inset,end] = await page.evaluate(()=>{
      const box = selector=>document.querySelector("#editor "+selector).getBoundingClientRect();
      const digits=box(".cm-lineNumbers");
      const style=getComputedStyle(document.querySelector("#editor .cm-line"));
      return [digits.left-box(".cm-scroller").left,digits.width,box(".cm-line").left-digits.right,parseFloat(style.paddingLeft),parseFloat(style.paddingRight)];
    });
    console.log(lines,left,width,right);
    const ch=width/String(lines).length;
    assert.ok(Math.abs(left-1.65*ch)<.3 && Math.abs(left-right)<.2);
    assert.ok(Math.abs(right+inset-2.5*ch)<.3 && Math.abs(end-2.5*ch)<.3);
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
