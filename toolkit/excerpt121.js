// Derive a read-only ProseMirror document. Never replace the live editor's
// selection, history, file binding, or citation cache to produce an export.
function buildExcerpt121(session){
  const {editor}=session,{doc,selection}=editor.state,{schema}=editor;
  const ranges=selection.ranges.map(r=>[r.$from.pos,r.$to.pos]);
  const intersects=(pos,node)=>ranges.some(([a,b])=>a===b?
    a>pos&&a<pos+node.nodeSize:pos<b&&a<pos+node.nodeSize);
  const hits=new Set();
  for(const [a,b] of ranges){
    if(a===b){
      const $at=doc.resolve(a);
      if($at.parent.isTextblock)hits.add($at.before());
      continue;
    }
    doc.nodesBetween(a,b,(node,pos)=>{
      if(node.isTextblock){
        // Text is a half-open interval. A selected paragraph separator
        // must never pull in the paragraph immediately before or after it.
        if(pos+1<b&&pos+node.nodeSize-1>a)hits.add(pos);
        return false;
      }
    });
  }
  if(!hits.size)throw Error("Setze den Cursor in einen Absatz oder markiere Text.");
  let hasContent=false;
  function collect(node,pos){
    const type=node.type.name;
    if(node.isTextblock){
      if(!hits.has(pos))return;
      if(node.content.size)hasContent=true;
      const clean=[];
      let noteBefore=false;
      node.forEach(child=>{
        const note=child.type.name==="footnote"||
          child.type.name==="citation"&&editor.storage.citationPreferences?.placement==="footnote";
        if(note&&noteBefore)clean.push(schema.text(",\u2009",schema.marks.superscript?[schema.marks.superscript.create()]:[]));
        clean.push(child.mark(child.marks.filter(m=>m.type.name!=="writerComment")));
        noteBefore=note;
      });
      return node.type.create(node.attrs,clean);
    }
    if(!["doc","orderedList","bulletList","listItem","blockquote","table","tableRow","tableCell","tableHeader"].includes(type))return;
    const children=[];
    let first=-1;
    node.forEach((child,off,index)=>{
      const start=pos+1+off;
      const touch=intersects(start,child);
      // A partial table selection may not expose adjacent cell contents.
      // Keep structural cells (including spans) empty where required.
      const part=touch?collect(child,start):null;
      if(type==="tableRow"&&!part){
        children.push(child.type.create(child.attrs,schema.nodes.paragraph.create()));
        return;
      }
      if(!part)return;
      if(first===-1)first=index;
      children.push(part);
    });
    if(first===-1)return;
    if(type==="listItem"&&children[0].type!==schema.nodes.paragraph)
      children.unshift(schema.nodes.paragraph.create());
    const attrs=type==="orderedList"?{...node.attrs,start:(node.attrs.start??1)+first}:node.attrs;
    return node.type.create(attrs,children);
  }
  let section=collect(doc,-1);
  if(!section||!hasContent)throw Error("Markiere einen Absatz mit Inhalt.");
  // Resolve only the citations contained in the selected blocks. Never
  // transplant a full-document bibliography or custom text from other pages.
  let missing=0;
  section.descendants(node=>{
    if(node.type.name==="citation"&&!Ei(node.attrs)?.id)missing++;
  });
  const preferences={...editor.storage.citationPreferences};
  const snapshot={schema,storage:{citationPreferences:preferences},state:{doc:section},
    getHTML(){return Pme(this.state.doc.content,schema)}};
  const sources=lh(snapshot).entries91();
  if(sources.length){
    const lines=[schema.nodes.heading.create({level:2},schema.text("Quellenverzeichnis"))];
    for(const [,line] of sources){
      if(line)lines.push(schema.nodes.paragraph.create(null,schema.text(line)));
    }
    snapshot.state.doc=section.type.create(section.attrs,section.content.append(section.content.constructor.from(lines)));
  }
  const output={title:session.title+" – Auszug",editor:snapshot,settings:{...session.settings,
    header:"",footer:"",pageNumbers:false,pageNumberStart:1,lineNumbers:null}};
  return {output,paragraphs:hits.size,sources:sources.length,notes:B7(snapshot).length,missing,revision:qme,doc};
}

function openExcerpt121(session){
  const active=document.getElementById("excerpt121");
  if(active){active.close();return}
  let excerpt;
  try{excerpt=buildExcerpt121(session)}
  catch(error){vhe(error.message);return}
  const {output,paragraphs,sources,notes,missing}=excerpt;
  const opener=document.querySelector('#writer-file [data-cmd="excerpt121"]');
  const dialog=document.createElement("dialog");
  dialog.id="excerpt121";
  dialog.setAttribute("aria-labelledby","title121");
  dialog.innerHTML=`
    <header><h2 id="title121">Auszug exportieren</h2><button aria-label="Schließen" data-close121></button></header>
    <p data-summary121></p>
    <div data-paper121 tabindex="0" role="region" aria-label="Inhalt des Auszugs"></div>
    <p role="status" data-info121></p>
    <footer><button data-pdf121>Drucken / PDF</button><button data-word121>DOCX exportieren</button></footer>`;
  const at=name=>dialog.querySelector("[data-"+name+"121]");
  const close=at("close"),word=at("word"),pdf=at("pdf"),message=at("info");
  close.append(kv("x"));word.prepend(kv("file-down"));pdf.prepend(kv("printer"));
  at("summary").textContent=[paragraphs===1?"1 Absatz":paragraphs+" Absätze",sources===1?"1 Quelle":sources+" Quellen",
    notes===1?"1 Fußnote":notes+" Fußnoten"].join(" · ");
  const article=het(output);
  const style=document.createElement("style");
  style.textContent=o5(output.settings.paragraphStyles,"#excerpt121 .writer-print-content");
  article.inert=true;
  at("paper").append(style,article);
  message.textContent=missing?"Mindestens ein Beleg hat keine Quelle. Ergänze den Beleg vor dem Export.":"Ganze Absätze, ohne Kommentare, Kopf- und Fußzeilen.";
  word.disabled=pdf.disabled=!!missing;
  function valid(){
    if(session.editor.isDestroyed||session.editor.state.doc!==excerpt.doc||qme!==excerpt.revision){
      message.textContent="Text oder Quellen haben sich geändert. Öffne den Auszug erneut.";
      word.disabled=pdf.disabled=true;return false;
    }
    return true;
  }
  close.onclick=()=>dialog.close();
  pdf.onclick=()=>{
    if(!valid())return;
    dialog.close();
    try{det(output)}catch{vhe("Der Auszug konnte nicht gedruckt werden.")}
  };
  word.onclick=async()=>{
    if(!valid())return;
    word.disabled=pdf.disabled=true;
    message.textContent="DOCX wird erstellt …";
    try{
      const blob=await eB(output);
      if(!dialog.open||!valid())return;
      const result=await xhe(blob,P8(output.title,"docx"),eh?"file":"browser");
      if(!result){message.textContent="Speichern abgebrochen.";return}
      toolkitRecordExport("writer",result,"docx");
      dialog.close();
      vhe("„"+result.filename+(eh?"“ exportiert.":"“ an Downloads übergeben."));
    }catch{message.textContent="Der Auszug konnte nicht gespeichert werden. Versuche es erneut."}
    finally{if(dialog.open&&valid())word.disabled=pdf.disabled=false}
  };
  dialog.onclose=()=>{
    dialog.remove();opener?.setAttribute("aria-expanded","false");
    if(opener?.isConnected&&opener.getClientRects().length)opener.focus({preventScroll:true});
  };
  opener?.setAttribute("aria-expanded","true");
  document.body.append(dialog);
  dialog.showModal();
}
