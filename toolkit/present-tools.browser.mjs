// node toolkit/present-tools.browser.mjs toolkit/kulinna-toolkit.html
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium",args:["--no-sandbox"]});
try {
  const page = await browser.newPage({viewport:{width:1366,height:800},reducedMotion:"reduce"});
  page.setDefaultTimeout(5000);
  page.setDefaultNavigationTimeout(30000);
  const errors = [];
  page.on("pageerror",error => errors.push(error.message));
  const site = "https://tools.kulinna.art/toolkit/studio/";
  const body = readFileSync(process.argv[2]);
  await page.route("**/*",route => route.request().url().startsWith(site) ?
    route.fulfill({body,contentType:"text/html; charset=utf-8"}) : route.abort());
  await page.addInitScript(() => { if (window === window.top) localStorage.setItem("kulinna-tour-v1","done"); });
  await page.goto(site);
  await page.evaluate(()=>window.atExample("data"));
  await page.locator("#data-analysis").waitFor();
  await page.evaluate(()=>window.atExample("slides"));
  const launch=async()=>{
    if(!await page.locator('[data-present72=path]').isVisible())await page.locator("#slides-tab-show").click();
    await page.locator('[data-present72=path]').click();
  };
  const dialog=page.locator("#present72");
  const mode=value=>dialog.locator("select").first().selectOption(value);
  const click=name=>dialog.getByText(name,{exact:true}).click();
  await launch();
  await dialog.locator("select").last().selectOption({index:2});
  await dialog.locator("input").fill("45");
  await click("Weg und Zeit speichern");
  await page.locator("#slides-present").click();
  assert.match(await page.locator("#present72-controls").innerText(),/Restzeit/);
  await page.locator("#slides-present-stage .slide-object").first().click();
  assert.match(await page.locator("#slides-present-number").innerText(),/Folie 3/);
  await page.keyboard.press("Escape");
  await launch();await mode("layout");await click("Zwei Spalten");
  await launch();await mode("zoom");await click("Morph zuordnen");
  await launch();await mode("zoom");await click("Raumzoom anwenden");
  await launch();await mode("live");await click("Live einfügen");
  assert.ok(await page.locator('#slides-workspace [data-toolkit-linked-chart]').count());
  await launch();await mode("record");
  assert.match(await dialog.innerText(),/WebM/);
  await click("Schließen");
  assert.deepEqual(errors,[]);
  console.log("Present · Wege, Restzeit, Layout, Morph, Raumzoom, Live-Diagramm und Aufnahmeoptionen");
} finally { await browser.close(); }
