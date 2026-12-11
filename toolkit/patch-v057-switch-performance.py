"""Reduce synchronous document-navigation work while preserving workspace events."""


def apply(header, bundle):
    replacements = {
        'n(t.workspace,{focus:!1}),e[t.workspace]?.openDocument?.(t.id,{focus:!1})}function a7e':
            '''const alreadyVisible=(n===us||n===wm)&&document.body.dataset.activeWorkspace===t.workspace&&!document.body.dataset.overview;
if(!alreadyVisible)n(t.workspace,{focus:!1});
e[t.workspace]?.openDocument?.(t.id,{focus:!1})}function a7e''',
        'for(let a of Object.keys($k))va(a+"-workspace").hidden=a!==t;let i=$k[t];':
            '''for(const area of Object.keys($k)){
  const workspace=va(area+"-workspace"),hidden=area!==t;
  if(workspace.hidden!==hidden)workspace.hidden=hidden;
}let i=$k[t];''',
        'for(let a of yct)a.setAttribute("aria-pressed",String(a.dataset.workspace===t));xL.hidden':
            '''for(const button of yct){
  const pressed=String(button.dataset.workspace===t);
  if(button.getAttribute("aria-pressed")!==pressed)button.setAttribute("aria-pressed",pressed);
}xL.hidden''',
        'function c(){const records=toolkitStripDocuments(t);':
            '''let tabUpdatePending=false;
function queueTabUpdate(){
  if(tabUpdatePending)return;
  tabUpdatePending=true;
  queueMicrotask(()=>{
    tabUpdatePending=false;
    c();
  });
}
function c(){const records=toolkitStripDocuments(t);''',
        'toolkitPulseWindow(w.record.workspace),c())':
            'toolkitPulseWindow(w.record.workspace),queueTabUpdate())',
        'document.addEventListener("kulinna:documents",c),document.addEventListener("kulinna:workspace-changed",c),document.addEventListener("kulinna:overview",c),c(),c}':
            'document.addEventListener("kulinna:documents",queueTabUpdate),document.addEventListener("kulinna:workspace-changed",queueTabUpdate),document.addEventListener("kulinna:overview",queueTabUpdate),c(),c}',
        '''function I(documents){
      for (const [area,workspace] of Object.entries(i))''':
            '''function I(documents){
      const counts=new Map();
      for(const {workspace} of documents)counts.set(workspace,(counts.get(workspace)??0)+1);
      for (const [area,workspace] of Object.entries(i))''',
        'const count=references?fa().length:documents.filter(item=>item.workspace===area).length;':
            'const count=references?fa().length:(counts.get(area)??0);',
        '''app.setAttribute("aria-description",note);
        app.title=workspace.name+" · "+note;''':
            '''if(app.getAttribute("aria-description")!==note)app.setAttribute("aria-description",note);
        const title=workspace.name+" · "+note;
        if(app.title!==title)app.title=title;''',
    }
    for old, new in replacements.items():
        if bundle.count(old) != 1:
            raise ValueError(f"Document selection performance anchor changed: {old}")
        bundle = bundle.replace(old, new, 1)
    return header, bundle
