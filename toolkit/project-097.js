  const pathKey97=parts=>parts.map(toolkitNameKey).join("/");
  function paths97(archive){
    const paths=archive.metadata.paths97??archive.documents.map(()=>[]);
    const valid=s=>typeof s==="string"&&s.length<=255&&toolkitDocumentsFolderName(s)===s&&toolkitNameKey(s);
    if(!Array.isArray(paths)||paths.length!==archive.documents.length||
       paths.some(p=>!Array.isArray(p)||p.length>64||!p.every(valid)))
      throw new Error("Die Ordnerstruktur im Paket ist ungültig.");
    return paths;
  }
  async function review97(archive,importing,missing=[],sources=[]){
    const {documents,records,metadata}=archive,paths=paths97(archive);
    const entries=[...records.map(r=>({name:r.name,path:[],link:r.kind==="link",file:r.blob})),
      ...documents.map((file,i)=>({name:file.name,path:paths[i],file}))];
    const available=new Set(entries.filter(e=>!e.link).map(e=>pathKey97([...e.path,e.name])));
    const warnings=new Set(missing);
    for(const entry of entries){
      if(entry.link){warnings.add(entry.name+" · Nur Verweis, am Ziel neu verknüpfen.");continue}
      const file=entry.file;
      if(!file||!/[.](?:md|markdown|html?|css|svg)$/i.test(entry.name))continue;
      if(file.size>8*1024*1024){warnings.add(entry.name+" · Große Datei, Verweise manuell prüfen.");continue}
      const text=await file.text();
      for(const match of text.matchAll(/(?:\b(?:src|href)\s*=\s*["']|\]\(<?|url\(\s*["']?)([^"')>\r\n#?]+)/gi)){
        let ref=match[1].trim();
        if(!ref||/^(?:data|mailto|tel):/i.test(ref))continue;
        if(/^https?:/i.test(ref)){
          if(/^(?:src|url)/i.test(match[0])||text[match.index-1]==="!")warnings.add(entry.name+" · Externes Medium ist offline nicht verfügbar.");
          continue;
        }
        try{ref=decodeURIComponent(ref)}catch{}
        let path=entry.path.slice(),bad=/^(?:[a-z]+:|[/\\])/i.test(ref);
        for(const part of ref.split(/[/\\]/)){
          if(part===".."){if(!path.length)bad=true;path.pop()}
          else if(part!=="."&&part)path.push(part);
        }
        if(bad||!available.has(pathKey97(path)))warnings.add(entry.name+" · "+(bad?"Externer Verweis":ref.slice(0,160))+" fehlt offline.");
      }
    }
    const d=Po("dialog");d.id="pack97";
    d.setAttribute("aria-labelledby","pack-title97");
    const title=Po("h2",importing?"Projektpaket öffnen":"Projekt offline mitnehmen");
    title.id="pack-title97";
    d.append(title,Po("p",documents.length+(documents.length===1?" Dokument · ":" Dokumente · ")+records.filter(r=>r.kind==="copy").length+(records.filter(r=>r.kind==="copy").length===1?" Projektkopie":" Projektkopien")));
    let name=toolkitDocumentsFolderName(typeof metadata.name==="string"?metadata.name.slice(0,80):"Importiertes Projekt");
    const fields=[];
    const share=Po("input");
    if(!importing&&sources.length){
      const label=Po("label","Persönliche Quellenliste als RIS mitnehmen");
      share.type="checkbox";share.id="share-sources97";share.style.cssText="display:inline-block;width:auto;margin-right:.6em";
      label.prepend(share);
      const note=Po("details"),lines=Po("ul");
      for(const row of sources)lines.append(Po("li",row.title+(row.url&&row.url!==row.title?" · "+row.url:"")));
      note.append(Po("summary","Titel und Links prüfen ("+sources.length+")"),lines);
      d.append(label,note);
    }
    function field(label,value,limit=255){
      const node=Po("label",label),input=Po("input");
      input.value=value;input.maxLength=limit;node.append(input);d.append(node);fields.push(input);
      return input;
    }
    let project;
    if(importing){
      const taken=new Set([...toolkitDocumentsFolders(await Br("documents")).values()].filter(f=>!f.parent).map(f=>toolkitNameKey(f.name)));
      let next=name,n=2;
      while(taken.has(toolkitNameKey(next)))next=name.slice(0,70)+" ("+(n++)+")";
      project=field(next===name?"Neues Projekt":"Projektname schon vergeben. Neue Kopie anlegen als",next,80);
    }else d.append(Po("p",name+" · Gespeicherter Stand. Externe Originale bleiben auf diesem Gerät."));
    const used=new Set(),list=Po("ul");
    for(const entry of entries){
      const path=[...entry.path,entry.name];
      if(importing&&used.has(pathKey97(path))){
        const parts=toolkitDocumentNameParts(entry.name);
        let n=2,next;
        do{next=parts.name.slice(0,210)+" ("+(n++)+")"+parts.extension}while(used.has(pathKey97([...entry.path,next])));
        entry.input=field(path.join(" / ")+" · Name doppelt, umbenennen",next);
        path[path.length-1]=next;
      }
      used.add(pathKey97(path));
      list.append(Po("li",path.join(" / ")));
    }
    if(warnings.size){
      const issues=Po("ul");
      for(const warning of warnings)issues.append(Po("li",warning));
      d.append(Po("strong","Vor dem Wechsel prüfen"),issues);
    }
    const details=Po("details");
    details.append(Po("summary","Enthaltene Dateien ansehen"),list);d.append(details);
    const cancel=Po("button","Abbrechen"),ok=Po("button",importing?"Als Kopie importieren":"Paket exportieren"),footer=Po("footer");
    ok.dataset.confirm="";footer.append(cancel,ok);d.append(footer);
    return new Promise(resolve=>{
      cancel.onclick=()=>d.close();
      ok.onclick=()=>{
        used.clear();
        try{
          for(const input of fields){
            input.setCustomValidity("");
            if(!input.value.trim()||/[<>:"/\\|?*\p{Cc}]/u.test(input.value)||!toolkitNameKey(input.value)){
              input.setCustomValidity("Bitte einen gültigen Namen eingeben.");input.reportValidity();return;
            }
          }
          for(const e of entries){
            const name=e.input?.value.trim()||e.name,key=pathKey97([...e.path,name]);
            if(importing&&(used.has(key)||e.input&&toolkitDocumentNameParts(name).extension!==toolkitDocumentNameParts(e.name).extension)){
              const control=e.input||fields.at(-1);
              control.setCustomValidity("Behalte die Endung bei und verwende einen freien Namen.");control.reportValidity();return;
            }
            used.add(key);
          }
          d.close("ok");
        }catch(error){report(error.message,true);d.close()}
      };
      d.onclose=()=>{
        d.remove();
        resolve(d.returnValue==="ok"?{name:project?.value.trim()||name,share:share.checked,names:entries.map(e=>e.input?.value.trim()||e.name),paths}:null);
      };
      document.body.append(d);d.showModal();
    });
  }
  async function exportPackage(project){
    if(!project)return;
    const entries=await Br("documents"),folders=toolkitDocumentsFolders(entries);
    const documents=[],paths97=[],documentWorkspaces=[],missing=[];
    for(const entry of entries){
      if(entry.kind==="folder"||toolkitRecoveryHidden.has(entry.id))continue;
      const path=toolkitDocumentsFolderPath(folders,entry.folder);
      if(path.findLast(f=>f.project)?.id!==project.id)continue;
      const filename=toolkitHomeName(entry,true)||entry.title||"Dokument";
      if(entry.nativeFileId||entry.browserFileHandle||entry.fileHandle||entry.path){
        missing.push(filename+" · Extern gespeichert. Lege bei Bedarf eine Projektkopie ab.");continue;
      }
      if(!(entry.blob instanceof Blob)){missing.push(filename+" · Keine gespeicherte Kopie vorhanden.");continue}
      paths97.push(path.slice(path.findIndex(f=>f.id===project.id)+1).map(f=>f.name));
      documents.push(new File([entry.blob],filename,{type:entry.blob.type,lastModified:entry.modified||Date.now()}));
      documentWorkspaces.push(entry.workspace);
    }
    const stored=vr("documents.board.sources."+project.id,[]);
    const clean=value=>typeof value==="string"?value.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g," ").trim():"";
    const sources=(Array.isArray(stored)?stored:[]).map(r=>{
      const title=clean(r?.title),url=clean(r?.url)||title;
      return {title,url:/^https?:\/\//i.test(url)?url:""};
    }).filter(row=>row.title);
    const reviewExport=async archive=>{
      const choice=await review97(archive,false,missing,sources);
      if(!choice)return false;
      if(choice.share&&sources.length){
        const used=new Set([...archive.records,...documents].map(f=>toolkitNameKey(f.name)));
        let name="Projektquellen.ris",n=2;
        while(used.has(toolkitNameKey(name)))name="Projektquellen ("+(n++)+").ris";
        const text=sources.map(({title,url})=>"TY  - GEN\r\nTI  - "+title+"\r\n"+(url?"UR  - "+url+"\r\n":"")+"ER  - \r\n").join("\r\n");
        documents.push(new File([text],name,{type:"application/x-research-info-systems"}));
        paths97.push([]);documentWorkspaces.push("references");
      }
      return true;
    };
    const file=await toolkitProjectFiles.exportProject(project.id,{
      name:project.name,documentWorkspaces,paths97,
      ...(project.toolkitProjectStandard&&{toolkitProjectStandard:project.toolkitProjectStandard})
    },{documents,review97:reviewExport});
    if(!file)return;
    Jf(file,file.name);report("Projektpaket zum Speichern übergeben.");
  }
  async function importPackage(file){
    const archive=await toolkitProjectFiles.prepare97(file);
    const {documents,records,metadata}=archive;
    if(metadata.sums97){
      const parts=[...records.filter(r=>r.kind==="copy").map(r=>r.blob),...documents];
      if(JSON.stringify(await sums97(parts))!==JSON.stringify(metadata.sums97))
        throw new Error("Die Prüfsumme stimmt nicht. Das Projekt wurde nicht importiert.");
    }
    const choice=await review97(archive,true);
    if(!choice)return;
    const id=$e(),profile=metadata.toolkitProjectStandard;
    const project={id,kind:"folder",project:true,name:choice.name,parent:"",position:Date.now(),
      ...(profile&&typeof profile==="object"&&{toolkitProjectStandard:Xr(profile)})};
    const prepared=[project],subfolders=new Map();
    for(let i=0;i<documents.length;i++){
      const file=documents[i],filename=choice.names[records.length+i];
      let folder=id;
      for(const name of choice.paths[i]){
        const key=JSON.stringify([folder,toolkitNameKey(name)]);
        if(!subfolders.has(key)){
          const child={id:$e(),kind:"folder",name,parent:folder,position:Date.now()};
          prepared.push(child);subfolders.set(key,child.id);
        }
        folder=subfolders.get(key);
      }
      const declared=metadata.documentWorkspaces?.[i],discovered=p2(filename);
      const known=k=>typeof k==="string"&&k!=="home"&&(k==="references"||Object.hasOwn(Ls,k));
      const workspace=known(declared)?declared:known(discovered)?discovered:"external";
      prepared.push({id:$e(),workspace,filename,title:toolkitDocumentNameParts(filename).name,
        folder,modified:file.lastModified||Date.now(),blob:new File([file],filename,{type:file.type,lastModified:file.lastModified}),destination:"library"});
    }
    const attachments=records.map((r,i)=>({...r,name:choice.names[i]}));
    await toolkitProjectFiles.add97(id,attachments);
    try{
      await toolkitDocumentsMutate((entries,folders)=>{
        if([...folders.values()].some(f=>!f.parent&&toolkitNameKey(f.name)===toolkitNameKey(project.name)))
          throw new Error("Der Projektname ist schon vergeben. Wähle einen anderen Namen.");
        const used=new Set(entries.map(e=>e.id));
        if(prepared.some(e=>used.has(e.id)))throw new Error("Die Ablage hat sich geändert. Bitte versuche es erneut.");
        return prepared.map(e=>[e.id,e]);
      });
    }catch(error){await toolkitProjectFiles.removeProject(id);throw error}
    await reload();use(id,true);report("Projektpaket importiert.");
  }
