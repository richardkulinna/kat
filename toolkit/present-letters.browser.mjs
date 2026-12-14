// node toolkit/present-letters.browser.mjs toolkit/kulinna-toolkit.html
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium",args:["--no-sandbox"]});
try {
  const page = await browser.newPage({viewport:{width:1366,height:800},reducedMotion:"no-preference"});
  page.setDefaultTimeout(5000);
  page.setDefaultNavigationTimeout(30000);
  const errors = [];
  page.on("pageerror",error => console.error(error.message)||errors.push(error.message));
  const site = "https://tools.kulinna.art/toolkit/studio/";
  const body = readFileSync(process.argv[2]);
  await page.route("**/*",route => route.request().url().startsWith(site) ?
    route.fulfill({body,contentType:"text/html; charset=utf-8"}) : route.abort());
  await page.addInitScript(() => { if (window === window.top) localStorage.setItem("kulinna-tour-v1","done"); });
  await page.goto(site);
  await page.evaluate(()=>window.atExample("slides"));
  const text = page.locator('#slides-stage .slide-object[data-type=text]').first();
  await page.locator("#slides-stage").click({position:{x:4,y:4}});
  await page.locator("#slides-tab-motion").click();
  assert.equal(await page.locator("#slides-object-presets [data-preset=letterRise]").isVisible(), false);
  await text.click();
  for(const type of ["letterRise","letterFade","letterBounce"]){
    const button = page.locator('#slides-object-presets [data-preset='+type+']');
    await button.click();
    assert.equal(await button.getAttribute("aria-pressed"),"true");
  }
  const content = text.locator(".slide-content");
  const original = await content.textContent();
  await page.locator("#slides-entrance-start").selectOption("click");
  await page.locator("#slides-editor-play").click();
  await page.locator("#slides-inline-next").click();
  const running = await content.evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.effect.getTiming().delay));
  assert.ok(running.length>1 && running[0]<running.at(-1));
  assert.equal(await content.textContent(),original);
  await content.locator("span").first().waitFor({state:"detached"});
  assert.equal(await content.textContent(),original);
  await page.locator("#slides-editor-play").click();
  await page.locator("#slides-tab-show").click();
  await page.locator("#slides-present").click();
  await page.keyboard.press("ArrowRight");
  await page.locator("#slides-present-stage .slide-content span > span").first().waitFor({state:"attached"});
  await page.keyboard.press("Escape");
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
