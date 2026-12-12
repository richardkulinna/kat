import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox"]});
try{
  const page=await browser.newPage({viewport:{width:1480,height:950}});
  const errors=[];
  page.on("pageerror",error=>{console.log(error.message);errors.push(error.message);});
  const anchor="function wct({goHome:t,view,restore}){";
  const html=readFileSync(process.argv[2],"utf8").replace(anchor,`
    window.smartQA={
      async open(area){
        await toolkitKeepTourDraft({area,file:await toolkitTourFile({area,value:"60"})},false);
        if(area==="design")Re.selected=[Re.document.layers.find(o=>o.type==="text").id];
        if(area==="motion"){Ue.selectedId=qt().layers.find(o=>o.type==="text").id;Ue.extraSelected=[];}
        if(area==="slides"){La=yt().objects.find(o=>o.type==="text").id;na.clear();na.add(La);}
        if(area==="writer")De.editor.commands.setTextSelection(1);
        if(area==="data")toolkitSelectLinkedDataRange("B3");
      },
      read(area){
        if(area==="writer")return De.editor.state.doc.firstChild.textContent;
        if(area==="design")return q0()[0]?.text;
        if(area==="slides")return Ho()[0]?.text;
        if(area==="motion")return Bf()[0]?.text;
      },
      set(value){zk(ve,[{row:2,column:1,raw:value}]);toolkitSmartObjects.sync();},
      citation(){const dataLink=qm(toolkitChartLink(ve));return Qq({kind:"image",alt:"Diagramm",dataLink}).title;},
      drawer(area){return toolkitOpenAdvanced(area,{panel:"smart-objects"});}
    };
  `+anchor);
  const site="https://smart.test/";
  await page.route("**/*",route=>route.request().url()===site?route.fulfill({body:html,contentType:"text/html; charset=utf-8"}):route.abort());
  await page.addInitScript(()=>window===window.top&&localStorage.setItem("kulinna-tour-v1","done"));
  await page.goto(site);
  const panel=page.locator('[data-toolkit-advanced-option=smart-objects]');
  const click=name=>panel.getByRole("button",{name,exact:true}).click({timeout:4000});
  const mode=value=>panel.locator("select").selectOption(value);
  for(const area of ["data","design","slides","motion","writer"]){
    await page.evaluate(a=>smartQA.open(a),area);
    await page.waitForTimeout(250);
    assert(await page.evaluate(a=>smartQA.drawer(a),area),area);
    console.log(area,(await panel.innerText()).slice(0,160));
    if(area==="data"){assert.match(await page.evaluate(()=>smartQA.citation()),/Diagramm · .+ · A1:B3/);await click("Als Quelle merken");continue;}
    const read=()=>page.evaluate(a=>smartQA.read(a),area);
    const set=value=>page.evaluate(v=>smartQA.set(v),value);
    await set("60");await mode("live");await click("Inhalt übernehmen");
    assert.equal(await read(),"60",await panel.innerText());
    await set("88");assert.equal(await read(),"88",await panel.innerText());
    await mode("confirm");await click("Modus anwenden");
    await set("23");assert.equal(await read(),"88");
    await click("Jetzt übernehmen");assert.equal(await read(),"23");
    await mode("frozen");await click("Modus anwenden");
    await set("15");assert.equal(await read(),"23");
    await mode("detached");await click("Modus anwenden");
    assert.equal(await read(),"15");
    await set("18");assert.equal(await read(),"15");
  }
  assert.deepEqual(errors,[]);
  console.log("Four Smart Object modes passed in five editors");
}finally{await browser.close();}
