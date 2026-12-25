// Usage: node toolkit/update-flow.browser.mjs path/to/built-toolkit.html
// Set PLAYWRIGHT_MODULE or CHROMIUM when using a shared browser installation.
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
assert(process.argv[2], "Pass the built Toolkit HTML path as the first argument");
// Inspect the actual slot collision decision. Distinct slots retain their own URL.
const html = fs.readFileSync(process.argv[2], "utf8").replace(
  'const instance = message.slot === vh ? crypto.randomUUID() : null;',
  'sessionStorage.setItem("test-slot-collision",String(message.slot === vh)); const instance = message.slot === vh ? crypto.randomUUID() : null;'
);
const installed = /<meta name="kulinna-version" content="([\d.]+)">/u.exec(html)[1];
const next = installed.replace(/\d+$/, value => String(Number(value) + 1));
const target = html.replace('name="kulinna-version" content="' + installed, 'name="kulinna-version" content="' + next);
const windows = "https://toolkit.kulinna.invalid/index.html";
const browserApp = "https://tools.kulinna.art/toolkit/studio/";
const browserFeed = "https://tools.kulinna.art/toolkit/updates/browser.json";
const status = "#desktop-update-banner [data-update-status]";
const bannerAction = "#desktop-update-banner [data-update-install]";

(async () => {
  const consoleBrowser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
  try {
    const windowsTab = await consoleBrowser.newPage({viewport:{width:1440,height:940}});
    const nativeErrors = [];
    windowsTab.on("pageerror", error => nativeErrors.push(error.message));
    await windowsTab.addInitScript(({next, installed}) => {
      if (window !== window.top) return;
      localStorage.setItem("kulinna-tour-v1","done");
      window.nativeRequests = [];
      window.update = {current:installed, next, fail:true};
      const webview = new EventTarget();
      const reply = data => queueMicrotask(() => webview.dispatchEvent(new MessageEvent("message", {data})));
      window.mockUpdateFeatures = closedUpdate => reply({type:"kulinna.features", restartForUpdate:true, closedUpdate});
      webview.postMessage = request => {
        if (request.type === "kulinna.ready") {
          mockUpdateFeatures(true);
          return;
        }
        if (request.type !== "kulinna.update") return;
        nativeRequests.push(request.action);
        const packet = {type:request.type, requestId:request.requestId, current:update.current, version:update.next};
        if (request.action === "check") reply({...packet, state:"available"});
        // A busy renderer may not reach the status assertion within a fixed timer.
        // Hold the mock host response until progress has been observed.
        if (request.action === "save-update") {
          if (update.fail) update.cancel = () => reply({...packet, state:"error", message:"Speichern wurde abgebrochen."});
          else reply({...packet, state:"activating"});
        }
      };
      window.chrome.webview = webview;
    }, {installed,next});
    let useNewWindows = false;
    await windowsTab.route("**/*",route=>route.request().url()===windows
      ? route.fulfill({body:useNewWindows ? target : html,contentType:"text/html; charset=utf-8"}) : route.abort());
    await windowsTab.goto(windows);
    await windowsTab.waitForFunction(()=>!document.documentElement.hasAttribute("data-toolkit-booting"));
    await windowsTab.locator("#kt-update").click();
    await windowsTab.locator(bannerAction).waitFor();
    assert.ok(await windowsTab.locator("#kt-update-setup").isVisible());
    assert.match(await windowsTab.locator(bannerAction).textContent(), /Alles speichern und aktualisieren/);
    assert(await windowsTab.locator("#desktop-update-settings [data-update-install]").evaluate(el=>!el.hidden));
    assert(await windowsTab.locator("[data-update-setup]").evaluate(el=>!el.hidden));
    assert.equal(await windowsTab.locator("#toolkit-auto-update-setting").count(),0);
    await windowsTab.evaluate(()=>mockUpdateFeatures(false));
    assert.match(await windowsTab.locator(bannerAction).textContent(), /Windows-Setup herunterladen/);
    await windowsTab.evaluate(()=>mockUpdateFeatures(true));
    await windowsTab.waitForTimeout(300);
    assert.deepEqual(await windowsTab.evaluate(()=>nativeRequests),["check"]);
    await windowsTab.locator(bannerAction).click();
    await windowsTab.locator("#desktop-update-banner [data-update-progress]").waitFor({state:"visible"});
    await windowsTab.evaluate(()=>update.cancel());
    await windowsTab.waitForFunction(selector=>document.querySelector(selector).textContent.includes("abgebrochen"),status);
    assert.deepEqual(await windowsTab.evaluate(()=>nativeRequests),["check","save-update"]);
    await windowsTab.evaluate(()=>update.fail=false);
    await windowsTab.keyboard.press("Escape");
    await windowsTab.locator('#at-rail [data-go="toolkit-options"]').click();
    await windowsTab.locator("#toolkit-pref-tab-account").click();
    const updateAction = windowsTab.locator("#desktop-update-settings [data-update-install]");
    await updateAction.waitFor();
    assert.match(await windowsTab.locator("#toolkit-update-feedback").textContent(), /abgebrochen/);
    assert.ok((await updateAction.boundingBox()).height >= 48);
    assert.equal(await updateAction.evaluate(button=>getComputedStyle(button).backgroundColor), "rgb(180, 7, 89)");
    const setupBox = await windowsTab.locator("[data-update-setup]").boundingBox();
    const updateBox = await updateAction.boundingBox();
    const checkBox = await windowsTab.locator("[data-update-check]").boundingBox();
    assert.ok(checkBox.y+checkBox.height<=updateBox.y);
    assert.equal(await updateAction.innerText(),"Speichern & Updaten");
    assert.equal(updateBox.width, setupBox.width);
    assert.equal(updateBox.height, setupBox.height);
    assert.ok(updateBox.y + updateBox.height <= setupBox.y);
    await updateAction.click();
    await windowsTab.waitForFunction(selector=>document.querySelector(selector).textContent.includes("für das Update geschlossen"),status);
    assert.deepEqual(await windowsTab.evaluate(()=>nativeRequests),["check","save-update","save-update"]);
    assert.equal(await windowsTab.locator("#toolkit-web-version").textContent(), installed);
    // A native upgrade can finish before the old window refreshes.
    // Re-check with the previously advertised version already installed.
    await windowsTab.reload();
    await windowsTab.waitForFunction(()=>nativeRequests.includes("check"));
    await windowsTab.evaluate(()=>{update.current = update.next;document.querySelector("[data-update-check]").click()});
    await windowsTab.waitForFunction(()=>document.querySelector("#desktop-update-settings [data-update-status]").textContent.includes("ist installiert"));
    assert.equal(await windowsTab.locator("#kt-update").isVisible(),false);
    assert.equal(await updateAction.isDisabled(),true);
    useNewWindows = true;
    await windowsTab.reload();
    await windowsTab.waitForFunction(version=>document.getElementById("desktop-version")?.textContent.endsWith(version), next);
    assert.equal(await windowsTab.locator("#toolkit-web-version").textContent(), next);
    // An incremental upgrade leaves the old host installed. Its stale
    // "available" response must not resurface the just-installed release.
    await windowsTab.waitForFunction(()=>nativeRequests.includes("check"));
    await windowsTab.locator('#at-rail [data-go="toolkit-options"]').click();
    await windowsTab.waitForFunction(()=>document.querySelector("#desktop-update-settings [data-update-status]").textContent.includes("ist aktuell"));
    assert.equal(await windowsTab.locator('#kt-update').isVisible(),false);
    assert.equal(await updateAction.isDisabled(),true);
    await windowsTab.locator("#toolkit-pref-tab-account").click();
    await windowsTab.context().setOffline(true);
    await windowsTab.locator("[data-update-check]").click();
    assert.match(await windowsTab.locator("#desktop-update-settings [data-update-status]").textContent(),/offline/);
    assert.deepEqual(await windowsTab.evaluate(()=>nativeRequests),["check"]);
    await windowsTab.context().setOffline(false);
    assert.deepEqual(nativeErrors, []);
    console.log("Windows UI with mocked bridge: metadata-only background check, explicit actions, legacy setup, progress, save retry and actual loaded version");

    const context = await consoleBrowser.newContext({viewport:{width:1440,height:940}});
    await context.addInitScript(()=>window===window.top&&localStorage.setItem("kulinna-tour-v1","done"));
    const browserTab = await context.newPage();
    let useNewBrowser = false;
    await context.route("**/*",route=>{
      const url = route.request().url();
      if (url === browserApp) return route.fulfill({body:useNewBrowser ? target : html,contentType:"text/html; charset=utf-8"});
      if (url === browserFeed) return route.fulfill({json:{version:next}});
      return route.abort();
    });
    await context.route("**/*.exe",route=>route.fulfill({body:"setup fixture",contentType:"application/octet-stream"}));
    const peer = await context.newPage();
    await peer.goto(browserApp);
    await browserTab.goto(browserApp);
    await browserTab.locator("#kt-update").click();
    await browserTab.locator(bannerAction).waitFor();
    assert.ok(await browserTab.locator("#kt-update-setup").isVisible());
    const downloaded = browserTab.waitForEvent("download");
    await browserTab.locator("#kt-update-setup").click();
    assert.equal((await downloaded).suggestedFilename(),"Kulinna Toolkit Setup.exe");
    await peer.waitForFunction(()=>!document.documentElement.hasAttribute("data-toolkit-booting"));
    await browserTab.waitForFunction(()=>!document.documentElement.hasAttribute("data-toolkit-booting"));
    await peer.locator('#at-rail [data-at="writer"]').click();
    await peer.locator("#overview-new").click();
    const writer = peer.locator(".writer-paper:visible .writer-document");
    await writer.click();
    await peer.keyboard.insertText("Diese Zeile bleibt nach dem Update erhalten.");
    await writer.getByText("Diese Zeile bleibt nach dem Update erhalten.").waitFor();
    assert.equal(await browserTab.locator('.global-document-tab:not([data-toolkit-remote])').count(),0);
    await peer.evaluate(()=>{
      const blocker = document.createElement("dialog");
      blocker.id = "test-unsaved-dialog";
      document.body.append(blocker);
      blocker.showModal();
    });
    await browserTab.locator(bannerAction).click();
    await browserTab.waitForFunction(selector=>document.querySelector(selector).textContent.includes("anderen Fenster"),status);
    assert.equal(await browserTab.locator("#toolkit-web-version").textContent(), installed);
    assert.equal(await browserTab.locator("body").evaluate(el=>el.inert), false);
    await peer.evaluate(()=>document.getElementById("test-unsaved-dialog").close());
    useNewBrowser = true;
    if(!await browserTab.locator(bannerAction).isVisible())await browserTab.locator("#kt-update").click();
    await browserTab.locator(bannerAction).click();
    await browserTab.waitForFunction(version=>document.getElementById("toolkit-web-version")?.textContent===version,next);
    await peer.waitForFunction(version=>document.getElementById("toolkit-web-version")?.textContent===version,next);
    const collision = await peer.evaluate(()=>sessionStorage.getItem("test-slot-collision"));
    assert.ok(["true","false"].includes(collision));
    if(collision==="true") assert.match(new URL(peer.url()).hash,/fenster=[a-f0-9-]+/u);
    else assert.equal(peer.url(),browserApp);
    const restored = peer.locator('.global-document-tab:not([data-toolkit-remote]) [role="tab"]');
    await restored.waitFor();
    assert.equal(await restored.count(),1);
    await restored.click();
    await writer.getByText("Diese Zeile bleibt nach dem Update erhalten.").waitFor();
    assert.equal(await browserTab.locator('.global-document-tab:not([data-toolkit-remote])').count(),0);
    console.log("Browser UI: blocked peer prevents reload, updated windows retain typed Writer content");
  } finally { await consoleBrowser.close(); }
})().catch(error=>{console.error(error);process.exit(1);});
