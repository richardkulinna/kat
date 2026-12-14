"""Measure production Documents against a temporary IndexedDB library on a mocked offline origin."""
import json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
key="const toolkitWebsiteOpenedSamples = new Set();"
assert html.count(key)==1
html=html.replace(key,key+"""
window.bench85=async count=>{
  await toolkitLaunchView;
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  async function until(fn){
    const limit=performance.now()+30000;
    while(!fn()){if(performance.now()>limit)throw Error(String(fn));await frame()}
    await frame();
  }
  const dom=selector=>document.querySelector(selector);
  const files=()=>document.querySelectorAll('#home-archived-documents .home-document-open');
  const search=dom('#home-filter');
  const rows=Array.from({length:count},(_,i)=>({id:'f'+i,destination:'library',workspace:'text',documentId:'t'+i,
    title:'Datei '+i,filename:'Datei '+i+'.txt',modified:Date.now()-i,blob:new Blob(['Text '+i]),
    folder:i<100?'':'dir'+Math.floor(i/100)}));
  for(let i=1;i<count/100;i++)rows.push({kind:'folder',id:'dir'+i,project:i===1,name:'Ordner '+i,parent:''});
  await dr(rows.map(value=>({table:'documents',key:value.id,value})));
  await frame();
  let stats;
  for(const name of ['get','getAll','openCursor','getAllKeys']){
    const fn=IDBObjectStore.prototype[name];
    IDBObjectStore.prototype[name]=function(...args){
      const k=this.name+'.'+name;
      stats[k]=(stats[k]||0)+1;
      return fn.apply(this,args);
    };
  }
  const transaction=IDBDatabase.prototype.transaction;
  IDBDatabase.prototype.transaction=function(stores,mode,...args){
    if(mode!=='readwrite'){
      const k='transactions.'+stores;
      stats[k]=(stats[k]||0)+1;
    }
    return transaction.call(this,stores,mode,...args);
  };
  const data={count};
  async function measure(label,fn){
    stats={};const start=performance.now();
    await fn();
    data[label]={ms:Math.round(performance.now()-start),reads:stats};
  }
  await measure('first',async()=>{
    document.dispatchEvent(new Event('kulinna:archive-changed'));
    dom('#at-explorer').click();
    await until(()=>files().length===100&&files()[0].getClientRects().length);
  });
  const retained=files()[0];
  await measure('folder',async()=>{
    toolkitDocumentsExplorer.browse('dir1');
    await until(()=>files().length===100&&files()[0]!==retained&&files()[0].getClientRects().length);
  });
  await measure('search',async()=>{
    search.value='Datei 1';
    search.dispatchEvent(new Event('input',{bubbles:true}));
    await until(()=>document.querySelectorAll('[data-fulltext-names] button').length>=80);
  });
  search.value='';
  search.dispatchEvent(new Event('input',{bubbles:true}));
  await new Promise(resolve=>setTimeout(resolve,500));
  const folderFirst=files()[0];
  let scroller=folderFirst;
  while(scroller && (scroller.scrollHeight<=scroller.clientHeight || !['auto','scroll'].includes(getComputedStyle(scroller).overflowY))) scroller=scroller.parentElement;
  if(!scroller)throw Error('Missing Documents scroller');
  scroller.scrollTo({top:310,behavior:'instant'});
  await frame(); await frame();
  const saved=scroller.scrollTop;
  toolkitDocumentsExplorer.browse('dir2');
  await until(()=>files()[0]!==folderFirst);
  scroller.scrollTo({top:0,behavior:'instant'});
  await frame(); await frame();
  toolkitDocumentsExplorer.browse('dir1');
  await frame();await frame();await frame();
  if(!saved||Math.abs(scroller.scrollTop-saved)>1)throw Error('Back '+scroller.scrollTop+' expected '+saved);
  const old=await Br('documents','f0');
  await dr([{table:'documents',key:old.id,value:{...old,folder:'dir1'}}]);
  const moved=await Br('documents','f0');
  if(!old.contentId85||old.contentId85!==moved.contentId85)throw Error('move invalidated content');
  await dr([{table:'documents',key:old.id,value:{...moved,blob:new Blob(['Text X'])}}]);
  const changed=await Br('documents','f0');
  if(changed.contentId85===old.contentId85)throw Error('stale preview revision');
  return data;
};
""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for count in (500,5000):
        p=browser.new_page(bypass_csp=True,viewport={'width':1440,'height':920},reduced_motion="reduce")
        url="https://tools.kulinna.art/toolkit/studio/"
        errors=[]
        p.on("pageerror",lambda e: errors.append(str(e)))
        p.route("**/*",lambda r:r.fulfill(body=html,content_type="text/html;charset=utf-8") if r.request.url==url else r.abort())
        p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
        p.goto(url)
        print(json.dumps(p.evaluate('bench85',count)),flush=True)
        assert not errors,errors
        p.close()
    browser.close()
