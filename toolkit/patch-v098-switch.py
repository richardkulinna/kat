"""Transactional recent-document switcher and document-local Code zoom."""
from pathlib import Path

def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    root=Path(__file__).parent
    edit('  let current86,previous86;', '  let current86,previous86;\n  const recent98=new Set();')
    edit('previous86=current86;current86=id;', '''previous86=current86;current86=id;
      recent98.delete(id);
      recent98.add(id);
      if(recent98.size>256)recent98.delete(recent98.values().next().value);''')
    edit('  track86();\n  document.addEventListener("keydown",event=>{',
         '  track86();\n'+(root/'switch-098.js').read_text()+'\n  document.addEventListener("keydown",event=>{')
    edit('  column.append(searchFrame, entries, empty);','''  column.append(searchFrame, entries, empty);
  const recentButton98=Po("button","Zuletzt aktiv","recent-trigger98");
  recentButton98.type="button";
  recentButton98.setAttribute("aria-haspopup","dialog");
  recentButton98.setAttribute("aria-keyshortcuts","Control+Tab Control+.");
  recentButton98.prepend(kv("history"));
  recentButton98.append(Po("kbd",go?"Strg + Tab":"Strg + ."));
  recentButton98.onclick=()=>{
    panel.hidePopover();
    document.dispatchEvent(new Event("kulinna:recent98"));
  };
  column.append(recentButton98);
  panel.addEventListener("beforetoggle",e=>{
    if(e.newState==="open")recentButton98.hidden=va("global-document-tabs").childElementCount<2;
  });''')
    # Code used to overwrite the foreground zoom with the last background
    # document restored. The live editor owns bB only while its tab is active.
    edit("nt=t,Cve(),kB.value=", "n&&(n.zoom98=bB),nt=t,bB=t?.zoom98??bB,Cve(),kB.value=")
    edit("return {anchor,head,zoom:bB};", "return {anchor,head,zoom:doc===nt?bB:doc.zoom98};")
    edit("if(zoom&&bB!==zoom){bB=zoom;Cve()}", "if(zoom)doc.zoom98=zoom;\n    if(doc===nt&&zoom&&bB!==zoom){bB=zoom;Cve()}")
    return header.replace('</head>','<style>'+(root/'switch-098.css').read_text()+'</style></head>',1),bundle
