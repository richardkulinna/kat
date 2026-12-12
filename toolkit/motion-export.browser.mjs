import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
try {
 const p=await browser.newPage({viewport:{width:1380,height:840},reducedMotion:"reduce"});
 const errors=[];
 p.on("pageerror",error=>{errors.push(error.message);console.log(error.message)});
 const site="https://tools.kulinna.art/toolkit/studio/";
 const body=readFileSync(process.argv[2]);
 await p.route("**/*",route=>route.request().url().startsWith(site)?
   route.fulfill({body,contentType:"text/html; charset=utf-8"}):route.abort());
 await p.addInitScript(()=>{ if(window===window.top)localStorage.setItem("kulinna-tour-v1","done"); });
 await p.goto(site+"#app=motion&editor=1");
 p.setDefaultTimeout(5000);
 const dir=mkdtempSync(join(tmpdir(),"motion72-"));
 console.log("Exports",dir);
 await p.locator("#motion-tab-file").waitFor();
 await p.locator("#motion-sample").evaluate(el=>el.click());
 await p.waitForTimeout(300);
 await p.locator("#motion-duration").evaluate(el=>{el.value="1";el.dispatchEvent(new Event("change",{bubbles:true}));});
 await p.locator("#motion-fps").selectOption("15",{force:true});
 await p.locator("#motion-tab-file").click();
 for(const ext of ["mp4","gif","json","webm"]){
   await p.locator("#motion-export-video").click();
   const modal=p.locator("dialog.toolkit-export-dialog:modal");
   await modal.waitFor();
   await modal.locator("select").first().selectOption(ext);
   assert.ok(await modal.locator(".kt-motion-format-hint").isVisible());
   const [file]=await Promise.all([p.waitForEvent("download",{timeout:30000}),modal.locator("[type=submit]").click()]);
   assert.ok(file.suggestedFilename().endsWith("."+ext));
   const path=join(dir,"out."+ext);
   await file.saveAs(path);
   if(ext==="json"){
     const animation=JSON.parse(readFileSync(path,"utf8"));
     assert.equal(animation.op,15);
     assert.equal(animation.fr,15);
     assert.ok(animation.assets.length>1);
     assert.ok(animation.assets.every(a=>a.p.startsWith("data:image/png;base64,")));
     assert.ok(animation.layers.every(l=>animation.assets.some(a=>a.id===l.refId)));
     assert.equal(animation.layers.at(-1).op,animation.op);
     console.log("Lottie",animation.assets.length,animation.fr,animation.op);
   }else{
     const info=JSON.parse(execFileSync("ffprobe",["-v","error","-count_frames","-show_streams","-of","json",path]));
     const stream=info.streams[0];
     assert.equal(Number(stream.nb_read_frames),15);
     assert.equal(stream.codec_name,({mp4:"h264",gif:"gif",webm:"vp8"})[ext]);
     const hashes=execFileSync("ffmpeg",["-threads","1","-v","error","-xerror","-i",path,"-f","framemd5","-"],{encoding:"utf8"});
     const frames=hashes.split("\n").filter(row=>/^0,/.test(row)).map(row=>row.split(",").at(-1));
     assert.ok(new Set(frames).size>1,"Export must contain moving frames");
     console.log(stream.codec_name,stream.nb_read_frames,stream.duration,stream.width,stream.height);
   }
 }
 assert.deepEqual(errors,[]);
} finally { await browser.close(); }
