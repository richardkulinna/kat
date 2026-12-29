function pdfReplies122(input){
  if(!Array.isArray(input))return [];
  const ids=new Set(),result=[];
  for(const reply of input){
    if(!reply||typeof reply.text!=="string"||!reply.text.trim())continue;
    const id=typeof reply.id==="string"&&reply.id&&!ids.has(reply.id)?reply.id:$e();
    result.push({id,author:pdfAuthor100(reply),text:reply.text,
      ...(typeof reply.parentId==="string"&&reply.parentId!==id&&{parentId:reply.parentId})});
    ids.add(id);
  }
  return result;
}
function attach122(doc,page,note,annotation){
  const ctx=doc.context,root=ctx.register(annotation);
  page.node.addAnnot(root);
  const replies=pdfReplies122(note.replies122);
  if(!replies.length)return;
  const refs=new Map();
  const {x,y,width,height}=annotation.lookup(oe.of("Rect")).asRectangle();
  for(const reply of replies){
    const value=ctx.obj({Type:"Annot",Subtype:"Text",Name:"Comment",
      Rect:[x,y+height-18,x+18,y+height],Contents:It.fromText(reply.text),
      T:It.fromText(reply.author||"Kulinna Toolkit"),NM:It.fromText("kt-reply-"+$e()),
      IRT:root,RT:"R",F:4});
    const ref=ctx.register(value);
    refs.set(reply.id,{ref,value});page.node.addAnnot(ref);
  }
  const parents=new Map(replies.map(r=>[r.id,r.parentId]));
  for(const {id,parentId} of replies){
    if(!refs.has(parentId))continue;
    let parent=parentId;
    const seen=new Set([id]);
    while(parent&&!seen.has(parent)){seen.add(parent);parent=parents.get(parent)}
    if(!parent)refs.get(id).value.set(oe.of("IRT"),refs.get(parentId).ref);
  }
}

// Coordinates in a PDF anchor refer to the unedited crop, including its
// intrinsic rotation. Editor-only rotation is applied later, by the viewer.
function textRuns122(items,styles,viewport){
  const runs=[];
  for(const item of items){
    if(!item.str?.trim()||!item.transform)continue;
    const [a,b,c,d,e,f]=item.transform;
    const [x,y]=viewport.convertToViewportPoint(e,f);
    const [bx,by]=viewport.convertToViewportPoint(e+a,f+b);
    const [cx,cy]=viewport.convertToViewportPoint(e+c,f+d);
    const style=styles[item.fontName];
    const angle=Math.atan2(by-y,bx-x)+(style?.vertical?Math.PI/2:0);
    const width=(style?.vertical?item.height:item.width)*viewport.scale;
    const h=Math.hypot(cx-x,cy-y);
    if(!(width>0&&h>0))continue;
    const turn=Ty(Math.round(angle*2/Math.PI)*90);
    runs.push({text:item.str,x,y,width,h,ux:Math.cos(angle),uy:Math.sin(angle),turn,
      family:style?.fontFamily||"sans-serif",rtl:item.dir==="rtl",eol:item.hasEOL,
      ascent:Math.min(.86,Math.max(.66,style?.ascent||.78)),W:viewport.width,H:viewport.height});
  }
  return runs;
}
let measure122;
function fraction122(run,index){
  if(index<=0)return run.rtl?1:0;
  if(index>=run.text.length)return run.rtl?0:1;
  const ctx=measure122??=document.createElement("canvas").getContext("2d");
  ctx.font="32px "+run.family;
  const full=ctx.measureText(run.text).width;
  const f=full?vu(ctx.measureText(run.text.slice(0,index)).width/full):index/run.text.length;
  return run.rtl?1-f:f;
}
function position122(run,f,up){
  return {x:vu((run.x+run.ux*run.width*f+run.uy*run.h*up)/run.W),
    y:vu((run.y+run.uy*run.width*f-run.ux*run.h*up)/run.H)};
}
function box122(run,a,b){
  const start=fraction122(run,a),end=fraction122(run,b);
  const corners=[start,end].flatMap(f=>[position122(run,f,run.ascent),position122(run,f,-.16)]);
  const x=corners.map(v=>v.x),y=corners.map(v=>v.y);
  return {x:Math.min(...x),y:Math.min(...y),width:Math.max(...x)-Math.min(...x),height:Math.max(...y)-Math.min(...y),turn:run.turn};
}
function quote122(annotation,dimensions,runs){
  const q=annotation.quadPoints;
  if(!q?.length)return "";
  const boxes=[];
  for(let i=0;i+7<q.length;i+=8){
    const points=[0,2,4,6].map(k=>HV(q[i+k],q[i+k+1],dimensions));
    const x=points.map(v=>v.x),y=points.map(v=>v.y);
    boxes.push({left:Math.min(...x),right:Math.max(...x),top:Math.min(...y),bottom:Math.max(...y)});
  }
  const parts=[];
  for(const run of runs){
    const whole=box122(run,0,run.text.length);
    const hits=boxes.filter(b=>b.left<whole.x+whole.width&&b.right>whole.x&&b.top<whole.y+whole.height&&b.bottom>whole.y);
    if(!hits.length)continue;
    let text="",start=0;
    for(const c of run.text){
      const end=start+c.length;
      const p=position122(run,(fraction122(run,start)+fraction122(run,end))/2,.3);
      if(hits.some(b=>p.x>=b.left&&p.x<=b.right&&p.y>=b.top&&p.y<=b.bottom))text+=c;
      start=end;
    }
    if(text.trim())parts.push(text.trim());
  }
  return parts.join(" ");
}
async function source122(input,signal){
  const imported=input instanceof File?await o7(input,signal):null;
  const entry=imported||input,reader=imported?.openedReader||new Tc();
  try{
    if(!imported)await reader.open(entry.file);
    const stored=imported?entry.review82:(await pdf82Review(entry)).rows;
    const rows=[];
    for(const row of Array.isArray(stored)?stored:[]){
      if(row?.anchorRemoved||typeof row?.text!=="string"||!row.text.trim())continue;
      const anchor=row.anchor;
      const page=Number.isInteger(anchor?.pdfSource)?entry.project.pages.findIndex(p=>p.source===anchor.pdfSource):anchor?.page;
      if(!entry.project.pages[page])continue;
      rows.push({text:row.text,author:pdfAuthor100(row),color:toolkitCommentColorChoice(row.color),
        quote:typeof anchor?.quote==="string"?anchor.quote:"",page,resolved:row.resolved===true,replies122:pdfReplies122(row.replies122)});
    }
    for(const [page,p] of entry.project.pages.entries()){
      signal.throwIfAborted();
      for(const mark of p.marks)if(mark.kind==="note"&&mark.text?.trim())
        rows.push({text:mark.text,quote:"",page,author:pdfAuthor100(mark),resolved:mark.resolved92===true,replies122:[]});
      const {dimensions,annotations}=await reader.pageInfo(p.source+1,true);
      const candidates=annotations.filter(a=>a.subtype!=="Popup");
      const parents=new Set(candidates.map(a=>a.inReplyTo).filter(Boolean));
      const notes=candidates.filter(a=>a.contentsObj?.str?.trim()||parents.has(a.id));
      const byId=new Map(notes.map(a=>[a.id,a]));
      const runs=notes.some(n=>n.quadPoints?.length)?await reader.runs122(p.source+1):[];
      const roots=new Map();
      for(const a of notes){
        if(a.inReplyTo||!["Highlight","Underline","StrikeOut","Squiggly","Text","FreeText","Ink"].includes(a.subtype))continue;
        if(a.subtype==="Text"&&p.nativeNotesLoaded&&!parents.has(a.id))continue;
        const row={text:a.contentsObj?.str?.trim()?a.contentsObj.str:"Markierung",author:pdfAuthor100({author:a.titleObj?.str}),quote:quote122(a,dimensions,runs),page,replies122:[]};
        rows.push(row);roots.set(a.id,row);
      }
      for(const a of notes){
        if(!a.inReplyTo)continue;
        const visited=new Set([a.id]);let parent=a.inReplyTo;
        while(!visited.has(parent)&&byId.get(parent)?.inReplyTo){
          visited.add(parent);parent=byId.get(parent).inReplyTo;
        }
        roots.get(parent)?.replies122.push({id:a.id,text:a.contentsObj?.str?.trim()?a.contentsObj.str:"Markierung",author:pdfAuthor100({author:a.titleObj?.str}),
          ...(a.inReplyTo!==parent&&{parentId:a.inReplyTo})});
      }
    }
    return rows;
  }finally{reader.close()}
}
async function target122(entry,signal,progress){
  const reader=new Tc(),runs=[];
  const fragments=[],bounds=[];
  let length=0;
  try{
    await reader.open(entry.file);
    for(const [page,model] of entry.project.pages.entries()){
      signal.throwIfAborted();
      const list=await reader.runs122(model.source+1);
      bounds.push({start:length});
      let offset=0,prior;
      for(const run of list){
        if(length&&!/\s$/u.test(fragments.at(-1))&&!/^\s/u.test(run.text)){
          const split=!prior||prior.eol||Math.hypot(run.x-prior.x-prior.width*prior.ux,run.y-prior.y-prior.width*prior.uy)>run.h*.15;
          if(split){fragments.push(" ");length++}
        }
        const start=length;
        fragments.push(run.text.replace(/\s/gu," "));
        length+=run.text.length;
        runs.push({run,page,model,start,end:length,offset});
        offset+=run.text.length;prior=run;
      }
      bounds[page].end=length;
      progress(page+1);
      if(page%10===9)await new Promise(r=>setTimeout(r,0));
    }
  }finally{reader.close()}
  return {text:fragments.join(""),runs,bounds,cache:new Map()};
}
function find122(index,query){
  if(index.cache.has(query))return index.cache.get(query);
  if(query.length>4096)return [];
  const words=query.trim().split(/\s+/u).filter(Boolean);
  if(!words.length)return [];
  const escaped=words.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
  const regex=new RegExp(escaped.join("\\s+"),"giu");
  const matches=[];
  let match;
  while((match=regex.exec(index.text))){
    const start=match.index,end=start+match[0].length;
    // The second occurrence may start inside the first one (ABAB in ABABAB).
    regex.lastIndex=start+(index.text.codePointAt(start)>65535?2:1);
    let left=0,right=index.runs.length;
    while(left<right){
      const mid=(left+right)>>1;
      if(index.runs[mid].end<=start)left=mid+1;else right=mid;
    }
    const parts=[];
    for(let i=left;i<index.runs.length;i++){
      const {run,page,model,start:pos,offset}=index.runs[i];
      if(pos>=end)break;
      const a=Math.max(0,start-pos),b=Math.min(run.text.length,end-pos);
      if(!run.text.slice(a,b).trim())continue;
      if(parts.at(-1)?.page!==page)parts.push({kind:"pdf-text",pdfSource:model.source,page,pageId:model.id,offset:offset+a,pdfBoxes:[]});
      parts.at(-1).pdfBoxes.push(box122(run,a,b));
    }
    if(!parts.length)continue;
    const p=parts[0],label=(parts.length===1?"Seite "+(p.page+1):"Seiten "+(p.page+1)+"–"+(parts.at(-1).page+1));
    const quote=match[0],prefix=index.text.slice(Math.max(start-40,index.bounds[p.page].start),start).trimStart(),
      suffix=index.text.slice(end,Math.min(end+40,index.bounds[parts.at(-1).page].end)).trimEnd();
    matches.push({label,context:prefix+"‹"+quote+"›"+suffix,anchor:{...p,quote,prefix,suffix,label:label+" · "+quote.slice(0,100),
      pdfPoint:{x:p.pdfBoxes[0].x,y:p.pdfBoxes[0].y},...(parts.length>1&&{pdfParts110:parts})}});
    if(matches.length>=40)break;
  }
  if(index.cache.size>150)index.cache.clear();
  index.cache.set(query,matches);
  return matches;
}
function openTransfer122(){
  const target=Be,scope=toolkitCommentScope("pdf"),opener=Pe("transfer122");
  if(!target||!scope)return;
  const revision=target.revision;
  const valid=()=>Be===target&&target.revision===revision&&toolkitCommentReviewCurrent(scope);
  const dlg=document.createElement("dialog");dlg.id="dialog122";
  dlg.setAttribute("aria-labelledby","title122");
  dlg.innerHTML=`
    <header><h2 id="title122">Kommentare übernehmen</h2><button aria-label="Schließen" data-close></button></header>
    <p data-target></p>
    <div data-open><input type="file" accept=".pdf,.kpdf,.kulinnapdf" hidden><button data-pick>Alte Fassung öffnen</button>
       <select aria-label="Offene Fassung auswählen" hidden><option value="">Offene Fassung wählen …</option></select></div>
    <p role="status"></p>
    <section hidden aria-label="Zuordnung prüfen"></section>
    <footer><button data-cancel>Abbrechen</button><button data-save disabled>Übernehmen</button></footer>`;
  const at=s=>dlg.querySelector(s),field=at("input"),opened=at("select"),pick=at("[data-pick]"),
    cancel=at("[data-cancel]"),close=at("[data-close]"),save=at("[data-save]"),status=at("[role=status]"),list=at("section");
  at("[data-target]").textContent="Ziel · "+target.project.title;
  close.append(kv("x"));save.prepend(kv("check"));pick.prepend(kv("folder-open"));cancel.prepend(kv("x"));
  const options=gm.filter(e=>e!==target&&e.file&&e.project);
  for(const entry of options)opened.add(new Option(entry.project.title,entry.id));
  opened.hidden=!options.length;
  const controllers=new AbortController(),{signal}=controllers;
  // PDF object IDs are renumbered when saved. Compare the reply structure
  // by its positions in the thread, keeping distinct discussions separate.
  const key=(row,a=row.anchor)=>{
    const replies=Array.isArray(row.replies122)?row.replies122:[];
    const positions=new Map(replies.map((reply,i)=>[reply.id,i]));
    const thread=replies.map(reply=>[reply.text,reply.author||"",positions.get(reply.parentId)??-1]);
    return JSON.stringify([row.text,row.author||"",a?.pdfSource,a?.offset,a?.quote,thread]);
  };
  let records=[],busy=false,committing=false;
  function refresh(){
    const n=records.filter(r=>r.chosen).length;
    save.disabled=!n||busy;
    status.textContent=n+" von "+records.length+" ausgewählt · Nur bestätigte Fundstellen werden übernommen.";
  }
  function card(row,index,known){
    const result={row,chosen:null};records.push(result);
    const block=Po("article"),message=Po("strong",row.text);
    const meta=Po("small",[row.author,"Bisher Seite "+(row.page+1),row.resolved?"Erledigt":null].filter(Boolean).join(" · "));
    block.append(message,meta);
    if(row.quote)block.append(Po("p","„"+row.quote+"“"));
    if(row.replies122?.length){
      const thread=Po("details");
      thread.append(Po("summary",row.replies122.length===1?"1 Antwort":row.replies122.length+" Antworten"));
      for(const r of row.replies122)thread.append(Po("p",[r.author,r.text].filter(Boolean).join(" · ")));
      block.append(thread);
    }
    const label=Po("label",""),reason=Po("span"),choice=Po("select"),info=Po("small");
    choice.setAttribute("aria-label","Ziel für "+row.text.slice(0,120));
    label.append(reason,choice);
    const revise=Po("details"),form=Po("form"),input=Po("input"),find=Po("button","Suchen");
    input.type="search";input.placeholder="Text der neuen Fassung";input.setAttribute("aria-label","Neue Textstelle");
    input.maxLength=512;find.type="submit";find.prepend(kv("search"));
    form.append(input,find);revise.append(Po("summary","Andere Textstelle suchen"),form);
    function render(query,initial){
      const matches=find122(index,query);
      choice.replaceChildren(new Option("Überspringen",""));
      let eligible=0;
      for(const [i,m] of matches.entries()){
        const opt=new Option(m.label+" · "+m.context,i);
        opt.disabled=known.has(key(row,m.anchor));
        if(!opt.disabled)eligible++;else opt.text="Bereits vorhanden · "+opt.text;
        choice.add(opt);
      }
      const clear=matches.length===1&&initial&&row.quote.trim().length>=4&&row.quote.length<512;
      reason.textContent=!matches.length?"Kein eindeutiger Textbezug":!eligible?"Bereits vorhanden":
        clear?"Eindeutige Fundstelle":(matches.length===40?"Mindestens ":"")+matches.length+
        (matches.length===1?" Treffer · Bitte bestätigen":" Treffer · Bitte auswählen");
      choice.disabled=!eligible;
      choice.value=clear&&eligible?"0":"";
      choice.onchange=()=>{
        result.chosen=choice.value===""?null:matches[Number(choice.value)].anchor;
        info.replaceChildren();
        if(result.chosen)info.append(result.chosen.prefix,Po("mark",result.chosen.quote),result.chosen.suffix);
        info.hidden=!result.chosen;
        refresh();
      };
      choice.onchange();
      if(!matches.length)revise.open=true;
    }
    form.onsubmit=e=>{e.preventDefault();render(input.value,false);choice.focus()};
    block.append(label,info,revise);list.append(block);
    render(row.quote,true);
  }
  async function load(input){
    if(!input||busy||committing)return;
    busy=pick.disabled=opened.disabled=save.disabled=true;
    list.hidden=true;list.replaceChildren();records=[];
    status.textContent="Kommentare lesen …";
    try{
      const rows=await source122(input,signal);
      signal.throwIfAborted();
      if(!rows.length){status.textContent="In dieser Fassung wurden keine Kommentare gefunden.";return}
      if(!valid())throw Error("Ziel geändert");
      const known=new Set((await pdf82Review(target)).rows.map(row=>key(row)));
      const index=await target122(target,signal,n=>status.textContent="Ziel vergleichen · Seite "+n+" von "+target.project.pages.length);
      let next=0;
      const more=Po("button");
      more.type="button";
      more.onclick=()=>{
        more.remove();
        const end=Math.min(next+20,rows.length);
        while(next<end)card(rows[next++],index,known);
        if(next<rows.length){
          more.textContent="Weitere anzeigen ("+(rows.length-next)+" verbleibend)";
          list.append(more);
        }
      };
      signal.throwIfAborted();
      more.onclick();
      list.hidden=false;list.scrollTop=0;
      at("[data-target]").textContent=(input.name||input.project.title)+" → "+target.project.title;
    }catch(error){
      if(!signal.aborted)status.textContent="Die Fassung konnte nicht verglichen werden. Prüfe die Datei und öffne sie erneut.";
      list.hidden=true;records=[];
    }finally{
      busy=pick.disabled=opened.disabled=false;
      if(records.length)refresh();
    }
  }
  pick.onclick=()=>field.click();
  field.onchange=()=>{const file=field.files?.[0];field.value="";opened.value="";load(file)};
  opened.onchange=()=>load(options.find(e=>e.id===opened.value));
  close.onclick=cancel.onclick=()=>{if(!committing){controllers.abort();dlg.close()}};
  dlg.oncancel=e=>{if(committing)e.preventDefault()};
  dlg.onclose=()=>{controllers.abort();dlg.remove();opener.setAttribute("aria-expanded","false");opener.focus({preventScroll:true})};
  save.onclick=async()=>{
    if(committing||busy||!records.some(r=>r.chosen))return;
    if(!valid()){status.textContent="Die Zielfassung wurde geändert. Starte den Vergleich erneut.";save.disabled=true;return}
    committing=save.disabled=cancel.disabled=close.disabled=pick.disabled=opened.disabled=list.inert=true;
    let count=0;
    try{
      await toolkitCommentUpdate(scope,previous=>{
        const seen=new Set(previous.map(row=>key(row))),next=previous.slice();
        for(const {row,chosen} of records){
          if(!chosen||seen.has(key(row,chosen)))continue;
          seen.add(key(row,chosen));
          next.push({id:$e(),text:row.text,color:toolkitCommentColorChoice(row.color),author:pdfAuthor100(row),
            resolved:!!row.resolved,anchor:chosen,replies122:row.replies122,created:Date.now(),modified:Date.now()});
          count++;
        }
        return next;
      },valid);
      dlg.close();Bn(count===1?"1 Kommentar übernommen.":count+" Kommentare übernommen.");
    }catch{status.textContent="Nichts übernommen. Prüfe die Zielfassung und versuche es erneut."}
    finally{committing=save.disabled=cancel.disabled=close.disabled=pick.disabled=opened.disabled=list.inert=false}
  };
  status.textContent="Wähle die bisherige PDF- oder KPDF-Datei. Deine alte Fassung bleibt unverändert.";
  document.body.append(dlg);opener.setAttribute("aria-expanded","true");dlg.showModal();
}
