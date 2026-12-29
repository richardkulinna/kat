  // Keep only the latest successful input in memory. A linked selection can
  // return from Boards, but its comparison is scoped to the same board.
  let previous114=null;
  function snapshot114(){
    if(field("source").value==="files"){
      // No file content is accessed before the per-run grant.
      return {files:Array.from(field("files").files,f=>({name:f.name,size:f.size,modified:f.lastModified}))};
    }
    const text=field("text").value;
    const selection=active94?.board94&&active94.text===text
      ?active94.selection114||[{id:active94.id,text}]:null;
    return {text,format:field("format").value,selection,board:active94?.board94};
  }
  function rememberInput114(){
    previous114=snapshot114();
    if(previous114.board)linkedInput114=previous114;
    get(".changes114").hidden=true;
  }
  function display114(container,title,changes){
    container.hidden=!changes.length;
    container.replaceChildren();
    if(!changes.length)return;
    const heading=document.createElement("strong");
    heading.textContent=title;
    container.append(heading);
    for(const [where,value] of changes.slice(0,6)){
      const line=document.createElement("div"),mark=document.createElement("mark");
      mark.textContent=value.length>100?value.slice(0,98)+"…":value||"Leerzeile";
      line.append(where+" · ",mark);
      container.append(line);
    }
    if(changes.length>6)container.append("Weitere Änderungen: "+(changes.length-6));
  }
  function compareCards114(old,next){
    const changes=[],before=new Map(old.map((c,i)=>[c.id,{...c,i}]));
    for(const [i,c] of next.entries()){
      const prior=before.get(c.id);
      if(!prior||prior.text!==c.text||prior.i!==i){
        const reason=!prior?"neu":prior.text!==c.text?"geändert":"verschoben";
        changes.push(["Karte "+(i+1)+" "+reason,c.text]);
      }
      before.delete(c.id);
    }
    for(const c of before.values())changes.push(["Karte "+(c.i+1)+" entfernt",c.text]);
    return changes;
  }
  function compareText114(old,next){
    if(old===next)return [];
    const a=old.split("\n",50001),b=next.split("\n",50001);
    if(a.length>50000||b.length>50000)return [["Text geändert",next.length+" Zeichen"]];
    // Match unchanged runs by order. A line inserted near the top must
    // not highlight every line that follows. Each index is visited once.
    const positions=new Map(),changes=[];
    a.forEach((value,i)=>{
      if(!positions.has(value))positions.set(value,{indices:[],index:0});
      positions.get(value).indices.push(i);
    });
    let cursor=0;
    for(const [i,line] of b.entries()){
      const entry=positions.get(line);
      if(entry)while(entry.indices[entry.index]<cursor)entry.index++;
      const index=entry?.indices[entry.index];
      if(index===undefined){changes.push(["Zeile "+(i+1),line]);continue}
      while(cursor<index){changes.push(["Zeile "+(cursor+1)+" entfernt",a[cursor]]);cursor++}
      cursor=index+1;
    }
    for(;cursor<a.length;cursor++)changes.push(["Zeile "+(cursor+1)+" entfernt",a[cursor]]);
    return changes;
  }
  function describe114(){
    const display=get(".changes114"),now=snapshot114();
    const currentBoard=now.board&&linkedInput114?.board===now.board?linkedInput114:null;
    const source=active94?.board94?{text:active94.text,format:"txt"}:null;
    const previous=previous114||currentBoard||source;
    if(!previous){display.hidden=true;return}
    const changes=[];
    if(Boolean(previous.files)!==Boolean(now.files)){
      changes.push(["Quelle",now.files?"Dateistapel":"Text"]);
    }else if(now.files){
      const before=previous.files;
      for(let i=0;i<Math.max(before.length,now.files.length);i++){
        const a=before[i],b=now.files[i];
        if(!a||!b||a.name!==b.name||a.size!==b.size||a.modified!==b.modified){
          changes.push(["Datei "+(i+1)+(b?"":" entfernt"),(b||a).name]);
        }
      }
    }else{
      if(previous.format!==now.format)changes.push(["Format",now.format.toUpperCase()]);
      if(now.selection&&previous.selection&&previous.board===now.board){
        changes.push(...compareCards114(previous.selection,now.selection));
      }else changes.push(...compareText114(previous.text,now.text));
    }
    display114(display,previous===source?"Änderungen gegenüber Boards":
      now.files?"Geänderte Dateiauswahl":"Seit der letzten Vorschau geändert",changes);
  }
  function checkSelection114(source,boards){
    const board=boards.find(b=>b.id===source.board94);
    const ids=new Set(source.selection114.map(c=>c.id));
    const selected=(board?.cards||[]).filter(c=>ids.has(c.id)&&c.flow94)
      .map(c=>({id:c.id,text:c.body||c.title}));
    const changes=compareCards114(source.selection114,selected);
    if(!changes.length)return true;
    const row=get(".source105"),missing=selected.length!==ids.size;
    row.hidden=false;
    row.querySelector("p").textContent=missing?"Mindestens eine Karte fehlt oder wurde gelöst. Prüfe die Auswahl in Boards oder behalte die lokale Kopie.":
      "Die Auswahl wurde in Boards geändert. Du kannst sie neu übernehmen oder deine Eingabe behalten.";
    display114(get(".remote114"),"Änderungen in Boards",changes);
    field("remote105").parentElement.hidden=true;
    field("remote105").value="";
    action("use105").hidden=missing;
    action("use105").onclick=()=>{
      if(active94!==source||missing)return;
      if(field("text").value!==source.text&&!confirm("Lokale Änderungen durch die aktuelle Kartenauswahl ersetzen?"))return;
      step94({...source,id:selected[0].id,selection114:selected,text:selected.map(c=>c.text).join("\n")});
      describe105();
    };
    action("copy105").onclick=()=>{
      if(active94!==source)return;
      const text=field("text").value;
      detach94();step94({text,copy94:true});
    };
    row.scrollIntoView({block:"nearest"});
    return false;
  }
