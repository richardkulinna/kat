    const comparisons120=new WeakMap();
    const conflict120=()=>Error("Der Zielordner wurde geändert. Vergleiche die Dateien erneut.");
    function path120(entries,target){
      const folders=toolkitDocumentsFolders(entries);
      if(target&&!folders.has(target))throw conflict120();
      return ["Documents",...toolkitDocumentsFolderPath(folders,target).map(row=>row.name)].join(" / ");
    }
    function inFolder120(rows,target){
      return rows.filter(r=>r.kind==="folder"?(r.parent||"")===target:(r.folder||"")===target);
    }
    function visible120(row){
      return row.kind==="folder"?row.name:toolkitVisibleFileName(row);
    }
    function external120(row){
      return row.nativeFileId||row.path||row.browserFileHandle||row.autosaveOnly82||
        row.locationState==="offline"||row.destination&&row.destination!=="library"||
        row.saveDestination&&row.saveDestination!=="library";
    }
    function guarded120(row,doc,bindings,live){
      return row.kind==="folder"||!toolkitCatalogueRecord(row)||!(row.blob instanceof Blob)||
        row.workspace!==doc.workspace||external120(row)||bindings.has(row.id)||toolkitCatalogueLive(row,live);
    }
    async function compare120(view,source,target,options={}){
      const archive=archives.get(view),{signal,update}=meter(options);
      if(!archive?.folders.has(source)||typeof target!=="string")throw Error("Wähle einen Sicherungsordner.");
      const scope=toolkitDocumentVersionScope();
      update(0,1,"Ziel prüfen");
      const [local,locations,peers,estimate]=await aborted(Promise.all([Br("documents"),Br("fileLocations"),
        target?toolkitProjectFiles.list(target):[],navigator.storage?.estimate?.().catch(()=>null)]),signal);
      const path=path120(local,target);
      const available=estimate&&Number.isFinite(estimate.quota-estimate.usage)?Math.max(0,estimate.quota-estimate.usage):null;
      const records=inFolder120(local,target);
      for(const peer of peers)records.push({filename:peer.name,id:"project:"+peer.id,modified:peer.modified,peer:true});
      const bindings=new Set(locations.filter(row=>row.archiveId&&external120(row)).map(row=>row.archiveId));
      const live=toolkitCatalogueLiveKeys();
      const names=new Map(),used=new Set();
      for(const record of records){
        const key=toolkitNameKey(visible120(record));
        if(!names.has(key))names.set(key,[]);
        names.get(key).push(record);
        used.add(key);
      }
      const docs=archive.docs.filter(doc=>doc.folderId===source);
      const sourceNames=new Map();
      for(const doc of docs){
        const key=toolkitNameKey(doc.name);
        sourceNames.set(key,(sourceNames.get(key)||0)+1);used.add(key);
      }
      const allocate=(name,suffix)=>{
        const parts=toolkitDocumentNameParts(name);
        let i=1,candidate;
        do{
          candidate=parts.name+" ("+suffix+(i>1?" "+i:"")+")"+parts.extension;
          i++;
        }while(used.has(toolkitNameKey(candidate)));
        used.add(toolkitNameKey(candidate));
        return candidate;
      };
      const entries=[],items=[];
      let last=performance.now();
      for(const doc of docs){
        signal.throwIfAborted();
        if(performance.now()-last>=10){await yieldTask();last=performance.now()}
        const key=toolkitNameKey(doc.name);
        const matches=names.get(key)||[];
        const prev=matches[0];
        let digest;
        const unique=matches.length===1&&sourceNames.get(key)===1;
        if(unique&&prev.blob instanceof Blob)digest=await aborted(prev.blob.arrayBuffer().then(sha),signal);
        const equal=unique&&digest===doc.entry.hash;
        const replace=!!(unique&&!equal&&digest&&!guarded120(prev,doc,bindings,live));
        const name=!equal&&(prev||sourceNames.get(key)>1)?allocate(doc.name,"Sicherung"):doc.name;
        const prior=replace?allocate(doc.name,"Vorher"):"";
        const state=equal?"Unverändert":!prev?"Neu im Ziel":!unique?"Name mehrfach vorhanden":
          !digest?"Nur als Kopie":!doc.modified||!prev.modified||prev.modified===doc.modified?"Geändert":
            prev.modified>doc.modified?"Ziel neuer":"Sicherung neuer";
        entries.push({name,prior,doc,prev,digest,equal,replace});
        items.push({name:doc.name,copy:name,prior,replace,equal,state,size:doc.size,
          conflict:!!prev,saved:doc.modified,current:prev?.modified||0,
          protected:!!prev&&!equal&&!replace});
        update(items.length,docs.length,"Inhalte vergleichen");
      }
      const localOnly=records.filter(r=>r.kind!=="folder"&&!sourceNames.has(toolkitNameKey(visible120(r)))).map(visible120);
      const preview={items,localOnly,path,available};
      comparisons120.set(preview,{scope,archive,entries,target,path,available,used:false});
      return preview;
    }
    async function apply120(preview,selection,options={}){
      const {signal,update}=meter(options),job=comparisons120.get(preview);
      if(!job||job.used||!(selection instanceof Map)||!selection.size)throw Error("Wähle zuerst Dateien aus.");
      const {scope,archive,target,path,entries,available}=job;
      const chosen=[];
      let size=0;
      for(const [index,mode] of selection){
        const entry=entries[index];
        if(!Number.isInteger(index)||!entry||entry.equal||!(mode==="copy"||mode==="update"&&entry.replace))
          throw Error("Diese Auswahl ist nicht mehr verfügbar.");
        chosen.push({...entry,mode,id:mode==="update"?entry.prev.id:crypto.randomUUID()});
        size+=entry.doc.size;
      }
      if(available!==null&&size>available)throw Error("Nicht genügend Speicherplatz für die Auswahl.");
      job.used=true;
      try{
        const remap=new Map(chosen.map(e=>[e.doc.id,e.id]));
        update(0,chosen.length,"Auswahl vorbereiten");
        let done=0;
        for(const entry of chosen){
          const bytes=await aborted(archive.bytes(entry.doc.entry,signal),signal);
          entry.blob=new Blob([bytes],{type:entry.doc.type});
          update(++done,chosen.length,"Auswahl vorbereiten");
        }
        const commit120=async()=>{
          signal.throwIfAborted();
          if(scope!==toolkitDocumentVersionScope())throw conflict120();
          const peers=await toolkitProjectNames([target]);
          const db=await Kv();
          signal.throwIfAborted();
          await new Promise((resolve,reject)=>{
            const tx=db.transaction(["documents","fileLocations"],"readwrite");
            const store=tx.objectStore("documents");
            const docs=store.getAll(),locations=tx.objectStore("fileLocations").getAll();
            let failure;
            const stop=()=>{try{tx.abort()}catch{}};
            const fail=err=>{failure=err;stop()};
            signal.addEventListener("abort",stop,{once:true});
            const clear=()=>signal.removeEventListener("abort",stop);
            tx.onabort=()=>{clear();reject(failure||signal.reason||tx.error)};
            tx.oncomplete=()=>{clear();resolve()};
            locations.onsuccess=()=>{
              try{
                signal.throwIfAborted();
                if(path120(docs.result,target)!==path||scope!==toolkitDocumentVersionScope())throw conflict120();
                const locked=new Set(locations.result.filter(r=>r.archiveId&&external120(r)).map(r=>r.archiveId));
                const live=toolkitCatalogueLiveKeys();
                const names=new Map(),changes=[],updates=[];
                for(const row of [...inFolder120(docs.result,target),...peers]){
                  const key=toolkitNameKey(visible120(row));
                  if(!names.has(key))names.set(key,[]);
                  names.get(key).push(row);
                }
                const insert=row=>{
                  const key=toolkitNameKey(row.filename);
                  if(names.has(key))throw conflict120();
                  names.set(key,[row]);changes.push([row,true]);
                };
                for(const entry of chosen){
                  const {doc,prev,id,name,prior,blob,mode}=entry;
                  if(mode==="copy"){
                    const related=doc.related.filter(peer=>peer!==doc.id&&remap.has(peer)).map(peer=>remap.get(peer));
                    insert({id,folder:target,filename:name,workspace:doc.workspace,
                      title:name===doc.name?doc.title:toolkitDocumentNameParts(name).name,blob,
                      destination:"library",modified:doc.modified,template:doc.template,
                      ...(related.length&&{related:[...new Set(related)]})});
                    continue;
                  }
                  const candidates=names.get(toolkitNameKey(doc.name))||[];
                  const current=candidates[0];
                  if(candidates.length!==1||current.id!==id||current.modified!==prev.modified||
                     guarded120(current,doc,locked,live))throw conflict120();
                  updates.push({current,entry});
                  insert({id:crypto.randomUUID(),folder:target,filename:prior,title:toolkitDocumentNameParts(prior).name,
                    workspace:current.workspace,modified:current.modified,blob:current.blob,destination:"library"});
                  const next={...current,blob,modified:Math.max(Date.now(),(current.modified||0)+1)};
                  delete next.thumbnail;delete next.preview;delete next.searchIndex;
                  changes.push([next,false]);
                }
                toolkitValidateFileChanges(docs.result,changes.map(([row])=>[row.id,row]),peers);
                let cursor=0;
                function write(){
                  try{
                    signal.throwIfAborted();
                    if(scope!==toolkitDocumentVersionScope())throw conflict120();
                    update(cursor,changes.length,"Auswahl speichern",true);
                    let last;
                    const end=Math.min(cursor+8,changes.length);
                    for(;cursor<end;cursor++){
                      const [row,create]=changes[cursor];
                      last=create?store.add(row,row.id):store.put(row,row.id);
                    }
                    if(last)last.onsuccess=write;
                  }catch(error){fail(error)}
                }
                // Compare exact bytes inside the same read/write transaction.
                // Keep one request pending until the async digest finishes.
                if(!updates.length){write();return}
                let checked=false;
                (async()=>{
                  for(const {current,entry} of updates){
                    signal.throwIfAborted();
                    if(await sha(await current.blob.arrayBuffer())!==entry.digest)throw conflict120();
                  }
                  checked=true;
                })().catch(fail);
                function wait(){
                  try{
                    signal.throwIfAborted();
                    if(!checked){store.count(updates[0].current.id).onsuccess=wait;return}
                    const latest=toolkitCatalogueLiveKeys();
                    if(updates.some(({current})=>toolkitCatalogueLive(current,latest)))throw conflict120();
                    write();
                  }catch(error){fail(error)}
                }
                wait();
              }catch(error){fail(error)}
            };
          });
        };
        if(navigator.locks?.request)await navigator.locks.request("kulinna-documents-names",{signal},commit120);
        else await commit120();
        document.dispatchEvent(new Event("kulinna:archive-changed"));
        return {count:chosen.length,updated:chosen.filter(row=>row.mode==="update").length,path};
      }catch(error){job.used=false;throw error}
    }
