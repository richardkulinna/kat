async function approveSource109(next) {
  const prior=_n(next.id);
  if(!prior||JSON.stringify(prior.csl)===JSON.stringify(next.csl))return true;
  const rows=[];
  for(const session of Ui){
    if(session.placeholder||session.editor.isDestroyed)continue;
    const {editor}=session, doc=editor.state.doc, all=[],hits=[];
    doc.descendants((node,pos)=>{
      if(node.type.name!=="citation")return;
      all.push(node.attrs);
      if(_n(node.attrs.sourceId)?.id===prior.id)hits.push({pos,ref:node.attrs});
    });
    if(!hits.length)continue;
    const context=lh(editor),mode=context.placement==="footnote"?"full":context.mode;
    const changed=bg(all,context.style,ref=>_n(ref.sourceId)?.id===prior.id?next.csl:Ei(ref));
    for(const {pos,ref} of hits){
      const before=mode==="full"?context.noteText(ref):context.inline(ref);
      const after=changed.inline(ref,mode);
      const from=Math.max(0,pos-38),to=Math.min(doc.content.size,pos+39);
      rows.push({title:session.title,before,after,context:doc.textBetween(from,pos," ")+" ⟨"+after+"⟩ "+doc.textBetween(pos+1,to," ")});
    }
  }
  if(!rows.length)return true;
  const dlg=document.createElement("dialog");
  dlg.className="toolkit-dialog";
  dlg.id="source-impact109";
  dlg.setAttribute("aria-labelledby","source-impact-title109");
  const add=(parent,tag,text)=>{
    const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
  };
  add(dlg,"h2","Änderungen an der Quelle").id="source-impact-title109";
  const describe=record=>[hi(record),Hm(record.csl),Bl(record.csl),record.csl.DOI||record.csl.URL].filter(Boolean).join(" · ");
  add(dlg,"p",describe(prior));
  add(dlg,"p","Neu · "+describe(next));
  add(dlg,"p",rows.length+(rows.length===1?" Fundstelle":" Fundstellen")+" in den hier geöffneten Write-Dokumenten");
  const list=add(dlg,"ol","");
  for(const row of rows){
    const li=add(list,"li","");
    add(li,"strong",row.title);
    add(li,"small",row.before===row.after?"Kurzbeleg bleibt gleich":row.before+" → "+row.after);
    add(li,"div",row.context);
  }
  const actions=add(dlg,"footer","");
  const cancel=add(actions,"button","Abbrechen"),accept=add(actions,"button","Übernehmen");
  accept.className="primary";
  cancel.onclick=()=>dlg.close();
  accept.onclick=()=>dlg.close("save");
  document.body.append(dlg);
  const confirmed=await new Promise(resolve=>{
    dlg.onclose=()=>{dlg.remove();resolve(dlg.returnValue==="save")};
    dlg.showModal();
  });
  if(confirmed&&_n(next.id)!==prior){Pr("Die Quelle hat sich geändert. Prüfe sie erneut.");return false}
  return confirmed;
}
