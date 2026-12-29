"""Rapidly change the visible folder rows while a thumbnail read is pending."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

html=Path(sys.argv[1]).read_text()
mark='void toolkitLaunchView.then(()=>updateFocus87()'
assert html.count(mark)==1
html=html.replace(mark,'''window.testVisible120=async()=>{
  await toolkitLaunchView;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const until=async f=>{for(let i=0;i<80;i++){if(f())return;await wait(30)}throw Error("Timed out "+f)};
  const viewport=document.createElement("section");
  viewport.style.cssText="position:fixed;inset:30px auto auto 50px;width:300px;height:110px;overflow:auto;z-index:3000";
  const home=document.getElementById("home-workspace");
  home.setAttribute("data-docs-explorer","");
  document.body.append(viewport);
  for(const tag of ['button','output']){
    const el=document.createElement(tag);
    if(tag==='output')el.setAttribute('role','status');
    el.textContent='Bestätigen';viewport.append(el);
    await wait(20);
    el.textContent='Datei schließen';
    await wait(30);
    if(CSS.highlights.get('fall109').size)throw Error('Command or live text obscured');
    el.remove();
  }
  const hits=[], painted=[], rows=[], releases=[];
  for(let i=0;i<1000;i++){
    const main=document.createElement('div'), holder=document.createElement('div');
    main.style.cssText='height:160px;width:285px;overflow:hidden';
    main.append(holder);viewport.append(main);rows.push(main);
    const filename=i+'.txt';
    const record={workspace:'text',filename};
    new MutationObserver(()=>{if(holder.dataset.rendered)painted.push(i)}).observe(holder,{attributes:true,attributeFilter:['data-rendered']});
    toolkitRepaintThumbnail(main,holder,record,filename,async()=>{
      hits.push(i);
      if(i===0&&hits.length===1)await new Promise(r=>releases.push(r));
      return new File(['Test '+i],filename,{type:'text/plain'});
    });
  }
  await until(()=>hits.length>0);
  viewport.scrollTop=500*160;
  await until(()=>hits.includes(500));
  releases[0]();
  await until(()=>painted.includes(500));
  await wait(100);
  const stale=painted.includes(0);
  viewport.scrollTop=0;
  await until(()=>painted.includes(0));
  viewport.scrollTop=500*160;
  await wait(140);
  return {hits,painted,stale,valid:rows[500].textContent.includes('Test 500'),workers:toolkitThumbnailWorkers};
};'''+mark)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 url='https://tools.kulinna.art/toolkit/studio/'
 p=b.new_page()
 p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html;charset=UTF-8') if r.request.url==url else r.abort())
 p.add_init_script('localStorage.setItem("kulinna-tour-v1","done")')
 p.goto(url,timeout=60000)
 r=p.evaluate('testVisible120()')
 print(r,flush=True)
 assert not r["stale"] and r["hits"]==[0,500,0] and r["painted"]==[500,0] and r["valid"] and r["workers"]==0
 b.close()
