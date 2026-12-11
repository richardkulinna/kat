// Run with: node toolkit/design-fragment-links.browser.mjs path/to/built-toolkit.html
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const site = "https://design-fragment.test/";
assert(process.argv[2], "Pass the built Toolkit HTML path as the first argument");
const source = fs.readFileSync(process.argv[2], "utf8");
const anchor = "function wct({goHome:t,view,restore}){";
assert(source.includes(anchor));
const html = source.replace(anchor, 
  'window.fragmentQA = {' +
  ' source(type, extra){us("design"); const d=Ust(Y6({layers:[{id:"sample-layer",type,...extra}]})); return d.id;},' +
  ' switchSource(id){return pnn(id);},' +
  ' copy(){return EE.get("design").copy("copy");},' +
  ' openPresent(){us("slides"); Bfe();},' +
  ' clipboard(){return Br("decks",C7e);},' +
  ' current(){return yt().objects.at(-1);},' +
  ' async paste(packet, fresh=true){if(fresh){us("slides"); Bfe();} await EE.get("slides").paste(packet); return yt().objects.at(-1)?.id;},' +
  ' sourceObject(id){return TC(id)?.document.layers[0];},' +
  ' slideObject(id){return yt().objects.find(object=>object.id===id);},' +
  ' editSource(id, values){const session=TC(id); ec({...session.document,layers:session.document.layers.map(layer=>({...layer,...values}))},session.selected,session);},' +
  ' editSlide(id, values){en(()=>Object.assign(this.slideObject(id),values));},' +
  ' region(){return ze.slides[0].objects.length;},' +
  ' serializes(id){const saved=tae(SEt()); return saved.slides.flatMap(slide=>slide.objects).find(object=>object.id===id);},' +
  ' async closeSource(id){return mnn(id,{transferred:true});},' +
  ' sourceArtifact(id){return Oae(TC(id).document);},' +
  ' reopen(payload){return Ust(Jz(payload)).id;}' +
  '};' + anchor);

const browser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
try {
  const page = await browser.newPage({viewport:{width:1440,height:940}});
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], {origin:site});
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*",route=>route.request().url() === site
    ? route.fulfill({body:html, contentType:"text/html; charset=utf-8"}) : route.abort());
  await page.goto(site);
  await page.waitForFunction(()=>window.fragmentQA&&!document.documentElement.hasAttribute("data-toolkit-booting"));
  const textSource = await page.evaluate(()=>fragmentQA.source("text",{text:"Erster Inhalt"}));
  const packet = await page.evaluate(()=>fragmentQA.copy());
  assert(packet.designFragmentOffer);
  const target = await page.evaluate(packet=>fragmentQA.paste(packet),packet);
  const saved = await page.evaluate(target=>fragmentQA.serializes(target),target);
  assert.equal(saved.designFragmentLink.base.text,"Erster Inhalt");

  await page.evaluate(({source,id})=>{
    fragmentQA.editSlide(id,{x:300,y:200});
    fragmentQA.editSource(source,{text:"Design wurde geändert",x:4,y:8});
  },{source:textSource,id:target});
  await page.waitForFunction(id=>fragmentQA.slideObject(id).text==="Design wurde geändert",target);
  const position = await page.evaluate(id=>({x:fragmentQA.slideObject(id).x,y:fragmentQA.slideObject(id).y}),target);
  assert.deepEqual(position,{x:300,y:200});
  await page.evaluate(id=>fragmentQA.editSlide(id,{text:"Present wurde geändert"}),target);
  await page.waitForFunction(source=>fragmentQA.sourceObject(source).text==="Present wurde geändert",textSource);
  const sourceArtifact = await page.evaluate(source=>fragmentQA.sourceArtifact(source),textSource);
  await page.evaluate(source=>fragmentQA.closeSource(source),textSource);
  await page.evaluate(id=>fragmentQA.editSlide(id,{text:"Wartet auf Design"}),target);
  await page.waitForTimeout(1000);
  assert.equal(await page.evaluate(id=>fragmentQA.slideObject(id).text,target),"Wartet auf Design");
  const restored = await page.evaluate(payload=>fragmentQA.reopen(payload),sourceArtifact);
  await page.waitForFunction(id=>fragmentQA.sourceObject(id).text==="Wartet auf Design",restored);
  const button = page.locator('.slide-object[data-id="'+target+'"] button[aria-label="Design-Verknüpfung"]');
  await button.click();
  await page.getByText("Verknüpfung trennen",{exact:true}).click();
  assert.equal(await page.evaluate(id=>Boolean(fragmentQA.slideObject(id).designFragmentLink),target),false);

  const shapeSource = await page.evaluate(()=>fragmentQA.source("rectangle",{fill:"#336699",stroke:"#cccccc",shapeStyle:"both"}));
  await page.evaluate(()=>document.activeElement?.blur());
  await page.keyboard.press("Control+c");
  await page.waitForFunction(async()=>Boolean((await fragmentQA.clipboard())?.packet?.designFragmentOffer));
  await page.evaluate(()=>fragmentQA.openPresent());
  await page.keyboard.press("Control+v");
  await page.waitForFunction(()=>fragmentQA.current()?.designFragmentLink?.type==="rectangle");
  const shape = await page.evaluate(()=>fragmentQA.current().id);
  await page.evaluate(id=>fragmentQA.editSlide(id,{fill:"#aabbcc",shapeStyle:"solid",rotation:30}),shape);
  await page.waitForFunction(id=>fragmentQA.sourceObject(id).fill==="#aabbcc",shapeSource);
  assert.equal(await page.evaluate(id=>fragmentQA.sourceObject(id).rotation,shapeSource),0);
  assert.deepEqual(errors,[]);
  console.log("Design fragment copy, Ctrl+C/Ctrl+V, both sync directions, independent position/rotation, offline preservation, reopen and detach passed.");
} finally {
  await browser.close();
}
