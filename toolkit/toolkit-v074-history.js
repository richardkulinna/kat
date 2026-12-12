// Treat file data, author names and all document text as untrusted input.
// The parent validates project access and commits each action as a new version.
function history74(container,{versions=[],current,incoming=null,readonly=false,onRestore,onResolve}){
  const root=document.createElement("section");
  root.className="history74";
  root.setAttribute("aria-label","Versionsgeschichte");
  container.replaceChildren(root);
  const el=(parent,tag,text="",className="")=>{
    const node=document.createElement(tag);
    node.textContent=text;node.className=className;parent.append(node);
    return node;
  };
  const button=(parent,label,fn,cls="")=>{
    const b=el(parent,"button",label,cls);
    b.type="button";b.onclick=fn;return b;
  };
  const files=v=>Array.isArray(v?.files)?v.files:[];
  const text=v=>typeof v?.text==="string"?v.text:"";
  const safeLabel=name=>String(name||"").replace(/[\p{Cc}\p{Cf}]/gu,"�");
  const stamp=v=>{
    const d=new Date(v?.time);
    return Number.isFinite(d.getTime())?d.toLocaleString("de-DE",{dateStyle:"medium",timeStyle:"medium"}):"Datum unbekannt";
  };
  const author=v=>safeLabel(v?.author)||"Unbekannt";
  const key=name=>name.normalize("NFKC").toUpperCase();
  const bytes=file=>file.data.length/4*3-(file.data.endsWith("==")?2:file.data.endsWith("=")?1:0);
  const size=n=>n<1024?n+" B":(n/1024).toLocaleString("de-DE",{maximumFractionDigits:1})+" KiB";
  const word=(n,a,b)=>n+" "+(n===1?a:b);
  const attachments=v=>word(files(v).length,"Anhang","Anhänge");
  if(!current){el(root,"p","Noch keine gespeicherte Version.");return;}
  // Exact line endings matter when restoring. Bound the matrix for large
  // documents and display an explicit replacement block if the limit is hit.
  function diff(before,after){
    const split=s=>s.match(/[^\r\n]*(?:\r\n|\n|\r)|[^\r\n]+$/g)||[];
    const a=split(before),b=split(after),rows=[];
    let i=0,j=0,m=a.length,n=b.length;
    const take=kind=>{
      const value=kind==="+"?b[j]:a[i];
      rows.push({kind,value,left:kind==="+"?"":++i,right:kind==="−"?"":++j});
    };
    while(i<m&&j<n&&a[i]===b[j])take("=");
    while(m>i&&n>j&&a[m-1]===b[n-1]){m--;n--;}
    const wide=(m-i)*(n-j)>1200000;
    if(!wide&&i<m&&j<n){
      const offset=i,cols=n-j+1,d=new Uint32Array((m-i+1)*cols);
      for(let x=m-1;x>=offset;x--){
        for(let y=n-1;y>=offset;y--){
          const k=(x-offset)*cols+y-offset;
          d[k]=a[x]===b[y]?1+d[k+cols+1]:Math.max(d[k+cols],d[k+1]);
        }
      }
      while(i<m&&j<n){
        const k=(i-offset)*cols+j-offset;
        take(a[i]===b[j]?"=":d[k+cols]>=d[k+1]?"−":"+");
      }
    }
    while(i<m)take("−");
    while(j<n)take("+");
    while(i<a.length)take("=");
    return {rows,wide};
  }
  function filePairs(before,after){
    const other=files(after).slice();
    const pairs=files(before).map(first=>{
      const index=other.findIndex(f=>f.name===first.name&&f.data===first.data);
      return index<0?{file:first,kind:"−"}:{file:other.splice(index,1)[0],kind:"="};
    });
    for(const file of other)pairs.push({file,kind:"+"});
    return pairs;
  }
  function availableName(name,taken){
    if(!taken.has(key(name)))return name;
    const dot=name.lastIndexOf(".");
    const suffix=dot>0&&name.length-dot<=25?name.slice(dot):"";
    const stem=Array.from(suffix?name.slice(0,dot):name);
    for(let i=2;;i++){
      const end=" ("+i+")"+suffix;
      while(stem.length&&new TextEncoder().encode(stem.join("")+end).length>255)stem.pop();
      const proposal=stem.join("")+end;
      if(!taken.has(key(proposal)))return proposal;
    }
  }

  let pending=false;
  const pane=el(root,"div","","h74-pane");
  const timeline=el(pane,"section","","h74-list");
  el(timeline,"h3","Versionsgeschichte");
  const detail=el(pane,"section","","h74-detail");
  const candidates=[...(incoming?[{v:incoming,title:"Extern",kind:"external"}]:[]),
    {v:current,title:incoming?"Lokal":"Aktuell",kind:"current"},
    ...versions.filter(v=>v&&v!==current&&v.id!==current.id).map((v,i)=>({v,title:"Früher · "+(i+1),kind:"older"}))];
  const feedback=el(root,"p","","h74-feedback");
  feedback.setAttribute("role","status");
  function confirmAction(host,label,summary,run){
    const review=el(host,"div","","h74-review");
    el(review,"p",summary);
    const cancel=button(review,"Abbrechen",()=>{
      review.remove();host.querySelector("button")?.focus();
    });
    const commit=button(review,label,async()=>{
      if(pending||readonly||!root.parentNode)return;
      pending=true;
      const previous=[...root.querySelectorAll("button,input,textarea")].map(n=>[n,n.disabled]);
      for(const [n] of previous)n.disabled=true;
      feedback.textContent="Version wird gespeichert …";
      try{
        const result=await run();
        if(result===false)throw Error("Speichern fehlgeschlagen.");
        feedback.textContent="Als neue Version gespeichert.";
        review.remove();
      }catch(error){
        feedback.textContent=error?.message||"Die Version konnte nicht gespeichert werden. Deine Auswahl bleibt erhalten.";
      }finally{
        for(const [n,disabled] of previous)n.disabled=disabled;
        pending=false;
      }
    },"h74-main");
    cancel.focus();
  }
  function compare(choice){
    const {v,kind}=choice;
    if(timeline.scrollWidth>timeline.clientWidth){
      const offset=choice.button.getBoundingClientRect().left-timeline.getBoundingClientRect().left;
      if(offset<0||offset+choice.button.offsetWidth>timeline.clientWidth)timeline.scrollLeft+=offset;
    }
    detail.replaceChildren();
    if(!readonly)feedback.textContent="";
    for(const c of candidates)c.button.setAttribute("aria-pressed",String(c===choice));
    const a=kind==="older"?v:current;
    const b=kind==="external"?incoming:current;
    const single=kind==="current";
    const labels=kind==="external"?["Lokal","Extern"]:["Früher","Aktuell"];
    const {rows,wide}=diff(text(a),text(b));
    const pairs=filePairs(a,b);
    el(detail,"h3",single?choice.title:labels.join(" → "));
    el(detail,"p",author(v)+" · "+stamp(v),"h74-meta");
    const lines=el(detail,"div","","h74-bar");
    const changed=rows.filter(r=>r.kind!=="=");
    if(single)el(lines,"span",word(rows.length,"Zeile","Zeilen"));
    else{
      el(lines,"span","− "+changed.filter(r=>r.kind==="−").length+" "+labels[0],"h74-minus");
      el(lines,"span","+ "+changed.filter(r=>r.kind==="+").length+" "+labels[1],"h74-plus");
    }
    if(wide)el(detail,"p","Große Änderung. Der abweichende Abschnitt wird als zusammenhängender Austausch gezeigt.");
    const table=el(detail,"div","","h74-lines");
    table.setAttribute("role","region");
    table.setAttribute("aria-label",single?"Versionstext":"Zeilenvergleich");
    table.tabIndex=0;
    table.style.setProperty("--line74",String(String(rows.length).length+1)+"ch");
    const more=button(detail,"Weitere Zeilen anzeigen",()=>paint(false));
    let only=changed.length>0,offset=0;
    function paint(reset){
      if(reset){offset=0;table.replaceChildren();table.scrollTop=0;}
      const view=only?changed:rows;
      const end=Math.min(view.length,offset+160);
      for(;offset<end;offset++){
        const {kind,value,left,right}=view[offset];
        const line=el(table,"div","",kind==="+"?"h74-plus":kind==="−"?"h74-minus":"");
        el(line,"span",single?"":String(left));
        el(line,"span",String(right));
        el(line,"strong",kind==="="?"":kind);
        const content=el(line,"code",value.replace(/[\r\n]+$/,"")||" ");
        if(kind!=="="&&(!/[\r\n]$/.test(value)||/\r/.test(value))){
          el(content,"small",value.endsWith("\r\n")?" CRLF":value.endsWith("\r")?" CR":" ohne Umbruch");
        }
      }
      if(!view.length)el(table,"p","Kein Text.");
      more.hidden=offset>=view.length;
      more.textContent="Weitere Zeilen anzeigen ("+offset+" / "+view.length+")";
    }
    if(!single&&!changed.length)el(lines,"span","Text unverändert");
    if(changed.length&&rows.length!==changed.length){
      const toggle=button(lines,"Alle Zeilen",()=>{
        only=!only;toggle.textContent=only?"Alle Zeilen":"Nur Änderungen";paint(true);
      });
    }
    paint(true);
    if(pairs.length){
      el(detail,"h4","Anhänge");
      const list=el(detail,"ul","","h74-files");
      for(const {file,kind:k} of pairs){
        const row=el(list,"li","",k==="+"?"h74-plus":k==="−"?"h74-minus":"");
        el(row,"span",k==="="?(single?"":"Beide"):k==="+"?"+ "+labels[1]:"− "+labels[0]);
        el(row,"bdi",safeLabel(file.name));
        el(row,"span",size(bytes(file)));
      }
    }
    if(!incoming&&!readonly&&kind==="older"&&typeof onRestore==="function"){
      const actions=el(detail,"div","","h74-actions");
      button(actions,"Diese Version wiederherstellen",()=>{
        if(actions.querySelector(".h74-review"))return;
        confirmAction(actions,"Als neue Version übernehmen",
          "Text und "+attachments(v)+" vom "+stamp(v)+" wiederherstellen? Der bisherige Stand bleibt im Verlauf.",
          ()=>onRestore(v));
      });
    }
  }
  for(const c of candidates){
    const item=c.button=button(timeline,"",()=>compare(c),"h74-item");
    el(item,"strong",c.title);el(item,"bdi",author(c.v));
    el(item,"time",stamp(c.v));el(item,"small",attachments(c.v));
  }
  compare(incoming?candidates[0]:candidates[1]||candidates[0]);

  if(readonly){
    feedback.textContent="Nur ansehen. Zum Ändern brauchst du Bearbeitungsrechte.";
    return;
  }
  if(!incoming||typeof onResolve!=="function")return;
  const conflict=el(root,"section","","h74-conflict");
  root.insertBefore(conflict,feedback);
  el(conflict,"h3","Konflikt lösen");
  el(conflict,"p","Wähle die lokale oder die externe Fassung mit ihren Anhängen. Zum Mischen kannst du den Text bearbeiten und Dateien einzeln auswählen.");
  const tabs=el(conflict,"div","","h74-bar");
  const custom=el(conflict,"div","","h74-custom");
  const label=el(custom,"label","Gemeinsamer Text");
  const editor=el(label,"textarea");editor.rows=7;
  const union=filePairs(current,incoming),chosen=[];
  const suggested=diff(text(current),text(incoming)).rows;
  const combined=suggested.map(({value},i)=>i&&!/[\n\r]$/.test(suggested[i-1].value)?"\n"+value:value).join("");
  editor.value=combined;
  el(custom,"p","Der Vorschlag enthält beide Varianten abweichender Zeilen. Prüfe doppelte Aussagen und die Reihenfolge.");
  const reserved=new Set();
  for(const {file,kind} of union){
    const suggestedName=availableName(file.name,reserved);
    reserved.add(key(suggestedName));
    const line=el(custom,"label","","h74-choice");
    const box=el(line,"input");box.type="checkbox";box.checked=true;
    const origin=kind==="="?"Beide":kind==="+"?"Extern":"Lokal";
    el(line,"span",origin+" · "+safeLabel(file.name)+" · "+size(bytes(file)));
    const input=el(line,"input");input.type="text";input.value=suggestedName;
    input.setAttribute("aria-label","Zielname für "+origin+" · "+safeLabel(file.name));
    chosen.push({box,input,file});
    box.onchange=()=>{input.disabled=!box.checked;update();};
    input.oninput=update;
  }
  const summary=el(conflict,"p","","h74-meta");
  const actions=el(conflict,"div","","h74-actions");
  let selection;
  function result(){
    if(selection==="custom")return {text:editor.value===combined.replace(/\r\n?/g,"\n")?combined:editor.value,
      files:chosen.filter(c=>c.box.checked).map(({file,input})=>({name:input.value,data:file.data}))};
    const selected=selection==="local"?current:incoming;
    return {text:text(selected),files:files(selected).map(f=>({name:f.name,data:f.data}))};
  }
  const resolve=button(actions,"Auswahl prüfen",()=>{
    if(!selection||actions.querySelector(".h74-review"))return;
    const snapshot=result();
    const selectedText=selection==="custom"?"Gemeinsamer Text":selection==="local"?"Lokaler Text":"Externer Text";
    confirmAction(actions,"Konflikt auflösen",selectedText+" · "+summary.textContent+" Als neue Version speichern?",()=>onResolve(snapshot));
  });
  const choices=[["local","Lokale Fassung"],["external","Externe Fassung"],["custom","Selbst kombinieren"]];
  function update(){
    actions.querySelector(".h74-review")?.remove();
    custom.hidden=selection!=="custom";
    for(const [i,b] of [...tabs.children].entries())b.setAttribute("aria-pressed",String(choices[i][0]===selection));
    resolve.disabled=true;
    if(!selection){summary.textContent="Noch keine Fassung ausgewählt.";return;}
    const next=result(),total=next.files.reduce((n,f)=>n+bytes(f),0);
    const omitted=union.length-next.files.length;
    summary.textContent=attachments(next)+" · "+size(total)+(omitted?" · "+omitted+" nicht übernommen.":".");
    if(next.files.length>10||total>2097152){
      summary.textContent+=" Wähle höchstens 10 Dateien mit insgesamt 2 MiB.";return;
    }
    const names=next.files.map(f=>key(f.name));
    if(names.some(n=>!n.trim())||new Set(names).size!==names.length||
       typeof teamValidFiles74==="function"&&!teamValidFiles74(next.files)){
      summary.textContent+=" Prüfe Dateinamen und doppelte Namen.";return;
    }
    resolve.disabled=false;
  }
  for(const [kind,title] of choices)button(tabs,title,()=>{selection=kind;update();});
  editor.oninput=update;
  update();
}
