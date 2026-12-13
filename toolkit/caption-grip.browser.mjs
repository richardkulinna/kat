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
  await page.context().addInitScript(()=>window===window.top&&localStorage.setItem("kulinna-tour-v1","done"));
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
  // Exercise the new visual shell, including actual document tabs.
  await page.setViewportSize({width:1200,height:840});
  const rail = page.locator("#at-rail");
  await rail.waitFor();
  assert.equal(await page.locator("#at-theme").count(), 0);
  await page.keyboard.press("F9");
  assert.ok(await rail.isVisible());
  assert.equal(await page.evaluate(() => document.body.classList.contains("no-focus")), false);
  await page.evaluate(() => { captionActions.length = 0; });
  await page.mouse.click(4, 600);
  await page.mouse.move(450, 450);
  assert.deepEqual(await page.evaluate(() => captionActions), ["move"]);
  await rail.hover({position:{x:4,y:300}});
  await page.locator("#at-rail.kt-expanded").waitFor();
  await page.waitForFunction(()=>document.querySelector("#at-rail").offsetWidth>210);
  await rail.evaluate(node=>{
    const free=document.createElement("span");
    free.style.cssText="position:absolute;right:2px;top:200px;width:10px;height:80px";
    free.id="test-empty-rail";
    node.append(free);
  });
  await page.locator("#test-empty-rail").click();
  assert.deepEqual(await page.evaluate(()=>captionActions), ["move","move"]);
  await page.evaluate(()=>{document.querySelector("#test-empty-rail").remove();captionActions.length=1});
  await page.locator('[data-caption-action="toggle-maximize"]').click();
  assert.deepEqual(await page.evaluate(() => captionActions), ["move", "toggle-maximize"]);
  await page.locator("#at-covers button").first().click();
  await page.locator("#global-document-tabs .global-document-tab").first().waitFor();
  for (const [width, scale] of [[1440,1], [720,1], [660,1], [390,1], [320,1], [390,1.25], [390,1.5], [720,1.5]]) {
    await page.evaluate(scale => document.documentElement.style.setProperty("--toolkit-interface-scale", scale), scale);
    await checkGrab(width, width === 1440);
    const layout = await page.evaluate(() => {
      const rect = q => document.querySelector(q).getBoundingClientRect();
      const strip = rect(".document-strip"), grip = rect(".toolkit-caption-grip");
      const next = rect("#toolkit-new-window"), buttons = rect(".desktop-caption-buttons");
      return {
        separate: strip.top >= buttons.bottom || strip.right <= grip.left,
        visible: next.right <= innerWidth && (next.top >= buttons.bottom || next.right <= grip.left),
        beforeButtons: grip.right <= buttons.left,
        gripWidth: grip.width,
      };
    });
    assert.ok(layout.separate && layout.visible && layout.beforeButtons && layout.gripWidth >= 48, JSON.stringify({width, layout}));
  }
  await page.evaluate(() => document.documentElement.style.setProperty("--toolkit-interface-scale", 1));
  await page.setViewportSize({width:1200,height:840});
  await page.evaluate(() => { captionActions.length = 0; });
  await page.mouse.click(660, 16);
  await page.locator("#global-document-tabs [role=tab]").first().click();
  assert.deepEqual(await page.evaluate(() => captionActions), ["move"], "Only empty areas may start moving the window");
  await page.evaluate(() => setCaptionState(false,true));
  await page.mouse.click(4, 600);
  assert.deepEqual(await page.evaluate(() => captionActions), ["move"], "Fullscreen cannot start a window drag");
  // A modern native peer is addressed in the same click task, even when
  // the capabilities packet is repeated after a window change.
  assert.deepEqual(await page.evaluate(()=>{
    const bridge=window.chrome.webview;
    const calls=[];
    const send=bridge.postMessage;
    bridge.postMessage=message=>{
      if(message.type==="kulinna.hub")calls.push(message.area);
      else send(message);
    };
    const notify=data=>bridge.dispatchEvent(new MessageEvent("message",{data}));
    notify({type:"kulinna.features",separateHubs:true});
    notify({type:"kulinna.features",separateHubs:true});
    notify({type:"kulinna.windows",workspaces:["data"],items:[]});
    document.querySelector('#at-rail [data-at="data"]').dispatchEvent(new MouseEvent("click",{bubbles:true,detail:1}));
    return calls;
  }), ["data"]);
  await page.goto(browserSite);
  await grip.waitFor({state:"hidden"});
  assert.deepEqual(errors,[]);
  console.log("Caption grip remains draggable after restore, narrow resize and full-screen exit. Window close control stays exposed.");
} finally {
  await browser.close();
}
