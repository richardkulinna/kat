// node toolkit/navigation.browser.mjs toolkit/kulinna-toolkit.html
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
import {toolkitSyncedDefaults} from "../web/toolkit-preferences-schema.mjs";
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({executablePath: process.env.CHROMIUM || "/usr/bin/chromium", args: ["--no-sandbox"]});
try {
  const page = await browser.newPage({viewport: {width: 1280, height: 800}, reducedMotion: "reduce"});
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const site = "https://tools.kulinna.art/toolkit/studio/";
  const body = readFileSync(process.argv[2]);
  await page.route("**/*", route => route.request().url() === site
    ? route.fulfill({body, contentType: "text/html; charset=utf-8"}) : route.abort());
  await page.goto(site);
  await page.locator("#at-rail .kt-rail-divider").first().waitFor();
  const rail = () => page.locator("#at-rail nav > :visible").evaluateAll(items =>
    items.map(item => item.dataset.at || "|"));
  const defaults = ["home", "|", ...toolkitSyncedDefaults.appLayout.map(id => id.startsWith("separator:") ? "|" : id)];
  assert.deepEqual(await rail(), defaults);
  const menu = () => page.locator("#home-format option").evaluateAll(options => options.map(o => o.value).filter(id => id && id !== "external"));
  const appOrder = ["writer", "slides", "data", "design", "motion", "pdf", "text", "references", "invoice"];
  assert.deepEqual(await menu(), appOrder);
  assert.equal(await page.locator("#home-format option img").count(), 9);
  assert.equal(await page.locator("#at-samples [data-example] img").count(), 8);
  assert.equal(await page.locator("#home-format hr").count(), 2);
  const all = page.locator('#at-rail [aria-label="Alle Apps"]');
  await all.click();
  const chooser = page.locator("#kt-all-apps");
  await chooser.waitFor();
  assert.deepEqual(await chooser.locator("button").evaluateAll(items => items.map(b => b.dataset.area)), ["home", ...appOrder]);
  assert.equal(await chooser.locator("hr").count(), 3);
  await page.keyboard.press("Escape");
  await chooser.waitFor({state:"hidden"});
  await page.locator("#home-format").selectOption("text");
  const settings = page.locator("#at-rail [data-go=toolkit-options]");
  await settings.click();
  const bar = page.locator(".toolkit-drawer-bar");
  const drawer = page.locator(".toolkit-drawer-apps");
  await bar.scrollIntoViewIfNeeded();
  assert.ok((await drawer.boundingBox()).x > (await bar.boundingBox()).x);
  await bar.locator("[data-app-entry=slides]").press("ArrowUp");
  await bar.locator("[data-app-entry=data]").press("Delete");
  await drawer.locator("[data-app-entry=new-separator]").click();
  await bar.locator("[data-app-entry^='separator:']").last().press("ArrowUp");
  assert.deepEqual(await rail(), defaults, "Uncommitted edits must stay in the draft");
  await page.locator("#toolkit-preferences [type=submit]").click();
  await page.locator("#toolkit-preferences").waitFor({state: "hidden"});
  const changed = ["home", "|", "slides", "writer", "|", "pdf", "text", "|", "references"];
  assert.equal(await page.locator("#home-format").inputValue(), "text");
  const expected = await menu();
  assert.equal(expected.indexOf("slides") < expected.indexOf("writer"), true);
  assert.deepEqual(await page.locator("#home-create-grid [data-home-create]").evaluateAll(cards => cards.map(c => c.dataset.homeCreate)), expected);
  for (const selector of ["#template-area", "#toolkit-text-pair-settings-scope", "[data-table-app-picker]"]) {
    assert.deepEqual(await page.locator(selector).evaluate(node => [...node.options].map(o => o.value.replace("invoice-template","invoice")).filter(id => id && !["home","all"].includes(id))), expected);
  }
  assert.deepEqual(await rail(), changed);
  await page.reload();
  await page.locator("#at-rail .kt-rail-divider").first().waitFor();
  assert.deepEqual(await rail(), changed);
  await settings.click();
  await drawer.locator("[data-app-entry=data]").click();
  await page.locator("#toolkit-preferences [type=submit]").click();
  await page.locator("#toolkit-preferences").waitFor({state: "hidden"});
  assert.deepEqual(await rail(), ["home", "|", "slides", "data", "writer", "|", "pdf", "text", "|", "references"]);
  // Account sync applies changed preferences using a StorageEvent in this tab.
  const sync = layout => page.evaluate(layout => {
    const key = "kulinna-toolkit-preferences-v1";
    const newValue = JSON.stringify({...JSON.parse(localStorage.getItem(key)), appBar: {layout}});
    localStorage.setItem(key, newValue);
    window.dispatchEvent(new StorageEvent("storage", {key, newValue, storageArea: localStorage}));
  }, layout);
  await sync([]);
  assert.deepEqual(await rail(), ["home"]);
  await sync(["text", "separator:abc", "writer"]);
  assert.deepEqual(await rail(), ["home", "|", "text", "|", "writer"]);
  assert.deepEqual(errors, []);
  console.log("App layout, visibility, dividers, save and reload passed");
} finally {
  await browser.close();
}
