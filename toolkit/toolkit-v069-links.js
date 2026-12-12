// Links hold references to this window's open documents only. No user text
// is copied into preferences. Each editor owns its undo/redo history.
const toolkitSmartObjects = (() => {
  const names = {writer:"Write", data:"Data", slides:"Present", design:"Design", motion:"Motion"};
  const modes = {
    live:["Live","Neue Inhalte erscheinen automatisch. Eigene Textänderungen pausieren die Übernahme."],
    confirm:["Mit Bestätigung","Prüfe den neuen Inhalt vor jeder Übernahme."],
    frozen:["Eingefroren","Der aktuelle Stand bleibt erhalten. Du kannst die Verbindung später fortsetzen."],
    detached:["Unabhängig","Übernimmt den Inhalt einmal und löst die Verbindung."]
  };
  const links=new Set();
  let source, timer, mounted;
  const same=(a,b)=>a&&b&&a.area===b.area&&a.doc===b.doc&&a.key===b.key;
  const active=()=>document.body.dataset.activeWorkspace;
  const excerpt=text=>text.length>220?text.slice(0,217)+"…":text;
  function selection(area){
    if(area==="data"&&ve){
      const {primary:r,count}=toolkitDataSelection(ve);
      if(count!==1)return;
      return {area,doc:ve.id,key:Ma(r.top,r.left),row:r.top,column:r.left};
    }
    if(area==="writer"&&De){
      const {$from,$to}=De.editor.state.selection;
      if(!$from.sameParent($to)||!$from.parent.isTextblock||$from.depth!==1)return;
      return {area,doc:De.documentId,key:$from.before(),type:$from.parent.type.name};
    }
    const items=area==="slides"&&rh?Ho():area==="motion"&&Ue?Bf():area==="design"&&Re?q0():[];
    if(items.length!==1||items[0].type!=="text")return;
    return {area,doc:area==="slides"?zi:area==="motion"?Ue.id:Re.id,key:items[0].id,
      page:area==="slides"?yt().id:area==="design"?Re.document.artboardId:undefined};
  }
  function access(ref){
    if(!ref||ref.removed)return;
    const {area,doc,key,row,column}=ref;
    if(area==="writer"){
      const editor=Ui.find(entry=>entry.documentId===doc)?.editor;
      if(!editor||editor.isDestroyed||key<0||key>=editor.state.doc.content.size)return;
      const node=editor.state.doc.nodeAt(key);
      if(!node||node.type.name!==ref.type||node.childCount>1||node.firstChild&&!node.firstChild.isText)return;
      return {value:node.textContent,write(value){
        if(!editor.isEditable)return false;
        const {tr:change,schema}=editor.state;
        const from=key+1,to=from+node.content.size;
        if(value)change.replaceWith(from,to,schema.text(value,node.firstChild?.marks));
        else change.delete(from,to);
        editor.view.dispatch(change);
        return true;
      }};
    }
    if(area==="data"){
      if(!ve||ve.id!==doc)return;
      const sheet=ve,cell=tr(row,column),raw=sheet.cells.get(cell)??"";
      const range={top:row,bottom:row,left:column,right:column};
      const value=String(pre(Hc(sheet),range,sheet)[0][0]??"");
      return {value,write(next){
        if(sheet.references.has(cell)||/^\s*=/u.test(raw)||/^\s*=/u.test(next)||n7(next)!==next)return false;
        return raw===next||zk(sheet,[{row,column,raw:next}]);
      }};
    }
    let item;
    if(area==="slides"&&rh&&zi===doc)item=ze.slides.find(s=>s.id===ref.page)?.objects.find(o=>o.id===key);
    if(area==="design"&&Re?.id===doc&&Re.document.artboardId===ref.page)item=Re.document.layers.find(o=>o.id===key);
    if(area==="motion"&&Ue?.id===doc)item=qt().layers.find(o=>o.id===key);
    if(item?.type!=="text"||typeof item.text!=="string")return;
    return {value:item.text,write(next){
      if(item.locked||item.designFragmentLink||item.dataLink)return false;
      if(area==="slides"){
        if(qi||yt().id!==ref.page||Xt.querySelector("textarea,[contenteditable=true]"))return false;
        en(()=>{item.text=next;});
      }else if(area==="design"){
        if(ss||tc)return false;
        ec({...Re.document,layers:Re.document.layers.map(o=>o.id===key?{...o,text:next}:o)},Re.selected,Re);
      }else{
        if(qu)return false;
        Mo(project=>{project.layers.find(o=>o.id===key).text=next;});
      }
      return true;
    }};
  }
  // Track paragraph positions, including insertions above the bound paragraph.
  function watch(ref){
    if(ref?.area!=="writer")return;
    const editor=Ui.find(entry=>entry.documentId===ref.doc)?.editor;
    if(!editor)return;
    function map({transaction}){
      if(!transaction.docChanged)return;
      const result=transaction.mapping.mapResult(ref.key,1);
      if(result.deleted)ref.removed=true;
      else ref.key=result.pos;
    }
    editor.on("transaction",map);
    return ()=>editor.off("transaction",map);
  }
  function drop(link){
    links.delete(link);
    link.cleanup.forEach(stop=>stop?.());
    if(!links.size){clearInterval(timer);timer=null;}
  }
  function apply(link,explicit=false){
    const from=access(link.from),to=access(link.to);
    if(!from||!to)return "Quelle oder Ziel nicht verfügbar. Öffne beide Dokumente und die passende Seite.";
    if(from.value.length>8000||/[\r\n]/.test(from.value))return "Bitte einen einzeiligen Inhalt bis 8.000 Zeichen wählen.";
    if(!explicit&&to.value!==link.last)return "Eigener Inhalt im Ziel. Prüfe den Unterschied vor dem Ersetzen.";
    if(!explicit&&link.mode!=="live")return "";
    if(from.value!==to.value&&!to.write(from.value))return "Ziel geschützt oder in Bearbeitung. Formeln, Belege und bestehende Verknüpfungen bleiben erhalten.";
    link.last=access(link.to)?.value??from.value;
    return "";
  }
  function sync(){
    if(document.hidden||document.querySelector("dialog:modal"))return;
    const area=active();
    if(!document.activeElement?.closest("input,textarea,[contenteditable=true]")){
      for(const link of links){
        if(link.mode!=="live"||area!==link.to.area)continue;
        try{link.error=apply(link);}catch{link.error="Übernahme pausiert. Prüfe Quelle und Ziel.";}
      }
    }
    if(mounted?.body.isConnected&&mounted.body.getClientRects().length)mounted.preview();
  }
  function mount(area,body){
    const hint=Po("p",area==="writer"?"Setze den Cursor in einen einheitlich formatierten Absatz.":area==="data"?"Wähle eine einzelne Zelle.":"Wähle ein einzelnes Textfeld.");
    const label=Po("label","Aktualisierung");
    const mode=Po("select");
    mode.setAttribute("aria-label","Aktualisierung");
    for(const [key,[name]] of Object.entries(modes))mode.add(new Option(name,key));
    label.append(mode);
    const description=Po("p"),previewBox=Po("p","","smart-preview"),status=Po("p");
    status.setAttribute("role","status");
    const actions=Po("div","","smart-actions");
    const button=(name,action)=>{
      const b=Po("button",name);b.type="button";actions.append(b);
      b.onclick=()=>{try{action();}catch{status.textContent="Bitte prüfe deine Auswahl und versuche es erneut.";}};
      return b;
    };
    const current=(ref=selection(area))=>links.size?[...links].find(link=>same(link.to,ref)):null;
    function preview(){
      const ref=selection(area),link=current(ref),from=link?.from??source;
      const input=access(from),target=access(ref);
      const lines=[target?"Ziel · "+excerpt(target.value||"Leeres Feld"):hint.textContent];
      if(from)lines.unshift(names[from.area]+(from.area==="data"?" · "+from.key:"")+" → "+(input?excerpt(input.value||"Leeres Feld"):"Quelle geschlossen"));
      if(link)lines.push(modes[link.mode][0]+(link.error?" · "+link.error:input?.value!==link.last?" · Neuer Stand verfügbar":""));
      const text=lines.join("\n");
      if(previewBox.textContent!==text)previewBox.textContent=text;
      if(description.textContent!==modes[mode.value][1])description.textContent=modes[mode.value][1];
      take.hidden=Boolean(link);update.hidden=!link;detach.hidden=!link;
      const actionLabel=link?.mode===mode.value?"Jetzt übernehmen":"Modus anwenden";
      if(update.textContent!==actionLabel)update.textContent=actionLabel;
      update.disabled=link?.mode==="frozen"&&mode.value==="frozen";
    }
    const mark=button("Als Quelle merken",()=>{
      const ref=selection(area);
      if(!access(ref)){status.textContent=hint.textContent;return;}
      if(current()){status.textContent="Trenne zuerst die vorhandene Verbindung.";return;}
      source?.stop?.();source=ref;source.stop=watch(ref);
      status.textContent="Wähle jetzt das Ziel in einer anderen App und öffne dort Erweitert → Smart Objects.";
      preview();
    });
    const take=button("Inhalt übernehmen",()=>{
      const to=selection(area);
      if(!source||source.area===area){status.textContent="Merke zuerst eine Quelle in einer anderen App.";return;}
      if(!access(to)){status.textContent=hint.textContent;return;}
      if(current()||[...links].some(l=>same(l.from,to)||same(l.to,source))){status.textContent="Verkettete Quellen werden nicht überschrieben.";return;}
      const link={from:{...source},to,mode:mode.value};
      const error=apply(link,true);
      if(error){status.textContent=error;return;}
      if(link.mode!=="detached"){
        link.cleanup=[watch(link.from),watch(to)];
        links.add(link);timer??=setInterval(sync,900);
      }
      status.textContent="Inhalt übernommen. Die Zielgestaltung bleibt erhalten.";
      preview();
    });
    const update=button("Jetzt übernehmen",()=>{
      const link=current();if(!link)return;
      if(mode.value==="detached"){
        const error=apply(link,true);
        if(error){status.textContent=error;return;}
        drop(link);
      }
      else{
        if(mode.value==="live"||mode.value===link.mode){
          const error=apply(link,true);if(error){status.textContent=error;return;}
        }
        link.mode=mode.value;link.error="";
      }
      status.textContent=modes[mode.value][0]+" angewendet.";preview();
    });
    const detach=button("Verbindung lösen",()=>{
      const link=current();if(link)drop(link);
      status.textContent="Unabhängig. Der Inhalt bleibt erhalten.";preview();
    });
    mode.value=current()?.mode??"confirm";
    mode.onchange=preview;
    body.append(hint,previewBox,label,description,actions,status,Po("p","Verbindungen gelten in diesem Fenster, solange die Dokumente geöffnet sind. Gespeichert wird der aktuelle Inhalt."));
    mounted={body,preview};preview();
  }
  for(const area of Object.keys(names))registerToolkitAdvancedPanel(area,{key:"smart-objects",title:"Smart Objects",mount:body=>mount(area,body)});
  return {sync};
})();

function toolkitChartSourceName(value) {
  return typeof value==="string"?value.split(/[\\/]/).at(-1).replace(/[\x00-\x1f]/g," ").trim().slice(0,160):"";
}
function toolkitChartSourceTitle(image,title){
  const link=image.dataLink;
  if(link?.kind!=="chart"||image.credit?.title)return title;
  const source=toolkitChartSourceName(link.sourceName)||toolkitChartSourceName(ei?.find(sheet=>sheet.linkId===link.id)?.title);
  const range=Hh(link.range||"");
  return [title,source,range&&fc(range)].filter(Boolean).join(" · ");
}
