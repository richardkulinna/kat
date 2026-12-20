"""Transactional save faults and on-disk verification, disposable Chromium storage."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
html=Path(sys.argv[1]).read_text()
anchor="function toolkitDocumentVersionCommit("
assert html.count("async "+anchor)==1
html=html.replace("async "+anchor,"""window.save96Test={
    save:toolkitWriteBrowserSave,confirm:toolkitConfirmed96,commit:toolkitDocumentVersionCommit,
    read:(key,id)=>Br('decks',toolkitDocumentVersionHistory(key,id)),
    last:key=>Br('decks',toolkitDocumentVersionLatest(key)),
    info:(key,id)=>Br('decks',toolkitDocumentVersionIndex(key,id))
};async """+anchor)
url="https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page()
    p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=45000)
    p.evaluate("""async()=>{
      const {save,confirm,commit,read,last,info}=window.save96Test;
      function check(x){if(!x)throw Error('Assertion failed')}
      async function reject(f){let err;try{await f()}catch(e){err=e}check(err)}
      const dir=await navigator.storage.getDirectory(),h=await dir.getFileHandle('sample.txt',{create:true});
      const original=new Blob(['original']),draft=new Blob(['new text']);
      await save(h,original,h.name);
      const current=async()=>(await h.getFile()).text();
      for(const problem of ['write','close']){
        const handle={name:h.name,getFile:()=>h.getFile(),createWritable:async opts=>{
          const stream=await h.createWritable(opts);
          return {write:blob=>stream.write(blob),close:()=>stream.close(),abort:()=>stream.abort(),
            [problem]:async()=>{throw Error('Storage unavailable')}};
        }};
        await reject(()=>save(handle,draft,h.name,original));
        check(await current()==='original');
      }
      await reject(()=>save(h,draft,h.name,new Blob(['external'])));
      check(await current()==='original');
      await reject(()=>confirm(async()=>{throw Error('readback unavailable')},draft));
      const block=new Uint8Array(2*1024*1024);
      await reject(()=>confirm(async()=>new Blob([block,'x']),new Blob([block,'y'])));
      await save(h,draft,h.name,original);
      check(await current()==='new text');
      const key='test96',record=(name,updated)=>({snapshot:{title:name,workspace:'text',originalId:'1',data:name},updated,fingerprint:name,bytes:name.length});
      const opts={saveLatest:true,interval:0};
      await commit(key,record('confirmed',Date.now()-50),opts);
      await commit(key,record('pending',Date.now()-30),{...opts,protect96:'confirmed'});
      check((await read(key,'previous96')).title==='confirmed');
      check((await info(key,'previous96')).title==='confirmed');
      await commit(key,record('unconfirmed',Date.now()-20),{...opts,protect96:'confirmed'});
      check((await read(key,'previous96')).title==='confirmed');
      const old=IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put=function(...args){
        const result=old.apply(this,args);
        if(String(args[1]).includes('latest:'))this.transaction.abort();
        return result;
      };
      try{await reject(()=>commit(key,record('quota',Date.now()),{...opts,protect96:'unconfirmed'}))}
      finally{IDBObjectStore.prototype.put=old}
      check((await read(key,'previous96')).title==='confirmed');
      check((await last(key)).snapshot.title==='unconfirmed');
    }""")
    print("Verified original, conflicts, failed write/close, unreadable and mismatched readback, rollback and previous checkpoint.")
