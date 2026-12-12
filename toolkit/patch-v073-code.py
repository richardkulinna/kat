"""Install local Code tools in the existing CodeMirror side panel."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    css=(root/"toolkit-v073-code.css").read_text(encoding="utf-8")
    js="\n".join((root/f"toolkit-v073-{part}.js").read_text(encoding="utf-8") for part in ["git","language","code"])
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f"Code tools anchor changed: {old[:80]}")
        bundle=bundle.replace(old,new,1)
    anchor="function toolkitInstallCodeTools() {"
    edit(anchor,js+"\n"+anchor)
    anchor="  const content = panel.lastElementChild;"
    edit(anchor,anchor+'''
  let dispose;
  for(const [key,[name,value]] of Object.entries(toolkitCodeModes73))
    mode.add(new Option(name+" · Alt ⇧ "+key,value));
  document.addEventListener("keydown",event=>{
    if(!nt || document.body.dataset.activeWorkspace!=="text" || document.body.dataset.overview ||
      document.querySelector("dialog:modal") || event.isComposing || event.repeat || !event.altKey ||
      !event.shiftKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
    const tool=toolkitCodeModes73[event.code.replace(/^Key/,"")];
    if(!tool)return;
    event.preventDefault();
    event.stopPropagation();
    mode.value=tool[1];
    setOpen(true);
  },true);''')
    edit('    if (open) { render(); mode.focus(); }','    if (open) { mode.focus(); render(); }')
    edit('    else { clearTimeout(timer); content.replaceChildren(); toggle.focus(); }','    else { clearTimeout(timer); dispose?.(); dispose=undefined; content.replaceChildren(); toggle.focus(); }')
    edit('    current = nt;\n    if (!nt) return;\n    if (mode.value === "files") {','''    dispose?.();
    dispose=undefined;
    current = nt;
    if (!nt) return;
    if (Object.values(toolkitCodeModes73).some(([,value])=>mode.value===value)){
      const extension=toolkitCodeExtra73({mode:mode.value,add,button,content,go,files,nameOf});
      dispose=extension?.dispose;
      if(extension?.refresh) refresh=extension.refresh;
    } else if (mode.value === "files") {''')
    edit('    if (panel.hidden || root.hidden || !nt) return;\n    if (current !== nt || mode.value === "split"', '''    if (!nt && dispose) { dispose(); dispose=undefined; current=undefined; }
    if (panel.hidden || root.hidden || !nt) return;
    if (current !== nt || mode.value === "split"''')
    return header.replace("</head>","<style>"+css+"</style></head>",1),bundle
