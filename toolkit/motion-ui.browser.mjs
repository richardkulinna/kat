// Run with: node toolkit/motion-ui.browser.mjs path/to/built-toolkit.html
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const site = "https://tools.kulinna.art/toolkit/studio/";
const html = fs.readFileSync(process.argv[2], "utf8");
const browser = await chromium.launch({executablePath: process.env.CHROMIUM || "/usr/bin/chromium", args: ["--no-sandbox"]});

try {
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, reducedMotion});
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => route.request().url() === site
      ? route.fulfill({body: html, contentType: "text/html; charset=utf-8"}) : route.abort());
    await page.addInitScript(() => {
      if (window !== window.top) return;
      localStorage.setItem("kulinna-toolkit-preferences-v1", JSON.stringify({appIconStyle: "glass", motion: "full"}));
      window.titleMotion = [];
      document.addEventListener("animationstart", event => {
        if (event.animationName !== "toolkit-depth-arrive") return;
        const heading = event.target.closest("h1, #at-rail [data-at]");
        if (heading) titleMotion.push({
          name: heading.getAttribute("aria-label") || heading.textContent.trim(),
          part: heading.matches("[data-at]") ? "rail" : event.target.classList.contains("toolkit-depth-type") ? "text" : "icon",
        });
      });
    });
    await page.context().addInitScript(() => { if (window === window.top) localStorage.setItem("kulinna-tour-v1", "done"); });
    await page.goto(site);
    await page.locator("#home-title .toolkit-depth-face").waitFor();
    assert.equal(await page.locator("#home-title").innerText(), "Meine Dokumente");
    const write = page.locator("#at-rail [data-at=writer]");
    const cover = page.locator("#at-covers button").first();
    const card = cover.locator("div");
    const slot = await cover.evaluate(node => [node.offsetLeft, node.offsetTop, node.offsetWidth, node.offsetHeight]);
    await cover.hover();
    if (reducedMotion === "no-preference") {
      await page.waitForFunction(() => getComputedStyle(document.querySelector("#at-covers button div")).transform.startsWith("matrix3d"));
    } else assert.equal(await card.evaluate(node => getComputedStyle(node).transform), "none");
    assert.deepEqual(await cover.evaluate(node => [node.offsetLeft, node.offsetTop, node.offsetWidth, node.offsetHeight]), slot);
    await page.keyboard.press("Tab");
    await write.focus();
    await page.locator("#kt-peek strong", {hasText:"Write"}).waitFor();
    await page.keyboard.press("Escape");
    await page.locator("#kt-peek").waitFor({state:"hidden"});
    await write.hover({position: {x: 14, y: 7}});
    if (reducedMotion === "no-preference") {
      await write.locator("xpath=self::*[@data-toolkit-ui-pull]").waitFor();
      const pulls = await write.evaluate(control => ["x", "y"].map(axis => Math.abs(parseFloat(control.style.getPropertyValue("--toolkit-control-pull-" + axis)))));
      assert(pulls.some(value => value > 0) && pulls.every(value => value <= 2));
    } else {
      assert.equal(await write.getAttribute("data-toolkit-ui-pull"), null);
    }
    await write.click();
    const title = page.getByRole("heading", {name: "Write", exact: true});
    const face = title.locator(".toolkit-depth-face");
    await face.waitFor();
    assert.equal(await face.evaluate(node => getComputedStyle(node).textShadow), "none");
    assert.match(await face.evaluate(node => getComputedStyle(node).backgroundImage), /linear-gradient/);
    if (reducedMotion === "no-preference") {
      await page.waitForFunction(() => titleMotion.filter(item => item.name === "Write").length === 3);
      assert.deepEqual((await page.evaluate(() => titleMotion.filter(item => item.name === "Write").map(item => item.part))).sort(), ["icon", "rail", "text"]);
      await title.locator("xpath=self::*[not(@data-toolkit-depth-enter)]").waitFor();
    } else assert.deepEqual(await page.evaluate(() => titleMotion), []);
    await page.locator("#overview-new").click();
    await page.locator("#writer-workspace .ProseMirror[contenteditable=true]:visible").first().fill("Ein Test für Vorlesen.");
    const switcher = page.locator("#toolkit-open-documents");
    const panel = page.locator("#toolkit-open-documents-panel");
    await switcher.click();
    await page.waitForFunction(() => document.getElementById("toolkit-open-documents-panel").contains(document.activeElement));
    const geometry = await panel.evaluate(node => {
      const read = () => {
        const bounds = node.getBoundingClientRect();
        return {width: bounds.width, height: bounds.height, display: getComputedStyle(node).display};
      };
      const open = read();
      node.hidePopover();
      return {open, closed: read(), inert: node.inert, focus: document.activeElement?.id};
    });
    assert.equal(geometry.inert, true);
    assert.equal(geometry.focus, "toolkit-open-documents");
    if (reducedMotion === "no-preference") assert.deepEqual(geometry.closed, geometry.open);
    else assert.equal(geometry.closed.display, "none");
    await page.locator("#toolkit-advanced-writer-open").click();
    const speech = page.locator("#toolkit-speech-play");
    await speech.waitFor();
    await page.mouse.move(0, 100);
    await page.waitForFunction(() => getComputedStyle(document.getElementById("toolkit-speech-play")).backgroundColor === "rgb(12, 127, 251)");
    assert.equal(await speech.evaluate(node => getComputedStyle(node).backgroundImage), "none");
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log("The title and its icon enter together. Text has no shadow. Control motion respects reduced motion and Read Aloud uses exact brand blue.");
} finally {
  await browser.close();
}
