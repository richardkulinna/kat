function write71Scan(editor) {
  const issues=[],long=[],study=[],figures=[],tables=[],refs=[],chapters=lI(editor);
  let words=0,sentences=0,large=0,bibliographies=0,level=0;
  const wordRE=/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu;
  const segmenter=typeof Intl.Segmenter==="function"?new Intl.Segmenter(document.getElementById("writer-language").value||"de",{granularity:"sentence"}):null;
  const rules=[
    [/(?<! ) {2,}(?![ ,;:!?])/g,"Mehrere Leerzeichen"," "],
    [/ +(?=[,;:!?])/g,"Leerzeichen vor Satzzeichen",""],
    [/\.{3}(?!\.)/g,"Auslassungspunkte","…"],
    [/(?<=\d) (?=(?:%|€|kg|cm|km|mm|mg|ml|°C)(?!\p{L}))/gu,"Zahl und Einheit zusammenhalten","\u00a0"],
    [/(?<= )-(?= )/g,"Gedankenstrich prüfen","–"],
    [/(?<=[\p{L}….] *)[,;](?=\p{L})/gu,"Abstand nach Satzzeichen",match=>match+" "]
  ];
  editor.state.doc.descendants((node,pos)=>{
    const type=node.type.name;
    if(type==="citation"){
      const source=Ei(node.attrs);
      const name=String(source?.title||"Quelle ohne Titel");
      const item={pos,to:pos+node.nodeSize,text:name+(node.attrs.locator?" · "+node.attrs.locator:"")};
      refs.push(item);
      if(!source?.title)study.push({...item,text:"Quellenangabe prüfen · "+name});
      else if(!source.issued)study.push({...item,text:"Keine Datumsangabe · "+name});
      return;
    }
    if(type==="bibliography")bibliographies++;
    if(type==="heading"){
      if(node.attrs.level>level+1)study.push({pos:pos+1,text:"Überschriftenebene übersprungen · "+node.textContent});
      level=node.attrs.level;
    }
    if(!["heading","paragraph"].includes(type))return;
    const text=node.textBetween(0,node.content.size,"","\uFFFC");
    if(!text.trim())return;
    const entry={pos:pos+1,to:pos+1+text.length,text:text.replaceAll("\uFFFC","").trim()};
    const figure=/^(?:Abb\.|Abbildung|Fig\.|Figure)\s*\d+/i.test(entry.text);
    const table=/^(?:Tab\.|Tabelle|Table)\s*\d+/i.test(entry.text);
    if(figure||table||node.attrs.captionFor){
      if(entry.text)(table?tables:figures).push(entry);
    }
    if(type==="paragraph"&&!node.attrs.captionFor){
      const parts=segmenter?segmenter.segment(text):[{index:0,segment:text}];
      for(const {segment,index} of parts){
        const tokens=segment.match(wordRE)||[];
        if(!tokens.length)continue;
        words+=tokens.length;sentences++;large+=tokens.filter(w=>w.length>=7).length;
        if(tokens.length>=25)long.push({text:tokens.length+" Wörter · "+segment.slice(0,160),pos:pos+1+index,to:pos+1+index+segment.length});
      }
      if(/„[^“]{4,}“|»[^«]{4,}«|"[^"]{4,}"/u.test(text)){
        const cites=[];node.forEach(n=>{if(n.type.name==="citation"||n.type.name==="footnote")cites.push(n)});
        if(!cites.length)study.push({...entry,text:"Zitat ohne verknüpften Beleg im Absatz · "+entry.text.slice(0,120)});
        else if(cites.every(c=>c.type.name==="citation"&&!c.attrs.locator))study.push({...entry,text:"Fundstelle für direktes Zitat prüfen · "+entry.text.slice(0,120)});
      }
    }
    node.forEach((child,offset)=>{
      if(!child.isText||child.marks.some(m=>["code","link"].includes(m.type.name)))return;
      for(const [regex,title,replace] of rules)for(const match of child.text.matchAll(regex)){
        const start=pos+1+offset+match.index;
        issues.push({pos:start,to:start+match[0].length,replace:typeof replace==="function"?replace(match[0]):replace,
          text:title+" · "+child.text.slice(Math.max(0,match.index-28),match.index+match[0].length+28)});
      }
    });
  });
  return {issues,long,study,figures,tables,refs,chapters,words,sentences,large,bibliographies};
}

function write71Open(mode) {
  const sheet=De;
  if(!sheet?.editor?.isEditable)return;
  const editor=sheet.editor;
  let doc=editor.state.doc,scan;
  const el=(parent,tag,text)=>{
    const node=document.createElement(tag);parent.append(node);
    if(text!==undefined)node.textContent=text;
    return node;
  };
  const dialog=el(document.body,"dialog");
  dialog.id="write71";dialog.setAttribute("aria-label","Schreibwerkzeuge");
  const header=el(dialog,"header");
  el(header,"h2","Schreibwerkzeuge");
  const button=(parent,name,handler,primary=false)=>{
    const b=el(parent,"button",name);b.type="button";b.dataset.toolkitNoIcon="";
    if(primary)b.className="primary";
    b.onclick=()=>{
      error.textContent="";
      if(De!==sheet||editor.state.doc!==doc){error.textContent="Der Text hat sich geändert. Öffne die Werkzeuge erneut.";return}
      try{handler()}catch(e){error.textContent=e.message}
    };
    return b;
  };
  const close=button(header,"Schließen",()=>dialog.close());
  close.onclick=()=>dialog.close();
  const chooser=el(el(el(dialog,"section"),"label","Werkzeug"),"select");
  for(const [key,name] of Object.entries({type:"Typografie",read:"Lesbarkeit",index:"Verzeichnisse",blocks:"Textbausteine",study:"Wissenschaftliches Arbeiten",merge:"Serienbrief"}))chooser.add(new Option(name,key));
  chooser.value=mode;
  const error=el(dialog,"p");error.setAttribute("role","alert");
  const main=el(dialog,"div");
  function native(cmd){
    dialog.close();
    if(cmd==="mail-merge")Wnt(sheet);
    else document.querySelector('#writer-workspace [data-cmd="'+cmd+'"]').click();
  }
  function insert(text){
    const lines=text.replace(/\r\n?/g,"\n").split("\n");
    const payload=lines.length===1?{type:"text",text}:lines.map(line=>({type:"paragraph",content:line?[{type:"text",text:line}]:[]}));
    if(!editor.commands.insertContent(payload))throw Error("Wähle eine Einfügestelle im Text.");
    dialog.close();editor.commands.focus();
  }
  function fixes(items){
    const tr=editor.state.tr;
    // Resolve every range against the unmodified text. Never consume a
    // neighbouring character if a future rule also flags the same space.
    let boundary=Infinity;
    for(const item of [...items].sort((a,b)=>b.pos-a.pos||b.to-a.to)){
      if(item.to>boundary)continue;
      tr.insertText(item.replace,item.pos,item.to);
      boundary=item.pos;
    }
    editor.view.dispatch(tr);doc=editor.state.doc;scan=null;render();
  }
  function results(items,correct=false){
    const out=el(main,"div");out.className="w71-results";
    for(const item of items.slice(0,100)){
      const row=el(out,"article");el(row,"span",item.text.slice(0,240));
      button(row,"Zeigen",()=>{
        dialog.close();editor.chain().focus().setTextSelection({from:item.pos,to:item.to??item.pos}).scrollIntoView().run();
      });
      if(correct)button(row,"Korrigieren",()=>fixes([item]));
    }
    if(items.length>100)el(out,"p","Die Liste zeigt die ersten 100 von "+items.length+" Treffern.");
  }
  function blocks(){
    const key="kulinna-write-blocks-v1";
    const saved=localStorage.getItem(key);
    const records=JSON.parse(saved||"[]");
    const rows=el(main,"section"),pick=el(el(rows,"label","Lokaler Baustein"),"select");
    pick.add(new Option("Neuer Baustein",""));
    records.forEach((item,i)=>pick.add(new Option(item.name,i)));
    const name=el(el(rows,"label","Name"),"input");name.maxLength=80;
    const text=el(el(main,"label","Text aus Auswahl oder eigener Entwurf"),"textarea");
    const {from,to}=editor.state.selection;
    text.value=doc.textBetween(from,to,"\n");
    pick.onchange=()=>{
      const record=records[pick.value];name.value=record?.name||"";text.value=record?.text||"";
      remove.disabled=!record;save.textContent=record?"Aktualisieren":"Lokal speichern";
    };
    function store(items){
      if(localStorage.getItem(key)!==saved)throw Error("Bausteine wurden zwischenzeitlich geändert. Öffne die Liste erneut.");
      localStorage.setItem(key,JSON.stringify(items));render();
    }
    const actions=el(main,"section");
    const save=button(actions,"Lokal speichern",()=>{
      if(!name.value.trim()||!text.value.trim())throw Error("Gib Name und Text ein.");
      if(records.some((r,i)=>r.name===name.value.trim()&&String(i)!==pick.value))throw Error("Dieser Name ist bereits vergeben.");
      const index=pick.value===""?records.length:Number(pick.value);
      const updated=records.slice();updated[index]={name:name.value.trim(),text:text.value};
      store(updated);
      const select=main.querySelector("select");select.value=index;select.onchange();
    });
    button(actions,"Text einfügen",()=>{if(text.value.trim())insert(text.value)},true);
    const remove=button(actions,"Löschen",()=>{
      const prompt=el(main,"section");
      el(prompt,"span","Diesen Baustein endgültig löschen?");
      const index=pick.value;
      button(prompt,"Abbrechen",()=>prompt.remove());
      button(prompt,"Löschen bestätigen",()=>store(records.filter((_,i)=>String(i)!==index)));
    });
    remove.disabled=true;
  }
  function render(){
    main.replaceChildren();error.textContent="";
    if(chooser.value==="blocks"){
      try{blocks()}catch{el(main,"p","Der lokale Bausteinspeicher ist nicht verfügbar.")}return;
    }
    if(chooser.value==="merge"){
      const names=[...new Set(tYt(doc).map(item=>item.name))];
      el(main,"p",names.length?"Serienfelder · "+names.join(", "):"Füge Felder wie {{Name}} über eine Empfängerliste im CSV-Format ein.");
      button(main,"Serienbrief öffnen",()=>native("mail-merge"),true);
      button(main,"CSV-Vorlage herunterladen",()=>ri("\uFEFF"+Hqe.default.unparse([names.length?names:["Name","Ort"]],{delimiter:";",escapeFormulae:true})+"\r\n","Empfängerliste","csv","text/csv;charset=utf-8"));
      return;
    }
    scan??=write71Scan(editor);
    const {issues,long,study,figures,tables,refs,chapters,words,sentences,large,bibliographies}=scan;
    switch(chooser.value){
      case "type":
        el(main,"p",issues.length?issues.length+" Hinweise zu Abständen und Satzzeichen. Prüfe Gedankenstriche und Einheiten im Kontext.":"Keine auffälligen Abstände oder Satzzeichen gefunden.");
        if(issues.length)button(main,"Alle "+issues.length+" korrigieren",()=>fixes(issues),true);
        results(issues,true);break;
      case "read":
        if(!words){el(main,"p","Schreibe zuerst einen Absatz.");break}
        el(main,"h3",words+" Wörter · "+sentences+" Sätze · etwa "+Math.ceil(words/200)+" Min. Lesezeit");
        el(main,"p","LIX "+Math.round(words/sentences+100*large/words)+" · "+(words/sentences).toLocaleString("de-DE",{maximumFractionDigits:1})+" Wörter pro Satz und "+Math.round(100*large/words)+" % Wörter mit mindestens sieben Zeichen. Ein hoher Wert deutet auf komplexe Sprache hin.");
        el(main,"p",long.length+" Sätze mit mindestens 25 Wörtern. Prüfe, ob du einzelne Gedanken trennen kannst.");
        results(long);break;
      case "index":{
        const bar=el(main,"section");
        button(bar,"Inhaltsverzeichnis",()=>native("toc"));
        button(bar,"Quellenverzeichnis",()=>native("bibliography"));
        el(main,"p","Für weitere Verzeichnisse beginne einzelne Beschriftungen mit „Abbildung 1“ oder „Tabelle 1“. Die Listen werden als Text eingefügt.");
        for(const [title,entries] of [["Abbildungsverzeichnis",figures],["Tabellenverzeichnis",tables]]){
          button(main,title+" einfügen ("+entries.length+")",()=>insert([title,...entries.map((item,i)=>(i+1)+" · "+item.text)].join("\n"))).disabled=!entries.length;
          results(entries);
        }
        break;
      }
      case "study":{
        el(main,"h3",chapters.length+" Überschriften · "+refs.length+" Belege · "+bibliographies+" Quellenverzeichnisse");
        const actions=el(main,"section");
        for(const [title,cmd] of [["Quelle zitieren","citation"],["Fußnote","footnote"],["Quellenverzeichnis","bibliography"]])button(actions,title,()=>native(cmd));
        if(refs.length&&!bibliographies)el(main,"p","Das Quellenverzeichnis fehlt.");
        el(main,"p","Die Prüfung sucht nach Ebenensprüngen, fehlenden Quelldaten und Zitaten ohne Beleg im Absatz. Prüfe Inhalt und Fundstellen selbst.");
        results(study);
        if(refs.length){el(main,"h3","Belege im Text");results(refs)}
      }
    }
  }
  chooser.onchange=render;
  dialog.onclose=()=>dialog.remove();
  render();dialog.showModal();
}
document.addEventListener("click",event=>{
  const button=event.target.closest?.("[data-write71]");
  if(button)write71Open(button.dataset.write71);
});

// Only Write offers the current document's saved source data when References is empty.
async function write71Citation(sheet) {
  await Ll();
  if(sheet!==De)return null;
  if(fa().length)return yg(sheet.settings.citationStyle);
  const items=[];
  sheet.editor.state.doc.descendants(node=>{
    if(!["image","citation"].includes(node.type.name))return;
    const source=Ei(node.attrs);
    if(source?.title&&!items.some(item=>item.fallback.id===source.id)){
      items.push({sourceId:node.attrs.sourceId||source.id,fallback:source,credit:node.attrs.credit});
    }
  });
  const result=await Kt("Quelle einfügen",[
    {message:items.length?"Die Bibliothek ist leer. Du kannst eine gespeicherte Dokumentquelle verwenden oder zu References wechseln.":"Die Bibliothek ist leer. Lege in References eine Quelle an oder wähle eine Bibliotheksdatei aus."},
    {name:"choice",label:"Quelle oder Aktion",options:[
      ...items.map((item,index)=>({label:item.fallback.title,value:String(index)})),
      {label:"References öffnen",value:"open"},{label:"Bibliothek importieren",value:"import"}
    ]},
    ...items.length?[{label:"Seite bei Dokumentquellen",name:"locator"}]:[]
  ],"Weiter");
  if(!result||sheet!==De)return null;
  if(items[result.choice])return pc({...items[result.choice],locator:result.locator});
  us("references",{focus:false});
  if(result.choice==="import"&&document.body.dataset.activeWorkspace==="references")document.getElementById("refs-import").click();
  return null;
}
