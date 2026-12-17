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
          // One read pair per table, in the same transaction and primary-key order.
          const table=tx.objectStore(store),keys=table.getAllKeys(),values=table.getAll();
          values.onsuccess=()=>{result[store]=values.result.map((value,i)=>[keys.result[i],value])};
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
        const buffer=data.slice().buffer;
        if(kind==='a')return buffer;
        if(!Object.hasOwn(views,t))bad();
        return new views[t](buffer);
      }
      default:bad();
    }
  }
  const setupName='Kulinna Toolkit Setup.exe';
  function report(step,label,percent){
    const bar=id('progress');
    bar.hidden=false;
    if(percent==null)bar.removeAttribute('value');
    else bar.value=percent;
    status('Schritt '+step+' von 5 · '+label+(percent==null?'':' · '+percent+' %'));
  }
  // KTF1 = ASCII magic + 12 decimal bytes of manifest length + SHA256 hex,
  // then the UTF-8 manifest and raw payloads in manifest order. No ZIP or network.
  const readablePath=/^Dokumente\/[0-9]+ – [^<>:"/\\|?*\x00-\x1f]{1,140}$/u;
  function portableName(doc,number){
    const name=doc.filename||doc.blob.name||toolkitHomeName(doc,true)||doc.title||'Dokument';
    const safe=String(name).replace(/[<>:"/\\|?*\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'_').replace(/[ .]+$/,'');
    const leaf=Array.from(safe).slice(-140).join('')||'Dokument';
    return 'Dokumente/'+number+' – '+leaf;
  }
  async function archive(signal,direct=false){
    report(1,'Sitzung sichern');
    await kL;
    await toolkitCheckpointForUpdate(hk);
    const Zip=Dhe(),zip=direct?null:new Zip(),sizes={},seen=new Map(),files=new WeakMap(),parts=[];
    const data={format:direct?'kulinna-transfer-1':'kulinna-mirror-2',version,created:new Date().toISOString(),settings:[],stores:{},sizes};
    for(const k of Object.keys(localStorage))if(localKey(k))data.settings.push([k,localStorage.getItem(k)]);
    let size=0,count=0;
    async function add(blob,label){
      signal.throwIfAborted();
      if(blob.size>=2**32)throw Error('Ein Eintrag ist zu groß für ZIP.');
      const bytes=await blob.arrayBuffer(),hash=await sha(bytes);
      label??=files.get(blob);
      if(label&&Object.hasOwn(sizes,label))return label;
      if(!label&&seen.has(hash))return seen.get(hash);
      size+=bytes.byteLength;
      if(!direct&&(++count>65000||size>3900000000))throw Error('Zu viele Daten für ein ZIP. Wähle den Direkttransfer.');
      const path=label||'Daten/'+hash;
      if(direct)parts.push(blob);else zip.file(path,bytes,{createFolders:false});
      if(!label)seen.set(hash,path);
      sizes[path]=[bytes.byteLength,hash];
      return path;
    }
    // Hide download latency behind the local snapshot. Capture errors immediately
    // even if an unreadable external document prevents reaching the setup step.
    report(2,'Appdaten lesen');
    let waiting=false,received=0,total=0,lastPaint=-Infinity;
    function downloadProgress(){
      if(!waiting||signal.aborted)return;
      const mib=n=>(n/1048576).toLocaleString('de-DE',{maximumFractionDigits:1});
      report(3,'Windows-Setup laden · '+mib(received)+(total?' von '+mib(total):'')+' MiB',
        total?Math.min(99,Math.floor(received*100/total)):null);
    }
    const setup=direct?null:fetch('https://tools.kulinna.art/toolkit/updates/v'+version+'/Kulinna%20Toolkit%20Setup.exe',
      {signal,credentials:'omit',redirect:'error'}).then(async response=>{
        if(!response.ok)throw Error('Setup nicht verfügbar. Prüfe deine Internetverbindung.');
        if(!response.body)return {exe:await response.blob(),response};
        total=Number(response.headers.get('Content-Length'))||0;
        const meter=new TransformStream({transform(chunk,stream){
          received+=chunk.byteLength;
          if(waiting&&performance.now()-lastPaint>=100){
            lastPaint=performance.now();
            downloadProgress();
          }
          stream.enqueue(chunk);
        }});
        const exe=await new Response(response.body.pipeThrough(meter,{signal})).blob();
        return {exe,response};
      }).catch(error=>({error}));
    const tablesByName=await snapshot();
    let finished=0;
    const groups=Object.keys(tablesByName).length;
    for(const [name,tables] of Object.entries(tablesByName)){
      signal.throwIfAborted();
      if(tables.documents){
        const index=[];
        let checked=0;
        for(const [key,doc] of tables.documents){
          signal.throwIfAborted();
          if(checked%50===0||doc?.nativeFileId||doc?.browserFileHandle)
            report(2,'Dokumente prüfen · '+(checked+1)+' von '+tables.documents.length);
          checked++;
          if(!doc||typeof doc!=='object')continue;
          if(doc.nativeFileId||doc.browserFileHandle){
            doc.blob=await toolkitArchivedDocumentFile(doc);
            doc.browserArchivePreferred=true;
          }
          const path=!direct&&doc.blob instanceof Blob?portableName(doc,checked):undefined;
          if(path)files.set(doc.blob,path);
          index.push({id:key,path,name:doc.filename||doc.title,workspace:doc.workspace,folder:doc.folder??doc.folderId,modified:doc.modified});
        }
        zip?.file('Index.json',JSON.stringify(index,null,2));
        data.documents=index.length;
      }
      report(2,'Appdaten sichern · Bereich '+(++finished)+' von '+groups);
      data.stores[name]=await encode(tables,add);
    }
    if(!direct){
      waiting=true;downloadProgress();
      const {exe,response,error}=await setup;
      if(error)throw error;
      waiting=false;signal.throwIfAborted();
      report(3,'Windows-Setup prüfen');
      await add(exe,setupName);
      if(sizes[setupName][1]!==response.headers.get('X-Toolkit-SHA256') ||
          await exe.slice(0,2).text()!=='MZ')throw Error('Setup-Prüfsumme stimmt nicht. Bitte später erneut versuchen.');
    }
    signal.throwIfAborted();
    const manifest=new TextEncoder().encode(JSON.stringify(data));
    if(direct){
      report(3,'Prüfsumme berechnen');
      const header='KTF1'+String(manifest.length).padStart(12,'0')+await sha(manifest);
      report(4,'Transferdatei erstellen');
      return new Blob([header,manifest,...parts],{type:'application/octet-stream'});
    }
    if(size+manifest.length>4000000000)throw Error('Zu viele Daten für ein ZIP. Wähle den Direkttransfer.');
    zip.file('Toolkit.json',manifest);
    zip.file('Toolkit.sha256',await sha(manifest));
    zip.file('Lies mich.txt','Kulinna Toolkit '+version+'\r\nÖffne Einstellungen → Konto und Updates → Sicherung öffnen. Wähle die unveränderte ZIP-Datei in Toolkit ab 0.90. Einzelne gespeicherte Dateien findest du unter Dokumente, auch aus dem Papierkorb.\r\nDas Setup ist nur für Windows erforderlich. Externe Verknüpfungen müssen neu freigegeben werden. Konten und Passwörter werden nicht übertragen.\r\nDie Sicherung enthält private Daten und ist nicht verschlüsselt.');
    report(4,'ZIP erstellen',0);
    let lastPercent=0;
    signal.throwIfAborted();
    const stream=zip.generateInternalStream({type:'blob',compression:'STORE'});
    const cancelled=new Promise((_,reject)=>signal.addEventListener('abort',()=>{
      stream.pause();reject(signal.reason);
    },{once:true}));
    return Promise.race([cancelled,stream.accumulate(progress=>{
      if(signal.aborted)return;
      const percent=Math.min(99,Math.floor(progress.percent));
      if(percent>lastPercent)report(4,'ZIP erstellen',lastPercent=percent);
    })]);
  }
  // Only accept our STORE format. A compressed entry must not expand beyond its stated size.
  async function restore(file,signal,approve){
    const header=await file.slice(0,80).text(),direct=header.startsWith('KTF1');
    let manifest,checksum,zip,offset=0;
    const get=async name=>{
      const entry=zip.file(name);
      if(!entry||entry.unsafeOriginalName!==name)throw Error('ZIP-Eintrag fehlt oder hat einen ungültigen Pfad: '+name);
      // JSZip normalizes zero-byte files to a Promise without compression metadata.
      // Permit only an actual empty result. SHA and declared length are checked below.
      if(entry._data instanceof Promise){
        const empty=await entry.async('uint8array');
        if(empty.byteLength===0)return empty;
        bad();
      }
      const data=entry._data;
      if(data.compression?.magic!=='\x00\x00'||data.compressedSize!==data.uncompressedSize||
          data.uncompressedSize>file.size)throw Error('Wähle die ursprüngliche ZIP ohne erneutes Komprimieren.');
      const bytes=data.compressedContent instanceof Uint8Array?data.compressedContent:await entry.async('uint8array');
      if(bytes.byteLength!==data.uncompressedSize)bad();
      return bytes;
    };
    if(direct){
      if(!/^KTF1\d{12}[a-f0-9]{64}$/.test(header))throw Error('Transferdatei beschädigt. Bitte erneut übertragen.');
      offset=80+Number(header.slice(4,16));
      if(offset>file.size)throw Error('Transferdatei unvollständig. Bitte erneut übertragen.');
      manifest=await file.slice(80,offset).arrayBuffer();
      checksum=header.slice(16);
    }else{
      if(!header.startsWith('PK'))throw Error('Wähle eine .ktransfer-Datei oder die vollständige Appdaten-ZIP.');
      try{zip=await Dhe().loadAsync(file)}
      catch{throw Error('ZIP nicht lesbar. Prüfe, ob die Datei vollständig kopiert wurde.')}
      if(!zip.file('Toolkit.json'))throw Error('Keine Appdaten-ZIP. Verwende „ALLE Appdaten Exportieren“ in den Einstellungen oder den Direkttransfer.');
      manifest=await get('Toolkit.json');
      checksum=new TextDecoder().decode(await get('Toolkit.sha256'));
    }
    if(await sha(manifest)!==checksum)throw Error('Inhaltsverzeichnis beschädigt. Bitte die unveränderte Sicherung wählen.');
    const meta=JSON.parse(new TextDecoder().decode(manifest));
    if(direct?meta.format!=='kulinna-transfer-1':!['kulinna-mirror-1','kulinna-mirror-2'].includes(meta.format))
      throw Error('Unbekannte Sicherungsversion. Prüfe, ob ein Toolkit-Update verfügbar ist.');
    if(!meta.sizes||(!direct&&!meta.sizes[setupName])||typeof meta.version!=='string'||!Array.isArray(meta.settings))bad();
    const blobs=new Map(),entries=[];
    for(const [path,[len,hash]] of Object.entries(meta.sizes)){
      signal.throwIfAborted();
      if(!Number.isSafeInteger(len)||len<0||offset+len>file.size||!/^[a-f0-9]{64}$/.test(hash))
        throw Error('Sicherung unvollständig oder beschädigt bei '+path);
      if(path!=='Daten/'+hash && !(path===setupName&&!direct) &&
          !(meta.format==='kulinna-mirror-2'&&readablePath.test(path)))bad();
      entries.push({path,len,hash,start:offset});
      offset+=len;
    }
    if(direct&&offset!==file.size)throw Error('Transferdatei hat eine unerwartete Länge.');
    let next=0,done=0;
    async function verify(){
      while(next<entries.length){
        signal.throwIfAborted();
        const {path,len,hash,start}=entries[next++];
        const bytes=direct?new Uint8Array(await file.slice(start,start+len).arrayBuffer()):await get(path);
        if(bytes.byteLength!==len||await sha(bytes)!==hash)throw Error('Datei beschädigt: '+path);
        if(path!==setupName)blobs.set(path,bytes);
        if(++done%20===0)status('Geprüft: '+done+' von '+entries.length+' Dateien');
      }
    }
    await Promise.all(Array.from({length:4},verify));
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
    signal.throwIfAborted();
    const count=copy['kulinna-toolkit'].documents.length;
    if(!approve('Nur eigene, vertrauenswürdige Sicherungen öffnen. '+count+(count===1?' Eintrag':' Einträge')+
        ' und Einstellungen aus Toolkit '+meta.version+' übernehmen? Alle bisherigen lokalen Dokumente, Medien, Sitzungen und Einstellungen werden überschrieben. Der aktuelle Stand ersetzt die letzte Rücksicherung auf diesem Gerät.'))return false;
    return replaceProfile(copy,meta.settings,signal);
  }
  const names=Object.keys(schema);
  async function snapshot(){
    return Object.fromEntries(await Promise.all(names.map(async name=>[name,await rows(name)])));
  }
  // Structured clones retain local file capabilities here only. This database
  // is never in the portable schema. Commit the entire rollback point first.
  async function recovery(mode,prior){
    const db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('kulinna-profile-recovery89',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('snapshot');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>resolve(req.result);
    });
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction('snapshot',mode==='read'?'readonly':'readwrite',{durability:'strict'});
        const store=tx.objectStore('snapshot'),result={};
        tx.oncomplete=()=>resolve(result);
        tx.onabort=()=>reject(tx.error||Error('Lokale Rücksicherung fehlgeschlagen.'));
        try{
          if(mode==='save'){
            store.clear();
            store.put(prior.settings,'settings');
            store.put(true,'pending');
            for(const name of names)for(const [table,list] of Object.entries(prior.copy[name])){
              for(const [key,value] of list)store.add(value,[name,table,key]);
            }
          }else if(mode==='commit')store.put(false,'pending');
          else{
            const pending=store.get('pending');
            pending.onsuccess=()=>result.pending=pending.result;
            if(prior){
              const settings=store.get('settings');
              settings.onsuccess=()=>result.settings=settings.result;
              result.copy={};
              for(const name of names){
                result.copy[name]={};
                for(const table of Object.keys(schema[name][1]))result.copy[name][table]=[];
              }
              const keys=store.getAllKeys(),values=store.getAll();
              values.onsuccess=()=>keys.result.forEach((key,i)=>{
                if(Array.isArray(key))result.copy[key[0]][key[1]].push([key[2],values.result[i]]);
              });
            }
          }
        }catch(error){tx.abort();reject(error)}
      });
    }finally{db.close()}
  }
  async function undo(signal,approve){
    if(!approve('Den gesicherten Stand vor dem letzten Import wiederherstellen und alle aktuellen lokalen Änderungen überschreiben?'))return false;
    const saved=await recovery('read',true);
    if(!saved.settings)throw Error('Keine lokale Rücksicherung vorhanden.');
    return replaceProfile(saved.copy,saved.settings,signal,true);
  }
  async function writeTables(name,tables){
    const db=await open(name);
    try{
      await new Promise((resolve,reject)=>{
        const stores=Object.keys(schema[name][1]);
        const tx=db.transaction(stores,'readwrite',{durability:'strict'});
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(tx.error||Error('Datenübernahme abgebrochen.'));
        try{
          for(const store of stores){
            const table=tx.objectStore(store);
            table.clear();
            for(const [key,value] of tables[store]){
              if(table.keyPath==null)table.add(value,key);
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
  function applySettings(settings){
    for(const key of Object.keys(localStorage))if(localKey(key))localStorage.removeItem(key);
    for(const [key,value] of settings)localStorage.setItem(key,value);
  }
  function requireSingleWindow(){
    if(UF.size||Cwt().length||toolkitPeerWindowAreas.size)
      throw Error('Schließe bitte die anderen Toolkit-Fenster und Tabs.');
  }
  async function replaceProfile(copy,settings,signal,undoing=false){
    await kL;
    if(!undoing&&(await recovery('read')).pending)throw Error('Der letzte Import wurde unterbrochen. Bitte zuerst den vorherigen Stand wiederherstellen.');
    if(vC()||Object.values(wh).some(app=>app.documents?.().length))await toolkitCheckpointForUpdate(hk);
    await TG;
    signal.throwIfAborted();
    requireSingleWindow();
    id('cancel').hidden=true;
    const ready=Swe,wasInert=document.body.inert;
    const modal=document.querySelector('dialog:modal:not([inert])');
    Swe=false;
    document.body.inert=true;
    if(modal)modal.inert=true;
    try{
      status('Sichere bisherigen Stand …');
      const prior={copy:await snapshot(),settings:Object.keys(localStorage).filter(localKey).map(k=>[k,localStorage.getItem(k)])};
      requireSingleWindow();
      if(!undoing){
        await recovery('save',prior);
        id('undo').hidden=false;
      }
      status('Übernehme Daten …');
      const written=[];
      let changedSettings=false;
      try{
        for(const name of names){
          requireSingleWindow();
          if(Object.keys(schema[name][1]).every(table=>!prior.copy[name][table].length&&!copy[name][table].length))continue;
          await writeTables(name,copy[name]);
          written.push(name);
        }
        requireSingleWindow();
        changedSettings=true;
        applySettings(settings);
        await recovery('commit');
      }catch(error){
        const errors=[];
        if(changedSettings)try{applySettings(prior.settings)}catch(e){errors.push(e)}
        for(const name of written.reverse())try{await writeTables(name,prior.copy[name])}catch(e){errors.push(e)}
        if(errors.length)throw Error('Nicht vollständig zurückgesetzt. Bitte „Vorherigen Stand wiederherstellen“ wählen.');
        if(!undoing)await recovery('commit');
        throw error;
      }
      return true;
    }catch(error){Swe=ready;throw error}
    finally{document.body.inert=wasInert;if(modal)modal.inert=false}
  }
  recovery('read').then(({pending})=>{
    if(pending!==undefined)id('undo').hidden=false;
    if(pending)status('Import unterbrochen. Bitte den vorherigen Stand wiederherstellen.');
  }).catch(()=>{});
  let busy;
  async function action(file,direct=false){
    if(busy)return;
    const controller=busy=new AbortController();
    const signal=controller.signal;
    id('direct').disabled=id('undo').disabled=id('export').disabled=id('import').disabled=true;
    id('progress').hidden=true;
    id('cancel').hidden=false;
    try{
      if(toolkitIsWebsitePreview())throw Error('Öffne zuerst die vollständige App.');
      requireSingleWindow();
      if(file){
        status('Prüfe die Sicherung …');
        const approve=text=>window.confirm(text);
        if(await (file==='undo'?undo(signal,approve):restore(file,signal,approve))){
          status('Daten übernommen. Toolkit startet neu.');
          location.reload();
        }else status('Abgebrochen.');
      }else{
        const zip=await archive(signal,direct);
        signal.throwIfAborted();
        id('cancel').hidden=true;
        const label=direct?'Transferdatei':'ZIP';
        report(5,label+' zum Speichern übergeben');
        const result=await xhe(zip,'Kulinna Toolkit '+version+' – Appdaten.'+(direct?'ktransfer':'zip'),eh?'file':'browser');
        if(result)id('progress').value=100;
        else id('progress').hidden=true;
        status(result?label+' erstellt · 100 % · '+(zip.size/1048576).toFixed(1)+' MiB':'Speichern abgebrochen.');
      }
    }catch(e){id('progress').hidden=true;status(signal.aborted?'Abgebrochen.':'Vorgang gestoppt. '+e.message)}
    finally{controller.abort();busy=null;id('direct').disabled=id('undo').disabled=id('export').disabled=id('import').disabled=false;id('cancel').hidden=true}
  }
  id('undo').onclick=()=>action('undo');
  id('direct').onclick=()=>action(null,true);
  id('export').onclick=()=>action();
  id('import').onclick=()=>id('file').click();
  id('cancel').onclick=()=>busy?.abort();
  id('file').onchange=e=>{const file=e.target.files[0];e.target.value='';if(file)action(file)};
  return {archive,restore,rows};
})();
