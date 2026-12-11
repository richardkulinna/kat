// Run with: node toolkit/caption-grip.browser.mjs path/to/built-toolkit.html
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const site = "https://toolkit.kulinna.invalid/index.html";
const browserSite = "https://tools.kulinna.art/toolkit/studio/";
assert(process.argv[2], "Pass the built Toolkit HTML path as the first argument");
const html = fs.readFileSync(process.argv[2], "utf8");

const browser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
try {
  const page = await browser.newPage({viewport:{width:1440,height:940}});
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(native => {
    if (window !== window.top || location.origin !== native) return;
    const bridge = new EventTarget();
    window.captionActions = [];
    window.setCaptionState = (maximized, fullscreen = false) => bridge.dispatchEvent(new MessageEvent("message", {
      data:{type:"kulinna.caption-state", maximized, fullscreen},
    }));
    bridge.postMessage = ({type, action}) => {
      if (type !== "kulinna.caption") return;
      if (action === "connect") queueMicrotask(() => setCaptionState(true));
      else captionActions.push(action);
    };
    window.chrome.webview = bridge;
  }, new URL(site).origin);
  await page.route("**/*",route=>[site,browserSite].includes(route.request().url())
    ? route.fulfill({body:html, contentType:"text/html; charset=utf-8"}) : route.abort());
  await page.goto(site);
  const grip = page.locator(".toolkit-caption-grip");
  await grip.waitFor();

  async function checkGrab(width, maximized) {
    await page.setViewportSize({width,height:760});
    await page.evaluate(maximized => setCaptionState(maximized), maximized);
    const geometry = await grip.evaluate(element => {
      const area = element.getBoundingClientRect();
      const close = document.querySelector('[data-caption-action="close"]').getBoundingClientRect();
      const hit = document.elementFromPoint(area.x + area.width / 2, area.y + area.height / 2);
      const closeHit = document.elementFromPoint(close.right - 1, close.top + close.height / 2);
      return {
        x:area.x + area.width / 2, y:area.y + area.height / 2, width:area.width, height:area.height,
        region:getComputedStyle(element).getPropertyValue("-webkit-app-region"),
        gripHit:hit === element, closeHit:Boolean(closeHit?.closest('[data-caption-action="close"]')),
        closeStillAtEdge:close.right >= window.innerWidth - 1,
      };
    });
    assert.ok(geometry.width >= 18 && geometry.height >= 12 && geometry.width * geometry.height >= 540, JSON.stringify(geometry));
    assert.equal(geometry.region, "drag");
    assert.equal(geometry.gripHit, true);
    assert.equal(geometry.closeHit, true);
    assert.equal(geometry.closeStillAtEdge, true);
    await page.mouse.click(geometry.x, geometry.y);
  }

  await checkGrab(1440,true);
  await checkGrab(720,false);
  await checkGrab(390,false);
  assert.deepEqual(await page.evaluate(()=>captionActions), ["move","move","move"]);
  await page.evaluate(()=>setCaptionState(false,true));
  await grip.waitFor({state:"hidden"});
  await page.evaluate(()=>setCaptionState(false,false));
  await grip.waitFor();
  await checkGrab(390,false);
  await page.goto(browserSite);
  await grip.waitFor({state:"hidden"});
  assert.deepEqual(errors,[]);
  console.log("Caption grip remains draggable after restore, narrow resize and full-screen exit. Window close control stays exposed.");
} finally {
  await browser.close();
}
