;(()=>{
  const trigger=toolkitDocumentsControl("Quellen prüfen","search",open);
  trigger.id="refs-audit";
  trigger.setAttribute("aria-haspopup","dialog");
  va("refs-new").after(trigger);
  function extension(){
    const a=document.createElement("a");
    a.download="kulinna-references.zip";
    const bytes=Uint8Array.from(atob("__REFERENCES_EXTENSION__"),c=>c.charCodeAt(0));
    a.href=URL.createObjectURL(new Blob([bytes],{type:"application/zip"}));
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }
  const writeEditor=()=>De && !De.placeholder && Ls.writer.documents().some(item=>item.id===De.documentId) ? De.editor : null;
  // Use the same live citation command in the inspector and the audit dialog.
  // Never replace a text selection or insert into a different editor.
  function insertInWrite(record,attrs,feedback,dialog){
    const editor=writeEditor();
    if(!editor?.isEditable||!_n(record.id)||!toolkitAccountHasAccess("writer")){
      feedback.textContent="Öffne zuerst ein bearbeitbares Dokument in Write.";return;
    }
    if(!editor.state.selection.empty){
      feedback.textContent="Setze den Cursor in Write an die gewünschte Stelle, ohne Text zu markieren.";return;
    }
    dialog?.close();
    us("writer",{focus:false});
    if(document.body.dataset.activeWorkspace!=="writer" || De?.editor!==editor)return;
    const ok=editor.chain().focus().insertContent({type:"citation",attrs}).scrollIntoView().run();
    if(!ok){e4("An dieser Stelle lässt sich keine Quelle einfügen.");return;}
    feedback.textContent="";
    const position=editor.state.selection.from-1;
    requestAnimationFrame(()=>{
      if(!editor.isDestroyed&&De?.editor===editor&&position===editor.state.selection.from-1)
        editor.view.nodeDOM(position)?.scrollIntoView?.({block:"nearest",inline:"nearest"});
    });
  }
  const quick=toolkitDocumentsControl("In Write zitieren","quote",()=>{
    const source=_n(vi);
    if(!source || vC()){hint.textContent="Speichere zuerst die Änderungen an der Quelle.";return;}
    insertInWrite(source,pc({sourceId:source.id,fallback:source.csl,credit:source.credit,locator:""}),hint);
  });
  quick.id="refs-write83";
  const hint=document.createElement("small");
  hint.setAttribute("role","status");
  const copy=va("refs-copy-citation");
  copy.after(quick,hint);
  const refresh=()=>{quick.disabled=copy.disabled;hint.textContent=""};
  new MutationObserver(refresh).observe(va("refs-example"),{childList:true});
  refresh();
  const doi=record=>String(record.csl.DOI||"").trim().replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i,"").toLowerCase();
  const fold=value=>Eat(String(value)).replace(/[^\p{L}\p{N}]+/gu," ").trim();
  function duplicates(records) {
    const groups=new Map();
    for(const record of records){
      const title=fold(hi(record)), isbn=String(record.csl.ISBN||"").replace(/[^0-9X]/gi,"");
      const keys=[doi(record)&&"DOI · "+doi(record),isbn.length>=10&&"ISBN · "+isbn,
        title.length>=5&&"Titel · "+title];
      for(const key of keys.filter(Boolean)){
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key).push(record);
      }
    }
    return [...groups].filter(([,items])=>items.length>1);
  }
  async function checkDoi(value,output){
    output.textContent="Crossref wird abgefragt …";
    try {
      const response=await fetch("https://api.crossref.org/works/"+encodeURIComponent(value),{
        referrerPolicy:"no-referrer",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(9000)
      });
      if(!response.ok)throw new Error();
      const data=(await response.json()).message;
      if(data?.DOI?.toLowerCase()!==value)throw new Error();
      const notices=(data["updated-by"]||[]).filter(item=>/retract|withdraw|concern/i.test(item.type));
      const related=data.relation?.["is-retracted-by"]||[];
      output.textContent=notices.length||related.length?
        "Warnhinweis bei Crossref. Prüfe den Verlag. "+[...notices,...related].map(n=>n.DOI||n.id||n.type).join(", "):
        "Bei Crossref wurde kein Rückzugshinweis gefunden. Die Angaben können unvollständig sein.";
    } catch {output.textContent="Rückzugsstatus unbekannt. Die DOI konnte nicht geprüft werden.";}
  }
  async function open(){
    await Ll();
    if(va("refs-audit-dialog"))return;
    const records=fa();
    const modal=document.createElement("dialog");
    modal.id="refs-audit-dialog";
    modal.className="toolkit-dialog";
    modal.setAttribute("aria-labelledby","refs-audit-title");
    modal.innerHTML=`<header><h2 id="refs-audit-title">Quellen prüfen</h2></header>
      <div class="ra-scroll">
        <section><h3>Beleg und Zitierstil</h3>
          <label>Gespeicherte Quelle<select name="record"></select></label>
          <div class="ra-content"></div></section>
        <section><h3>Belege im aktuellen Write-Dokument</h3><div class="ra-write"></div></section>
        <section><h3>Mögliche Dubletten</h3><div class="ra-duplicates"></div></section>
        <section><h3>Browser-Erweiterung</h3><p>Entpacke die ZIP-Datei. Aktiviere in Chrome oder Edge unter Erweiterungen den Entwicklermodus und wähle „Entpackte Erweiterung laden“. Beim Klick auf das Symbol liest sie die aktuelle Seite lokal. Prüfe die Angaben und speichere die RIS-Datei. Öffne sie hier über „Importieren…“.</p></section>
      </div>`;
    const q=s=>modal.querySelector(s);
    function add(parent,tag,text){
      const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
    }
    const button=(parent,label,action)=>{
      const el=add(parent,"button",label);el.type="button";el.onclick=action;return el;
    };
    q("header").append(toolkitDocumentsControl("Schließen","x",()=>modal.close(),true));
    button(q("section:last-child"),"Browser-Erweiterung laden",extension);
    button(q("section:last-child"),"Importieren…",()=>{modal.close();va("refs-import").click();});
    const picker=q("[name=record]"), panel=q(".ra-content");
    for(const r of records)picker.add(new Option([hi(r),Hm(r.csl),Bl(r.csl)||"Ohne Jahr"].filter(Boolean).join(" · "),r.id));
    if(_n(vi))picker.value=vi;
    const style=va("refs-preview-style");
    let chosen=style.value;
    function inspect(){
      panel.replaceChildren();
      const r=_n(picker.value);
      if(!r){
        picker.parentElement.hidden=true;
        add(panel,"p","Speichere oder importiere zuerst eine Quelle.");
        return;
      }
      const c=r.csl;
      add(panel,"p",[Hm(c),Bl(c)||"Ohne Jahr",doi(r)||c.URL||c.ISBN].filter(Boolean).join(" · "));
      const missing=[!c.title&&"Titel",!Hm(c)&&"Autor oder Organisation",!Bl(c)&&"Jahr (im Beleg ggf. o. J.)",!doi(r)&&!c.URL&&!c.ISBN&&"DOI, URL oder ISBN"].filter(Boolean);
      add(panel,"small",missing.length?"Prüfe fehlende Angaben – "+missing.join(", "):"Grundangaben vorhanden. Die inhaltliche Richtigkeit muss separat geprüft werden.");
      const styles=add(add(panel,"label","Zitierstil für die Vorschau"),"select","");
      styles.name="style";
      for(const [key,name] of Object.entries(OE))styles.add(new Option(name,key));
      styles.value=chosen;
      const note=add(add(panel,"label","Seitenbeleg oder PDF-Notiz"),"select","");
      note.name="note";
      note.add(new Option("Ohne Seitenangabe",""));
      for(const item of r.annotations)note.add(new Option("Seite "+item.page+" · "+(item.quote||item.text).slice(0,120),item.id));
      const excerpt=add(panel,"blockquote","");
      const preview=add(panel,"output","");
      const cite=()=>{
        const a=r.annotations.find(n=>n.id===note.value);
        return pc({sourceId:r.id,fallback:c,credit:r.credit,annotationId:a?.id,locator:a?String(a.page):""});
      };
      function render(){
        chosen=styles.value;
        const a=r.annotations.find(n=>n.id===note.value);
        excerpt.hidden=!a;
        excerpt.textContent=a?[a.quote,a.text].filter(Boolean).join(" · "):"";
        preview.textContent=sx([cite()],[],chosen).bibliography();
      }
      note.onchange=styles.onchange=render;
      render();
      const feedback=add(panel,"small","");
      feedback.setAttribute("role","status");
      button(panel,"Kurzbeleg kopieren",async()=>{
        const text=bg([cite()],chosen).inline(cite());
        try {await navigator.clipboard.writeText(text);feedback.textContent="Kurzbeleg kopiert.";}
        catch {feedback.textContent=text;}
      });
      button(panel,"In Write zitieren",()=>insertInWrite(r,cite(),feedback,modal));
      add(panel,"small","In Write gilt der Zitierstil des Dokuments. Ein Doppelklick auf den Beleg öffnet die Quelle.");
      button(panel,"Seitenbeleg anlegen",async()=>{
        modal.close();await cA(r.id);if(vi===r.id)await bye({page:r.attachment?Bu:1});
      });
      button(panel,r.attachment?"PDF und Notizen öffnen":"Quelle öffnen",async()=>{
        modal.close();await cA(r.id);if(vi===r.id)Ik(r.attachment?"pdf":"details");
      });
      add(panel,"h3","Rückzugsprüfung");
      const local=/\b(retracted|retraction|withdrawn|zurückgezogen|rückzug|expression of concern)\b/i.test([c.title,c.note,r.notes,...r.tags].join(" "));
      add(panel,"p",local?"Möglicher Warnhinweis in den gespeicherten Angaben. Prüfe die Veröffentlichung beim Verlag.":"Kein lokaler Hinweis in Titel, Notizen oder Tags. Der Rückzugsstatus ist unbekannt.");
      if(/^10\.\d{4,9}\/\S+$/i.test(doi(r))){
        const result=add(panel,"output","Nur die DOI wird beim Klick an Crossref übermittelt.");
        button(panel,"DOI an Crossref senden",()=>checkDoi(doi(r),result));
      }
    }
    picker.onchange=inspect;inspect();
    const write=q(".ra-write");
    let count=0;
    const editor=writeEditor();
    if(editor)editor.state.doc.descendants((node,pos)=>{
      if(node.type.name!=="citation")return;
      count++;
      const r=_n(node.attrs.sourceId),note=r?.annotations.find(n=>n.id===node.attrs.annotationId);
      const issue=!r?"Quelle fehlt":node.attrs.annotationId&&!note?"Seitenbeleg fehlt":
        r.attachment?.pages && Number(node.attrs.locator)>r.attachment.pages?"Seite außerhalb der PDF":"Verknüpft";
      button(write,issue+" · "+hi(r||node.attrs.fallback),()=>{
        if(De?.editor!==editor||editor.isDestroyed)return;
        modal.close();us("writer",{focus:false});
        if(document.body.dataset.activeWorkspace==="writer")editor.chain().focus().setNodeSelection(pos).run();
      });
    });
    if(!count)add(write,"p",editor?"Keine verknüpften Belege im Haupttext.":"Öffne ein Dokument in Write, um die Verknüpfungen zu prüfen.");
    const duplicatesPanel=q(".ra-duplicates"),groups=duplicates(records);
    add(duplicatesPanel,"p",groups.length?"Vergleiche die Einträge. Keine Quelle wird automatisch gelöscht.":"Keine Übereinstimmungen bei DOI, ISBN oder Titel gefunden.");
    for(const [key,items] of groups){
      const details=add(duplicatesPanel,"details","");
      add(details,"summary",key+" ("+items.length+")");
      items.forEach((item,i)=>button(details,(i+1)+" · "+hi(item)+" · "+Hm(item.csl)+" "+Bl(item.csl),()=>{
        picker.value=item.id;inspect();picker.focus();picker.scrollIntoView({block:"center"});
      }));
    }
    modal.onclose=()=>modal.remove();
    document.body.append(modal);modal.showModal();
  }
})();
