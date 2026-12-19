"""Write and References share one local, on-demand submission review."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)

    edit("function fa(){return[...ou.values()]}function _n(t){return ou.get(t)}",r"""
function fa(){return [...ou.values()].filter(item=>!item.mergedInto91||!ou.has(item.mergedInto91))}
function _n(t){const item=ou.get(t);return item?.mergedInto91&&ou.get(item.mergedInto91)||item}
""")
    edit("full:d,inline:h,bibliography:p,","full:d,inline:h,entries91:f,bibliography:p,")
    edit("ZUe(r,Vp(l,s,i.edits)),KV(",r"""ZUe(r,Vp(l,s,i.edits));
      if(!r.dataset.links91){
        r.dataset.links91="true";
        r.addEventListener("click",event=>{
          const row=event.target.closest("p");
          if(!row||row.parentElement!==r||!window.getSelection()?.isCollapsed)return;
          const entries=lh(t).entries91().flatMap(([id,label])=>label.split(/\r?\n/u).filter(Boolean).map(()=>id));
          const id=entries[[...r.querySelectorAll(":scope > p")].indexOf(row)];
          if(id)document.dispatchEvent(new CustomEvent("toolkit:review91",{detail:id}));
        });
      }
      KV(""")
    edit('  trigger.id="refs-audit";',r"""
  trigger.id="refs-audit";
  const review91=toolkitDocumentsControl("Abgabe prüfen","search",()=>{
    const editor=writeEditor();
    const cite=editor&&zme(editor);
    open(cite?.node?.attrs.sourceId);
  });
  review91.id="writer-review91";
  va("writer-edit-citation").after(review91);
  document.addEventListener("toolkit:review91",e=>open(e.detail));
  async function merge91(child,parent,feedback){
    if(vC()||!cp){feedback.textContent="Speichere zuerst alle Quellen in der lokalen Bibliothek.";return}
    const target=parent?.id;
    const updated={...child};
    if(target)updated.mergedInto91=target;else delete updated.mergedInto91;
    try{
      const db=await Kv();
      await new Promise((resolve,reject)=>{
        const tx=db.transaction("sources","readwrite"),store=tx.objectStore("sources");
        tx.oncomplete=resolve;
        tx.onabort=()=>reject(Error("Die Bibliothek hat sich geändert. Öffne die Prüfung erneut."));
        const all=store.getAll();
        all.onsuccess=()=>{
          const list=all.result;
          if([child,parent].filter(Boolean).some(r=>JSON.stringify(list.find(row=>row.id===r.id))!==JSON.stringify(r))
             ||target&&(parent.mergedInto91||child.mergedInto91||list.some(r=>r.mergedInto91===child.id)))return tx.abort();
          store.put(updated,child.id);
        };
      });
      ou.set(child.id,updated);
      if(vi===child.id&&parent)vi=target;
      ax([child.id,target||child.mergedInto91]);xh();
      const dlg=va("refs-audit-dialog");dlg.close();dlg.remove();
      await open(target||child.id);
    }catch(error){feedback.textContent=error.message}
  }
""")
    edit('  async function open(){\n    await Ll();','  async function open(source91){\n    await Ll();')
    edit('    if(_n(vi))picker.value=vi;',r"""
    const active91=_n(source91)||_n(vi);
    if(active91)picker.value=active91.id;
    const editor91=writeEditor(),citations91=[],issues91=[],lists91=[];
    if(editor91)editor91.state.doc.descendants((node,pos)=>{
      const attrs=node.attrs;
      if(node.type.name==="citation"){
        const record=_n(attrs.sourceId);
        citations91.push({pos,id:record?.id||attrs.sourceId});
        const problem=!record?"Quelle fehlt":!record.csl.title?"Titel fehlt":
          attrs.annotationId&&!record.annotations.some(a=>a.id===attrs.annotationId)?"Seitenbeleg fehlt":
          record.attachment?.pages&&Number(attrs.locator)>record.attachment.pages?"Seite außerhalb der PDF":null;
        if(problem)issues91.push([problem,pos]);
      }
      if(node.type.name==="bibliography")lists91.push(pos);
      if(node.type.name==="footnote"&&!String(attrs.text||"").trim())issues91.push(["Leere Fußnote",pos]);
      if(node.isText&&(/\[(?:\s*|\?|beleg fehlt|quelle fehlt|citation needed)\]/iu.test(node.text)
          ||node.marks.some(mark=>mark.type.name==="link"&&!mark.attrs.href?.trim())))
        issues91.push(["Offener Verweis",pos]);
    });
    function jump91(pos,row){
      if(!editor91||editor91.isDestroyed||writeEditor()!==editor91)return;
      modal.close();us("writer",{focus:false});
      if(De?.editor!==editor91||document.body.dataset.activeWorkspace!=="writer")return;
      const node=editor91.state.doc.nodeAt(pos);
      if(!node)return;
      const cmd=editor91.chain().focus();
      if(node.isText)cmd.setTextSelection({from:pos,to:pos+node.nodeSize});
      else cmd.setNodeSelection(pos);
      cmd.scrollIntoView().run();
      requestAnimationFrame(()=>{
        const dom=editor91.view.nodeDOM(pos);
        (row===undefined?dom:dom?.querySelectorAll?.(":scope > p")[row]||dom)?.scrollIntoView?.({block:"center"});
      });
    }
    const summary91=document.createElement("section");
    summary91.id="review-summary91";q(".ra-scroll").prepend(summary91);
    add(summary91,"h3","Abgabe prüfen");
    add(summary91,"p",editor91?citations91.length+" Zitate · "+issues91.length+" offene Verweise · "+duplicates(records).length+" Dublettengruppen":"Öffne für die Abgabeprüfung ein Dokument in Write.");
    for(const [label,pos] of issues91)button(summary91,label+" · "+pos,()=>jump91(pos));
    if(citations91.length&&!lists91.length)add(summary91,"p","Quellenverzeichnis fehlt. Füge es in Write unter Prüfen ein.");
    if(lists91.length&&!citations91.length&&!lh(editor91).count)add(summary91,"p","Leeres Quellenverzeichnis");
    add(summary91,"small","Geprüft werden Verknüpfungen, Fußnoten und Platzhalter im aktiven Text. Prüfe selbst, welche Aussagen einen Beleg brauchen.");
""")
    edit('      const c=r.csl;\n      add(panel',r"""
      const c=r.csl;
      button(panel,"Quelle in References öffnen",()=>{
        modal.close();document.dispatchEvent(new CustomEvent("kulinna:workspace",{detail:{workspace:"references",sourceId:r.id}}));
      });
      const positions=citations91.filter(x=>x.id===r.id);
      positions.forEach(({pos},idx)=>button(panel,"Zum Zitat "+(idx+1),()=>jump91(pos)));
      if(lists91.length){
        const row=lh(editor91).entries91().flatMap(([id,value])=>value.split(/\r?\n/u).filter(Boolean).map(()=>id)).indexOf(r.id);
        if(row>=0)button(panel,"Zum Quellenverzeichnis",()=>jump91(lists91[0],row));
      }
      add(panel""")
    edit('      add(details,"summary",key+" ("+items.length+")");',r"""
      add(details,"summary",key+" ("+items.length+")");
      add(details,"p","Wähle oben den Haupteintrag. Der andere Eintrag bleibt für die Rücknahme gespeichert. Zitate verwenden die Angaben des Haupteintrags.");
      const message=add(details,"output","");
      items.forEach((child,i)=>button(details,"Eintrag "+(i+1)+" mit Auswahl zusammenführen",()=>{
        const parent=_n(picker.value);
        if(!items.includes(parent)||child===parent){message.textContent="Wähle einen anderen Eintrag dieser Gruppe als Hauptquelle.";return}
        if(child.attachment||child.annotations?.length||[...ou.values()].some(r=>r.mergedInto91===child.id)){
          message.textContent="Wähle den Eintrag mit PDF, Seitenbelegen oder bestehenden Verknüpfungen als Hauptquelle.";return
        }
        if(confirm("„"+hi(child)+"“ mit „"+hi(parent)+"“ zusammenführen? Die zweite Quelle bestimmt künftig die Zitation."))merge91(child,parent,message);
      }));
""")
    edit('    modal.onclose=()=>modal.remove();\n    document.body.append(modal);modal.showModal();',r"""
    for(const child of ou.values())if(child.mergedInto91){
      const feedback=add(duplicatesPanel,"output","");
      button(duplicatesPanel,"Zusammenführung rückgängig · "+hi(child),()=>merge91(child,null,feedback));
    }
    modal.onclose=()=>modal.remove();
    document.body.append(modal);modal.showModal();""")
    return header,bundle
