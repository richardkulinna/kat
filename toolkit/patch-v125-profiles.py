"""Review linked brand changes in the real editors, before a single undoable commit."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:raise ValueError(f'Linked standard hook {key!r}')
        bundle=bundle.replace(key,replacement,1)
    # Changing a team profile before opening Write must not touch its missing document.
    edit('vs.addEventListener("change",()=>{TZ(),pC()})','vs.addEventListener("change",()=>{if(De){TZ();pC()}})')
    hook='function installToolkitInvoiceStandards() {'
    edit(hook,(root/'profiles125.js').read_text()+'\n'+hook)
    hook='function markProfileSaved(){profileAtOpen=profileDraft();}'
    edit(hook,hook+'''
const compare125=Po("button","Vorlagen vergleichen");
compare125.type="button";
compare125.dataset.compare125="";
compare125.setAttribute("aria-haspopup","dialog");
a.closest("label").after(compare125);
let area125="";
function refresh125(){
  const profile=y?.profile;
  const saved=Ca.profiles.find(t=>t.id===(y?profile?.id:A));
  const targets=saved?targets125(saved.id,area125,y?.id):[];
  compare125.hidden=!targets.length;
  compare125.textContent=y?"Mit „"+(saved?.name??"")+"“ vergleichen":"Offene Vorlagen vergleichen ("+targets.length+")";
  compare125.onclick=()=>{
    if(!saved)return;
    const finish=y?()=>{Id(N,void 0);n.close()}:refresh125;
    // The global view compares saved profiles only. Never lose uncommitted form edits.
    if(profileAtOpen!==profileDraft()){o.textContent=y?"Übernimm zuerst die Eingaben oder öffne den Standard erneut.":"Speichere zuerst das Profil.";return}
    compareProfiles125(saved,targets125(saved.id,area125,y?.id),finish,true);
  };
}
n.addEventListener("close",()=>{compare125.onclick=null});
''')
    edit('let G=$.dataset.documentStandard;if(y=G?Rne(G):null,G&&!y)return;',
         'let G=$.dataset.documentStandard;if(y=G?Rne(G):null,G&&!y)return;area125=G||"";')
    edit('o.textContent="",n.showModal()});function we(U)',
         'o.textContent="",refresh125(),n.showModal()});function we(U)')
    edit('markProfileSaved(),o.textContent=""}),document.addEventListener("click",U=>{let $=U.target.closest("[data-edit-standard]")',
         'markProfileSaved(),refresh125(),o.textContent=""}),document.addEventListener("click",U=>{let $=U.target.closest("[data-edit-standard]")')
    edit('if(fe){Id(N,void 0);markProfileSaved()}if(U&&fe)',
         'if(fe){Id(N,void 0);markProfileSaved();refresh125()}if(U&&fe)')
    edit('y.apply(ne()),Id(N,void 0),n.close()}else me({activate:!0})',
         '''const proposed=ne();
if(y.profile?.id&&proposed.id===y.profile.id&&["design","slides","invoice-template"].includes(area125)&&!y.id?.startsWith("invoice-draft-")){
  const targets=targets125(proposed.id,area125,y.id);
  if(!targets.length){o.textContent="Öffne die Vorlage erneut, um ihren Standard zu prüfen.";return}
  compareProfiles125(proposed,targets,()=>{Id(N,void 0);n.close()},false);return;
}
y.apply(proposed),Id(N,void 0),n.close()}else me({activate:!0})''')
    # The invoice comparison uses the very same sample, page plan, typefaces
    # and paint implementation as the invoice editor. No receipt or draft writes.
    hook='    document.dispatchEvent(new CustomEvent("kulinna:invoice-template-editor", {detail: {'
    edit(hook,'''    async function proof125(current,slot,index){
      const {title,sections}=previewInput(current),effective=sections.layout;
      const logo=effective.logoMode==="none"?"":effective.logo;
      const plan=toolkitInvoiceRenderPlan(title,sections,effective,await prepareFonts(effective),await logoDimensions(logo),false);
      if(!slot.isConnected)return 0;
      const ops=plan.pages[index];
      if(!ops){slot.append(Po("span","Keine weitere Seite"));return plan.pages.length}
      const svg=yr("svg",{viewBox:"0 0 595.28 841.89"});
      paint(svg,ops,logo);
      slot.append(svg);
      return plan.pages.length;
    }
'''+hook)
    hook='container: toolbar, getLayout: () => structuredClone(layout), setLayout, templateId: options.templateId,'
    edit(hook,hook+' proof125:options.preview?null:proof125,')
    hook='    const id = templateId ?? crypto.randomUUID();\n    const button = Po("button", "", "invoice-standard-open");'
    edit(hook,hook+'''
    if(detail.proof125)invoiceEditors125.set(container,{...detail,id});
''')
    hook='          setLayout(toolkitInvoiceApplyStandard(layout,profile),true);'
    edit(hook,'''          if(!options.preview&&layout.standard?.id===profile.id){
            const entry=invoiceEditors125.get(toolbar);
            if(entry){
              inspector.querySelector('[name="standard102"]').value="";
              compareProfiles125(profile,[invoiceTarget125(entry)],()=>{},true);
              return;
            }
          }
'''+hook)
    header=header.replace('</head>','<style id="profiles125-style">'+(root/'profiles125.css').read_text()+'</style></head>',1)
    return header,bundle
