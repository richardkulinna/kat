"""Generate a complete KTF1 fixture as a sparse local file. Measure archive browsing or full validation without writing."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text()
mark='const mirror88=(()=>{'
assert s.count(mark)==1
s=s.replace(mark,mark+'''
window.qa115=async (mode,count,tries)=>{
  const sized=512*1024,file=document.querySelector('#file115').files[0];
  const open=(signal,progress)=>mode==='full'?restore(file,signal,()=>false):archive115.open(file,{signal,progress});
  const timed=[],q=a=>a.sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1];
  for(let i=0;i<tries;i++){
    const ctl=new AbortController();
    const due=performance.now()+20+i*3;
    const task=setTimeout(()=>ctl.abort(),20+i*3);
    try{await open(ctl.signal,()=>{});throw Error('Missing cancellation')}
    catch(e){if(!ctl.signal.aborted||e.name!=='AbortError')throw e;timed.push(performance.now()-due)}
    finally{clearTimeout(task)}
  }
  await new Promise(resolve=>setTimeout(resolve,300));
  const start=performance.now(),delays=[];
  let first=0,active=true;
  const listener=()=>requestAnimationFrame(()=>{
    if(active)delays.push(performance.now()-schedule);
  });
  const button=document.createElement('button');document.body.append(button);button.onclick=listener;
  let schedule;
  function input(){schedule=performance.now()+23;setTimeout(()=>{if(active){button.click();requestAnimationFrame(input)}},23)}
  input();
  const ctl=new AbortController();
  const observer=new MutationObserver(()=>{first||=performance.now()-start});
  observer.observe(id('status'),{childList:true});
  const archive=await open(ctl.signal,()=>{first||=performance.now()-start});
  const opened=performance.now()-start;
  if(mode==='browse'){
    if(archive.count!==count||archive.size!==count*sized)throw Error('Wrong total '+archive.count+' '+archive.size);
    const chosen=archive.folders.find(f=>f.name==='Projekt 3');
    const plan=await archive115.plan(archive,[chosen.id],{signal:ctl.signal,progress(){}});
    if(plan.count!==count/10)throw Error('Wrong plan '+plan.count);
  }else if(archive!==false)throw Error('Unexpected restore');
  active=false;button.remove();observer.disconnect();
  return {mode,count,bytes:file.size,opened,first,inputSamples:delays.length,syntheticClickFrameP95:q(delays),abortSamples:timed.length,abortP95:q(timed)};
};
''')
import tempfile,hashlib,json

def fixture(path,count):
    def encode(val):
        if isinstance(val,dict):return ['o',[[k,encode(v)] for k,v in val.items()]]
        if isinstance(val,list):return ['l',list(map(encode,val))]
        if isinstance(val,tuple):return list(val)
        return val
    docs=[];sizes={};zero=bytes(512*1024-4)
    for i in range(10):
        key='folder'+str(i)
        docs.append([key,dict(id=key,kind='folder',name='Projekt '+str(i),title='Projekt '+str(i),parent='',folder='')])
    for i in range(count):
        key='doc'+str(i)
        digest=hashlib.sha256(i.to_bytes(4,'big')+zero).hexdigest()
        name='Daten/'+digest
        sizes[name]=[len(zero)+4,digest]
        docs.append([key,dict(id=key,title='Messung '+str(i),filename='Beispiel'+str(i)+'.txt',folder='folder'+str(i%10),workspace='text',blob=('b',name,'text/plain'))])
    stores={'kulinna-toolkit':encode(dict(documents=docs,sources=[],pdfs=[],decks=[],fileLocations=[])),
      'kulinna-writer':encode(dict(session=[])),'kulinna-toolkit-code':encode(dict(workspaces=[])),
      'kulinna-medien':encode(dict(images=[])),'kulinna-toolkit-project-files':encode(dict(contents=[],records=[]))}
    manifest=json.dumps(dict(format='kulinna-transfer-1',documents=len(docs),stores=stores,settings=[],version='0.114.0',sizes=sizes)).encode()
    with path.open('wb') as f:
        f.write(('KTF1'+str(len(manifest)).zfill(12)+hashlib.sha256(manifest).hexdigest()).encode()+manifest)
        for i in range(count):
            f.write(i.to_bytes(4,'big'))
            f.seek(len(zero),1)
        f.truncate()
with sync_playwright() as pw,tempfile.TemporaryDirectory() as work:
 path=Path(work)/'Test.ktransfer'
 fixture(path,int(sys.argv[3]))
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 url='https://tools.kulinna.art/toolkit/studio/'
 p=b.new_page()
 p.route('**/*',lambda r:r.fulfill(body=s,content_type='text/html;charset=UTF-8') if r.request.url==url else r.abort())
 p.add_init_script('localStorage.setItem("kulinna-tour-v1","done")')
 p.goto(url,timeout=60000)
 p.context.set_offline(True)
 p.evaluate("()=>{const f=document.createElement('input');f.type='file';f.id='file115';f.hidden=true;document.body.append(f)}")
 p.locator('#file115').set_input_files(path)
 print(p.evaluate('args=>qa115(...args)',[sys.argv[2],int(sys.argv[3]),int(sys.argv[4])]),flush=True)
 b.close()
