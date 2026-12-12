// node toolkit/flow.browser.mjs toolkit/kulinna-toolkit.html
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
  await page.goto(site+"#app=flow");
  const flow=page.locator(".kt-flow73");
  const field=name=>flow.locator('[name="'+name+'"]');
  const action=name=>flow.locator('[data-flow="'+name+'"]');
  const preview=async()=>{
    await field("read").check();
    await action("preview").click();
    await field("output").waitFor();
  };
  const download=async()=>{
    await field("write").check();
    const event=page.waitForEvent("download");
    await action("export").click();
    const file=await event;
    return readFileSync(await file.path());
  };
  await action("sample").click();
  assert.ok(await action("preview").isDisabled());
  await preview();
  assert.equal(await field("output").inputValue(),"Entwurf\nDruck");
  assert.equal((await download()).toString(),"Entwurf\nDruck");
  await field("text").fill("Test");
  assert.ok(await action("preview").isDisabled());
  assert.ok(await field("output").isHidden());
  await field("recipe").selectOption("1");
  await field("source").selectOption("files");
  await field("files").setInputFiles([
    {name:"Daten.csv",mimeType:"text/csv",buffer:Buffer.from("Titel;Wert\nPlan;10")},
    {name:"Werte.json",mimeType:"application/json",buffer:Buffer.from('[{"Name":"=1+1"}]')},
    {name:"Tabelle.kdata",mimeType:"application/json",buffer:Buffer.from('{"format":"kulinna-data","version":1,"cells":[["A1","=3+2"]]}')}
  ]);
  await preview();
  assert.equal(JSON.parse(await field("output").inputValue())[0].Wert,"10");
  await field("result").selectOption("1");
  assert.match(await field("output").inputValue(),/'=1\+1/);
  await field("result").selectOption("2");
  assert.match(await field("output").inputValue(),/'=3\+2/);
  const bytes=await download();
  assert.equal(bytes.readUInt32LE(),0x04034b50);
  assert.ok(bytes.includes(Buffer.from("01-Daten-Flow.json")));
  assert.ok(bytes.includes(Buffer.from("02-Werte-Flow.csv")));
  await flow.locator("summary").click();
  const plugin={version:1,name:"Probe",permissions:["input"],steps:[{op:"trim"}]};
  const check=async obj=>{
    await field("script").fill(JSON.stringify(obj));
    await action("check").click();
  };
  await check({...plugin,permissions:["input","network"]});
  assert.ok(await field("read").isDisabled());
  await check({...plugin,steps:[{op:"exec"}]});
  assert.ok(await field("read").isDisabled());
  await check(plugin);
  await action("save").click();
  await page.reload();
  await field("recipe").selectOption({label:"Eigener Ablauf · Probe"});
  await field("text").fill("  Test  ");
  await preview();
  assert.equal(await field("output").inputValue(),"Test");
  assert.ok(await action("export").isHidden());
  await page.setViewportSize({width:390,height:780});
  assert.ok(await flow.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  assert.deepEqual(errors,[]);
  console.log("Flow · Vorschau, Widerruf, TXT, CSV/JSON-Stapel und ZIP, Plugin-Rechte, Speicherung, 390 px");
}finally{await browser.close()}
