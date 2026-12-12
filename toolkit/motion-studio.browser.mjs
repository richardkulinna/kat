import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||"playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium",args:["--no-sandbox"]});
try{
  const anchor="function wct({goHome:t,view,restore}){";
  const html=readFileSync(process.argv[2],"utf8").replace(anchor,`
    window.motionQA={
      async open(){
        await toolkitKeepTourDraft({area:"motion",file:await toolkitTourFile({area:"motion",value:"Studio"})},false);
        const item=qt().layers.find(l=>l.type==="text");Qk(item);
        return toolkitOpenAdvanced("motion",{panel:"motion72"});
      },
      check(){
        const a={id:"parent",type:"rectangle",color:"#0080ff",w:155,h:100,transform:{x:240,y:210},keyframes:[{time:1000,ease:"linear",value:{x:980}}]};
        const b={id:"child",type:"text",text:"Studio",w:400,h:220,transform:{x:520,y:410}};
        const c={id:"copy",type:"rectangle",color:"#ff6400",w:110,h:100,transform:{x:210,y:610}};
        const scene=N2({duration:3200,layers:[a,b,c]});
        const draw=(s,t=500)=>{
          const canvas=document.createElement("canvas");
          vp(canvas,s,t,{maxEdge:640,watermark:false});
          const data=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
          let hash=0;for(let i=0;i<data.length;i++)hash=(Math.imul(31,hash)+data[i])>>>0;
          return hash;
        };
        const before=draw(scene);
        const test=fn=>{const s=structuredClone(scene);fn(s);return draw(N2(s))!==before;};
        const curve=test(s=>s.layers[0].keyframes[0].curve72=[.2,0,.8,.1]);
        const parent=test(s=>s.layers[1].studio72={parent:"parent"});
        const component=test(s=>s.layers[2].studio72={master:"parent"});
        const text=test(s=>s.layers[1].studio72={weight:300,tracking:16});
        const camera=test(s=>s.studio72={frames:[{time:1000,x:200,z:120,pitch:7}]});
        const shutter=test(s=>s.studio72={shutter:350});
        const beat=test(s=>s.layers[1].studio72={beat:50});
        scene.layers[1].studio72={depth:700,parent:"parent",weight:300,tracking:8};
        scene.studio72={bpm:110,shutter:120,x:50};
        const unfocused=draw(N2(scene));
        scene.studio72.aperture=14;
        const depth=draw(N2(scene))!==unfocused;
        scene.layers[0].keyframes[0].curve72=[.1,.4,.3,.9];
        scene.layers[2].studio72={master:"parent",beat:20};
        const p=N2(scene),stored=aH(VT(p));
        return {curve,parent,component,text,camera,shutter,beat,depth,reopen:draw(p)===draw(stored)&&!!stored.layers[0].keyframes[0].curve72,pose:toolkitMotion72.pose(stored,stored.layers[1],500)};
      },
      seek(t){Lf(t);},
      current(){return {time:Ue.time,id:sa().id,tracking:sa().studio72?.tracking,depth:sa().studio72?.depth};},
      saved(){const saved=aH(VT(qt()));return {camera:saved.studio72?.frames,curves:saved.layers.flatMap(l=>l.keyframes.filter(k=>k.curve72)).length};}
    };
  `+anchor);
  const page=await browser.newPage({viewport:{width:1480,height:910}});
  const errors=[];
  page.on("pageerror",e=>{errors.push(e.message);console.log(e.message);});
  const site="https://tools.kulinna.art/toolkit/studio/";
  await page.route("**/*",route=>route.request().url()===site?route.fulfill({body:html,contentType:"text/html; charset=utf-8"}):route.abort());
  await page.addInitScript(()=>window===top&&localStorage.setItem("kulinna-tour-v1","done"));
  await page.goto(site,{waitUntil:"domcontentloaded",timeout:60000});
  page.setDefaultTimeout(7500);
  assert(await page.evaluate(()=>motionQA.open()));
  const result=await page.evaluate(()=>motionQA.check());
  console.log(result);
  for(const [key,value] of Object.entries(result))assert(value,key);
  const panel=page.locator(".m72");
  await panel.getByLabel("Abspielposition (Sekunden)").fill("0.5");
  await panel.getByLabel("Abspielposition (Sekunden)").press("Tab");
  await panel.getByRole("button",{name:"Keyframe mit Kurve setzen"}).click();
  await panel.getByText("3D-Kamera und Schärfe",{exact:true}).click();
  await panel.locator('[data-motion72="x"]').fill("90");
  await panel.getByText("Kamerapose setzen",{exact:true}).click();
  const saved=await page.evaluate(()=>motionQA.saved());
  assert.equal(saved.camera[0].x,90);assert.equal(saved.curves,1);
  const input=k=>panel.locator('[data-motion72="'+k+'"]');
  const at=panel.getByLabel("Abspielposition (Sekunden)");
  await page.evaluate(()=>motionQA.seek(0));
  assert.equal(await at.inputValue(),"0");
  await input("x").fill("134");
  await panel.getByText("Kamerapose setzen",{exact:true}).click();
  await page.locator("#motion-key-next").click();
  const next=await page.evaluate(()=>motionQA.current());
  assert(next.time>0);
  assert(Math.abs(Number(await at.inputValue())*1000-next.time)<1);
  const x=await input("x").inputValue();
  await input("x").fill("70");
  await panel.getByText("Kamerapose setzen",{exact:true}).click();
  await page.locator("#motion-undo").click();
  assert.equal(await input("x").inputValue(),x);
  await panel.getByText("Typografie",{exact:true}).click();
  await input("tracking").fill("22");
  await panel.getByText("Typografie anwenden",{exact:true}).click();
  assert.equal((await page.evaluate(()=>motionQA.current())).tracking,22);
  await page.locator("#motion-undo").click();
  assert.notEqual(await input("tracking").inputValue(),"22");
  await panel.getByText("Ebene, Parenting und Komponenten",{exact:true}).click();
  await input("depth").fill("180");
  await panel.getByText("Ebene aktualisieren",{exact:true}).click();
  assert.equal((await page.evaluate(()=>motionQA.current())).depth,180);
  await page.locator(".motion-layer-choice[aria-pressed=false]").first().click();
  assert.equal(await panel.locator("select").first().inputValue(),(await page.evaluate(()=>motionQA.current())).id);
  assert.deepEqual(errors,[]);
  console.log("Motion effects and persisted controls passed.");
}finally{await browser.close();}
