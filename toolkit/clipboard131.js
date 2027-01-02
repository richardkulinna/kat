// Use ProseMirror's own clipboard serializer. No unrelated selection is ever cut.
function objectClipboard131(editor,position,node){
  const doc=editor.state.doc;
  const valid=()=>De?.editor===editor&&!editor.isDestroyed&&editor.isEditable&&
    editor.state.doc===doc&&doc.nodeAt(position)===node;
  const targets=node.type.name==="image"?imageList131(editor,position):[{position,node}];
  targets.sort((a,b)=>a.position-b.position);
  async function copy(cut){
    if(!valid()||!targets.length)return;
    // Bound source paragraphs are removed by the editor when their picture
    // disappears. Never cut the image without first detaching the caption.
    const linked=t=>t.type.name==="image"&&t.attrs.group&&t.attrs.objectId;
    if(cut){
      let hasGroup=false;
      for(const t of targets){
        if(linked(t.node))hasGroup=true;
        t.node.descendants(child=>{if(linked(child))hasGroup=true});
      }
      if(hasGroup)return $r("Löse zuerst die Gruppe mit der Quellenangabe auf. So bleibt die Quelle erhalten.");
    }
    const slices=targets.map(t=>doc.slice(t.position,t.position+t.node.nodeSize));
    const first=slices[0],slice=new first.constructor(slices.slice(1).reduce((a,b)=>a.append(b.content),first.content),0,0);
    const {dom,text}=editor.view.serializeForClipboard(slice);
    // A copy must never share the original's caption or anchor identity.
    for(const el of dom.querySelectorAll("[data-writer-object],[data-writer-source],[data-writer-group]")){
      for(const key of ["object","source","group","source-geometry"])el.removeAttribute("data-writer-"+key);
      el.style.removeProperty("anchor-name");
      el.style.removeProperty("--writer-source-anchor");
    }
    const html=dom.innerHTML;
    if(!html)return;
    const plain=text||targets.map(t=>t.node.attrs.alt||t.node.textContent||"Objekt").join("\n");
    try{
      if(navigator.clipboard?.write && window.ClipboardItem){
        await navigator.clipboard.write([new ClipboardItem({
          "text/html":new Blob([html],{type:"text/html"}),
          "text/plain":new Blob([plain],{type:"text/plain"})
        })]);
      }else{
        let sent=false;
        const send=e=>{
          if(!e.clipboardData)return;
          e.preventDefault();e.stopImmediatePropagation();
          e.clipboardData.setData("text/html",html);e.clipboardData.setData("text/plain",plain);sent=true;
        };
        window.addEventListener("copy",send,true);
        try{if(!document.execCommand("copy")||!sent)throw Error()}finally{window.removeEventListener("copy",send,true)}
      }
    }catch{return $r("Kein Zugriff auf die Zwischenablage. Das Dokument bleibt unverändert.")}
    if(!cut)return;
    if(!valid())return $r("Das Dokument wurde inzwischen geändert. Die Kopie bleibt in der Zwischenablage.");
    const tr=editor.state.tr;
    for(const t of [...targets].reverse())tr.delete(t.position,t.position+t.node.nodeSize);
    clearImages131();
    editor.view.dispatch(tr);editor.view.focus();
  }
  async function paste(){
    if(!valid())return;
    const view=editor.view;
    const after=position+node.nodeSize;
    try{
      const data=await navigator.clipboard.read();
      for(const type of ["text/html","image/png","text/plain"]){
        const item=data.find(d=>d.types.includes(type));
        if(!item)continue;
        const blob=await item.getType(type);
        const value=type==="image/png"?null:await blob.text();
        if(!valid())return;
        if(!value&&type!=="image/png")continue;
        const transfer=new DataTransfer();
        if(value)transfer.setData(type,value);
        else transfer.items.add(new File([blob],"Bild.png",{type}));
        // Insert at a collapsed boundary. A NodeSelection here would replace the object.
        view.focus();
        const sel=Nt.near(doc.resolve(after),1);
        if(!sel.empty){
          const para=doc.type.schema.nodes.paragraph.createAndFill();
          if(!para||!doc.resolve(after).parent.canReplaceWith(doc.resolve(after).index(),doc.resolve(after).index(),para.type))break;
          const tr=editor.state.tr.insert(after,para);
          view.dispatch(tr.setSelection(Nt.near(tr.doc.resolve(after+1))));
        }else view.dispatch(editor.state.tr.setSelection(sel));
        view.dom.dispatchEvent(new ClipboardEvent("paste",{clipboardData:transfer,bubbles:true,cancelable:true}));
        return;
      }
    }catch{}
    $r("Zum Einfügen den Cursor setzen und Strg+V drücken.");
  }
  return [{label:"Kopieren",icon:"copy",action:()=>copy(false)},
    {label:"Ausschneiden",icon:"cut",action:()=>copy(true)},
    {label:"Einfügen",icon:"paste",action:paste}];
}
