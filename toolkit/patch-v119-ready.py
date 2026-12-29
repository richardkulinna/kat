"""Hydrate icons for the selected editor before it becomes visible.
Do not start a second icon tree for a workspace activated during idle work."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement,1)
    edit('  for (const control of document.querySelectorAll("[data-ui-icon]")) {\n    const name = handControl103(control);','''  const queued119=new Map();
  function install119(control){
    if(!control.isConnected||!control.hasAttribute('data-ui-icon')||control.hasAttribute('data-toolkit-no-icon'))return;
    const name = handControl103(control);''')
    edit('    if (icon) control.prepend(icon.cloneNode(true));\n  }\n}function wm(','''    if (icon) control.prepend(icon.cloneNode(true));
  }
  for(const control of document.querySelectorAll('[data-ui-icon]')){
    const root=control.closest('[id$="-workspace"][hidden]');
    if(!root || !root.matches('#writer-workspace,#data-workspace,#slides-workspace,#text-workspace,#motion-workspace,#design-workspace,#pdf-workspace,#references-workspace,#invoice-workspace')){
      install119(control);
      continue;
    }
    if(!queued119.has(root))queued119.set(root,[]);
    queued119.get(root).push(control);
  }
  var prepare119=root=>{
    const controls=queued119.get(root);
    if(!controls)return;
    queued119.delete(root);
    for(const control of controls)install119(control);
    if(!queued119.size)prepare119=undefined;
  };
  const later=window.requestIdleCallback?fn=>requestIdleCallback(fn,{timeout:1500}):fn=>setTimeout(fn,80);
  function idle119(){
    if(!queued119.size)return;
    prepare119(queued119.keys().next().value);
    if(queued119.size)later(idle119);
  }
  requestAnimationFrame(()=>later(idle119));
}function wm(''')
    edit('  if(workspace.hidden!==hidden)workspace.hidden=hidden;', '''  if(!hidden)prepare119?.(workspace);
  if(workspace.hidden!==hidden)workspace.hidden=hidden;''')
    edit('    control.style.setProperty("--toolkit-control-pull-x", dx.toFixed(2) + "px");\n    control.style.setProperty("--toolkit-control-pull-y", dy.toFixed(2) + "px");','''    const x119=dx.toFixed(2),y119=dy.toFixed(2);
    if(hovered.x119!==x119)control.style.setProperty("--toolkit-control-pull-x", (hovered.x119=x119)+"px");
    if(hovered.y119!==y119)control.style.setProperty("--toolkit-control-pull-y", (hovered.y119=y119)+"px");''')
    edit('  let selectionTimer;\n  function schedule() {\n    clearTimeout(selectionTimer);','''  let selectionTimer;
  function schedule() {
    clearTimeout(selectionTimer);
    const field119=document.activeElement;
    if(!frame&&!lastField&&!appliedHighlights.size&&
      !(field119 instanceof HTMLInputElement||field119 instanceof HTMLTextAreaElement)&&
      document.getSelection()?.isCollapsed!==false)return;''')
    return header,bundle
