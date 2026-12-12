// node toolkit/tour.browser.mjs toolkit/kulinna-toolkit.html
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox"]});
try {
  const page=await browser.newPage({viewport:{width:1366,height:850},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const html=readFileSync(process.argv[2]);
  const site="https://tools.kulinna.art/toolkit/studio/";
  await page.route("**/*",route=>route.request().url()===site
    ?route.fulfill({body:html,contentType:"text/html; charset=utf-8"}):route.abort());
  await page.goto(site);
  const tour=page.locator("#kt-tour");
  await tour.waitFor();
  const click=name=>page.getByRole("button",{name,exact:true}).last().click();
  const tabs=page.locator("#global-document-tabs .global-document-tab");
  for(const field of await tour.locator(".kt-grid input").all()){
    await field.setChecked(["writer","slides","pdf"].includes(await field.getAttribute("value")));
  }
  await click("Seitenleiste übernehmen");
  await click("Ohne Anmeldung weiter");
  const input=tour.locator(".kt-paper input");
  await input.fill("Behaltene Notiz");
  assert.equal(await tabs.count(),0);
  await click("Weiter");
  await click("Behalten");
  await tour.locator(".kt-paper[data-app=slides] .slide-surface").waitFor();
  assert.equal(await tabs.count(),1);
  await input.fill("Nicht speichern");
  await click("App überspringen");
  await click("Verwerfen");
  await tour.locator(".kt-paper[data-app=pdf]").waitFor();
  assert.equal(await tabs.count(),1);
  await input.fill("Neu 🌼");
  await click("Weiter");
  await click("Behalten");
  await click("Zum Toolkit");

  await tour.waitFor({state:"detached"});
  assert.equal(await tabs.count(),2);
  assert.equal(await page.locator("body").getAttribute("data-active-workspace"),"pdf");
  const open=page.locator("#at-rail [data-go=toolkit-options]");
  await open.click();
  const account=page.locator("#toolkit-pref-tab-account");
  await account.click();
  await page.locator("#toolkit-settings-close").click();
  await open.click();
  assert.equal(await account.getAttribute("aria-selected"),"true");
  await page.locator("#toolkit-pref-tab-surface").click();
  await page.locator("#toolkit-preferences-tour").click();
  await tour.waitFor();
  await click("Alles überspringen");
  await page.reload();
  await page.locator("#at-rail").waitFor();
  assert.equal(await tour.count(),0);
  assert.deepEqual(errors,[]);
  console.log("First run, selected apps, Keep/Discard, tab memory, replay and reload passed.");
} finally {
  await browser.close();
}
