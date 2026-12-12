"""Batch indexed session reads without changing the order of document opens."""


def apply(header, bundle):
    start = bundle.index("async function jet(t){")
    end = bundle.index('}catch(r){ywe("Ein lokaler Arbeitsstand', start)
    old = bundle[start:end]
    if "toolkitPrepareStartupWindows(e)" not in old or "await PG(s,{preserveId:!0,activate:!1})" not in old:
        raise ValueError("Unexpected session restore entry point")
    new = '''async function jet(t){
  const restoreOnlyThisWindow = toolkitConsumeBrowserUpdateReload();
  ({apps:wh,current:Awe,go:Owe,status:ywe}=t);
  const nativeHome = toolkitIsNativeDocumentsStartup();
  const nativeStandalone = toolkitIsNativeStandaloneStartup();
  const foldOtherWindows = !nativeHome && !nativeStandalone && (vh==="main" || vh===toolkitIsolationPrefix()) &&
    navigator.locks && !restoreOnlyThisWindow;
  const keys = [bwe(vh), ...(nativeHome ? [toolkitNativeSessionKey] : [])];
  let e, n=[];
  const lastBackground = new Map();
  try {
    const [, directory] = await Promise.all([
      Promise.allSettled(Object.values(t.initialization)),
      toolkitReadStartupDecks(keys, nativeHome || Boolean(foldOtherWindows)),
    ]);
    e = directory.values.get(bwe(vh));
    let sources = e ? [e] : [];
    if (nativeHome) {
      const prepared = await toolkitPrepareStartupWindows(e, directory.lists, directory.values.get(toolkitNativeSessionKey));
      toolkitStartupWindows = prepared.windows;
      e = prepared.main;
      sources = e ? [e] : [];
    } else if (nativeStandalone) {
      toolkitStartupWindows = await toolkitPrepareStandaloneWindows();
    } else if (foldOtherWindows) {
      const held = new Set((await navigator.locks.query()).held.map(lock => lock.name));
      sources.push(...directory.lists.filter(list=>list.slot!==vh && toolkitSavedSlotInScope(list.slot) &&
        list.rows.length && !held.has(Oet+list.slot)));
    }
    const isolation = toolkitIsolationArea();
    for (const source of sources) {
      const rows = source.rows.filter(row => Met(row.workspace) && (!isolation || row.workspace===isolation));
      const local = source === e;
      // Preserve same-editor mutation order and cap how many stored file
      // snapshots are resident at once during a large restore.
      for (let offset=0; offset<rows.length; offset+=16) {
        const batch = rows.slice(offset, offset+16);
        const appDocuments = new Map();
        const getDocuments = area => {
          if (!appDocuments.has(area)) appDocuments.set(area, new Set(wh[area].documents().map(doc=>doc.id)));
          return appDocuments.get(area);
        };
        const ids = batch.flatMap(row=>{
          const exists = local && getDocuments(row.workspace).has(row.originalId);
          return !exists || row.pending && wh[row.workspace].applyPending ? [row.id] : [];
        });
        const {values: snapshots} = await toolkitReadStartupDecks(ids);
        for (const row of batch) {
          if (local) cre(row.workspace,row.originalId,row.order);
          const snapshot = snapshots.get(row.id);
          if (!snapshot) continue;
          const app = wh[row.workspace];
          if (!local || !getDocuments(row.workspace).has(row.originalId)) {
            const background = snapshot.workspace === "text" ||
              snapshot.workspace === "writer" && /\\.kwrite$/iu.test(snapshot.data?.name ?? "");
            const restored = await PG(snapshot,{preserveId:true,activate:false,background});
            if (background) lastBackground.set(snapshot.workspace, restored);
            else lastBackground.delete(snapshot.workspace);
            if (local) getDocuments(row.workspace).add(restored);
          } else if (row.pending && app.applyPending) {
            app.applyPending(row.originalId,snapshot.data);
          }
        }
      }
      if (!local) n.push(...source.rows.map(row=>row.id),bwe(source.slot));
    }
    for (const row of e?.rows??[]) {
      const app = row.active && wh[row.workspace];
      if (!app) continue;
      if (app.documents().some(doc=>doc.id===row.originalId)) lastBackground.delete(row.workspace);
      app.openDocument(row.originalId,{focus:false});
    }
'''
    bundle = bundle[:start] + new + bundle[end:]
    replacements = {
        'return document.addEventListener("kulinna:documents",_S),document.addEventListener("kulinna:workspace-changed",_S)':
            '''for (const [area,id] of lastBackground) wh[area].openDocument(id,{focus:false});
return document.addEventListener("kulinna:documents",_S),document.addEventListener("kulinna:workspace-changed",_S)''',
        'async function PG(t,{preserveId:e=!1,activate:n=!0}={})':
            'async function PG(t,{preserveId:e=!1,activate:n=!0,background=false}={})',
        'recoveredDirty:t.dirty};if((r.restoreSession?await r.restoreSession(t.data,a):await r.openFile(t.data,a))':
            'recoveredDirty:t.dirty,restoreInBackground:background};if((r.restoreSession?await r.restoreSession(t.data,a):await r.openFile(t.data,a))',
        'path:t.path,project:o,snapshot:r}),!0}async function Pve':
            'path:t.path,project:o,snapshot:r,open:!e.restoreInBackground}),!0}async function Pve',
        'e.className="writer-paper";let n=document.createElement("div");':
            'e.className="writer-paper";e.hidden=t.restoreInBackground===true;let n=document.createElement("div");',
        'Qot.append(a.tab),Ui.push(a),oA(a),sA(),a}function Uen':
            'Qot.append(a.tab),Ui.push(a),t.restoreInBackground?DZ(a):oA(a),sA(),a}function Uen',
        r'return jk({...i,...e.restoreId&&{documentId:e.restoreId},dirty:!!e.recoveredDirty}),uo("\u201E"+t.name+"\u201C ge\xF6ffnet."+(i.warnings?" Einzelne Word-Elemente wurden beim Import vereinfacht.":"")),!0}function gC':
            r'const restored=jk({...i,...e.restoreId&&{documentId:e.restoreId},dirty:!!e.recoveredDirty,restoreInBackground:e.restoreInBackground});uo("\u201E"+t.name+"\u201C ge\xF6ffnet."+(i.warnings?" Einzelne Word-Elemente wurden beim Import vereinfacht.":""),restored);return !0}function gC',
    }
    for old, new in replacements.items():
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected startup activation anchor: {old}")
        bundle = bundle.replace(old, new, 1)
    return header, bundle
