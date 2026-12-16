// Portable project data. Never copy account vaults, machine credentials or file capabilities.
const mirror88=(()=>{
  const schema={
    'kulinna-toolkit':[3,{documents:null,sources:null,pdfs:null,decks:null,fileLocations:null}],
    'kulinna-writer':[1,{session:null}],
    'kulinna-toolkit-code':[1,{workspaces:null}],
    'kulinna-medien':[1,{images:'id'}],
    'kulinna-toolkit-project-files':[1,{contents:null,records:['scope','projectId','id']}]
  };
  const id=name=>document.getElementById('mirror-'+name+'88');
  const status=msg=>{id('status').textContent=msg};
  const version=document.querySelector('meta[name=kulinna-version]').content;
  const localKey=k=>/^(?:kulinna[.-]|atelier-|toolkit\.)/.test(k)&&
    !/account|credential|secret|token|password|license|api[-_.]?key|auth|installation|window\.owner|clipboard|preference-sync|pending-update|\.update\.|preview-continuation/i.test(k);
  const unsafe=k=>['__proto__','prototype','constructor','browserFileHandle','nativeFileId','fileHandle','directoryHandle','apiKey','accessToken','refreshToken','password'].includes(k);
  const bad=()=>{throw Error('Diese Sicherung ist unvollständig, beschädigt oder inkompatibel.')};
  const sha=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
  const open=name=>new Promise((resolve,reject)=>{
    const [ver,stores]=schema[name],req=indexedDB.open(name,ver);
    req.onupgradeneeded=()=>{
      for(const [key,path] of Object.entries(stores)){
        if(req.result.objectStoreNames.contains(key))continue;
        const table=req.result.createObjectStore(key,path?{keyPath:path}:undefined);
        if(key==='records')table.createIndex('project',['scope','projectId']);
      }
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error('Schließe weitere Toolkit-Fenster.'));
  });
  async function rows(name){
    const db=await open(name);
    try{
      return await new Promise((resolve,reject)=>{
        const names=Object.keys(schema[name][1]),tx=db.transaction(names),result={};
        tx.onabort=()=>reject(tx.error);
        tx.oncomplete=()=>resolve(result);
        for(const store of names){
          const list=result[store]=[];
          const req=tx.objectStore(store).openCursor();
          req.onsuccess=()=>{
            const cursor=req.result;
            if(cursor){list.push([cursor.key,cursor.value]);cursor.continue()}
          };
        }
      });
    }finally{db.close()}
  }
  const views={Uint8Array,Int8Array,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array,Uint8ClampedArray,DataView};
  async function encode(x,add){
    if(x===undefined)return ['u'];
    if(x===null||typeof x!=='object'){
      if(typeof x==='bigint')return ['i',String(x)];
      if(typeof x==='number'&&!Number.isFinite(x))return ['n',String(x)];
      return x;
    }
    if(x instanceof Date)return ['d',x.getTime()];
    if(x instanceof Blob)return ['b',await add(x),x.type,x.name,x.lastModified];
    if(x instanceof ArrayBuffer)return ['a',await add(new Blob([x]))];
    if(ArrayBuffer.isView(x))return ['v',await add(new Blob([x])),x.constructor.name];
    if(x instanceof Map)return ['m',await encode([...x],add)];
    if(x instanceof Set)return ['s',await encode([...x],add)];
    if(Array.isArray(x))return ['l',await Promise.all(x.map(v=>encode(v,add)))];
    if(typeof FileSystemHandle==='function' && x instanceof FileSystemHandle)return ['u'];
    if(Object.getPrototypeOf(x)!==Object.prototype && Object.getPrototypeOf(x)!==null)
      throw Error('Ein Datentyp kann nicht sicher übertragen werden.');
    const entries=[];
    for(const [k,v] of Object.entries(x))if(!unsafe(k))entries.push([k,await encode(v,add)]);
    return ['o',entries];
  }
  function decode(x,blobs){
    if(x===null||typeof x!=='object')return x;
    if(!Array.isArray(x))bad();
    const [kind,v,t,name,date]=x,read=y=>decode(y,blobs);
    switch(kind){
      case 'o':return Object.fromEntries(v.map(([key,value])=>{
        if(typeof key!=='string'||unsafe(key))bad();
        return [key,read(value)];
      }));
      case 'l':return v.map(read);
      case 'u':return undefined;
      case 'd':return new Date(v);
      case 'i':return BigInt(v);
      case 'n':return Number(v);
      case 'm':return new Map(read(v));
      case 's':return new Set(read(v));
      case 'b':case 'a':case 'v':{
        if(!blobs.has(v))bad();
        const data=blobs.get(v);
        if(kind==='b')return name==null?new Blob([data],{type:t}):new File([data],name,{type:t,lastModified:date});
        if(kind==='a')return data.slice(0);
        if(!Object.hasOwn(views,t))bad();
        return new views[t](data.slice(0));
      }
      default:bad();
    }
  }
  const setupName='Kulinna Toolkit Setup.exe';
  async function archive(signal){
    await kL;
    await toolkitCheckpointForUpdate(hk);
    const Zip=Dhe(),zip=new Zip(),sizes={},seen=new Map();
    const data={format:'kulinna-mirror-1',version,created:new Date().toISOString(),settings:[],stores:{},sizes};
    for(const k of Object.keys(localStorage))if(localKey(k))data.settings.push([k,localStorage.getItem(k)]);
    let size=0,count=0;
    async function add(blob,label){
      signal.throwIfAborted();
      if(blob.size>=2**32)throw Error('Ein Eintrag ist zu groß für ZIP.');
      const bytes=await blob.arrayBuffer(),hash=await sha(bytes);
      if(!label&&seen.has(hash))return seen.get(hash);
      size+=bytes.byteLength;
      if(++count>65000||size>3900000000)throw Error('Zu viele Daten für ein einzelnes ZIP. Es wurde nichts entfernt.');
      const path=label||'Daten/'+hash;
      zip.file(path,bytes);
      if(!label)seen.set(hash,path);
      sizes[path]=[bytes.byteLength,hash];
      return path;
    }
    for(const name of Object.keys(schema)){
      signal.throwIfAborted();
      const tables=await rows(name);
      if(tables.documents){
        const index=[];
        for(const [key,doc] of tables.documents){
          if(!doc||typeof doc!=='object')continue;
          if(doc.nativeFileId||doc.browserFileHandle){
            doc.blob=await toolkitArchivedDocumentFile(doc);
            doc.browserArchivePreferred=true;
          }
          index.push({id:key,name:doc.filename||doc.title,workspace:doc.workspace,folder:doc.folder??doc.folderId,modified:doc.modified});
        }
        zip.file('Index.json',JSON.stringify(index,null,2));
        data.documents=index.length;
      }
      status('Sichere lokale Daten …');
      data.stores[name]=await encode(tables,add);
    }
    {
      status('Lade das geprüfte Windows-Setup …');
      const response=await fetch('https://tools.kulinna.art/toolkit/updates/v'+version+'/Kulinna%20Toolkit%20Setup.exe',
        {signal,credentials:'omit',redirect:'error'});
      if(!response.ok)throw Error('Setup nicht verfügbar. Prüfe deine Internetverbindung.');
      const exe=await response.blob();
      await add(exe,setupName);
      if(sizes[setupName][1]!==response.headers.get('X-Toolkit-SHA256') ||
          await exe.slice(0,2).text()!=='MZ')throw Error('Setup-Prüfsumme stimmt nicht. Bitte später erneut versuchen.');
    }
    signal.throwIfAborted();
    const manifest=new TextEncoder().encode(JSON.stringify(data));
    zip.file('Toolkit.json',manifest);
    zip.file('Toolkit.sha256',await sha(manifest));
    zip.file('Lies mich.txt','Kulinna Toolkit '+version+'\r\nÖffne in einem leeren Toolkit-Profil Einstellungen → Konto und Updates → ZIP wiederherstellen. Wähle die unveränderte ZIP-Datei.\r\nDas Setup ist nur für Windows erforderlich. Externe Verknüpfungen müssen neu freigegeben werden. Konten und Passwörter werden nicht übertragen.\r\nDie Sicherung enthält private Daten und ist nicht verschlüsselt.');
    return zip.generateAsync({type:'blob',compression:'STORE'},progress=>{
      signal.throwIfAborted();
      status('Erstelle ZIP · '+Math.floor(progress.percent)+' %');
    });
  }
  // Only accept our STORE format. A compressed entry must not expand beyond its stated size.
  async function restore(file,signal,approve){
    const Zip=Dhe();
    const zip=await Zip.loadAsync(file);
    const get=async name=>{
      const entry=zip.file(name);
      if(!entry||entry.unsafeOriginalName!==name||entry._data.compressedSize!==entry._data.uncompressedSize||
          entry._data.uncompressedSize>file.size)bad();
      return entry.async('arraybuffer');
    };
    const manifest=await get('Toolkit.json');
    if(await sha(manifest)!==new TextDecoder().decode(await get('Toolkit.sha256')))bad();
    const meta=JSON.parse(new TextDecoder().decode(manifest));
    if(!meta.sizes?.[setupName]||meta.format!=='kulinna-mirror-1'||typeof meta.version!=='string'||!Array.isArray(meta.settings))bad();
    const blobs=new Map();
    let total=0;
    for(const [path,[len,hash]] of Object.entries(meta.sizes)){
      signal.throwIfAborted();
      if(!Number.isSafeInteger(len)||len<0||(total+=len)>file.size)bad();
      if(path!==setupName && path!=='Daten/'+hash)bad();
      const bytes=await get(path);
      if(bytes.byteLength!==len||await sha(bytes)!==hash)bad();
      if(path!==setupName)blobs.set(path,bytes);
    }
    const copy={};
    for(const name of Object.keys(schema)){
      copy[name]=decode(meta.stores[name],blobs);
      if(!copy[name])bad();
      for(const store of Object.keys(schema[name][1])){
        if(!Array.isArray(copy[name][store]))bad();
        for(const [key] of copy[name][store])indexedDB.cmp(key,key);
      }
    }
    for(const [key,value] of meta.settings)if(typeof key!=='string'||!localKey(key)||typeof value!=='string')bad();
    if(!approve('Nur eigene, vertrauenswürdige Sicherungen öffnen. '+copy['kulinna-toolkit'].documents.length+
        ' Einträge und Einstellungen aus Toolkit '+meta.version+' übernehmen? Das Profil muss leer sein.'))return false;
    const occupied=()=>Error('Hier sind schon Daten vorhanden. Verwende ein leeres Profil, um nichts zu überschreiben.');
    if(Object.values(wh).some(app=>app.documents?.().length))throw occupied();
    await kL;
    await TG;
    const emptyRow=(store,key,value)=>store==='decks' && key==='session17:list:main' &&
      value?.slot==='main' && Array.isArray(value.rows) && value.rows.length===0;
    for(const name of Object.keys(schema)){
      const current=await rows(name);
      if(Object.entries(current).some(([store,entries])=>entries.some(([key,value])=>!emptyRow(store,key,value))))throw occupied();
    }
    signal.throwIfAborted();
    id('cancel').hidden=true;
    const written=[],prior=new Map();
    // A single database transaction covers all stores of one application.
    // Undo only the keys this import added if a later store exceeds quota.
    async function apply(name,revert){
      const db=await open(name);
      try{
        await new Promise((resolve,reject)=>{
          const stores=Object.keys(schema[name][1]);
          const tx=db.transaction(stores,'readwrite');
          tx.oncomplete=resolve;
          tx.onabort=()=>reject(tx.error||occupied());
          try{
            for(const store of stores){
              const table=tx.objectStore(store);
              for(const [key,value] of copy[name][store]){
                if(revert)table.delete(key);
                else if(store==='decks' && key==='session17:list:main'){
                  const existing=table.get(key);
                  existing.onsuccess=()=>{
                    if(existing.result!==undefined && !emptyRow(store,key,existing.result))tx.abort();
                    else table.put(value,key);
                  };
                }else if(table.keyPath==null)table.add(value,key);
                else{
                  const actual=Array.isArray(table.keyPath)?table.keyPath.map(k=>value[k]):value[table.keyPath];
                  if(indexedDB.cmp(key,actual)!==0)bad();
                  table.add(value);
                }
              }
            }
          }catch(error){tx.abort();reject(error)}
        });
      }finally{db.close()}
    }
    // Do not let the destination's empty session overwrite imported tabs at pagehide.
    const ready=Swe;
    Swe=false;
    try{
      await TG;
      for(const name of Object.keys(schema)){
        await apply(name,false);
        written.push(name);
      }
      for(const [key,value] of meta.settings){
        if(!prior.has(key))prior.set(key,localStorage.getItem(key));
        localStorage.setItem(key,value);
      }
    }catch(error){
      Swe=ready;
      for(const [key,value] of prior)value===null?localStorage.removeItem(key):localStorage.setItem(key,value);
      for(const name of written.reverse())await apply(name,true);
      throw error;
    }
    return true;
  }
  let busy;
  async function action(file){
    if(busy)return;
    const controller=busy=new AbortController();
    const signal=controller.signal;
    id('export').disabled=id('import').disabled=true;
    id('cancel').hidden=false;
    try{
      if(toolkitIsWebsitePreview())throw Error('Öffne zuerst die vollständige App.');
      if(UF.size)throw Error('Schließe bitte die anderen Toolkit-Fenster und Tabs.');
      if(file){
        status('Prüfe die Sicherung …');
        if(await restore(file,signal,text=>window.confirm(text))){
          status('Daten übernommen. Toolkit startet neu.');
          location.reload();
        }else status('Abgebrochen.');
      }else{
        status('Sichere die aktuelle Sitzung …');
        const zip=await archive(signal);
        signal.throwIfAborted();
        const result=await xhe(zip,'Kulinna Toolkit '+version+' – Appdaten.zip',eh?'file':'browser');
        status(result?'ZIP erstellt · '+(zip.size/1048576).toFixed(1)+' MiB':'Speichern abgebrochen.');
      }
    }catch(e){status(signal.aborted?'Abgebrochen.':'Vorgang gestoppt. '+e.message)}
    finally{busy=null;id('export').disabled=id('import').disabled=false;id('cancel').hidden=true}
  }
  id('export').onclick=()=>action();
  id('import').onclick=()=>id('file').click();
  id('cancel').onclick=()=>busy?.abort();
  id('file').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)action(file)};
  return {archive,restore,rows};
})();
