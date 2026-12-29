"""Read-only .ktransfer and ZIP imports, including cancellation after writes have started."""
import hashlib
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
source=Path(sys.argv[1]).read_text()
anchor='const archive115=mirror88.archive.selection115;'
assert source.count(anchor)==1
# Other background index refreshes also broadcast archive-changed. Count only
# those emitted from the selective commit under test.
i=source.index("const selection115=(()=>{")
j=source.index('document.dispatchEvent(new Event("kulinna:archive-changed"));',i)
source=source[:j]+"window.commitEvents115++;"+source[j:]
source=source.replace(anchor,anchor+r'''
window.round115=async direct=>{
  const api=archive115, abort=()=>new AbortController(), live=()=>abort().signal;
  const assert=(ok,label)=>{if(!ok)throw Error(label)};
  const cancelled=async fn=>{
    const ctrl=abort();
    try{await fn(ctrl);throw Error("not aborted")}
    catch(error){assert(error.name==="AbortError","expected cancellation: "+error.message)}
  };
  const db=await Kv();
  const write=records=>new Promise((resolve,reject)=>{
    const tx=db.transaction("documents","readwrite"),store=tx.objectStore("documents");
    for(const row of records)store.put(row,row.id);
    tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
  });
  const doc=(id,folder,filename)=>({id,folder,workspace:"writer",filename,title:id,modified:123,
    related:["d0","d1","hidden"],blob:new Blob([id],{type:"text/plain"}),path:"C:/private/"+id});
  await write([
    {kind:"folder",id:"a",name:"Archiv",parent:""},
    {kind:"folder",id:"b",name:"Bilder",parent:"a"},
    {kind:"folder",id:"c",name:"Leer",parent:"b"},
    {kind:"folder",id:"other",name:"Andere",parent:""},
    ...Array.from({length:28},(_,i)=>doc("d"+i,i%2?"b":"a","Bericht"+i+".kwrite")),
    doc("hidden","other","Privat.kwrite"),doc("loose","","Test.kwrite")
  ]);
  const blob=await mirror88.archive(live(),direct);
  const state=async()=>JSON.stringify((await Br("documents")).map(row=>[row.id,row.parent,row.folder,row.filename,row.name,row.blob?.size,row.modified]));
  const before=await state();
  window.commitEvents115=0;
  await cancelled(ctrl=>api.open(blob,{signal:ctrl.signal,progress(done,total,label){
    if(label==="Dateien prüfen"&&done>0)ctrl.abort();
  }}));
  assert(await state()===before && !window.commitEvents115,"open cancelled");
  const view=await api.open(blob);
  const loose=view.folders.find(f=>f.loose);
  assert(loose && view.folders.find(f=>f.id==="a").count===28,"recursive count");
  assert(view.folders.find(f=>f.id==="c").count===0,"empty folder");
  const plan=await api.plan(view,["b","a",loose.id]);
  assert(plan.count===29&&plan.folderCount===3&&plan.skippedCount===29&&plan.skippedFolderCount===3,"plan counts "+JSON.stringify(plan));
  assert(plan.conflicts.length===2&&Number.isFinite(plan.size)&&plan.size>0,"conflict list");
  assert(await state()===before && !window.commitEvents115,"preview wrote");
  await cancelled(ctrl=>api.copy(plan,{signal:ctrl.signal,strategy:"rename",progress(done,total,label){
    if(label==="Kopien speichern"&&done>0)ctrl.abort();
  }}));
  assert(await state()===before&&!window.commitEvents115,"rollback");
  const skipped=await api.copy(plan,{strategy:"skip"});
  assert(skipped.count===0&&await state()===before&&!window.commitEvents115,"skip");
  const added=await api.copy(plan,{strategy:"rename"});
  const result=await Br("documents");
  assert(added.count===29&&window.commitEvents115===1,"count or refresh");
  const parent=result.find(v=>v.name==="Archiv (Kopie)"),child=result.find(v=>v.name==="Bilder"&&v.parent===parent.id);
  assert(parent&&child&&result.some(v=>v.name==="Leer"&&v.parent===child.id),"tree");
  const copied=result.filter(row=>[parent.id,child.id].includes(row.folder));
  const copy=copied.find(row=>row.filename==="Bericht1.kwrite");
  assert(copied.length===28&&copy.id!=="d1"&&copy.workspace==="writer"&&!copy.path&&await copy.blob.text()==="d1","payload");
  assert(copy.related.length===1&&copy.related[0]===copied.find(row=>row.filename==="Bericht0.kwrite").id,"relation remap");
  assert(result.some(row=>row.filename==="Test (Kopie).kwrite"&&!row.folder),"loose");
  assert(result.filter(row=>row.filename==="Privat.kwrite").length===1,"unselected");
  const race=await api.plan(view,["b"]);
  await write([{id:"race",kind:"folder",name:"bilder",parent:""}]);
  const stable=await state();
  try{await api.copy(race,{strategy:"rename"});throw Error("race not caught")}
  catch(error){assert(error.message.includes("Ablage"),error.message)}
  assert(await state()===stable&&window.commitEvents115===1,"conflict changed state");
  assert(await mirror88.restore(blob,live(),()=>false)===false,"full restore validation");
  if(direct){
    const broken=new Blob([blob.slice(0,-1),new Uint8Array([0])]);
    try{await api.open(broken);throw Error("corruption accepted")}
    catch(e){assert(e.message.includes("eschädigt"),e.message)}
  }
  return [view.count,plan.count,plan.size,added.count,window.commitEvents115];
};
''')
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for direct in (True,False):
        p=browser.new_page()
        def local(r):
            if r.request.url==url:r.fulfill(body=source,content_type='text/html;charset=utf-8')
            elif r.request.url.endswith("Setup.exe"):
                exe=b'MZtest'
                r.fulfill(body=exe,headers={'X-Toolkit-SHA256':hashlib.sha256(exe).hexdigest()})
            else:r.abort()
        p.route('**/*',local)
        p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
        errors=[]
        p.on("pageerror",lambda e: errors.append(str(e)))
        p.goto(url,timeout=60000)
        p.wait_for_function("!!window.round115&&!!window.atExample")
        p.wait_for_timeout(900)
        print("KTF1" if direct else "ZIP",p.evaluate("direct=>round115(direct)",direct),flush=True)
        assert not errors,errors[:5]
        p.close()
    browser.close()
