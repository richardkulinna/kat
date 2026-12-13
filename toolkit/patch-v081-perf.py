"""Preserve ribbon measurements, avoid hidden layout work and batch session reads."""
def apply(header,bundle):
    def edit(a,b):
        nonlocal bundle
        if bundle.count(a)!=1: raise ValueError(f"Unexpected performance anchor {a[:90]}")
        bundle=bundle.replace(a,b,1)

    # Hidden editors do not need to forget their overflow state. On return
    # ResizeObserver and the active rail mutation observer refresh the group.
    edit("for (const record of records) record.refresh();",
         "for (const record of records) if (!record.workspace.hidden) record.refresh();")
    edit("""    const visible = !workspace.hidden && !rail.closest("[hidden], [inert]") && rail.getClientRects().length;
    if (!visible || !rail.clientWidth) {""",
         """    if (workspace.hidden) return;
    const visible = !rail.closest("[hidden], [inert]");
    if (!visible || !rail.clientWidth) {""")
    # Keep one measurement per active rail. Switching away synchronously
    # invalidates pending tasks through workspace.hidden, not extra writes.
    edit("""  function mountVisible() {
    for (const [workspace, rails] of pending) {""",
         """  function mountVisible() {
    let mounted81=false;
    for (const [workspace, rails] of pending) {""")
    edit("""      pending.delete(workspace);
      const hosts""", """      pending.delete(workspace);
      mounted81=true;
      const hosts""")
    edit('''    schedule();
  }
  document.addEventListener("kulinna:workspace-changed", mountVisible);''',
         '''    if(mounted81) schedule();
  }
  document.addEventListener("kulinna:workspace-changed", mountVisible);''')
    # Preserve immediate input focus. The CodeMirror state already exists for a
    # live document, so awaiting the startup promise only delays focus.
    edit('async function Dve(){await AB,!gk.hidden&&(nt?zn.focus():wi.length||eC())}',
         'async function Dve(){if(nt&&zn&&!gk.hidden){zn.focus();return}await AB,!gk.hidden&&(nt?zn.focus():wi.length||eC())}')
    # Preserve hover preparation only for actual mouse intent. A flyby of the
    # rail should never instantiate a hidden Write editor during navigation.
    edit('''  if(!document.body.dataset.overview && document.body.dataset.activeWorkspace==="home")
    jk({placeholder:true});''','''  if(event.pointerType==="mouse"&&!document.body.dataset.overview && document.body.dataset.activeWorkspace==="home"){
    const hovered=event.target.closest('[data-at="writer"]');
    clearTimeout(hovered.warmWrite81);
    hovered.warmWrite81=setTimeout(()=>{
      if (!De&&hovered.matches(":hover")&&!document.body.dataset.overview&&document.body.dataset.activeWorkspace==="home") jk({placeholder:true});
    },180);
  }''')
    # Up to twice as many concurrent reads for large sessions only.
    edit("offset<rows.length; offset+=16","offset<rows.length; offset+=32")
    edit("const batch = rows.slice(offset, offset+16);","const batch = rows.slice(offset, offset+32);")
    # Reuse the main directory read for standalone apps instead of opening
    # another transaction after every editor has initialized.
    edit('async function toolkitPrepareStandaloneWindows() {',
         'async function toolkitPrepareStandaloneWindows(directory81) {')
    edit('Promise.all([toolkitReadStartupDecks([], true), navigator.locks?.query()])',
         'Promise.all([directory81 ?? toolkitReadStartupDecks([], true), navigator.locks?.query()])')
    edit("toolkitReadStartupDecks(keys, nativeHome || Boolean(foldOtherWindows))",
         "toolkitReadStartupDecks(keys, nativeHome || nativeStandalone || Boolean(foldOtherWindows))")
    edit("toolkitStartupWindows = await toolkitPrepareStandaloneWindows();",
         "toolkitStartupWindows = await toolkitPrepareStandaloneWindows(directory);")
    return header,bundle
