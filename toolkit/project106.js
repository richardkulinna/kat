  // Scan and rewrite in separate passes. Keep a bounded suffix across reads
  // so a UTF-8 character or link may span two chunks without truncation.
  async function walkLinks106(entry,visit,progress,rewrite=false){
    const file=entry.file,decoder=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
    const chunks=[],step=256*1024;
    let tail="",previous="",changed=false;
    for(let offset=0;offset<file.size;offset+=step){
      progress.check();
      const last=offset+step>=file.size;
      const data=await file.slice(offset,offset+step).arrayBuffer();
      const text=tail+decoder.decode(data,{stream:!last});
      const limit=last?text.length:Math.max(0,text.length-12288);
      const links=/(?:\b(?:src|href)\s{0,64}=\s{0,64}["']|\]\(<?|url\(\s{0,64}["']?)([^"')>\r\n#?]{1,8192})(?=["')>\r\n#?]|$)/gi;
      let start=0,end=limit;
      for(const match of text.matchAll(links)){
        if(match.index>=limit)break;
        end=Math.max(end,match.index+match[0].length);
        const value=match[1].trim();
        if(!value||/^(?:data|mailto|tel|blob|javascript):/i.test(value))continue;
        const medium=/^(?:src|url)/i.test(match[0])||(match.index?text[match.index-1]:previous)==="!";
        let path=entry.path.slice(),bad=false,ref=value;
        try{ref=decodeURIComponent(value)}catch{}
        if(/^(?:[a-z][a-z0-9+.-]*:|[/\\])/i.test(ref))bad=true;
        for(const part of ref.split(/[/\\]/)){
          if(part===".."){if(!path.length)bad=true;path.pop()}
          else if(part!=="."&&part)path.push(part);
        }
        const target=visit(path,bad,value,medium);
        if(rewrite&&target){
          const at=match.index+match[0].length-match[1].length;
          chunks.push(text.slice(start,at),target);
          start=at+match[1].trimEnd().length;
          changed=true;
        }
      }
      if(rewrite)chunks.push(text.slice(start,end));
      previous=text[end-1]||previous;
      tail=text.slice(end);
      progress.tick(data.byteLength);
    }
    return changed?new File(chunks,entry.name,{type:file.type}):file;
  }

  async function scan106(inputs,action,label){
    const total=inputs.reduce((n,e)=>n+e.file.size,0);
    const dialog=Po("aside"),title=Po("h2",label),meter=Po("progress"),stop=Po("button","Abbrechen");
    dialog.className="check106";
    dialog.setAttribute("aria-label",label);meter.setAttribute("aria-label",label);
    meter.max=total||1;meter.value=0;
    dialog.append(title,meter,stop);
    let cancelled=false;
    stop.onclick=()=>{cancelled=true;dialog.remove()};
    const show=setTimeout(()=>{if(!cancelled)document.body.append(dialog)},250);
    const progress={
      check(){if(cancelled)throw new DOMException("Prüfung abgebrochen.","AbortError")},
      tick(bytes){this.check();meter.value+=bytes}
    };
    try{
      for(const entry of inputs){progress.check();await action(entry,progress)}
      return !cancelled;
    } catch(error){if(!cancelled)throw error;return false}
    finally{clearTimeout(show);dialog.remove()}
  }

  function repairs106(dialog,issues,entries,archive,importing){
    const section=Po("section","","repairs106");
    const status=Po("p");status.setAttribute("role","status");
    section.append(Po("h3","Fehlende Dateien zuordnen"),Po("p","Eine Auswahl gilt für alle Verweise auf dieselbe Datei. Nur die neue Kopie ändert sich."),status);
    const rows=Po("div","","rows106");
    section.append(rows);dialog.append(section);
    const available=entries.filter(e=>!e.link);
    function summary(){
      let todo=0;
      const taken=new Set(entries.map(e=>pathKey97([...e.path,e.input?.value.trim()||e.name])));
      for(const item of issues.values()){
        if(!item.selected){todo++;continue}
        const {file,entry}=item.selected;
        if(!file){
          item.target106.textContent="→ "+[...entry.path,entry.input?.value.trim()||entry.name].join(" / ");
          continue;
        }
        const cleaned=file.name.replace(/[<>:"/\\|?*\p{Cc}]/gu,"-").trim().normalize("NFC");
        const parts=toolkitDocumentNameParts(cleaned);
        let name=cleaned,n=2;
        if(item.link)taken.delete(toolkitNameKey(item.link.input?.value.trim()||item.link.name));
        while(taken.has(toolkitNameKey(name)))name=parts.name.slice(0,200)+" ("+(n++)+")"+parts.extension;
        taken.add(toolkitNameKey(name));
        item.filename=name;
        item.target106.textContent="→ "+name;
      }
      status.textContent=todo?todo+" von "+issues.size+" offen. Ohne Zuordnung fehlen diese Dateien offline.":"Alle Dateien sind zugeordnet.";
    }
    summary();
    for(const entry of entries)entry.input?.addEventListener("input",summary);
    function control(text,glyph,action){
      const node=Po("button");
      node.type="button";node.innerHTML=_t(glyph);node.append(document.createTextNode(text));node.onclick=action;
      return node;
    }
    const pending=issues.values();
    const more=control("Weitere anzeigen","plus",next);
    function next(){
      for(let n=0;n<16;n++){
        const {value:item,done}=pending.next();
        if(done){more.remove();break}
        const row=Po("article"),description=Po("strong",item.path.join(" / "));
        const from=Po("small",item.count?item.first+(item.count>1?" · "+item.count+" Verweise":""):"Externe Datei");
        const actions=Po("div","","tools106");
        const browse=Po("input");browse.type="file";browse.hidden=true;
        browse.setAttribute("aria-label","Ersatz für "+item.path.join(" / "));
        const target=Po("span"),reset=control("Zurücksetzen","undo",()=>{set(null);disk.focus()});
        const select=Po("select");select.setAttribute("aria-label","Ziel für "+item.path.join(" / "));select.hidden=true;
        const picker=control("Im Projekt","folder",()=>{
          if(!select.options.length){
            select.add(new Option("Datei im Projekt auswählen",""));
            available.forEach((entry,index)=>select.add(new Option([...entry.path,entry.name].join(" / "),String(index))));
          }
          select.hidden=!select.hidden;
          picker.setAttribute("aria-expanded",String(!select.hidden));
          if(!select.hidden)select.focus();
        });
        picker.hidden=!available.length||!!item.link;
        const disk=control("Datei wählen","upload",()=>browse.click());
        disk.setAttribute("aria-label","Datei wählen für "+item.path.join(" / "));
        function set(value){
          item.selected=value;
          item.target106=target;
          disk.hidden=Boolean(value);
          picker.hidden=Boolean(value)||!available.length||!!item.link;
          reset.hidden=!value;target.hidden=!value;
          select.hidden=true;picker.setAttribute("aria-expanded","false");
          select.value="";browse.value="";
          summary();
        }
        browse.onchange=()=>{const file=browse.files[0];if(file){set({file});reset.focus()}};
        select.onchange=()=>{if(select.value!==""){set({entry:available[Number(select.value)]});reset.focus()}};
        actions.append(disk,picker,reset);
        row.append(description,from,target,actions,browse,select);
        rows.append(row);set(null);
      }
    }
    if(issues.size>16)section.append(more);
    next();
    return async choice=>{
      if(!choice)return null;
      const {documents,records}=archive;
      summary();
      const additions=[];
      for(const item of issues.values()){
        const selected=item.selected;
        if(!selected)continue;
        if(selected.entry){
          const e=selected.entry;
          item.target=[...e.path,choice.names[e.index106]];
          continue;
        }
        const f=selected.file;
        const name=item.filename;
        if(!toolkitNameKey(name)||name.length>255)throw new Error("Bitte eine Datei mit einem kürzeren, gültigen Namen wählen.");
        const record={kind:"copy",id:crypto.randomUUID(),binding:crypto.randomUUID(),name,size:f.size,type:f.type,modified:f.lastModified,blob:await new Response(f.stream(),{headers:{"Content-Type":f.type}}).blob()};
        if(item.link){
          records[item.link.index106]=record;choice.names[item.link.index106]=name;
        }else additions.push(record);
        item.target=[name];
      }
      if(records.length+documents.length+additions.length>4096)throw new Error("Das Paket enthält mehr als 4.096 Dateien.");
      const changed=entries.filter(e=>e.refs106&&[...e.refs106].some(issue=>issue.target));
      const ok=await scan106(changed,async(entry,progress)=>{
        const file=await walkLinks106(entry,(path,bad)=>{
          if(bad)return;
          const target=issues.get(pathKey97(path))?.target;
          if(!target)return;
          let common=0;
          while(common<entry.path.length&&common<target.length-1&&toolkitNameKey(entry.path[common])===toolkitNameKey(target[common]))common++;
          return "../".repeat(entry.path.length-common)+target.slice(common)
            .map(part=>encodeURIComponent(part).replace(/[()']/g,c=>"%"+c.charCodeAt(0).toString(16))).join("/");
        },progress,true);
        const i=entry.index106;
        if(i<records.length)Object.assign(records[i],{blob:file,size:file.size,modified:file.lastModified});
        else documents[i-records.length]=file;
      },"Verweise in der Kopie anpassen");
      if(!ok)return null;
      choice.names.splice(records.length,0,...additions.map(r=>r.name));
      records.push(...additions);
      return choice;
    };
  }
