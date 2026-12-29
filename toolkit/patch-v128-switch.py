"""Limit pointer feedback invalidation to the navigation that owns the marker."""

def apply(header,bundle):
    def edit(key,replacement,count=1):
        nonlocal bundle
        if bundle.count(key)!=count: raise ValueError(f'128 switch {key}: {bundle.count(key)}')
        bundle=bundle.replace(key,replacement)
    def chrome(html):
        return html.replace(':root:has(> body[data-workbench118])',':root[data-workbench128]')
    header=chrome(header)
    edit('document.body.hasAttribute("data-workbench118")||document.body.setAttribute("data-workbench118",""),',
         '''document.body.hasAttribute("data-workbench118")||(
        document.body.setAttribute("data-workbench118",""),
        document.documentElement.setAttribute("data-workbench128","")
      ),''')
    # Reading Selection.isCollapsed during workspace-changed forces a synchronous
    # style update before the editor can take focus. Inspect the final range once
    # at paint time, together with the focus and selection change notifications.
    edit("function schedule() {\n    clearTimeout(selectionTimer);", """function schedule(event128) {
    clearTimeout(selectionTimer);
    if(event128?.type==="kulinna:workspace-changed"&&!toolkitWriterDrag){
      if(!frame)frame=requestAnimationFrame(refresh);
      return;
    }""")
    # Keep one focus operation on native text editors. Preserve dialog priority.
    edit('!document.querySelector("dialog:modal")) t[area]?.focus?.();',
         """!document.querySelector("dialog:modal") &&
             !document.activeElement?.matches(area==="writer"?"#writer-workspace .ProseMirror":"#text-workspace .cm-content"))
            t[area]?.focus?.();""")
    return header,bundle

def apply_tail(tail):
    def edit(key,replacement,count=1):
        nonlocal tail
        if tail.count(key)!=count: raise ValueError(f'128 switch {key}: {tail.count(key)}')
        tail=tail.replace(key,replacement)
    edit('d?.removeAttribute("data-launching"),d=void 0','d?.removeAttribute("data-launching"),t.removeAttribute("data-busy128"),d=void 0')
    edit('d=y,d.setAttribute("data-launching",""),','d=y,d.setAttribute("data-launching",""),t.setAttribute("data-busy128",""),')
    pairs=[
        ("#at-rail nav:has([data-kt-pointed])","#at-rail nav[data-point128]",2),
        ("#at-rail:has(button[data-launching])","#at-rail[data-busy128]",1),
    ]
    for key,value,count in pairs:
        if tail.count(key)!=count:raise ValueError("128 rail styles "+key)
        tail=tail.replace(key,value)
    return tail
