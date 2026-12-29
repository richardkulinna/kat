"""Defer inactive ribbon scans and avoid style flushes from hidden startup artwork."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement,1)
    a=bundle.index('function toolkitInstallEditorRibbons()')
    b=bundle.index('queueMicrotask(toolkitInstallEditorRibbons);',a)
    src=bundle[a:b]
    i=src.index('  for (const tabs of document.querySelectorAll(toolkitEditorRibbonTabs))')
    j=src.index('      mounted81=true;',i)
    src=src[:i]+'''  function mountVisible() {
    let mounted81=false;
    for (const workspace of document.querySelectorAll('[id$="-workspace"]:not([hidden])')) {
      if(workspace.id==="home-workspace" || pending.has(workspace))continue;
      const rails=new Map();
      for(const tabs of workspace.querySelectorAll(toolkitEditorRibbonTabs)) {
        if(tabs.closest('[id$="-workspace"]')!==workspace)continue;
        rails.set(tabs,true);
        for(const tab of tabs.querySelectorAll(':scope > [role="tab"][aria-controls]')){
          const panel=document.getElementById(tab.getAttribute("aria-controls"));
          if(workspace.contains(panel)&&panel.matches(".writer-tool-row, .suite-toolbar, .app-ribbon-actions")&&!rails.has(panel))
            rails.set(panel,false);
        }
      }
      if(!rails.size)continue;
      pending.add(workspace);
'''+src[j:]
    src=src.replace('const pending = new Map();','const pending = new WeakSet();')
    src=src.replace('document.fonts?.ready.then(schedule);','document.fonts?.addEventListener("loadingdone",schedule);')
    bundle=bundle[:a]+src+bundle[b:]
    edit('  document.fonts?.ready.then(update);','  if(tabs.childElementCount)document.fonts?.ready.then(update);')
    edit('    toolkitHomeNameCanvas ??= Po("canvas").getContext("2d");','''    if(!document.querySelector(".toolkit-home-filename[data-filename]"))return;
    toolkitHomeNameCanvas ??= Po("canvas").getContext("2d");''')
    edit('  document.fonts.ready.then(toolkitHomeFitNames);','  document.fonts.addEventListener("loadingdone",toolkitHomeFitNames);')
    edit('  new MutationObserver(paintArtwork).observe(root,','''  let artworkFrame116;
  function paintOnce116(){
    artworkFrame116??=requestAnimationFrame(()=>{artworkFrame116=null;paintArtwork()});
  }
  new MutationObserver(paintOnce116).observe(root,''')
    edit('  new MutationObserver(paintArtwork).observe(home,','  new MutationObserver(paintOnce116).observe(home,')
    edit('function yve(){return SAe(toolkitEditorAppearance.text === "dark" ? HZt : CAe)}',
         """var codeThemes116;
function yve(){
  codeThemes116??=new Map();
  const palette=toolkitEditorAppearance.text==="dark"?HZt:CAe;
  if(!codeThemes116.has(palette))codeThemes116.set(palette,SAe(palette));
  return codeThemes116.get(palette);
}""")
    edit('  zn.dispatch({effects:bve.reconfigure(yve())});\n  if(nt&&zs(nt)==="markdown")Cnt(0);',
         """  const palette=yve();
  if(bve.get(zn.state)!==palette)zn.dispatch({effects:bve.reconfigure(palette)});
  if(nt&&zs(nt)==="markdown")Cnt(0);""")
    return header,bundle
