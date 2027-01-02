const revisionRuns130=new WeakMap(), revisionIds130=new WeakMap();
function prepareRevisions130(xml,buffer){
  if(!xml)return buffer;
  const ns="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  let changed=false;
  for(const name of ["ins","del"]){
    for(const wrapper of Array.from(xml.getElementsByTagNameNS(ns,name))){
      const runs=Array.from(wrapper.children).filter(el=>el.localName==="r");
      if(!runs.length)continue;
      const attrs={kind:name,author:gh(wrapper,"author")||"",date:gh(wrapper,"date")||"",id:gh(wrapper,"id")||""};
      for(const run of runs){
        revisionRuns130.set(run,attrs);
        for(const text of dk(run,"delText")){
          const t=xml.createElementNS(ns,"w:t");
          t.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");
          t.textContent=text.textContent;
          text.replaceWith(t);
        }
      }
      wrapper.replaceWith(...Array.from(wrapper.childNodes));
      changed=true;
    }
  }
  if(!changed)return buffer;
  const files=Lm(new Uint8Array(buffer));
  files["word/document.xml"]=op(new XMLSerializer().serializeToString(xml));
  return ap(files,{level:0}).buffer;
}

function exportReview130(run,attrs,notes){
  const id=(revisionIds130.get(notes)||0)+1;
  revisionIds130.set(notes,id);
  const deleting=attrs.kind==="del";
  const prep=run.prepForXml.bind(run);
  run.prepForXml=context=>{
    const xml=prep(context);
    if(deleting)for(const child of xml["w:r"]){
      if(child["w:t"]){child["w:delText"]=child["w:t"];delete child["w:t"]}
    }
    const meta={"w:id":id,"w:author":String(attrs.author||"")};
    if(attrs.date&&Number.isFinite(Date.parse(attrs.date)))meta["w:date"]=attrs.date;
    return {[deleting?"w:del":"w:ins"]:[{_attr:meta},xml]};
  };
}

function reviewMark130(){
  return Fa.create({
    name:"wordReview",inclusive:false,
    addAttributes(){return {kind:{default:"ins"},author:{default:""},date:{default:""},id:{default:""}}},
    parseHTML(){return [{tag:"span[data-word-review]",getAttrs:el=>{
      try{
        const {kind,author,date,id}=JSON.parse(el.dataset.wordReview);
        if(["ins","del"].includes(kind))return {kind,author:String(author||""),date:String(date||""),id:String(id||"")};
      }catch{}
      return false;
    }}]},
    renderHTML({mark}){
      const attrs=mark.attrs,del=attrs.kind==="del";
      return ["span",{"data-word-review":JSON.stringify(attrs),title:[del?"Löschung":"Einfügung",attrs.author,attrs.date].filter(Boolean).join(" · "),
        style:del?"text-decoration:line-through;background:rgba(255,66,100,.22)":"text-decoration:underline;background:rgba(36,193,128,.22)"},0];
    }
  });
}

function resolveReview130(editor,mark,accept){
  const ranges=[];
  editor.state.doc.descendants((node,pos)=>{
    if(node.isText&&mark.isInSet(node.marks))ranges.push([pos,pos+node.nodeSize]);
  });
  const tr=editor.state.tr;
  for(const [from,to] of ranges.reverse()){
    if(accept===(mark.attrs.kind==="del"))tr.delete(from,to);
    else tr.removeMark(from,to,mark);
  }
  if(tr.docChanged)editor.view.dispatch(tr);
}

document.addEventListener("click",event=>{
  const span=event.target.closest?.(".writer-document [data-word-review]");
  if(!span||!De?.editor||!getSelection()?.isCollapsed)return;
  const editor=De.editor;
  const pos=editor.view.posAtDOM(span,0);
  const mark=editor.state.doc.nodeAt(pos)?.marks.find(m=>m.type.name==="wordReview");
  if(!mark)return;
  const pop=document.createElement("div");
  pop.popover="auto";
  pop.style.cssText="position:fixed;inset:auto;margin:0;padding:12px;border:0;border-radius:12px;background:var(--at-panel,Canvas);color:var(--at-text,CanvasText);box-shadow:0 4px 20px #0003;max-width:min(360px,90vw);overflow-wrap:anywhere";
  const title=document.createElement("div");
  title.textContent=span.title;
  pop.append(title);
  for(const accept of [true,false]){
    const button=document.createElement("button");
    button.textContent=accept?"Annehmen":"Ablehnen";
    button.style.cssText="padding:8px;margin-top:8px;color:inherit";
    button.onclick=()=>{
      pop.hidePopover();
      if(De?.editor===editor)resolveReview130(editor,mark,accept);
    };
    pop.append(button);
  }
  pop.addEventListener("toggle",()=>{if(!pop.matches(":popover-open"))pop.remove()});
  document.body.append(pop);
  pop.showPopover();
  const r=span.getBoundingClientRect();
  pop.style.left=Math.max(0,Math.min(innerWidth-pop.offsetWidth,r.left))+"px";
  pop.style.top=Math.max(0,Math.min(innerHeight-pop.offsetHeight,r.bottom+4))+"px";
});
