// Run with: node toolkit/chrome.browser.mjs path/to/built-toolkit.html
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const site = "https://chrome-layout.test/";
assert(process.argv[2], "Pass the built Toolkit HTML path as the first argument");
const source = fs.readFileSync(process.argv[2], "utf8");
const anchor = "function toolkitEmptyContextMenu(";
assert.ok(source.includes(anchor));
const html = source.replace(anchor, "window.positionChromiumTestMenu=toolkitPositionLinkedMenu;" + anchor);

const browser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
try {
  const page = await browser.newPage({viewport:{width:1440,height:940}});
  const errors = [];
  page.on("pageerror",error=>errors.push(error.message));
  await page.route("**/*",route=>route.request().url() === site
    ? route.fulfill({body:html, contentType:"text/html; charset=utf-8"}) : route.abort());
  await page.context().addInitScript(()=>window===window.top&&localStorage.setItem("kulinna-tour-v1","done"));
  await page.goto(site);
  await page.waitForFunction(()=>window.positionChromiumTestMenu&&!document.documentElement.hasAttribute("data-toolkit-booting"));
  const tab = selector => page.locator('#at-rail [data-at="'+selector+'"]');
  async function checkHeader() {
    const row = await page.evaluate(() => {
      const rail = document.querySelector("#at-rail").getBoundingClientRect();
      const home = document.querySelector('#at-rail [data-at="home"]').getBoundingClientRect();
      return {width:rail.width, height:home.height, right:rail.right, viewport:innerWidth,
        controls:document.querySelectorAll("#at-rail nav [data-at]:not([hidden])").length};
    });
    assert.ok(row.width>0 && row.width<row.viewport && row.height>=24 && row.controls===7, JSON.stringify(row));
    assert.ok(row.right<=row.viewport, JSON.stringify(row));
    assert.deepEqual(await page.locator("#at-rail nav [data-at]:not([hidden])").evaluateAll(nodes=>nodes.map(el=>el.dataset.at)),["home","writer","slides","data","pdf","text","references"]);
  }
  await checkHeader();
  await page.setViewportSize({width:390,height:760});
  await checkHeader();
  await page.setViewportSize({width:1440,height:940});

  await tab("text").click();
  await page.locator("#overview-new").click();
  const select = page.locator("#code-language");
  await select.waitFor();
  assert.equal(await select.evaluate(element=>getComputedStyle(element).alignItems),"center");
  assert.equal(await select.locator("option").first().evaluate(element=>getComputedStyle(element).alignItems),"center");
  const close = page.locator("#global-document-tabs .global-document-close").first();
  const glyph = await close.evaluate(button=>{
    const rect = button.getBoundingClientRect();
    const svg = button.querySelector("svg").getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left - 1, rect.top + rect.height/2);
    return {width:rect.width,height:rect.height,glyph:svg.width,neighborHit:hit===button};
  });
  assert.equal(glyph.width,18);
  assert.ok(glyph.height >= 24);
  assert.equal(glyph.glyph,10);
  assert.equal(glyph.neighborHit,true);
  await close.hover();
  await page.waitForFunction(()=>getComputedStyle(document.querySelector(".global-document-close")).backgroundColor==="rgba(0, 0, 0, 0)");
  await close.click();
  await close.waitFor({state:"detached"});

  await tab("slides").click();
  await page.locator("#overview-new").click();
  const invoker = page.locator("#slides-layout-menu");
  const primary = page.locator("#slides-add");
  const menu = page.locator("#slides-layout-gallery");
  await invoker.click();
  await menu.waitFor();
  const menuBox = await menu.boundingBox();
  const anchorBox = await primary.boundingBox();
  assert.ok(Math.abs(menuBox.x-anchorBox.x)<=2);
  assert.ok(menuBox.y >= anchorBox.y+anchorBox.height);
  await page.keyboard.press("Escape");
  await menu.waitFor({state:"hidden"});

  await page.setViewportSize({width:390,height:640});
  const edge = await page.evaluate(()=>{
    document.documentElement.style.setProperty("--toolkit-interface-scale","1.25");
    const group = document.createElement("div");
    group.dataset.toolkitMenuGroup="";
    group.style.cssText = "position:fixed;inset:auto 2px 2px auto;display:flex";
    const main=document.createElement("button");
    main.textContent="Hauptaktion";
    main.dataset.toolkitMenuPrimary="";
    const toggle=document.createElement("button");
    toggle.textContent="Weitere";
    group.append(main,toggle);
    const dialog=document.createElement("dialog");
    dialog.style.cssText = "width:420px;min-width:0;height:250px;min-height:0;box-sizing:border-box";
    document.body.append(group,dialog);
    dialog.showModal();
    window.positionChromiumTestMenu(dialog,toggle);
    const r=dialog.getBoundingClientRect();
    window.testDockedDialog = dialog;
    return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,
      width:innerWidth, height:innerHeight, above:dialog.hasAttribute("data-toolkit-menu-above")};
  });
  assert.ok(edge.above && edge.left>=8 && edge.top>=0 && edge.right<=edge.width-7 && edge.bottom<=edge.height-7, JSON.stringify(edge));
  await page.setViewportSize({width:420,height:690});
  await page.waitForFunction(()=>{
    const box=window.testDockedDialog.getBoundingClientRect();
    return box.right > 392 && box.right <= innerWidth-7;
  });
  assert.deepEqual(errors,[]);
  console.log("App rail, centered dropdowns, neutral document close and split menu placement at 125% passed.");
} finally {
  await browser.close();
}
