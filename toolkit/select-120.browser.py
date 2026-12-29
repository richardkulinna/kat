"""Current-folder comparison in real .ktransfer and ZIP backups, including transaction rollback."""
from pathlib import Path
import runpy,sys,hashlib
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
if 'async function compare120(view' not in source:
    h,b=source.split('</head>',1)
    h,b=runpy.run_path(str(Path(__file__).with_name('patch-v120-select.py')))['apply'](h+'</head>',b)
    source=h+b
anchor='const archive115=mirror88.archive.selection115;'
assert source.count(anchor)==1
source=source.replace(anchor,anchor+r'''
window.init120=async direct=>{
 const db=await Kv(), signal=()=>new AbortController().signal;
 const write=(records,removed=[])=>new Promise((resolve,reject)=>{
   const tx=db.transaction("documents","readwrite"),store=tx.objectStore("documents");
   for(const id of removed)store.delete(id);
   for(const row of records)store.put(row,row.id);
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
 });
 const entry=(id,name,body,time)=>({id,filename:name+".txt",title:name,workspace:"text",
   folder:"work",destination:"library",modified:time,blob:new Blob([body],{type:"text/plain"})});
 const date=Date.UTC(2026,1,7,9,30);
 const ordinary=entry("same","Plan","equal",date);
 const future=entry("future","Team","newer",date+200000000);
 const original={...entry("rev","Budget","local",date-200000000),related:["same"]};
 const link={...entry("link","Brief","external",date),path:"C:/Desktop/Brief.txt"};
 await write([{id:"work",kind:"folder",name:"Redaktion",parent:""},ordinary,
   entry("future","Team","old",date),entry("rev","Budget","saved",date),
   entry("link","Brief","backup",date),entry("add","Notiz","fresh",date)]);
 const backup=await mirror88.archive(signal(),direct);
 await write([future,original,link,entry("extra","Nur hier","intact",date)],["add"]);
 localStorage.setItem("kulinna.autosave.test120","keep120");
 await dr([{table:"fileLocations",key:"test120",value:{archiveId:"link",nativeFileId:"binding120"}}]);
 const view=await archive115.open(backup);
 const compare=()=>archive115.compare120(view,"work","work");
 const state=async()=>JSON.stringify({
  files:await Promise.all((await Br("documents")).map(async r=>[r.id,r.filename,r.blob?await r.blob.text():null,r.modified,r.related])),
  links:await Br("fileLocations"),index:await toolkitIndex85(await Br("documents")).then(rows=>rows.map(r=>r.id)),
  autosave:JSON.stringify([...Object.keys(localStorage)].filter(k=>k.toLowerCase().includes("autosave")).map(k=>[k,localStorage.getItem(k)]))
 });
 const baseline=await state();
 const check=(ok,name)=>{if(!ok)throw Error(name)};
 const preview=await compare();
 const find=key=>preview.items.findIndex(r=>r.name===key+".txt");
 const at=key=>preview.items[find(key)];
 check(at("Budget").state==="Sicherung neuer"&&at("Budget").replace&&at("Team").state==="Ziel neuer","dates "+JSON.stringify(preview));
 check(at("Plan").equal&&!at("Brief").replace&&at("Notiz").state==="Neu im Ziel","states");
 check(preview.path==="Documents / Redaktion"&&preview.localOnly[0]==="Nur hier.txt","path");
 const ctrl=new AbortController();
 const selected=new Map([[find("Budget"),"update"],[find("Notiz"),"copy"]]);
 try{
  await archive115.apply120(preview,selected,{signal:ctrl.signal,progress(done,total,phase){
   if(done>0&&phase==="Auswahl speichern")ctrl.abort();
  }});
  throw Error("cancel missed");
 }catch(error){check(error.name==="AbortError","expected cancellation "+error.message)}
 check(await state()===baseline,"rollback files, index, bindings and autosave");
 try{await archive115.apply120(preview,new Map([[find("Brief"),"update"]]));throw Error("protected update")}catch(e){check(e.message.includes("Auswahl"),e.message)}
 await write([{...original,blob:new Blob(["raced"])}]);
 try{await archive115.apply120(preview,selected);throw Error("late change missed")}
 catch(e){check(e.message.includes("Zielordner"),e.message)}
 await write([original]);
 check(await state()===baseline,"concurrent change");
 window.archiveTest120=backup;
 window.result120=async()=>JSON.parse(await state()).files;
 window.focusFolder120=async()=>{toolkitDocumentsExplorer.browse("work")};
 document.dispatchEvent(new Event("kulinna:archive-changed"));
 return {size:backup.size,path:preview.path};
};
''')
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for direct in (True,False):
        p=browser.new_page(viewport={'width':1330,'height':870},reduced_motion="reduce")
        p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
        def route(r):
            if r.request.url==url:r.fulfill(body=source,content_type='text/html;charset=utf-8')
            elif r.request.url.endswith("Setup.exe"):
                setup=b"MZoffline-test"
                r.fulfill(body=setup,headers={"X-Toolkit-SHA256":hashlib.sha256(setup).hexdigest()})
            else:r.abort()
        p.route('**/*',route)
        errors=[]
        p.on('pageerror',lambda e:(errors.append(str(e)),print('error',str(e),flush=True)))
        p.set_default_timeout(45000)
        p.goto(url,timeout=90000)
        p.wait_for_function('!!window.atExample&&!!window.init120')
        p.wait_for_timeout(800)
        print(direct,p.evaluate('v=>init120(v)',direct),errors,flush=True)
        p.click('#at-explorer')
        p.wait_for_timeout(650)
        p.evaluate('focusFolder120()')
        p.click('#docs-archive115')
        d=p.locator('#archive115')
        d.locator('input[type=file]').evaluate('''(e,ext)=>{
          const bag=new DataTransfer();
          bag.items.add(new File([archiveTest120],"Probe."+ext));
          e.files=bag.files;
          e.dispatchEvent(new Event("change"));
        }''','ktransfer' if direct else 'zip')
        d.locator('[data-compare120]').click()
        d.locator('[data-differences120] article').first.wait_for()
        assert 'Redaktion' in d.locator('[data-target120]').inner_text()
        assert d.get_by_role('checkbox',name='Plan.txt').is_disabled()
        assert not d.get_by_role('checkbox',name='Team.txt').is_checked()
        submit=d.locator('[data-apply120]')
        assert submit.is_disabled()
        d.get_by_role('checkbox',name='Budget.txt').check()
        d.get_by_label('Aktion für Budget.txt').select_option('update')
        d.get_by_role('checkbox',name='Notiz.txt').check()
        if not direct:p.set_viewport_size({'width':320,'height':645})
        p.wait_for_timeout(250)
        if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+('-desktop.png' if direct else '-narrow.png'))
        assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert d.evaluate('''e=>[...e.querySelectorAll("[data-back120],[data-apply120]")].every(b=>{
            const r=b.getBoundingClientRect(),box=e.getBoundingClientRect();
            return r.width&&r.height&&r.bottom<=Math.min(box.bottom,innerHeight)&&r.top>=Math.max(box.top,0);
        })''')
        submit.click()
        d.locator('[data-done]').wait_for()
        rows=p.evaluate('result120()')
        print(rows,errors,flush=True)
        by={r[1]:r for r in rows}
        assert by["Budget.txt"][0]=="rev" and by["Budget.txt"][2]=="saved" and by["Budget.txt"][-1]==["same"]
        assert by["Budget (Vorher).txt"][2]=="local" and by["Notiz.txt"][2]=="fresh"
        assert by["Plan.txt"][2]=="equal" and by["Team.txt"][2]=="newer" and by["Brief.txt"][2]=="external"
        assert by["Nur hier.txt"][2]=="intact" and not errors
        p.close()
    browser.close()
