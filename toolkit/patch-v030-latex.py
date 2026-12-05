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
    header = replace(header, '      <div id="writer-tex-code">', '''      <div class="writer-tex-export-actions">
        <button type="button" id="writer-tex-write-pdf" data-ui-icon="printer">Write-Ansicht als PDF</button>
        <button type="button" id="writer-tex-minimal-pdf" data-ui-icon="download">Minimal-PDF</button>
        <span id="writer-tex-standard"></span>
      </div>
      <div id="writer-tex-code">''')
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
                     r'''w.push(...toolkitWriterLatexStandardPreamble(p));return f.includes("\\kulinnaFont{")&&w.push''')
    bundle = replace(bundle, 'let c=t.layout,u=c.before===t.generated.before?l.before:c.before,d=c.after===t.generated.after?l.after:c.after,h=c.tail;return',
                     '''let c=t.layout,u=toolkitWriterMergeLatexPreamble(c.before,t.generated.before,l.before),d=c.after===t.generated.after?l.after:c.after,h=c.tail;
if(e===t.doc)return {source:u+yZ(t.source).body+d,layout:{...c,before:u,after:d}};
return''')
    bundle = replace(bundle, 'r.latexDraft??o.source,s=kZ(a,Nbe(xZ(n),o),o.inlineAtoms)',
                     'toolkitWriterUpgradeLatexSource(r.latexDraft??o.source,o.source),s=kZ(a,Nbe(xZ(n),o),o.inlineAtoms)')

    start, end = 'function Mot({current:t,', '}t7();ul();var AZ=new Nr("writerSheets")'
    left, controller = bundle.split(start, 1)
    controller, right = controller.split(end, 1)
    controller = replace(controller, 'view:"code"', 'view:"minimal"')
    controller = replace(controller, 'function O(J){if(c.value!==J)', '''let fullLatexSource="";
const closeLatexCommands=toolkitWriterLatexSlashCommands(c,Ci("writer-tex-slash-menu"),()=>!!w&&j(w).view==="minimal");
const exportStatus=Ci("writer-tex-export-status");
function showExportStatus(message="") {exportStatus.textContent=message;exportStatus.hidden=!message;}
function showLatexMode(mode) {
  const pdf=mode==="pdf";
  Ci("writer-tex-code").hidden=pdf;
  Ci("writer-tex-preview").hidden=!pdf;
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
  if(w&&j(w).view==="minimal")try{J=toolkitWriterLatexLayout(J).body;}
  catch{j(w).view="extended";showLatexMode("extended");}
  if(c.value!==J)''')
    controller = replace(controller, 'j(J).open&&(O(q.source),', 'j(J).open&&(O(q.source),updateLatexStandard(J),')
    start_n, end_n = controller.index('function N(J,q){'), controller.index('function H(){')
    controller = controller[:start_n] + '''function N(J,q){
  if(!J)return;
  closeLatexCommands();
  j(J).view=q;
  showLatexMode(q);
  O(fullLatexSource);
  if(q==="pdf"){z();if(b)X();}
}''' + controller[end_n:]
    controller = replace(controller, 'w=J,B(),O(""),h.textContent=""', 'w=J,B(),O(""),showExportStatus(),h.textContent=""')
    controller = replace(controller, 'c.value===_.source', 'fullLatexSource===_.source')
    controller = replace(controller, 'Ci("writer-tex-code-tab").onclick=()=>N(t(),"code"),',
                         '''Ci("writer-tex-code-tab").onclick=()=>N(t(),"minimal"),
Ci("writer-tex-extended-tab").onclick=()=>N(t(),"extended"),''')
    controller = replace(controller, 'O(c.value),M(J,c.value),', '''(()=>{
  let input=c.value;
  showExportStatus();
  if(j(J).view==="minimal"){
    const layout=toolkitWriterLatexLayout(fullLatexSource);
    input=layout.before+input+layout.after;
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
    if(!Bwe()){
      if(toolkitWriterPrintMinimalLatex(result.source))showExportStatus("Wähle im Druckdialog „Als PDF speichern“.");
      else showExportStatus("Dieser LaTeX-Inhalt benötigt für das Minimal-PDF den lokalen TeX-Satz der Windows-App. Du kannst den Quelltext als .tex herunterladen.");
      return;
    }
    showExportStatus("Minimal-PDF wird gesetzt …");
    const engine=u.value;
    const pdf=await Lwe("writer",engine,Sot(toolkitWriterMinimalPdfSource(result.source),engine),result.assets);
    if(t()!==entry)return;
    ri(pdf,entry.title.replace(/\\.tex$/iu,"")+" - Minimal","pdf","application/pdf");
    showExportStatus();
  }catch(error){if(t()===entry)showExportStatus(error.message);}
  finally{button.disabled=false;}
},''')
    bundle = left + start + controller + end + right
    return header, bundle
