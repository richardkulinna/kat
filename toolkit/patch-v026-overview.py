import json
from pathlib import Path


def apply(header, bundle):
    """Update the app overview markup and adapt the existing document library."""
    root = Path(__file__).parent

    def replace_one(source, old, new):
        if source.count(old) != 1:
            raise ValueError(f"Expected one overview integration anchor: {old[:120]}")
        return source.replace(old, new, 1)

    styles = ("toolkit-v026-overview.css", "toolkit-v027-template-previews.css")
    scripts = ("toolkit-v026-overview.js", "toolkit-v027-template-previews.js",
               "toolkit-v040-template-content.js", "toolkit-v041-present-templates.js")
    header = replace_one(header, '</style>', '\n'.join((root / file).read_text() for file in styles) + '</style>')
    bundle = replace_one(bundle, 'var va=t=>document.getElementById(t),yct=',
        '\n'.join((root / file).read_text() for file in scripts) + '\nvar va=t=>document.getElementById(t),yct=')

    base = header.index('<section id="app-overview"')
    end = header.index('<dialog id="template-library"', base)
    overview = header[base:end]
    overview = replace_one(overview, 'data-ui-icon="plus">Neu erstellen</button>', 'data-ui-icon="plus">Leeres Dokument</button>')
    overview = replace_one(overview,
        '<button type="button" id="overview-editor" data-ui-icon="arrow-up-right">Zum Editor</button>',
        '<button type="button" id="overview-template-toggle" data-ui-icon="layout-template" popovertarget="overview-template-popover" aria-expanded="false" aria-controls="overview-template-popover">Vorlage nutzen</button>')
    overview = replace_one(overview, '<ul id="overview-list"></ul>',
        '<div id="overview-file-head" class="toolkit-work-file-head" hidden aria-hidden="true"><span>Name</span><span>Status</span><span>Speicherort</span><span>Letzter Zugriff</span><span>Größe</span></div>\n        <div class="overview-work-scroll" tabindex="0" aria-label="Dokumentliste"><ul id="overview-list"></ul></div>')
    overview = replace_one(overview, '<h2>Meine Arbeit</h2>',
        '''<div class="toolkit-overview-work-header">
          <h2>Meine Arbeit</h2>
          <label for="overview-document-search">Dokumentname</label>
          <input id="overview-document-search" type="search" placeholder="Dokument suchen" aria-controls="overview-list">
        </div>''')
    aside = overview.index('      <aside class="overview-templates"')
    aside_end = overview.index('</aside>', aside) + len('</aside>')
    overview = overview[:aside] + overview[aside_end:]
    feature_head = overview.index('      <header><h2 id="overview-features-title"')
    feature_head_end = overview.index('</header>', feature_head) + len('</header>')
    overview = overview[:feature_head] + '      <h2 id="overview-features-title">Funktionen entdecken</h2>' + overview[feature_head_end:]
    overview += '''<div id="overview-template-popover" popover="auto" aria-label="Vorlagen">
  <div id="overview-template-preview" aria-hidden="true" inert hidden>
    <h3></h3>
    <div class="toolkit-preview-media"></div>
  </div>
  <div id="overview-template-menu">
    <ul id="overview-template-options"></ul>
    <div id="overview-template-custom">
      <strong>Eigene Vorlagen</strong>
      <ul id="overview-saved-templates"></ul>
    </div>
    <button type="button" id="overview-template-browse" data-ui-icon="layout-grid">Alle Vorlagen</button>
  </div>
</div>

'''
    header = header[:base] + overview + header[end:]

    start = header.index('<section id="invoice-workspace"')
    end = header.index('<div id="toolkit-feedback"', start)
    invoice = header[start:end]
    invoice = replace_one(invoice, '<div class="toolkit-inline-actions">', '<div class="toolkit-inline-actions toolkit-invoice-overview-actions">')
    invoice = replace_one(invoice, 'data-ui-icon="plus">Neue Rechnung</button>',
        '''data-ui-icon="plus" class="overview-primary">Leeres Dokument</button>
          <button type="button" id="invoice-open" data-ui-icon="folder-open">Datei öffnen</button>
          <button type="button" id="invoice-template-toggle" data-ui-icon="layout-template" popovertarget="overview-template-popover" aria-expanded="false" aria-controls="overview-template-popover">Vorlage nutzen</button>
          <input type="file" id="invoice-open-file" accept=".krech,.kinvoice" hidden>''')
    for identifier, details in (("invoice-backup","archive"),("invoice-restore","rotate-ccw")):
        old_start = invoice.index(f'          <button type="button" id="{identifier}"')
        old_end = invoice.index('</button>', old_start) + len('</button>')
        invoice = invoice[:old_start] + invoice[old_end + 1:]
    tools = '''<div class="toolkit-invoice-library-header">
          <h2 id="invoice-list-heading">Meine Arbeit</h2>
          <div class="toolkit-inline-actions">
            <button type="button" id="invoice-backup" data-ui-icon="archive">Archiv sichern</button>
            <button type="button" id="invoice-restore" data-ui-icon="rotate-ccw">Archiv laden</button>
          </div>
        </div>'''
    invoice = replace_one(invoice, '<h2 id="invoice-list-heading">Ausgangsrechnungen</h2>', tools)
    invoice = replace_one(invoice,
        '<p>Rechnungen und Zahlungsnachweise werden in diesem Browser gespeichert. Ausgegeben wird eine PDF-Rechnung.</p>', "")
    invoice = replace_one(invoice, '<ul class="home-document-list" id="invoice-list"></ul>',
        '<div class="overview-work-scroll" tabindex="0" aria-label="Rechnungsliste"><ul class="home-document-list" id="invoice-list"></ul></div>')
    invoice = replace_one(invoice, '<section id="invoice-editor"',
        '''<section id="invoice-overview-features" aria-labelledby="invoice-overview-features-title">
        <h2 id="invoice-overview-features-title">Funktionen entdecken</h2>
        <div class="overview-feature-rail"></div>
      </section>
      <section id="invoice-editor"''')
    header = header[:start] + invoice + header[end:]

    bundle = replace_one(bundle, 'k=wet(Vo("overview-features"),a)', 'k=area=>toolkitExampleCards(area,Vo("overview-features"),{command:a})')
    start = bundle.index('Vo("overview-new").lastChild.textContent=')
    end = bundle.index('c.accept=Vo(Pet[L])', start)
    bundle = bundle[:start] + bundle[end:]
    bundle = replace_one(bundle, 'Vo("overview-editor").onclick=()=>r(d),', '')
    start = bundle.index('Vo("overview-template").onclick=v(async()=>')
    end = bundle.index('Vo("overview-checkpoint").onclick=', start)
    bundle = bundle[:start] + bundle[end:]
    bundle = replace_one(bundle,
        'va("overview-featured-template").onclick=t=>VY(Q0.area,t.currentTarget.dataset.previewId);va("overview-gallery").onclick=()=>VY(Q0.area);',
        '')
    bundle = replace_one(bundle,
        'function H(L){if(toolkitGuardWorkspaceChange(()=>H(L)))return;d=L,h="recent",',
        'function H(L){if(L==="references"){r(L);return}if(toolkitGuardWorkspaceChange(()=>H(L)))return;d=L,h="recent",')
    bundle = replace_one(bundle,
        'e==="home"||e==="invoice"?wm(e):Q0.show(e)',
        'e==="home"||e==="invoice"||e==="references"?wm(e):Q0.show(e)')
    bundle = replace_one(bundle,
        'function Iqe({catalog:t,openTemplate:e}){let n=',
        'function Iqe({catalog:t,openTemplate:e}){t={...t,references:{...t.references,name:"Quellenimporte"}};let n=')
    bundle = replace_one(bundle, r'r.append("Aus Vorlage\u2026"),r.onclick=()=>VY(t)',
        r'r.append(t==="references"?"Quellenimporte\u2026":"Aus Vorlage\u2026"),r.onclick=()=>VY(t)')
    bundle = replace_one(bundle, 'let le=PV[I+"/"+L.id];if(le){let ne=document.createElement("img");ne.alt="",ne.loading="lazy",ne.src=le,Q.append(ne)}',
        'x.add(toolkitGalleryPreview(Q,I,L,k.signal));')
    bundle = replace_one(bundle,
        'I==="motion"&&x.add(Qje(Q,()=>L.project(null),k.signal)),Q.onclick',
        'Q.onclick')
    bundle = replace_one(bundle, 's("standard-note").textContent=P.standardNote||',
        's("standard-note").textContent=M==="references"?"Dieses Paket importiert bibliografische Datensätze. Der Zitierstil im Zieldokument bestimmt die Darstellung.":P.standardNote||')
    bundle = replace_one(bundle,
        'y=()=>p.filter(L=>L.workspace===d&&L.blob instanceof Blob),A="";',
        'y=()=>p.filter(L=>L.workspace===d&&L.blob instanceof Blob),A="",locations=new Map();')
    bundle = replace_one(bundle, 'q.append(_),q}));let le=[];',
        'q.append(_),toolkitRememberSavedTemplate(q.firstElementChild,J),q}));let le=[];')
    bundle = replace_one(bundle,
        'async function P(L){await Tet(L.id)',
        '''function fileRow(L,V,Q,X){return toolkitWorkspaceFileRow(M(L,"",Q,X),V)}
function archiveMetadata(record){return {status:"Abgelegt",location:p.find(item=>item.kind==="folder"&&item.id===record.folder)?.name??"Lokale Ablage",date:record.modified,dateLabel:"Geändert",bytes:record.blob?.size}}
function sessionMetadata(record){return {status:I(record)+(record.dirty?", geändert":""),location:"Arbeitsstände",date:record.updated,dateLabel:"Gesichert"}}
async function P(L){await Tet(L.id)''')
    bundle = replace_one(bundle, 'let le=[];if(h==="recent"){le=Q.map(',
        'const recentDates=new Map(vr("overview.recents",[]));let le=[];if(h==="recent"){le=Q.map(')
    bundle = replace_one(bundle,
        r'let ne=M(_.title,_.dirty?"Ge\xF6ffnet \xB7 Ge\xE4ndert":"Ge\xF6ffnet","file-text",()=>Fm(_,t,n));',
        '''const location=locations.get(_.documentKey);
let ne=fileRow(_.title,{status:_.dirty?"Ungespeichert":"Geöffnet",location:location?.path??(location?.nativeFileId?"Lokale Datei":_.nativeWindow?"Anderes Fenster":"Arbeitsbereich"),date:recentDates.get(d+":"+_.id),dateLabel:"Letzter Zugriff"},"file-text",()=>Fm(_,t,n));''')
    bundle = replace_one(bundle,
        r'M(_.title,I(_)+" \xB7 "+IG.format(_.updated),"history",()=>P(_))',
        'fileRow(_.title,sessionMetadata(_),"history",()=>P(_))')
    bundle = replace_one(bundle,
        r'M(_.title,"Ablage \xB7 "+IG.format(_.modified),"archive",()=>T(_))',
        'fileRow(_.title,archiveMetadata(_),"archive",()=>T(_))')
    bundle = replace_one(bundle,
        r'M(J.title,I(J)+" \xB7 "+IG.format(J.updated)+(J.dirty?" \xB7 Mit \xC4nderungen":""),"history",()=>P(J))',
        'fileRow(J.title,sessionMetadata(J),"history",()=>P(J))')
    bundle = replace_one(bundle,
        r'let q=p.find(ne=>ne.kind==="folder"&&ne.id===J.folder)?.name??"Ohne Ordner",_=M(J.title,q+" \xB7 "+IG.format(J.modified),"file-text",()=>T(J));',
        'let _=fileRow(J.title,archiveMetadata(J),"file-text",()=>T(J));')
    bundle = replace_one(bundle, 'if(!le.length){let J=fk("li");J.className="overview-empty"',
        '''const query=Vo("overview-document-search").value.trim().toLocaleLowerCase("de");
if(query)le=le.filter(row=>{const name=row.querySelector(".toolkit-work-file-name");return (name?.dataset.filename??name?.textContent??"").toLocaleLowerCase("de").includes(query)});
const columnHead=Vo("overview-file-head");
columnHead.hidden=!le.length;
columnHead.children[3].textContent=h==="recent"?"Datum":h==="sessions"?"Gesichert":"Geändert";
if(!le.length){let J=fk("li");J.className="overview-empty"''')
    bundle = replace_one(bundle, 'let q=h==="recent"?["Noch keine zuletzt verwendeten Dateien",',
        'let q=query?["Keine passenden Dokumente","Suche nach einem anderen Dokumentnamen."]:h==="recent"?["Noch keine zuletzt verwendeten Dateien",')
    bundle = replace_one(bundle, 'return u.forEach(L=>L.onclick=()=>{h=L.dataset.libraryView,b(""),B()}),',
        'return Vo("overview-document-search").addEventListener("input",B),u.forEach(L=>L.onclick=()=>{h=L.dataset.libraryView,b(""),B()}),')
    bundle = replace_one(bundle,
        'let L=++f,V=d,[Q,X]=await Promise.allSettled([Br("documents"),Eet(V)]);L!==f||V!==d||(p=Q.value??[],',
        '''let L=++f,V=d,[Q,X,stored]=await Promise.allSettled([Br("documents"),Eet(V),
  Promise.all(j().filter(record=>!record.nativeWindow).map(async record=>[record.documentKey, await Br("fileLocations",toolkitDocumentKey(V,record.id)).catch(()=>null)]))]);
L!==f||V!==d||(locations=new Map(stored.value??[]),p=Q.value??[],''')
    bundle = replace_one(bundle, 's.hidden=!1,document.body.dataset.overview=L;',
        's.hidden=!1,locations=new Map(),Vo("overview-document-search").value="",document.body.dataset.overview=L;')
    bundle = replace_one(bundle, 'installToolkitOverviewScenes();', 'installToolkitOverviewScenes();installToolkitWorkspaceOverview((area,id)=>VY(area,id));')
    bundle = replace_one(bundle, 'o=ze.aspect,a,s=ze){let[l,c]=Xh[o];', 'o=ze.aspect,a,s=ze,watermarked=true){let[l,c]=Xh[o];')
    bundle = replace_one(bundle, 'jb(t,"slides",{live:!0}),e.footer', 'watermarked&&jb(t,"slides",{live:!0}),e.footer')
    bundle = replace_one(bundle,
        'function gqe(t,e,n,r){let i=e.objects.some(o=>["citation","bibliography"].includes(o.type));ih(t,e,i?z6(r):null,!1,!1,n,void 0,r)}',
        'function gqe(t,e,n,r,watermarked=true){let i=e.objects.some(o=>["citation","bibliography"].includes(o.type));ih(t,e,i?z6(r):null,!1,!1,n,void 0,r,watermarked)}')
    bundle = replace_one(bundle, 'function wqe(t,e,n){', 'function wqe(t,e,n,watermarked=true){')
    bundle = replace_one(bundle, 'return gqe(r,t.slides[i],t.aspect,t),t.slides.length',
        'return gqe(r,t.slides[i],t.aspect,t,watermarked),t.slides.length')
    bundle = replace_one(bundle, 'return wqe(nje(t,e),n,r)', 'return wqe(nje(t,e),n,r,false)')
    bundle = replace_one(bundle, 'function bqe(t,e,n=0){', 'function bqe(t,e,n=0,watermarked=true){')
    bundle = replace_one(bundle, 'return wqe(i,e,n)}async function jV(){let t=await oje(Gn(),gqe);',
        'return wqe(i,e,n,watermarked)}async function jV(){let t=await oje(Gn(),(surface,slide,aspect,deck)=>gqe(surface,slide,aspect,deck,false));')
    bundle = replace_one(bundle, 'function HGt(t,e,n){', 'function HGt(t,e,n,templatePreview=false){')
    bundle = replace_one(bundle,
        'try{let s=i.project.pages[0];if(s.rotation||s.marks.length){let c=await H3({...i,project:{...i.project,pages:[s]}},{collectNotes:!0,appendSources:!1});n.throwIfAborted(),await o.open(new Blob([c],{type:"application/pdf"}))}',
        '''try{let s=i.project.pages[0];let file=i.file;
if(s.rotation||s.marks.length){file=new Blob([await H3({...i,project:{...i.project,pages:[s]}},{collectNotes:!0,appendSources:!1})],{type:"application/pdf"});}
if(templatePreview)file=await toolkitCleanTemplatePdf(file);
n.throwIfAborted();if(file!==i.file)await o.open(file);''')
    bundle = replace_one(bundle, 'let a=bqe(i,o);e.append(Oo("p",', 'let a=bqe(i,o,0,!templatePreview);e.append(Oo("p",')
    bundle = replace_one(bundle, 'case"references":{let i=JSON.parse(await r.text()),o=Array.isArray(i)?i:i.sources.map(({item:s})=>s.csl)',
        '''case"invoice":{const data=JSON.parse(await r.text());const image=await toolkitInvoiceTemplateDocumentImage(data.form,n);
if(!n.aborted)e.append(toolkitPreviewImage(image));break;}
case"references":{let i=JSON.parse(await r.text()),o=Array.isArray(i)?i:i.sources.map(({item:s})=>s.csl)''')
    bundle = replace_one(bundle, 'await HGt(t,a,u.signal),s.remove()', 'await HGt(t,a,u.signal,true),s.remove()')
    bundle = replace_one(bundle, 'l=r?QP(i.accent):In(.4,.46,.52),c=r?QP(i.heading):s,u=o.addPage([595.28,841.89])',
        'l=r?QP(i.accent):QP("#b02932"),c=r?QP(i.heading):l,u=o.addPage([595.28,841.89])')
    bundle = replace_one(bundle, 'v(t,g,764,25,f);function x(', 'v(t,g,764,25,f,c);function x(')
    bundle = replace_one(bundle, 'if(z.replaceChildren(),B){', 'if(toolkitSetTemplateWorkspace(n,P),z.replaceChildren(),B){')
    bundle = replace_one(bundle, 'let N=I.preview?await I.preview(B):PV[P+"/"+I.id];',
        '''if(P==="references"){const list=await toolkitTemplateSourceList(I);if(M===g)d.replaceChildren(list);return;}
let N=B&&I.preview?await I.preview(B):await toolkitTemplateImage(P,I);''')
    bundle = replace_one(bundle, 'function O(){v?.abort(),g++,p=null,l.hidden=!0,',
        'function O(){v?.abort(),g++,toolkitSetTemplateWorkspace(n,r.value),p=null,l.hidden=!0,')
    bundle = replace_one(bundle, 'function T(){k?.abort(),x.clear(),k=new AbortController;',
        'function T(){k?.abort(),x.clear(),k=new AbortController;toolkitSetTemplateWorkspace(n,r.value);')
    bundle = replace_one(bundle, 'q.append(Q,_),H.append(q),P++', 'toolkitSetTemplateWorkspace(q,I),q.append(Q,_),H.append(q),P++')
    bundle = replace_one(bundle, ':P.standardNote||(B?"":', ':M==="invoice"?"":P.standardNote||(B?"":')
    bundle = replace_one(bundle, 'preview(a=null){return aje(i,o,Xr(a))},create(a=null){let s=Xr(a),l=[];',
        'preview(a=null){return aje(i,o,toolkitDataTemplateStandard(a))},create(a=null){let s=toolkitDataTemplateStandard(a),l=[];')
    bundle = replace_one(bundle,
        'function a(s){let l=Xr(s);return{paper:"A4",language:"de-DE",profile:"standard",...o,standard:l,...l&&{useDocumentStyle:!1,...l.writerMargins&&{margins:l.writerMargins}}}}return{id:t,title:e,description:n,preview(s=null){return yOe(i,a(s))}',
        'function a(s){return toolkitWriterTemplatePresentation({paper:"A4",language:"de-DE",profile:"standard",...o},s)}return{id:t,title:e,description:n,preview(s=null){return yOe(i,a(s))}')
    bundle = replace_one(bundle, 'function fet(t){let e=t.attrs??{};', 'function fet(t,templateStyles=false){let e=t.attrs??{};')
    bundle = replace_one(bundle, 'if(a){let s=Oo(a);s.append(i),i=s}}return i}',
        'const s=a?Oo(a):templateStyles?toolkitWriterPreviewMark(o):null;if(s)s.append(i),i=s}return i}')
    bundle = replace_one(bundle, 'r.append(fet(i));return r}async function zGt(t,e){',
        'r.append(fet(i,templateStyles));return r}async function zGt(t,e,templateStyles=false){')
    bundle = replace_one(bundle, 'let n=await zV(t),r=eb(n.cells),i=[...n.cells.keys(),...n.media?.keys()??[]];',
        '''let n=await zV(t),r=eb(n.cells),i=[...n.cells.keys(),...n.media?.keys()??[]];
if(templateStyles){Mz(e,n.standard);e.dataset.templateSheetColors="";}''')
    bundle = replace_one(bundle, 'case"writer":{let{content:i}=await SG(r);',
        'case"writer":{if(templatePreview){const sheet=await toolkitWriterTemplatePage(r);if(!n.aborted)e.append(sheet);break;}let{content:i}=await SG(r);')
    bundle = replace_one(bundle, 'let N=B&&I.preview?await I.preview(B):await toolkitTemplateImage(P,I);',
        '''if(P==="writer"){const sheet=await toolkitWriterTemplateContent(I,B);if(M===g)d.replaceChildren(sheet);return;}
let N=B&&I.preview?await I.preview(B):await toolkitTemplateImage(P,I);''')
    bundle = replace_one(bundle, 'content:{type:"doc",content:i}};return new File([JSON.stringify(l)],r+".kwrite"',
        'content:{type:"doc",content:toolkitExpandWriterTemplate(t,i)}};return new File([JSON.stringify(l)],r+".kwrite"')
    bundle = replace_one(bundle, 'function AOe(t){let e=F2t[t.id];if(!e)return t;',
        'function AOe(t){const appendix=toolkitPresentTemplateAppendix(t.id);let e=appendix?[...F2t[t.id]??[],appendix]:F2t[t.id];if(!e)return t;')
    bundle = replace_one(bundle, '].map(AOe);function oae', '].map(AOe).map(toolkitPresentTemplateLayout);function oae')
    bundle = replace_one(bundle, 'async function FCt(t,e,n,r){', 'async function FCt(t,e,n,r,followUp){')
    bundle = replace_one(bundle, 'let o=(a=null)=>FCt(e,r,i,a);', 'let o=(a=null)=>FCt(e,r,i,a,toolkitPdfTemplateFollowUp(t));')
    bundle = replace_one(bundle,
        'return A.enableMultiline(),x(A,g,y-30,w,y-95),d.updateFieldAppearances(h),new File([await o.save()],t+".pdf",',
        '''A.enableMultiline();x(A,g,y-30,w,y-95);
if(followUp){
  u=o.addPage([595.28,841.89]);
  u.drawRectangle({x:0,y:0,width:u.getWidth(),height:u.getHeight(),color:a});
  if(r){b(g,790,w,66,k?l:a,i.shapeStyle==="solid"?void 0:l,m);v(followUp.title,g+18,745,Math.min(40,p*i.headingScale),f,k?QP(i.surfaceInk):c,w-36);}
  else v(followUp.title,g,764,25,f,c);
  v(followUp.intro,g,703,p);
  let line=647;
  for(const field of followUp.fields){v(field,g,line,p);x(d.createTextField("Folgeblatt "+field),g,line-8,w,r?28:25);line-=67;}
  for(const item of followUp.checks){x(d.createCheckBox("Folgeblatt "+item),g,line+11,15,15);v(item,g+26,line,p,h,s,w-26);line-=29;}
  v(followUp.notes,g,line-18,Math.min(22,p*i.subtitleScale),f,c);
  const notes=d.createTextField("Folgeblatt "+followUp.notes);notes.enableMultiline();x(notes,g,line-30,w,line-95);
  v("2 / 2",g,40,9,h,s);
}
d.updateFieldAppearances(h);return new File([await o.save()],t+".pdf",''')
    bundle = replace_one(bundle, 'let V=vqe(I.id,B,L,w);h.hidden=V<=1,',
        'const deck=B?nje(I.id,B):await toolkitTemplateDeck(I);if(M!==g)return;let V=wqe(deck,L,w,false);h.hidden=V<=1,')
    bundle = replace_one(bundle, 'if(P==="references"){const list=await toolkitTemplateSourceList(I);',
        '''if(P==="pdf"){
  const page=await toolkitPdfTemplateCover(I,B,w);if(M!==g)return;
  d.replaceChildren(toolkitPreviewImage(page.source));
  h.hidden=page.count<=1;h.querySelector("span").textContent=w+1+" / "+page.count;
  h.firstElementChild.disabled=w===0;h.lastElementChild.disabled=w+1>=page.count;return;
}
if(P==="references"){const list=await toolkitTemplateSourceList(I);''')
    bundle = replace_one(bundle, 'u.addEventListener("change",S);', 'u.addEventListener("change",()=>{w=0;S()});')
    bundle = replace_one(bundle, 'O(),T(),n.showModal();', 'O(),n.showModal(),T();')
    bundle = replace_one(bundle, 'n.addEventListener("close",()=>{g++,v?.abort(),k?.abort(),x.clear()})',
        'n.addEventListener("close",()=>{if(!n.open){g++,v?.abort(),k?.abort(),x.clear()}})')
    bundle = replace_one(bundle,
        'o.replaceChildren();let P=0;for(let[I,B]of Object.entries(DV)){if(r.value&&r.value!==I)continue;',
        '''o.replaceChildren();o.scrollTop=0;a.textContent="";
const signal=k.signal,areas=toolkitOrderedTemplateAreas(Object.keys(DV)).filter(area=>!r.value||r.value===area);
let P=0;
function appendArea(I){let B=DV[I];''')
    bundle = replace_one(bundle,
        r'H.childElementCount&&(z.append(N,H),o.append(z))}a.textContent=P?"":"Keine passende Vorlage. \xC4ndere den Suchbegriff oder den Arbeitsbereich.",o.scrollTop=0}',
        r'''H.childElementCount&&(z.append(N,H),o.append(z))}
function appendAreas(){
  if(signal.aborted)return;
  if(areas.length)appendArea(areas.shift());
  if(areas.length&&!r.value&&!M.length){requestAnimationFrame(appendAreas);return;}
  for(const area of areas)appendArea(area);
  a.textContent=P?"":"Keine passende Vorlage. \xC4ndere den Suchbegriff oder den Arbeitsbereich.";
}
appendAreas();}''')
    start = bundle.index('PV={') + len('PV=')
    end = bundle.index(';var DV=', start)
    posters = json.loads((root / "template-posters.json").read_text())
    bundle = bundle[:start] + json.dumps(posters, separators=(',', ':')) + bundle[end:]
    return header, bundle
