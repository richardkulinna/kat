"""Preserve local session snapshots separately from explicit file saves."""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f'Unexpected restore anchor: {old[:80]}')
        bundle=bundle.replace(old,new,1)

    # Clean files are eligible for session resume. Do not write to the source file,
    # add recent-file entries, or enable automatic saving.
    edit('''if(!d && !toolkitSessionKept.has(u) && toolkitUnchangedPreview(s,c) &&
   !toolkitDocumentAutosave.enabled(s,c.id)) continue;''','')
    # Give app-only links an independent live lock and draft namespace.
    edit('var toolkitExtraSlot75;', '''var toolkitExtraSlot75;
const toolkitPortalArea78 = (() => {
  if (go || vh!=="main" || toolkitIsWebsitePreview() || !navigator.locks ||
      document.documentElement.hasAttribute("data-kt-practice")) return "";
  const query=new URLSearchParams(location.hash.slice(1)), area=query.get("app");
  if (query.has("vorschau-weiter") || !(toolkitIsEditorArea(area) ||
      ["boards","notes","flow","documents"].includes(area))) return "";
  // A previous app-only launch may have opened other apps afterwards. Start
  // with an empty slot and import just the requested rows from unlocked slots.
  // Browser updates, on the other hand, must resume this exact window.
  const key="kt-portal78:"+area;
  let previous;
  try { previous=sessionStorage.getItem(key); } catch {}
  if (toolkitHasBrowserUpdateReload() && !previous) return "";
  const instance=toolkitHasBrowserUpdateReload() ? previous : crypto.randomUUID();
  vh=toolkitExtraSlot75="portal-"+area+"-"+instance;
  try {sessionStorage.setItem(key,instance)} catch {}
  return area;
})();''')
    edit('!nativeStandalone && (vh==="main" || vh===toolkitIsolationPrefix())',
         '!nativeStandalone && (vh==="main" || vh===toolkitIsolationPrefix() || Boolean(toolkitPortalArea78))')
    edit('const isolation = toolkitIsolationArea();\n    for (const source of sources) {',
         '''const isolation = toolkitIsolationArea();
    for (const source of sources) {
      const imported=new Set();''')
    edit('const rows = source.rows.filter(row => Met(row.workspace) && (!isolation || row.workspace===isolation));',
         '''const rows = source.rows.filter(row => Met(row.workspace) && (!isolation || row.workspace===isolation) &&
        (source===e || !toolkitPortalArea78 || row.workspace===toolkitPortalArea78));''')
    edit('list.rows.length && !held.has(Oet+list.slot)));',
         'list.rows.length && !list.recoveryOnly && !list.recoverySource && !held.has(Oet+list.slot)));')
    edit('if (local) cre(row.workspace,row.originalId,row.order);',
         'if (local || !getDocuments(row.workspace).has(row.originalId)) cre(row.workspace,row.originalId,row.order);')
    edit('toolkitSessionKept.add(Aet(vh,snapshot.workspace,restored));',
         '''toolkitSessionKept.add(Aet(vh,snapshot.workspace,restored));
            if (!local) {
              imported.add(row.id);
              if (row.autosave76===true) await toolkitDocumentAutosave.resume(row.workspace,restored);
            }''')
    edit('if (!local) n.push(...source.rows.map(row=>row.id),bwe(source.slot));',
         '''if (!local && imported.size) {
        const remaining=source.rows.filter(row=>!imported.has(row.id));
        n.push(...Array.from(imported,key=>({table:"decks",key})),
          {table:"decks",key:bwe(source.slot),value:remaining.length?{...source,rows:remaining}:undefined});
      }''')
    edit('n.length&&(await hk(),await dr(n.map(r=>({table:"decks",key:r}))))',
         'n.length&&(await hk(),await dr(n))')

    # Park complete Windows groups under their existing slots. Even a mixed
    # legacy list is first split into one committed slot per workspace.
    edit('async function toolkitPrepareStartupWindows(main, lists, previous) {',
         '''async function toolkitPrepareStartupWindows(main, lists, previous,
    area = new URLSearchParams(location.hash.slice(1)).get("restore-area")) {''')
    edit('(!resume || resume.has(list.slot)))];','(!resume || list.parked78 || resume.has(list.slot)))];')
    edit('!list.recoveryOnly && !resume.has(list.slot) &&',
         '!list.recoveryOnly && !list.parked78 && !resume.has(list.slot) &&')
    edit('function plan(workspace, instance, rows, source) {\n    windows.push({',
         '''function plan(workspace, instance, rows, source) {
    if (area && workspace!==area) {
      write(bwe(instance), {slot:instance,workspace,rows,parked78:true});
      return;
    }
    windows.push({''')
    edit('toolkitLaunchView = kL.then(launch, launch);\n} else if (toolkitIsNativeStandaloneStartup()) {',
         '''toolkitLaunchView = kL.then(launch, launch);
  let resumeQueue78=toolkitLaunchView;
  function resume78(area) {
    resumeQueue78=resumeQueue78.catch(()=>{}).then(async()=>{
      let windows=[];
      try {
        const directory=await toolkitReadStartupDecks([],true);
        // Existing windows hold their own Web Locks. Only parked windows can
        // be added to the running suite by a second app or Toolkit shortcut.
        const held=new Set((await navigator.locks.query()).held.map(lock=>lock.name));
        windows=directory.lists.filter(list=>list.parked78 && list.rows?.length &&
          (!area || area===list.workspace) && !held.has(Oet+list.slot))
          .map(({slot,workspace})=>({workspace,instance:slot}));
      } catch(error) {
        ywe("Weitere Fenster konnten nicht geladen werden. "+error.message);
      } finally {
        bE({type:"kulinna.restore-windows",windows});
      }
    });
  }
  window.addEventListener("toolkit:resume-all",()=>resume78(""));
  window.addEventListener("toolkit:resume-area",event=>resume78(event.detail));
} else if (toolkitIsNativeStandaloneStartup()) {''')
    return header,bundle
