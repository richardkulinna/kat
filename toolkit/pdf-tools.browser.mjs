import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox"]});
try{
  const anchor="function wct({goHome:t,view,restore}){";
  const html=readFileSync(process.argv[2],"utf8").replace(anchor,`
    window.pdfQA={
      async start(){
        await UY.pdf;
        const pdf=await $o.create();
        const p=pdf.addPage([600,800]);
        p.drawText("Geheimbericht",{x:45,y:700,size:26});
        const fields=pdf.getForm();
        const f=fields.createTextField("Vorname");
        f.setText("Alt");
        f.addToPage(p,{x:85,y:580,width:160,height:33});
        const box=fields.createCheckBox("Freigabe");
        box.addToPage(p,{x:50,y:580,width:23,height:23});
        const file=new File([await pdf.save()],"Beispiel.pdf",{type:"application/pdf"});
        await Ls.pdf.openFile(file);us("pdf",{focus:false});
        return toolkitOpenAdvanced("pdf",{panel:"pdf-tools71"});
      },
      checkDownload:async bytes=>{
        const pdf=await $o.load(Uint8Array.from(bytes));
        const source=new Tc();
        await source.open(IY(Uint8Array.from(bytes)));
        try{
          const display=await source.renderRegion(1,{x:0,y:0,w:1,h:1},600);
          return [await source.toolkitSpeechPageText(1),pdf.getForm().getFields().length,
            ...display.getContext("2d").getImageData(65,90,1,1).data];
        }finally{source.close();}
      },
      compare:async()=>{
        const pdf=await $o.create();
        pdf.addPage([600,800]).drawText("Neuer Stand",{x:45,y:700,size:26});
        return Array.from(await pdf.save());
      },
      check:async()=>{
        const reader=new Tc();
        await reader.open(Be.file);
        try{
          const file=await toolkitPdf71.raster(reader,new Map([[1,[{x:.05,y:.06,w:.55,h:.1}]]]),false,()=>{});
          const scan=new Tc();
          await scan.open(IY(file));
          const text=await scan.toolkitSpeechPageText(1);
          const picture=await scan.renderRegion(1,{x:0,y:0,w:1,h:1},600);
          const pixel=[...picture.getContext("2d").getImageData(65,90,1,1).data];
          scan.close();
          const doc=await $o.load(file);
          const smaller=await toolkitPdf71.raster(reader,new Map(),true,()=>{});
          const original=await $o.load(await Be.file.arrayBuffer());
          const host=document.createElement("div"),fields=toolkitPdf71.forms(original,host,await Be.file.arrayBuffer());
          host.querySelector("input:not([type=checkbox])").value="Müller";
          host.querySelector("input[type=checkbox]").checked=true;
          const filled=await $o.load(await fields.save());
          host.querySelector("input:not([type=checkbox])").value="Alt";
          host.querySelector("input[type=checkbox]").checked=false;
          const reset=await $o.load(await fields.save());
          return {reset:reset.getForm().getTextField("Vorname").getText(),resetBox:reset.getForm().getCheckBox("Freigabe").isChecked(),text,pixel,fields:doc.getForm().getFields().length,compressed:smaller.length,
            original:await reader.toolkitSpeechPageText(1),value:filled.getForm().getTextField("Vorname").getText(),
            checked:filled.getForm().getCheckBox("Freigabe").isChecked()};
        }finally{reader.close();}
      }
    };
  `+anchor);
  const page=await browser.newPage({viewport:{width:1366,height:850}});
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.log(e.message);});
  const site="https://tools.kulinna.art/toolkit/studio/";
  await page.route("**/*",route=>route.request().url()===site?route.fulfill({body:html,contentType:"text/html; charset=utf-8"}):route.abort());
  await page.addInitScript(()=>window===top&&localStorage.setItem("kulinna-tour-v1","done"));
  await page.goto(site,{waitUntil:"domcontentloaded",timeout:60000});
  page.setDefaultTimeout(12000);
  console.log("drawer",await page.evaluate(()=>pdfQA.start()));
  await page.locator("#pdf71-open").click();
  const el=id=>page.locator('#pdf71 [data-p="'+id+'"]');
  const canvas=page.locator("#pdf71 canvas");
  await canvas.waitFor();
  const r=await canvas.boundingBox();
  await page.mouse.move(r.x+35,r.y+50);await page.mouse.down();await page.mouse.move(r.x+410,r.y+160);await page.mouse.up();
  assert.equal(await el("run").isEnabled(),true);
  await el("run").click();
  const exporter=page.locator("dialog.toolkit-export-dialog[open]");
  await exporter.waitFor({timeout:45000});
  const download=page.waitForEvent("download");
  await exporter.locator("button[type=submit]").click();
  const saved=await download;
  assert.equal(await saved.failure(),null);
  assert.match(saved.suggestedFilename(),/Geschw.*Kopie.*pdf$/i);
  const delivered=Array.from(readFileSync(await saved.path()));
  assert.deepEqual(await page.evaluate(data=>pdfQA.checkDownload(data),delivered),["",0,0,0,0,255]);
  await el("undo").click();
  await el("mode").selectOption("audit");
  await el("status").filter({hasText:"Hinweise"}).waitFor();
  await el("mode").selectOption("forms");
  await page.locator("#pdf71 .p71-fields input").first().waitFor();
  await el("mode").selectOption("compare");
  await page.locator('#pdf71 input[type=file]').setInputFiles({name:"Neu.pdf",mimeType:"application/pdf",buffer:Buffer.from(await page.evaluate(()=>pdfQA.compare()))});
  await el("status").filter({hasText:"abweichende Bildpunkte"}).waitFor();
  assert.equal(await canvas.count(),3);
  assert.doesNotMatch(await el("status").innerText(),/· 0 abweichende/);
  const result=await page.evaluate(()=>pdfQA.check());
  assert.deepEqual(result.pixel,[0,0,0,255]);assert.equal(result.text,"");assert.equal(result.fields,0);
  assert.match(result.original,/Geheimbericht/);assert.equal(result.value,"Müller");assert.equal(result.reset,"Alt");assert.equal(result.resetBox,false);assert.equal(result.checked,true);
  assert(result.compressed>0);assert.deepEqual(errors,[]);
  console.log("PDF raster, opaque masked pixels, text and field removal, forms, compression and audit passed.");
}finally{await browser.close();}
