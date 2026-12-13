"""Portable, geometrically anchored PDF reviews and self-contained .kpdf archives."""


def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'Unexpected PDF anchor {old[:80]}')
        bundle = bundle.replace(old, new, 1)

    edit("function pdf81Selection(range,layer){", """function pdf81Selection(range,layer,collect=false){""")
    edit('  const vertical=Number(Be.project.pages[Number(frame.dataset.pdf77)]?.rotation)%180!==0;', '''
  const model=Be.project.pages[Number(frame.dataset.pdf77)], boxes=[];
  const vertical=Ty((Be.dimensions[model.source]?.rotation||0)+model.rotation)%180!==0;''')
    edit('      const strip=document.createElement("i");', '''
      const u=(x-page.left)/page.width,v=(y-page.top)/page.height;
      const first=a7(vu(u),vu(v),model.rotation),last=a7(vu(u+w/page.width),vu(v+h/page.height),model.rotation);
      boxes.push({x:Math.min(first.x,last.x),y:Math.min(first.y,last.y),
        width:Math.abs(first.x-last.x),height:Math.abs(first.y-last.y)});
      if(collect)continue;
      const strip=document.createElement("i");''')
    edit("  if(overlay.childElementCount){", '''  if(collect)return boxes;
  overlay.pdf82Boxes=boxes;overlay.pdf82Range=range.cloneRange();
  if(overlay.childElementCount){''')
    edit('    const box=layer.getBoundingClientRect(),hit=selection.range.getClientRects()[0];', '''
    const frame=layer.closest(".pdf-sheet-frame"),page=Number(frame.dataset.pdf77);
    const model=Be.project.pages[page];
    if(!model)return null;
    const overlay=frame.querySelector(".pdf81-selection"),prior=overlay?.pdf82Range;
    const boxes=prior&&selection.range.compareBoundaryPoints(Range.START_TO_START,prior)===0&&
      selection.range.compareBoundaryPoints(Range.END_TO_END,prior)===0?overlay.pdf82Boxes:pdf81Selection(selection.range,layer,true);
    const box=layer.getBoundingClientRect(),hit=selection.range.getClientRects()[0];''')
    edit('Di().rotation):null;\n    return anchor ? {...anchor, pdfPoint:point, pdfSource:Di()?.source, page: Be.page, pageId: Di()?.id, label: `Seite ${Be.page + 1} · ${anchor.label}`}', '''model.rotation):null;
    return anchor ? {...anchor, pdfPoint:point, pdfBoxes:boxes, pdfSource:model.source, page, pageId:model.id, label: `Seite ${page + 1} · ${anchor.label}`}''')
    # A range annotation's quad order is top-left, top-right, bottom-left,
    # bottom-right (Acrobat convention). z3 maps crop origin + native rotation.
    edit("function bTt(t,e,n,r){",r'''
function pdf82Annotation(doc,page,note,crop){
  const quads=[];
  for(const b of note.boxes||[]){
    if(![b.x,b.y,b.width,b.height].every(Number.isFinite))continue;
    const l=vu(b.x),t=vu(b.y),r=vu(b.x+b.width),d=vu(b.y+b.height);
    if(l>=r||t>=d)continue;
    for(const [x,y] of [[l,t],[r,t],[l,d],[r,d]]){
      const p=z3(x,y,crop);
      quads.push(p.x,p.y);
    }
  }
  if(!quads.length)return bTt(doc,page,note,crop);
  let left=Infinity,top=-Infinity,right=-Infinity,bottom=Infinity;
  for(let i=0;i<quads.length;i+=2){
    left=Math.min(left,quads[i]);right=Math.max(right,quads[i]);
    bottom=Math.min(bottom,quads[i+1]);top=Math.max(top,quads[i+1]);
  }
  const ctx=doc.context,color=Gqe(note.color);
  const ops=["q /G gs "+color.join(" ")+" rg"];
  for(let i=0;i<quads.length;i+=8){
    for(const j of [0,2,6,4])ops.push((quads[i+j]-left).toFixed(4)+" "+
      (quads[i+j+1]-bottom).toFixed(4)+(j?" l":" m"));
    ops.push("h f");
  }
  ops.push("Q");
  const appearance=ctx.flateStream(ops.join("\n"),{Type:"XObject",Subtype:"Form",
    BBox:[0,0,right-left,top-bottom],Resources:{ExtGState:{G:{Type:"ExtGState",ca:.32,BM:"Multiply"}}}});
  const dict=ctx.obj({Type:"Annot",Subtype:"Highlight",Rect:[left,bottom,right,top],
    QuadPoints:quads,Contents:It.fromText(note.text),T:It.fromText(note.author||"Kulinna Toolkit"),
    NM:It.fromText(note.id),Subj:It.fromText("Kommentar"),C:color,CA:.32,F:4,
    AP:{N:ctx.register(appearance)}});
  page.node.addAnnot(ctx.register(dict));
}
function bTt(t,e,n,r){''')
    edit('bTt(s,f,note,w);','pdf82Annotation(s,f,note,w);')
    edit('list.push({id,kind:"note",text:row.text,color:"#0c7ffb",','''list.push({id,kind:"note",text:row.text,color:"#0c7ffb",
      boxes:a.kind==="pdf-mark"&&mark.kind==="highlight"?[mark]:a.pdfBoxes,''')
    edit('  document.dispatchEvent(new CustomEvent("kulinna:comments", {detail: scope.key}));','''  if(scope.area==="pdf" && !scope.importing82){
    const entry=gm.find(item=>item.id===scope.id);
    if(entry){entry.revision=++PY;if(entry===Be)Bs();yv();}
  }
  document.dispatchEvent(new CustomEvent("kulinna:comments", {detail: scope.key}));''')
    # Keep project.json and original.pdf compatible with older Toolkit versions.
    # A plain UTF-8 companion makes discussion accessible to text-only tools.
    edit('async function Vqe(t,e){let n=op(JSON.stringify(t));if(e.size+n.length+512',r'''
function pdf82Key(id){
  return "document-comments:v1:"+(toolkitIsolationPrefix()||"shared")+":pdf:"+encodeURIComponent(id);
}
async function pdf82Review(entry,includeOriginal=false){
  const stored=entry.id?await Br("decks",pdf82Key(entry.id)):null;
  const rows=(Array.isArray(stored)?stored:[]).filter(r=>r?.text?.trim()&&
    ["pdf-text","pdf-mark"].includes(r.anchor?.kind)&&!r.anchorRemoved);
  // Scanning source pages is reserved for explicit TXT export. Background
  // saves keep original.pdf verbatim and never launch a second PDF reader.
  const sourceNotes=new Map();
  if(includeOriginal){
    const reader=new Tc();
    try{
      await reader.open(entry.file);
      for(const page of entry.project.pages){
        const {annotations}=await reader.pageInfo(page.source+1,true);
        const notes=annotations.filter(note=>note.contentsObj?.str?.trim()&&
          (["Highlight","StrikeOut","Underline","Squiggly","FreeText","Ink"].includes(note.subtype)
          ||note.subtype==="Text"&&!page.nativeNotesLoaded));
        sourceNotes.set(page.source,notes);
      }
    }finally{reader.close()}
  }
  const lines=["PDF-Kommentare · "+entry.project.title,""];
  entry.project.pages.forEach((page,index)=>{
    const add=(text,quote,resolved)=>lines.push("Seite "+(index+1)+(resolved?" (erledigt)":""),
      ...(quote?["Textstelle: "+quote]:[]),"Kommentar: "+text,"");
    for(const mark of page.marks)if(mark.kind==="note")add(mark.text);
    for(const note of sourceNotes.get(page.source)||[])add(note.contentsObj.str);
    for(const row of rows){
      const a=row.anchor;
      if(a.pageId?page.id===a.pageId:Number.isInteger(a.pdfSource)?page.source===a.pdfSource:index===a.page)
        add(row.text,a.quote||a.label,row.resolved);
    }
  });
  return {rows,text:lines.join("\n")};
}
async function Vqe(t,e){let n=op(JSON.stringify(t)),report=t.reviewText?op(t.reviewText):null;if(e.size+n.length+(report?.length||0)+1024''')
    edit('a.add(s),s.push(n,!0);let l=new ore("original.pdf");','''if(report){const file=new ore("Kommentare.txt");a.add(file);file.push(report,true)}
a.add(s),s.push(n,!0);let l=new ore("original.pdf");''')
    edit('await Xqe(e.project,e.file)', '''await (async()=>{
      const snapshot={...e,project:NY(e.project)},review=await pdf82Review(snapshot);
      return Xqe({...snapshot.project,reviewComments:review.rows,reviewText:review.text},snapshot.file);
    })()''')
    edit('file:t,dimensions:[],openedReader:r}', 'file:t,dimensions:[],openedReader:r,review82:n?.reviewComments}')
    edit(',BY({...r,sourceFilename:t.name},true,{restoreId});',r''';
    const id82=restoreId??$e(),input82=r.review82;
    delete r.review82;
    if(Array.isArray(input82)){
      const imported=[];
      for(const row of input82){
        const a=row?.anchor;
        if(!a||!["pdf-text","pdf-mark"].includes(a.kind)||typeof row.text!=="string"||!row.text.trim())continue;
        const page=Number.isInteger(a.pdfSource)?r.project.pages.findIndex(p=>p.source===a.pdfSource):a.page;
        const model=r.project.pages[page];
        if(!Number.isInteger(page)||!model)continue;
        const anchor={kind:a.kind,page,pdfSource:model.source,label:String(a.label||"Kommentar").slice(0,200)};
        if(a.kind==="pdf-text"){
          if(typeof a.quote!=="string"||!Number.isInteger(a.offset))continue;
          Object.assign(anchor,{quote:a.quote.slice(0,512),offset:a.offset,prefix:String(a.prefix||"").slice(-45),
            suffix:String(a.suffix||"").slice(0,45),repeated:a.repeated===true,
            pdfBoxes:Array.isArray(a.pdfBoxes)?a.pdfBoxes.filter(b=>b&&[b.x,b.y,b.width,b.height].every(Number.isFinite)):[]});
          if(Number.isFinite(a.pdfPoint?.x)&&Number.isFinite(a.pdfPoint.y))
            anchor.pdfPoint={x:vu(a.pdfPoint.x),y:vu(a.pdfPoint.y)};
        }else{
          if(!model.marks.some(m=>m.id===a.markId))continue;
          anchor.markId=a.markId;
        }
        imported.push({id:$e(),text:row.text,anchor,color:toolkitCommentColorChoice(row.color),
          resolved:row.resolved===true,created:Number(row.created)||Date.now(),modified:Number(row.modified)||Date.now()});
      }
      if(imported.length)await toolkitCommentUpdate({key:pdf82Key(id82),area:"pdf",id:id82,importing82:true},
        prev=>prev.length?prev:imported);
    }
    if(n.signal.aborted){r.openedReader.close();n.signal.throwIfAborted()}
    BY({...r,sourceFilename:t.name},true,{restoreId:id82});''')
    edit('workspace:"pdf",id:t.id,title:n,formats:{kpdf:','''workspace:"pdf",id:t.id,title:n,formats:{
      ...(mode==="export"?{txt:{label:"Kommentare mit Textstellen für KI und Texteditoren",
        type:"text/plain;charset=utf-8",write:async()=>new Blob([(await pdf82Review({...t,project:NY(t.project)},true)).text],{type:"text/plain;charset=utf-8"})}}:{}),
      kpdf:''')
    return header,bundle
