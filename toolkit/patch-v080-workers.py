"""Offload large Notes searches while preserving immediate local edits."""
def apply(header,bundle):
    def edit(before,after):
        nonlocal bundle
        if bundle.count(before)!=1:
            raise ValueError("Missing or repeated Notes anchor "+before)
        bundle=bundle.replace(before,after)
    edit('  function renderList(){', '''  const searchNotes80=globalThis.ToolkitShell?.noteSearch?.() ||
    ((rows,q,show)=>show(q?rows.filter(n=>(n.title+" "+n.text).toLocaleLowerCase().includes(q)):rows));
  const tagCache80=new WeakMap();
  let openFirst80=false;
  function renderList(){''')
    edit('    const topics=new Set(notes.flatMap(tokens));','''    const topics=new Set();
    for(const n of notes){
      if(!tagCache80.has(n))tagCache80.set(n,tokens(n));
      for(const token of tagCache80.get(n))topics.add(token);
      if(topics.size>=12)break;
    }''')
    edit('''    for(const note of notes){
      if(query&&!(note.title+" "+note.text).toLocaleLowerCase().includes(query))continue;''','''    openFirst80=false;
    list.setAttribute("aria-busy","true");
    find(".nt-found").textContent="Suche …";
    searchNotes80(notes,query,matches=>{
    list.removeAttribute("aria-busy");
    for(const note of matches){''')
    edit('    if(!list.childElementCount)list.textContent=query?"Keine Treffer.":"Deine erste Notiz entsteht beim Schreiben.";','''    if(!list.childElementCount)list.textContent=query?"Keine Treffer.":"Deine erste Notiz entsteht beim Schreiben.";
    if(openFirst80 && search===document.activeElement) list.querySelector("button")?.click();
    });
''')
    edit('      list.querySelector("button")?.click();','''      if(list.hasAttribute("aria-busy"))openFirst80=true;
      else list.querySelector("button")?.click();''')
    return header,bundle
