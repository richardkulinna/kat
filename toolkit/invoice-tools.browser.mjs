import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox"]});
try{
  const anchor="  function paymentEvents(record) { return record.paymentEvents ?? []; }";
  const html=readFileSync(process.argv[2],"utf8").replace(anchor,`
    window.invQA={
      async start(){
        await UY.invoice;us("invoice");
        const form=Object.assign(toolkitInvoiceTemplateForm("studio"),{recipientName:"Beispiel",recipientAddress:"Beispiel 8",issuerName:"Studio Müller",issuerAddress:"Beispiel 9",iban:"DE89370400440532013000",due:toolkitInvoiceDueAfter(-2)});
        const r={id:$e(),form,version:1,modified:Date.now(),issue:{number:"K-2026-00001",date:toolkitInvoiceDueAfter(-12),gross:toolkitInvoiceTotals(form).gross},paymentEvents:[{cents:1000,date:toolkitInvoiceDueAfter(-1)}]};
        await write(s=>({...s,records:[r]}));
        return toolkitOpenAdvanced("invoice",{panel:"finance73"});
      },
      check:()=>({qr:epc73(register.records[0]),csv:csv73(register.records,"1900-01-01","2999-12-31"),next:next73({next:"2028-01-31",day:31,months:1})}),
      reopen:finance73,book:()=>Br("decks",financeKey73),count:()=>register.records.length
    };
  `+anchor);
  const page=await browser.newPage({viewport:{width:1366,height:850}});
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.log(e.message);});
  const site="https://tools.kulinna.art/toolkit/studio/";
  await page.route("**/*",route=>route.request().url()===site?route.fulfill({body:html,contentType:"text/html; charset=utf-8"}):route.abort());
  await page.addInitScript(()=>window===top&&localStorage.setItem("kulinna-tour-v1","done"));
  await page.goto(site,{waitUntil:"domcontentloaded",timeout:60000});
  page.setDefaultTimeout(7000);
  assert(await page.evaluate(()=>invQA.start()));
  await page.locator("#finance73-open").click();
  const ui=page.locator("#invoice73");
  const click=name=>ui.getByRole("button",{name,exact:true}).click();
  const result=await page.evaluate(()=>invQA.check());console.log(result);
  assert.equal(result.next,"2028-02-29");assert.match(result.csv,/310,00.*58,90.*368,90/);assert.match(result.qr,/EUR358.90/);
  await click("SEPA-QR");await click("QR-Code anzeigen");
  const png=await ui.locator("canvas").evaluate(c=>c.toDataURL().split(",")[1]);
  if(process.env.QR_TEST_PATH)writeFileSync(process.env.QR_TEST_PATH,Buffer.from(png,"base64"));
  await click("Mahnwesen");await click("Erinnerung prüfen");await click("Bestätigen und PDF erstellen");
  assert.match(await ui.locator("footer").innerText(),/bestätige/);
  await ui.locator("input[type=checkbox]").check();
  const payment=page.waitForEvent("download");await click("Bestätigen und PDF erstellen");await payment;
  await click("Zeit");await ui.getByLabel("Kunde").fill("Test");await ui.getByLabel("Leistung").fill("Konzeption");await click("Zeit speichern");
  await click("Wiederholungen");await click("Reihe anlegen");
  await click("Angebote");await click("Angebot anlegen");
  const download=page.waitForEvent("download");await click("Angebots-PDF");await download;
  await click("Als Rechnungsentwurf");await ui.waitFor({state:"detached"});
  const book=await page.evaluate(()=>invQA.book());
  assert(book.offers[0].draftId);assert.equal(book.reminders.length,1);assert.equal(book.time[0].cents,8500);assert.equal(book.rules.length,1);
  assert.equal(await page.evaluate(()=>invQA.count()),2);
  assert.deepEqual(errors,[]);
  console.log("Invoices, offer PDF, conversion, payment reminders, tax, recurrence, time and QR passed.");
}finally{await browser.close();}
