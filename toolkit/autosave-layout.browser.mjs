// node toolkit/autosave-layout.browser.mjs toolkit/kulinna-toolkit.html
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({executablePath: process.env.CHROMIUM || "/usr/bin/chromium", args: ["--no-sandbox"]});
try {
  const page = await browser.newPage({viewport: {width: 1280, height: 800}, reducedMotion: "reduce"});
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const site = "https://tools.kulinna.art/toolkit/studio/";
  const body = readFileSync(process.argv[2]);
  await page.route("**/*", route => route.request().url() === site
    ? route.fulfill({body, contentType: "text/html; charset=utf-8"}) : route.abort());
  await page.context().addInitScript(() => { if (window === window.top) localStorage.setItem("kulinna-tour-v1", "done"); });
  await page.goto(site,{waitUntil:"domcontentloaded",timeout:30000});
  await page.locator("#at-rail .kt-rail-divider").first().waitFor();
  for (const workspace of ["writer","slides","data","design","motion","pdf","text","invoice","references"]) {
    await page.setViewportSize({width:1280,height:720});
    await page.evaluate(id => location.hash = "app=" + id + "&editor=1",workspace);
    await page.waitForFunction(id => document.body.dataset.activeWorkspace === id,workspace);
    if (workspace === "references") {
      await page.locator(".kt-autosave").waitFor({state:"detached"});
      continue;
    }
    const button = page.locator("#" + workspace + "-workspace .kt-autosave");
    await button.waitFor();
    for (const width of [1280,390]) {
      await page.setViewportSize({width,height:width === 390 ? 760 : 720});
      await page.waitForTimeout(160);
      const measured = await button.evaluate(async el => {
        const tabs = el.previousElementSibling;
        const before = el.getBoundingClientRect();
        tabs.scrollTo({left:tabs.scrollWidth,behavior:"instant"});
        await new Promise(requestAnimationFrame);
        const box = el.getBoundingClientRect();
        const hit = document.elementFromPoint(box.x + box.width/2,box.y + box.height/2);
        return {
          separate:tabs.getBoundingClientRect().right <= box.left + 1,
          fixed:Math.abs(before.left - box.left) < 1,
          reachable:box.right <= innerWidth + 1 && el.contains(hit),
        };
      });
      assert.deepEqual(measured,{separate:true,fixed:true,reachable:true},workspace + " at " + width);
    }
  }
  assert.deepEqual(errors,[]);
  console.log("Autosave stays accessible beside the scrolling tabs at 1280 and 390 px");
} finally {
  await browser.close();
}
