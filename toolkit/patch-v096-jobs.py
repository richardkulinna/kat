"""Version 96. Run the existing portable backup code in a dedicated local worker."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    # Reuse the bundled ZIP implementation without loading scripts or evaluating user data.
    edit('var Dhe=Ge((tFe,Phe)=>{','var zipFactory96;var Dhe=Ge(zipFactory96=(tFe,Phe)=>{')
    edit('    const Zip=Dhe(),zip=direct?null:new Zip(),sizes={},seen=new Map(),files=new WeakMap(),parts=[];', WORKER+'''
  async function pack96(signal,direct,settings){
    const zip=direct?null:new (Dhe())(),sizes={},seen=new Map(),files=new WeakMap(),parts=[];''')
    edit('for(const k of Object.keys(localStorage))if(localKey(k))data.settings.push([k,localStorage.getItem(k)]);','data.settings=settings;')
    # Limit simultaneous Blob copies in big media libraries.
    edit("if(Array.isArray(x))return ['l',await Promise.all(x.map(v=>encode(v,add)))];","""if(Array.isArray(x)){
      const list=[];
      for(let i=0;i<x.length;i+=6)list.push(...await Promise.all(x.slice(i,i+6).map(v=>encode(v,add))));
      return ['l',list];
    }""")
    edit('let toolkitExportInFlight = false;',JOB+'\nlet toolkitExportInFlight = false;')
    edit('    const blob = await bytes(chosen);','''    const blob = await toolkitJob96("Speichern",()=>bytes(chosen));
    if(!blob)return null;''')
    edit('    const content = await spec.write(choice);','''    const content = await toolkitJob96("Export",signal=>spec.write(choice,signal));
    if(content===null)return null;''')
    edit('function portableName(doc,number){','async function portableName(doc,number){')
    edit("doc.blob.name||toolkitHomeName(doc,true)||doc.title", "doc.blob.name||(typeof resolveName96==='function'?await resolveName96(doc):toolkitHomeName(doc,true))||doc.title")
    edit('?portableName(doc,checked):undefined','?await portableName(doc,checked):undefined')
    return header,bundle

JOB=r'''
// A cancel bar exists only before the irreversible browser/native handoff.
// Legacy encoders finish their current write privately. A cancelled result never reaches disk.
async function toolkitJob96(label,run){
  const controller=new AbortController(),signal=controller.signal;
  let ui;
  const timer=setTimeout(()=>{
    ui=document.createElement('aside');
    ui.className='job96';
    ui.style.cssText='position:fixed;inset:auto 2vmin 6vmin auto;z-index:2147483600;background:rgb(24 26 35 / 70%);backdrop-filter:blur(24px);color:white;display:flex;align-items:center;gap:2vmin;padding:1vmin 1.5vmin;border-radius:.6vmin;max-width:90vw';
    const text=document.createElement('span'),cancel=document.createElement('button');
    text.setAttribute('role','status');
    text.textContent=label+' wird vorbereitet …';
    cancel.type='button';cancel.textContent='Abbrechen';
    cancel.style.cssText='color:white;border:1px solid #fff8;background:transparent;padding:.7em;border-radius:.6vmin';
    cancel.onclick=()=>{controller.abort();text.textContent=label+' abgebrochen.';cancel.hidden=true};
    ui.append(text,cancel);document.body.append(ui);
  },140);
  try{
    const value=await run(signal);
    if(!signal.aborted)return value;
  }catch(e){if(!signal.aborted)throw e}
  finally{clearTimeout(timer);ui?.remove()}
  vhe(label+' abgebrochen.');
  return null;
}
'''

WORKER=r'''
    signal.throwIfAborted();
    const settings=Object.keys(localStorage).filter(localKey).map(k=>[k,localStorage.getItem(k)]);
    let worker,url;
    try{
      // All code fragments are built-in functions. Send document data via structured cloning only.
      const source=[
        "const schema="+JSON.stringify(schema)+", names=Object.keys(schema), unsafe="+unsafe+", sha="+sha+", open="+open+";",
        "const setupName="+JSON.stringify(setupName)+",version="+JSON.stringify(version)+";",
        rows.toString(),snapshot.toString(),encode.toString(),pack96.toString(),
        portableName.toString(),
        direct?"":"const Dhe=()=>{const mod={exports:{}};("+zipFactory96+")(mod.exports,mod);return mod.exports};",
        '('+exportWorker96+')();'
      ].join('\n');
      url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
      worker=new Worker(url,{name:'Toolkit Sicherung'});
    }catch{
      if(url)URL.revokeObjectURL(url);
      return pack96(signal,direct,settings);
    }
    let stop;
    try{
      return await new Promise((resolve,reject)=>{
        stop=()=>reject(signal.reason);
        signal.addEventListener('abort',stop,{once:true});
        worker.onerror=e=>reject(Error(e.message||'Die Sicherung konnte nicht erstellt werden.'));
        worker.onmessageerror=()=>reject(Error('Sicherungsdaten konnten nicht gelesen werden.'));
        worker.onmessage=async({data})=>{
          if(signal.aborted)return;
          try{
            if(data.report)report(...data.report);
            else if(data.file){
              const value=await toolkitArchivedDocumentFile(data.file);
              if(!signal.aborted)worker.postMessage({value});
            }else if(data.filename)worker.postMessage({value:toolkitHomeName(data.filename,true)});
            else if(data.error)reject(Error(data.error));
            else if(data.blob instanceof Blob)resolve(data.blob);
          }catch(e){reject(e)}
        };
        worker.postMessage({settings,direct});
      });
    }finally{
      signal.removeEventListener('abort',stop);worker.terminate();URL.revokeObjectURL(url);
    }
  }
  function exportWorker96(){
    // Only the foreground has access to native file links.
    let resume;
    const ask=message=>new Promise(resolve=>{resume=resolve;self.postMessage(message)});
    self.report=(...args)=>self.postMessage({report:args});
    self.toolkitArchivedDocumentFile=file=>ask({file});
    self.onmessage=async({data})=>{
      if(resume){const fn=resume;resume=null;fn(data.value);return}
      try{
        self.resolveName96=filename=>ask({filename});
        const blob=await pack96(new AbortController().signal,data.direct,data.settings);
        self.postMessage({blob});
      }catch(e){self.postMessage({error:e.message||String(e)})}
    };
  }
'''
