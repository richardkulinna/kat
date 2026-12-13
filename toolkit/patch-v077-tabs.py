"""Preserve editor instances and avoid forcing layout during tab activation."""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f"Tab optimization anchor moved: {old}")
        bundle=bundle.replace(old,new,1)

    # Table overlays run for every workspace event. Check editor state before
    # asking the browser for layout. YU.g already tests the viewport dimensions.
    edit('getTable(){if(!t.clientWidth||!t.clientHeight)return null;let r=Ert(e());if(!r)return null;',
         'getTable(){if(aa.hidden)return null;let r=Ert(e());if(!r)return null;')
    # A tab click is already highlighted by the selected tab. Avoid animating
    # the entire workspace and a second full-window layer on every change.
    edit('if (target.id === "toolkit-preferences") return;',
         'if (target.id === "toolkit-preferences" || toolkitPulseWindow.activatingTab) return;')
    edit('Fm(w.record,t,e),!w.record.nativeWindow&&toolkitPulseWindow(w.record.workspace),queueTabUpdate()',
         '''activateTab77(w.record),queueTabUpdate()''')
    edit('function u(h,f){let p=document.createElement("div");p.className="global-document-tab"',
         '''function activateTab77(record) {
  if(record.nativeWindow)return Fm(record,t,e);
  const previous = toolkitPulseWindow.activatingTab;
  toolkitPulseWindow.activatingTab = true;
  try { Fm(record,t,e); }
  finally { toolkitPulseWindow.activatingTab = previous; }
}
function u(h,f){let p=document.createElement("div");p.className="global-document-tab"''')
    return header,bundle
