  const selection115=(()=>{
    // Only public metadata leaves this closure. Copy cannot be directed to an
    // existing ID or a filesystem path by changing a row in the preview.
    const archives=new WeakMap(),plans=new WeakMap();
    const yieldTask=()=>globalThis.scheduler?.yield?.()||new Promise(resolve=>setTimeout(resolve,0));
    const aborted=(promise,signal)=>new Promise((resolve,reject)=>{
      signal.throwIfAborted();
      const cancel=()=>reject(signal.reason);
      signal.addEventListener("abort",cancel,{once:true});
      promise.then(resolve,reject).finally(()=>signal.removeEventListener("abort",cancel));
    });
    function meter(options){
      const signal=options.signal||new AbortController().signal;
      let last=-Infinity;
      function update(done,total,label,force=false){
        signal.throwIfAborted();
        const now=performance.now();
        if(force||!done||done===total||now-last>=50){
          last=now;
          options.progress?.(done,total,label);
          signal.throwIfAborted();
        }
      }
      return {signal,update};
    }
    function list(encoded){
      if(encoded?.[0]!=="l"||!Array.isArray(encoded[1]))bad();
      return encoded[1];
    }
    function object(encoded){
      if(encoded?.[0]!=="o"||!Array.isArray(encoded[1]))bad();
      const out=Object.create(null);
      for(const [key,value] of encoded[1]){
        if(typeof key!=="string"||unsafe(key)||Object.hasOwn(out,key))bad();
        out[key]=value;
      }
      return out;
    }
    function clean(name,fallback){
      return typeof name==="string"&&name.replace(/[<>:"/\\|?*\p{Cc}]/gu,"-").trim().replace(/[. ]+$/u,"")||fallback;
    }
    function title(row){
      const name=clean(row.filename,clean(row.title,"Datei"));
      return name;
    }
    async function inspect(file,options={}){
      const {signal,update}=meter(options);
      update(0,file.size,"Inhaltsverzeichnis prüfen");
      const {direct,meta,get,entries}=await aborted(readManifest115(file,signal),signal);
      const index=new Map(entries.map(entry=>[entry.path,entry]));
      async function bytes(entry,guard){
        guard.throwIfAborted();
        const {path,len,hash,start}=entry;
        const data=direct?new Uint8Array(await file.slice(start,start+len).arrayBuffer()):await get(path);
        if(data.byteLength!==len||await sha(data)!==hash)throw Error("Beschädigter Eintrag: "+path);
        guard.throwIfAborted();
        return data;
      }
      let next=0,done=0,stopped=false;
      update(0,entries.length,"Dateien prüfen");
      async function check(){
        let last=performance.now();
        while(!stopped&&next<entries.length){
          await bytes(entries[next++],signal);
          if(stopped)return;
          update(++done,entries.length,"Dateien prüfen");
          if(performance.now()-last>=12){await yieldTask();last=performance.now()}
        }
      }
      try{await aborted(Promise.all(Array.from({length:4},check)),signal)}finally{stopped=true}
      // Decoding every profile would recreate windows, vault-independent
      // settings, sessions and binary payloads. Read just the catalogue tags.
      const source=object(meta.stores?.["kulinna-toolkit"]);
      const rows=list(source.documents);
      const folders=new Map(),docs=[],ids=new Set();
      function addFile(row,id,folder,blob){
        if(!Array.isArray(blob)||blob[0]!=="b")bad();
        const entry=index.get(blob[1]);
        if(!entry||entry.path===setupName)bad();
        const name=title(row);
        docs.push({id,name,folderId:folder,size:entry.len,entry,type:typeof blob[2]==="string"?blob[2]:"",
          workspace:typeof row.workspace==="string"&&Object.hasOwn(Ls,row.workspace)?row.workspace:"external",
          title:clean(row.title,toolkitDocumentNameParts(name).name),
          modified:Number.isFinite(row.modified)?row.modified:0,template:row.template===true,
          related:row.related?.[0]==="l"?list(row.related).filter(id=>typeof id==="string"):[]});
      }
      let point=performance.now();
      for(const pair of rows){
        signal.throwIfAborted();
        if(performance.now()-point>12){await yieldTask();point=performance.now()}
        const [key,value]=list(pair),row=object(value);
        if(typeof key!=="string"||!key||ids.has(key)||row.id!=null&&row.id!==key)bad();
        ids.add(key);
        if(row.trashed===true||row.deleted===true||typeof row.trashedAt==="number")continue;
        if(row.kind==="folder"){
          folders.set(key,{id:key,name:clean(row.name,"Ordner"),parentId:typeof row.parent==="string"?row.parent:"",
            count:0,size:0,project:row.project===true,position:Number.isFinite(row.position)?row.position:0});
        }else addFile(row,key,row.folder||row.folderId||"",row.blob);
      }
      // Project attachments with a stored payload become ordinary portable
      // documents. An external link without bytes never grants filesystem access.
      const extras=meta.stores?.["kulinna-toolkit-project-files"];
      let unavailable=0;
      if(extras){
        const tables=object(extras);
        const contents=new Map(list(tables.contents).map(pair=>{
          const [id,blob]=list(pair);return [JSON.stringify(list(id)),blob];
        }));
        for(const pair of list(tables.records)){
          const [id,data]=list(pair),record=object(data),blob=contents.get(JSON.stringify(list(id)));
          if(!folders.has(record.projectId))continue;
          if(!blob){unavailable++;continue}
          addFile({filename:record.name,modified:record.modified},crypto.randomUUID(),record.projectId,blob);
        }
      }
      const root=crypto.randomUUID();
      for(const doc of docs)if(!folders.has(doc.folderId)){
        if(!folders.has(root))folders.set(root,{id:root,name:"Ohne Ordner",parentId:"",count:0,size:0,loose:true});
        doc.folderId=root;
      }
      const children=new Map();
      for(const folder of folders.values()){
        if(!folders.has(folder.parentId))folder.parentId="";
        if(!children.has(folder.parentId))children.set(folder.parentId,[]);
        children.get(folder.parentId).push(folder);
      }
      const ordered=[...(children.get("")||[])];
      for(const folder of ordered){
        for(const child of children.get(folder.id)||[])ordered.push(child);
      }
      if(ordered.length!==folders.size)bad();
      let size=0;
      for(const doc of docs){
        const folder=folders.get(doc.folderId);
        folder.count++;folder.size+=doc.size;size+=doc.size;
      }
      for(let i=ordered.length-1;i>=0;i--){
        const folder=ordered[i],parent=folders.get(folder.parentId);
        if(parent){parent.count+=folder.count;parent.size+=folder.size}
      }
      update(entries.length,entries.length,"Sicherung geprüft");
      const view={version:meta.version,created:meta.created,folders:ordered.map(row=>({...row})),
        docs:docs.map(({name,folderId,size})=>({name,folderId,size})),size,count:docs.length,unavailable};
      archives.set(view,{ordered,folders,docs,bytes});
      return view;
    }
    function rootNames(entries){
      return new Set(entries.filter(row=>row.kind==="folder"?!row.parent:!row.folder)
        .map(row=>toolkitNameKey(row.kind==="folder"?row.name:toolkitVisibleFileName(row))));
    }
    async function plan(view,folderIds,options={}){
      const archive=archives.get(view);
      const {signal,update}=meter(options);
      const selected=new Set(folderIds);
      if(!archive||!selected.size||[...selected].some(id=>!archive.folders.has(id)))throw Error("Wähle mindestens einen Ordner aus der Sicherung.");
      update(0,1,"Speicherplatz und Namen prüfen");
      const [local,estimate]=await aborted(Promise.all([Br("documents"),navigator.storage?.estimate?.().catch(()=>null)]),signal);
      const available=estimate&&Number.isFinite(estimate.quota-estimate.usage)?Math.max(0,estimate.quota-estimate.usage):null;
      const used=new Map([["",rootNames(local)]]),branches=new Map(),conflicts=[],folders=[],docs=[];
      let size=0,skippedSize=0,skippedCount=0,skippedFolderCount=0;
      function allocate(parent,from,isFolder,inherited){
        if(!used.has(parent))used.set(parent,new Set());
        const taken=used.get(parent);
        let name=from;
        const collision=taken.has(toolkitNameKey(name));
        if(collision){
          const parts=isFolder?{name,extension:""}:toolkitDocumentNameParts(name);
          for(let n=1;taken.has(toolkitNameKey(name));n++){
            name=parts.name+(n===1?" (Kopie)":" (Kopie "+n+")")+parts.extension;
          }
          conflicts.push({from,to:name,folder:isFolder});
        }
        taken.add(toolkitNameKey(name));
        return {name,skip:inherited||collision};
      }
      for(const row of archive.ordered){
        const ancestor=branches.get(row.parentId);
        if(!ancestor&&!selected.has(row.id))continue;
        if(row.loose){branches.set(row.id,{id:"",skip:false});continue}
        const parent=ancestor?.id||"",slot=allocate(parent,row.name,true,ancestor?.skip||false);
        const folder={...slot,id:crypto.randomUUID(),parent,position:row.position,project:row.project};
        folders.push(folder);branches.set(row.id,folder);
        if(folder.skip)skippedFolderCount++;
      }
      let last=performance.now();
      for(const doc of archive.docs){
        signal.throwIfAborted();
        if(performance.now()-last>12){await yieldTask();last=performance.now()}
        const ancestor=branches.get(doc.folderId);
        if(!ancestor)continue;
        const slot=allocate(ancestor.id,doc.name,false,ancestor.skip);
        docs.push({...slot,id:crypto.randomUUID(),folder:ancestor.id,doc});
        size+=doc.size;
        if(slot.skip){skippedCount++;skippedSize+=doc.size}
      }
      update(1,1,"Auswahl geprüft");
      const preview={count:docs.length,folderCount:folders.length,size,conflicts,available,skippedCount,skippedFolderCount,skippedSize};
      plans.set(preview,{archive,docs,folders,available,used:false});
      return preview;
    }
    async function commit(rows,signal,update){
      const db=await Kv();
      signal.throwIfAborted();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction("documents","readwrite");
        const stop=()=>{try{tx.abort()}catch{}};
        let failure;
        signal.addEventListener("abort",stop,{once:true});
        tx.oncomplete=()=>{signal.removeEventListener("abort",stop);resolve()};
        tx.onabort=()=>{signal.removeEventListener("abort",stop);reject(failure||signal.reason||tx.error)};
        const store=tx.objectStore("documents"),query=store.getAll();
        let cursor=0;
        function enqueue(){
          try{
            signal.throwIfAborted();
            if(!cursor){
              const taken=rootNames(query.result);
              for(const row of rows){
                if((row.parent||row.folder)||!taken.has(toolkitNameKey(row.name||row.filename)))continue;
                throw Error("Die Ablage hat sich geändert. Prüfe die Namen erneut.");
              }
              toolkitValidateFileChanges(query.result,rows.map(row=>[row.id,row]));
            }
            update(cursor,rows.length,"Kopien speichern");
            let last;
            const end=Math.min(cursor+12,rows.length);
            for(;cursor<end;cursor++){
              const row=rows[cursor];
              last=store.add(row,row.id);
            }
            if(last)last.onsuccess=enqueue;
          }catch(error){failure=error;stop()}
        }
        query.onsuccess=enqueue;
      });
      document.dispatchEvent(new Event("kulinna:archive-changed"));
    }
    async function copy(preview,options={}){
      const {signal,update}=meter(options),job=plans.get(preview);
      if(!job||job.used||!["rename","skip"].includes(options.strategy))throw Error("Prüfe die Auswahl erneut.");
      const include=row=>options.strategy!=="skip"||!row.skip;
      const files=job.docs.filter(include),folders=job.folders.filter(include);
      const size=files.reduce((sum,row)=>sum+row.doc.size,0);
      if(job.available!==null&&size>job.available)throw Error("Nicht genügend Speicherplatz für die Auswahl.");
      if(!folders.length&&!files.length)return {count:0,folderCount:0};
      const remap=new Map(files.map(row=>[row.doc.id,row.id]));
      const rows=folders.map(({id,name,parent,position,project})=>({id,name,parent,kind:"folder",position,project}));
      job.used=true;
      try{
        update(0,files.length,"Kopien vorbereiten");
        let done=0;
        for(const {doc,id,folder,name} of files){
          signal.throwIfAborted();
          const bytes=await aborted(job.archive.bytes(doc.entry,signal),signal);
          const related=doc.related.filter(peer=>peer!==doc.id&&remap.has(peer)).map(peer=>remap.get(peer));
          rows.push({id,folder,filename:name,workspace:doc.workspace,
            title:doc.name===name?doc.title:doc.workspace==="external"?name:toolkitDocumentNameParts(name).name,
            template:doc.template,modified:doc.modified,blob:new Blob([bytes],{type:doc.type}),
            ...(related.length&&{related:[...new Set(related)]})});
          update(++done,files.length,"Kopien vorbereiten");
        }
        // A late cancellation must never report "unchanged" after IndexedDB
        // has already committed. Let the transaction be the final authority.
        const persist=()=>commit(rows,signal,update);
        if(navigator.locks?.request)await navigator.locks.request("kulinna-documents-names",{signal},persist);
        else await persist();
        return {count:files.length,folderCount:folders.length,size};
      }catch(error){job.used=false;throw error}
    }
    return Object.freeze({open:inspect,plan,copy});
  })();
