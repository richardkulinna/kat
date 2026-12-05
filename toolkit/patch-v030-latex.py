"""Extend Write's existing synchronized local LaTeX editor."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    if source.count(old) != 1:
        raise ValueError(f"Expected a single Write LaTeX anchor: {old[:120]}")
    return source.replace(old, new, 1)


def apply(header, bundle):
    css = (ROOT / "toolkit-v030-writer-latex.css").read_text(encoding="utf-8")
    header = header.replace("</style>", "\n" + css + "</style>", 1)
    header = replace(header, '>Quelltext</button>\n          <button type="button" id="writer-tex-preview-tab"',
                     ''' title="LaTeX-Inhalt bearbeiten">Minimal</button>
          <button type="button" id="writer-tex-extended-tab" aria-pressed="false" aria-controls="writer-tex-code" title="Vollständigen LaTeX-Quelltext bearbeiten">Extended</button>
          <button type="button" id="writer-tex-preview-tab"''')
    header = replace(header, '      <div id="writer-tex-code">', '''      <span id="writer-tex-standard"></span>
      <div id="writer-tex-code">''')
    header = replace(header, '        <div class="writer-tex-preview-actions">', '''        <div class="writer-tex-preview-actions">
          <button type="button" id="writer-tex-write-pdf" data-ui-icon="printer">Write-Ansicht als PDF</button>
          <button type="button" id="writer-tex-minimal-pdf" data-ui-icon="download">Minimal-PDF</button>''')
    header = replace(header, 'aria-label="LaTeX-Quelltext" spellcheck="false"',
                     'aria-label="LaTeX-Inhalt" aria-controls="writer-tex-slash-menu" aria-autocomplete="list" spellcheck="false"')
    header = replace(header, 'autocomplete="off" wrap="off"></textarea>\n      </div>\n      <div id="writer-tex-preview"',
                     '''autocomplete="off" wrap="off"></textarea>
        <div id="writer-tex-slash-menu" role="listbox" aria-label="LaTeX-Befehle" hidden></div>
      </div>
      <div id="writer-tex-preview"''')
    header = replace(header, '      <p id="writer-tex-status" role="status"></p>',
                     '''      <p id="writer-tex-status" role="status"></p>
      <p id="writer-tex-export-status" role="status" hidden></p>''')

    helpers = (ROOT / "toolkit-v030-writer-latex.js").read_text(encoding="utf-8")
    bundle = replace(bundle, "async function got(t,e){", helpers + "\nasync function got(t,e){")
    bundle = replace(bundle, r'''return f.includes("\\kulinnaFont{")&&w.push''',
                     r'''w.push(...toolkitWriterLatexStandardPreamble(p,t.editor));return f.includes("\\kulinnaFont{")&&w.push''')
    bundle = replace(bundle, 'let c=t.layout,u=c.before===t.generated.before?l.before:c.before,d=c.after===t.generated.after?l.after:c.after,h=c.tail;return',
                     '''let c=t.layout,u=toolkitWriterMergeLatexPreamble(c.before,t.generated.before,l.before),d=c.after===t.generated.after?l.after:c.after,h=c.tail;
if(e===t.doc)return {source:u+yZ(t.source).body+d,layout:{...c,before:u,after:d}};
return''')
    bundle = replace(bundle, 'r.latexDraft??o.source,s=kZ(a,Nbe(xZ(n),o),o.inlineAtoms)',
                     'toolkitWriterUpgradeLatexSource(r.latexDraft??o.source,o.source),s=kZ(a,Nbe(xZ(n),o),o.inlineAtoms)')

    bundle = replace(bundle, '...typeof t.latexDraft=="string"&&{latexDraft:t.latexDraft},',
                     '''...typeof t.latexDraft=="string"&&{latexDraft:t.latexDraft},
...typeof t.latexMinimalFormat?.before=="string"&&typeof t.latexMinimalFormat?.after=="string"&&{latexMinimalFormat:t.latexMinimalFormat},
...typeof t.latexMinimalInvalid=="string"&&{latexMinimalInvalid:t.latexMinimalInvalid},''')
    bundle = replace(bundle, 'n.assets={...t.settings.latexAssets,...w.assets},t.settings={...t.settings,latexDraft:e,latexAssets:n.assets},Lbe(n,g,e,c,w)',
                     '''n.assets={...t.settings.latexAssets,...w.assets};
const mergedBefore=toolkitWriterMergeLatexPreamble(c.before,n.generated?.before??yZ(s.source).before,yZ(w.source).before);
if(mergedBefore!==c.before){e=mergedBefore+c.body+c.after;c.before=mergedBefore;}
t.settings={...t.settings,latexDraft:e,latexAssets:n.assets};Lbe(n,g,e,c,w)''')
    start, end = 'function Mot({current:t,', '}t7();ul();var AZ=new Nr("writerSheets")'
    left, controller = bundle.split(start, 1)
    controller, right = controller.split(end, 1)
    controller = replace(controller, 'view:"code"', 'view:"minimal"')
    controller = replace(controller, 'function O(J){if(c.value!==J)', '''let fullLatexSource="", compiledLatexSource="";
const closeLatexCommands=toolkitWriterLatexSlashCommands(c,Ci("writer-tex-slash-menu"),()=>!!w&&j(w).view==="minimal");
const exportStatus=Ci("writer-tex-export-status");
function showExportStatus(message="") {exportStatus.textContent=message;exportStatus.hidden=!message;}
function showLatexMode(mode) {
  const pdf=mode==="pdf";
  Ci("writer-tex-code").hidden=pdf;
  Ci("writer-tex-preview").hidden=!pdf;
  Ci("writer-tex-standard").hidden=pdf;
  if(mode!=="pdf"&&w)j(w).sourceView=mode;
  Ci("writer-tex-code-tab").setAttribute("aria-pressed",String(mode==="minimal"));
  Ci("writer-tex-extended-tab").setAttribute("aria-pressed",String(mode==="extended"));
  Ci("writer-tex-preview-tab").setAttribute("aria-pressed",String(pdf));
  c.setAttribute("aria-label",mode==="minimal"?"LaTeX-Inhalt":"Vollständiger LaTeX-Quelltext");
}
function updateLatexStandard(entry) {
  const standard=Rd(entry.settings);
  const profile=Array.from(Ci("writer-profile").options).find(option=>option.value===entry.settings.profile);
  Ci("writer-tex-standard").textContent=(!entry.settings.useDocumentStyle&&standard?.name)||profile?.textContent||"Standard";
}
function O(J){
  fullLatexSource=J;
  if(w&&j(w).view==="minimal")try{
    J=w.settings.latexMinimalInvalid??toolkitWriterMinimalPdfSource(J,w.settings.latexMinimalFormat);
  }catch{j(w).view="extended";showLatexMode("extended");}
  if(c.value!==J)''')
    controller = replace(controller, 'j(J).open&&(O(q.source),', 'j(J).open&&(O(q.source),updateLatexStandard(J),')
    controller = replace(controller, 'h.toggleAttribute("data-blocked",_),h.textContent=_?',
                         r'h.toggleAttribute("data-blocked",_||!!(j(J).view==="minimal"&&J.settings.latexMinimalInvalid!==undefined)),h.textContent=j(J).view==="minimal"&&J.settings.latexMinimalInvalid!==undefined?"Minimal benötigt \\documentclass sowie \\begin{document} und \\end{document}.":_?')
    controller = replace(controller, 'c.setAttribute("aria-invalid",String(_))',
                         'c.setAttribute("aria-invalid",String(_||j(J).view==="minimal"&&J.settings.latexMinimalInvalid!==undefined))')
    start_n, end_n = controller.index('function N(J,q){'), controller.index('function H(){')
    controller = controller[:start_n] + '''function N(J,q){
  if(!J)return;
  closeLatexCommands();
  j(J).view=q;
  showLatexMode(q);
  O(fullLatexSource);
  const state=xot(J);
  T(J,Mk(J,state));
  if(q==="pdf"){z();if(b)X();}
}''' + controller[end_n:]
    controller = replace(controller, '_.applying--,J.texApplying=_.applying>0',
                         '_.applying--,J.texApplying=_.applying>0,!_.applying&&_.pendingChange&&(_.pendingChange=false,P(J))')
    controller = replace(controller, 'function P(J){let q=j(J);q.applying||', 'function P(J){let q=j(J);if(q.applying){q.pendingChange=true;return;}')
    controller = replace(controller, 'w=J,B(),O(""),h.textContent=""', 'w=J,B(),O(""),showExportStatus(),h.textContent=""')
    controller = replace(controller, 'c.value===_.source', 'fullLatexSource===_.source')
    controller = replace(controller, 'b=me,k=1,await X()', 'b=me,compiledLatexSource=_.source,k=1,await X()')
    controller = replace(controller, 'b=null,x=!1,k=1', 'b=null,compiledLatexSource="",x=!1,k=1')
    controller = replace(controller, 're=Sot(_.source,ne),me=q.title',
                         're=Sot(j(q).view==="minimal"?(q.settings.latexMinimalInvalid??toolkitWriterMinimalPdfSource(_.source,q.settings.latexMinimalFormat)):_.source,ne),me=q.title')
    controller = replace(controller, 'Ci("writer-tex-code-tab").onclick=()=>N(t(),"code"),',
                         '''Ci("writer-tex-code-tab").onclick=()=>N(t(),"minimal"),
Ci("writer-tex-extended-tab").onclick=()=>N(t(),"extended"),''')
    controller = replace(controller, 'O(c.value),M(J,c.value),', r'''(()=>{
  let input=c.value;
  showExportStatus();
  if(j(J).view==="minimal"){
    let minimal;
    try{
      minimal=toolkitWriterLatexLayout(input,3);
      if(!minimal.before||!/^\s*\\documentclass(?:\s*\[|\s*\{)/mu.test(minimal.before))throw Error();
    }catch{
      J.settings={...J.settings,latexMinimalInvalid:input};
      e(J);
      T(J,Mk(J,xot(J)));
      return;
    }
    const layout=toolkitWriterLatexLayout(fullLatexSource);
    const defaults=toolkitWriterLatexLayout(toolkitWriterMinimalPdfSource(layout.before+minimal.body+layout.after),3);
    const custom=minimal.before!==defaults.before||minimal.after!==defaults.after;
    const {latexMinimalInvalid,latexMinimalFormat,...settings}=J.settings;
    J.settings=custom?{...settings,latexMinimalFormat:{before:minimal.before,after:minimal.after}}:settings;
    input=layout.before+minimal.body+layout.after;
  }
  O(input);M(J,input);
})(),''')
    controller = replace(controller, 'Ci("writer-tex-pdf").onclick=W,', '''Ci("writer-tex-pdf").onclick=W,
Ci("writer-tex-write-pdf").onclick=async()=>{
  const entry=t();
  if(!entry)return;
  showExportStatus();
  try{
    const result=await I(entry,true);
    if(t()!==entry||!result)return;
    if(result.blocked){showExportStatus("Korrigiere zuerst den LaTeX-Quelltext.");return;}
    det(entry);
  }catch(error){if(t()===entry)showExportStatus(error.message);}
},
Ci("writer-tex-minimal-pdf").onclick=async event=>{
  const entry=t();
  const button=event.currentTarget;
  if(!entry)return;
  button.disabled=true;
  showExportStatus();
  try{
    const result=await I(entry,true);
    if(!result||t()!==entry)return;
    if(result.blocked){showExportStatus("Korrigiere zuerst den LaTeX-Quelltext.");return;}
    if(entry.settings.latexMinimalInvalid!==undefined){showExportStatus("Korrigiere zuerst die Dokumentgrenzen im Minimal-Quelltext.");return;}
    const minimalSource=toolkitWriterMinimalPdfSource(result.source,entry.settings.latexMinimalFormat);
    let pdf;
    if(Bwe()){
      showExportStatus("Minimal-PDF wird gesetzt …");
      const engine=u.value;
      pdf=await Lwe("writer",engine,Sot(minimalSource,engine),result.assets);
    }else{
      const original=toolkitWriterMinimalPdfSource(result.source);
      const article=minimalSource===original&&toolkitWriterMinimalArticle(minimalSource);
      if(!article){showExportStatus("Dieses Minimal-PDF benötigt den lokalen TeX-Satz der Windows-App. Exportiere den Minimal-Quelltext als .tex, um ihn lokal zu setzen.");return;}
      showExportStatus("Minimal-PDF wird erstellt …");
      try{pdf=await toolkitWriterMinimalPdf(article);}catch(error){
        if(!/cannot encode/u.test(error.message))throw error;
      }
      if(!pdf&&t()===entry){toolkitWriterPrintMinimalLatex(article);showExportStatus("Wähle im Druckdialog „Als PDF speichern“.");return;}
    }
    if(t()!==entry)return;
    ri(pdf,entry.title.replace(/\\.tex$/iu,"")+" - Minimal","pdf","application/pdf");
    showExportStatus();
  }catch(error){if(t()===entry)showExportStatus(error.message);}
  finally{button.disabled=false;}
},''')
    controller = replace(controller, 'return Ci("writer-tex-repair").onclick=', r'''async function jumpLatexSource(entry, range, preferred){
  if(t()!==entry)return;
  if(!j(entry).open)Q(entry);
  const result=await I(entry,true);
  if(t()!==entry||!result)return;
  const next=preferred==="extended"||entry.settings.latexMinimalInvalid!==undefined?"extended":"minimal";
  N(entry,next);
  if(!range||result.blocked){c.focus();return;}
  const sourceRange=toolkitWriterLatexRanges(entry,result.source).find(value=>value.pos===range.pos);
  if(!sourceRange){c.focus();return;}
  let shift=0;
  if(next==="minimal"){
    const original=toolkitWriterLatexLayout(result.source);
    const minimal=toolkitWriterLatexLayout(c.value,3);
    shift=minimal.before.length-original.before.length;
  }
  toolkitWriterLatexSelectSource(c,sourceRange.start+shift,sourceRange.end+shift);
}
a.addEventListener("contextmenu",event=>{
  const entry=t();
  if(!entry||!entry.editor.view.dom.contains(event.target))return;
  const keyboard=!event.clientX&&!event.clientY;
  const point=keyboard?entry.editor.state.selection.from:entry.editor.view.posAtCoords({left:event.clientX,top:event.clientY})?.pos;
  if(point==null)return;
  toolkitWriterLatexContextMenu(event,entry.editor.view.dom,"Zur LaTeX-Quelle","file-code-2",async()=>{
    if(t()!==entry)return;
    if(!j(entry).open)Q(entry);
    try{
      const result=await I(entry,true);
      if(!result||t()!==entry)return;
      const ranges=toolkitWriterLatexRanges(entry,result.source);
      const range=ranges.findLast(value=>point>=value.pos&&point<value.pos+value.node.nodeSize);
      await jumpLatexSource(entry,range,j(entry).sourceView);
    }catch(error){showExportStatus(error.message);}
  });
});
c.addEventListener("contextmenu",event=>{
  const entry=t();
  if(!entry||entry.texBlocked||j(entry).view==="minimal"&&entry.settings.latexMinimalInvalid!==undefined)return;
  const here=c.selectionStart;
  const minimal=j(entry).view==="minimal";
  let position=here;
  if(minimal){
    const layout=toolkitWriterLatexLayout(c.value,3);
    if(here<layout.before.length||here>layout.before.length+layout.body.length)return;
    position+=toolkitWriterLatexLayout(fullLatexSource).before.length-layout.before.length;
  }
  const ranges=toolkitWriterLatexRanges(entry,fullLatexSource);
  const range=ranges.find(value=>position>=value.start&&position<=value.end);
  if(!range)return;
  toolkitWriterLatexContextMenu(event,c,"Zur Stelle in Write","file-text",()=>{
    if(t()!==entry)return;
    const start=range.pos+1;
    entry.editor.chain().focus().setTextSelection(start).scrollIntoView().run();
  });
});
p.addEventListener("contextmenu",event=>{
  const entry=t();
  if(!entry||!b)return;
  const current=compiledLatexSource===fullLatexSource;
  const range=current&&toolkitWriterLatexPdfMatch(p,event,toolkitWriterLatexRanges(entry,fullLatexSource));
  toolkitWriterLatexContextMenu(event,p,range?"Zur LaTeX-Quelle":"LaTeX-Quelle öffnen","file-code-2",async()=>{
    try{
      await jumpLatexSource(entry,range,"extended");
      if(!range)showExportStatus(current?"Diese PDF-Stelle ließ sich keinem eindeutigen Quelltext zuordnen.":"Aktualisiere die PDF-Vorschau für einen Sprung zu dieser Stelle.");
    }catch(error){showExportStatus(error.message);}
  });
});
return Ci("writer-tex-repair").onclick=''')
    bundle = left + start + controller + end + right
    return header, bundle
