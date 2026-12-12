// node toolkit/team-files.browser.mjs path/to/built-toolkit.html
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const js=readFileSync(new URL("./toolkit-v074-files.js",import.meta.url),"utf8");
const css=readFileSync(new URL("./toolkit-v074-files.css",import.meta.url),"utf8");
const moduleURL="data:text/javascript;base64,"+Buffer.from(js+"\nexport {teamValidFiles74};").toString("base64");
const {teamValidFiles74:valid}=await import(moduleURL);
const entry=(name,data="QQ==")=>({name,data});
assert.ok(valid([]));
assert.ok(valid([entry("Text.txt",""),entry("Fähre.jpg","/w=="),entry("Notizen","YWJjZA==")]));
for(const name of ["","..","Folder/file","C:Datei","a\\b","a\0b","x\u202ey","\ud800","Stern*","a?","lpt².doc","Nul.txt","CON .txt","conout$","COM1","Datei."," Datei","Datei ","a".repeat(256),"ü".repeat(128)])
  assert.equal(valid([entry(name)]),false,name);
for(const data of ["QQ","AA AAA==","\n","QQ=\n","QQ=_","Q===","AA==AA==","AB==","AAB=","%%%=",23,null,{}])
  assert.equal(valid([entry("A",data)]),false,String(data));
for(const invalid of [null,2,{},[null],new Array(1),[{}],[{name:"B"}],[{...entry("A"),extra:true}],
  [{...entry("A"),[Symbol()]:true}],[Object.create(entry("Test"))],
  [entry("AbC"),entry("abc")],[entry("Ä"),entry("A\u0308")],
  Object.assign([entry("A")],{extra:true}),[{get name(){throw Error()},data:""}]])
  assert.equal(valid(invalid),false);
const maximum=Array.from({length:10},(_,i)=>entry(String(i)));
assert.ok(valid(maximum));
assert.equal(valid([...maximum,entry("11")]),false);
const limit=2*1024*1024;
const full=entry("Max.bin",Buffer.alloc(limit,0xfe).toString("base64"));
assert.ok(valid([full]));
assert.equal(valid([full,entry("one-byte")]),false);
assert.equal(valid([entry("too-large",Buffer.alloc(limit+1).toString("base64"))]),false);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:390,height:760},reducedMotion:"reduce"});
 const errors=[];
 page.on("pageerror",error=>errors.push(error.message));
 const site="https://tools.kulinna.art/toolkit/studio/";
 let body=readFileSync(process.argv[2],"utf8");
 const marker="/* KT_HUB70_REGISTER */";
 // Use the real hub and native drag listeners. Only this in-memory fixture
 // replaces Notes, providing a small host for editable and read-only mounts.
 if(!body.includes("function teamFiles74(")){
   body=body.replace(marker,()=>js+"\n"+marker).replace("</head>",()=>"<style>"+css+"</style></head>");
 }
 body=body.replace(marker,()=>`toolkitHub70.register("notes",host=>{
   host.classList.add("team74");
   const wrap=document.createElement("div");
   host.append(wrap);
   window.entries74=[];
   window.render74=editable=>teamFiles74(wrap,entries74,editable?(next=>{window.entries74=next;}):null);
   render74(true);
 });`);
 await page.route("**/*",route=>route.request().url().startsWith(site)?
   route.fulfill({body,contentType:"text/html; charset=utf-8"}):route.abort());
 await page.goto(site+"#app=notes");
 page.setDefaultTimeout(5000);
 const root=page.locator(".team-files74"),input=root.locator('input[type="file"]');
 const row=name=>root.locator("li").filter({hasText:name});
 const payload=Buffer.from("<img src=x onerror=alert(1)>\nKeine HTML-Ausführung.");
 const textFile={name:"Notiz.txt",mimeType:"text/plain",buffer:payload};
 await input.setInputFiles(textFile);
 await row("Notiz.txt").getByText("Vorschau").click();
 assert.equal(await root.locator("pre").textContent(),payload.toString());
 assert.equal(await root.locator("pre img").count(),0);
 await input.setInputFiles([textFile,{...textFile,name:"andere.txt"}]);
 assert.equal(await root.locator("li").count(),1);
 await input.setInputFiles({...textFile, name:"groß.bin",buffer:Buffer.alloc(limit)});
 assert.match(await root.locator("[role=status]").innerText(),/größer/);
 const drop=async()=>root.evaluate(el=>{
   const transfer=new DataTransfer();
   for(const ext of ["png","jpeg"]){
     const canvas=document.createElement("canvas");
     const raw=atob(canvas.toDataURL("image/"+ext).split(",")[1]);
     transfer.items.add(new File([Uint8Array.from(raw,c=>c.charCodeAt(0))],"Test."+ext,{type:"image/"+ext}));
   }
   transfer.items.add(new File(["<svg onload='alert(1)'></svg>"],"Fake.png",{type:"image/png"}));
   el.dispatchEvent(new DragEvent("drop",{dataTransfer:transfer,bubbles:true,cancelable:true}));
 });
 await drop();
 for(const ext of ["png","jpeg"]){
   const image=row("Test."+ext);
   await image.getByText("Vorschau").click();
   await image.locator("canvas").waitFor();
 }
 await row("Fake.png").getByText("Vorschau").click();
 await row("Fake.png").getByText(/keine sichere Vorschau/).waitFor();
 await row("Fake.png").getByText("Entfernen").click();
 assert.equal(await root.locator("li").count(),3);
 await page.evaluate(()=>render74(false));
 assert.equal(await input.count(),0);
 assert.equal(await root.getByText("Entfernen").count(),0);
 await drop();
 assert.equal(await page.evaluate(()=>entries74.length),3);
 await row("Notiz.txt").getByText("Herunterladen").click();
 await root.getByText(/Schadsoftware/).waitFor();
 const [download]=await Promise.all([page.waitForEvent("download"),root.getByText("Datei speichern").click()]);
 assert.equal(download.suggestedFilename(),"Notiz.txt");
 assert.deepEqual(readFileSync(await download.path()),payload);
 assert.ok(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 if(body.includes('toolkitHub70.register("team",')){
   // Production Team host: verify the callback persists the bytes in the next version.
   await page.evaluate(()=>location.hash="app=team");
   const team=page.locator(".team74");
   const click=name=>team.getByRole("button",{name,exact:true}).click();
   await click("Projekt erstellen");
   await team.getByLabel("Projektname").fill("Testanhänge");
   await click("Lokal anlegen");
   await input.setInputFiles(textFile);
   await row("Notiz.txt").waitFor();
   await click("Version speichern");
   await team.locator(".t74-msg").filter({hasText:"Auf diesem Gerät gesichert"}).waitFor();
   await page.reload();
   await click("Testanhänge");
   await row("Notiz.txt").getByText("Vorschau").click();
   assert.equal(await root.locator("pre").textContent(),payload.toString());
   assert.ok(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   console.log("Integrated Team version saved and restored on reload.");
 }
 assert.deepEqual(errors,[]);
 console.log("Team files passed validation, atomic selection, drag/drop, safe previews, removal, read-only and byte-exact download.");
} finally{await browser.close();}
