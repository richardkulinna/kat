// node toolkit/hub.browser.mjs toolkit/kulinna-toolkit.html
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
try {
  const page=await browser.newPage({viewport:{width:1280,height:740},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const site="https://tools.kulinna.art/toolkit/studio/";
  const body=readFileSync(process.argv[2]);
  await page.route("**/*",route=>route.request().url().startsWith(site)
    ?route.fulfill({body,contentType:"text/html; charset=utf-8"}):route.abort());
  await page.goto(site+"#app=notes");
  page.setDefaultTimeout(5000);
  const dialog=page.locator("#kt-hub70:modal");
  await dialog.locator(".kt-notes70").waitFor();
  assert.equal(await page.locator("#kt-tour").count(),0);
  await dialog.locator(".kt-notes70 textarea").fill("Route testen");
  await dialog.locator("[data-nt=board]").click();
  await dialog.locator(".boards70:not([inert])").waitFor();
  assert.equal(new URL(page.url()).hash,"#app=boards");
  await page.goBack();
  await dialog.locator(".kt-notes70").waitFor();
  assert.equal(new URL(page.url()).hash,"#app=notes");
  assert.equal(await dialog.locator(".kt-notes70 textarea").inputValue(),"Route testen");
  await page.goForward();
  await dialog.locator(".boards70:not([inert])").waitFor();
  assert.equal(new URL(page.url()).hash,"#app=boards");
  await page.keyboard.press("Escape");
  await dialog.waitFor({state:"detached"});
  for(const [width,height] of [[390,760],[1280,740]]) {
    await page.setViewportSize({width,height});
    for(const area of ["boards","notes"]) {
      const button=page.locator("#kt-open-"+area);
      await button.click();
      await dialog.locator(area==="boards"?".boards70":".kt-notes70").waitFor();
      const bounds=await dialog.boundingBox();
      assert.ok(bounds.x>=0 && bounds.y>=0 && bounds.width<=width && bounds.height<=height);
      assert.ok(await dialog.evaluate(el=>el.contains(document.activeElement)));
      await page.locator("#kt-hub70-close").click();
      assert.ok(await button.evaluate(el=>el===document.activeElement));
    }
  }
  await page.evaluate(()=>location.hash="app=boards");
  await dialog.locator(".boards70").waitFor();
  await page.evaluate(()=>location.hash="app=documents");
  await dialog.waitFor({state:"detached"});
  await page.locator("#home-workspace[data-docs-explorer]").waitFor();
  assert.equal(await page.locator("#kt-open-boards").isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log("Hub links, initial routing, modal focus, Escape and mobile dimensions passed.");
} finally { await browser.close(); }
