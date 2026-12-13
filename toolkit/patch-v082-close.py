"""Close the requested records in tab order and checkpoint every suite window."""
def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected close anchor: {old[:95]}")
        bundle = bundle.replace(old, new, 1)

    # A contextmenu re-dispatched to the hidden sidebar is anchored outside
    # the viewport. Keep the actual button as anchor for mouse and keyboard.
    edit('  const area = toolkitIsolationArea();\n  if (area) {\n    document.documentElement.dataset.toolkitIsolated',
         '''  function sidebarContext82(event) {
    const button = event.target.closest?.("#at-rail [data-at],#at-rail .at-logo,#kt-all-apps [data-area]");
    if (!button) return;
    const workspace = button.dataset.at || button.dataset.area;
    if (!button.matches(".at-logo") && !toolkitIsEditorArea(workspace)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (button.matches(".at-logo")) {
      if (toolkitIsolationArea()) return;
      const rect = button.getBoundingClientRect();
      sd({anchor:button, x:event.clientX||rect.right, y:event.clientY||rect.top,
        items:[{icon:"power",label:"Alles speichern und Toolkit beenden",
                action:()=>toolkitCloseWorkspace(toolkitSuiteClose)}]});
    } else {
      showMenu(event, button, workspace, !!toolkitIsolationArea());
    }
  }
  document.addEventListener("contextmenu", sidebarContext82, true);
  document.addEventListener("keydown", event => {
    if (event.key==="ContextMenu" || event.shiftKey && event.key==="F10") sidebarContext82(event);
  }, true);
  const area = toolkitIsolationArea();
  if (area) {
    document.documentElement.dataset.toolkitIsolated''')
    edit('? {label: "Schließen", icon: "x", action: () => toolkitCloseWorkspace(workspace)}',
         '''? {label: toolkitStripDocuments(Ls).some(row=>row.workspace===workspace)
          ? "Alle Dokumente schließen" : "Fenster schließen",
         icon: "x", action: () => toolkitCloseWorkspace(workspace)}''')
    edit('if (menuHost && typeof o.showPopover === "function") {',
         'if ((menuHost || n?.closest?.("#at-rail,#kt-all-apps,#global-document-tabs")) && typeof o.showPopover === "function") {')
    edit('    if (force) kE(record, "force-close");',
         '    if (force) { kE(record, "select"); kE(record, "force-close"); }')
    # Never ask in a hidden owner window. The owner resolves the real record
    # by ID instead of treating a routing message as a document.
    edit('async function toolkitCloseIncomingDocument(record, apps, goTo) {',
         '''async function toolkitCloseIncomingDocument(record, apps, goTo) {
  const local82 = ure(apps).find(row=>row.workspace===record.workspace && row.id===record.id);
  if (!local82) return false;
  record = {...record,...local82};''')
    edit('    else a7e(record, apps);\n    return;', '''    else a7e(record, apps);
    return true;''')
    edit('    toolkitPendingClose.resolve("discard");', '    toolkitPendingClose.resolve();')
    edit('  if (discard || empty) return finish("discard");', '''  if (discard || empty) return finish("discard");
  if (background || grouped) return finish("save");''')
    edit('  if (!live.dirty || toolkitDocumentVersions.isSaved(record.workspace, record.id, live)) return finish("clean");',
         '  if ((!live.dirty && !live.pending) || toolkitDocumentVersions.isSaved(record.workspace, record.id, live)) return finish("clean");')
    edit('        const saved = await toolkitDocumentVersions.flush(record.workspace, record.id);\n        if (!saved) {\n          if (app.saveLocal) await app.saveLocal(record.id);\n          else await toolkitSaveClosedDocument({...record, dirty: live.dirty}, app);\n        }',
         '''        await toolkitPersistClose82(record, app);''')
    edit('      if (grouped) await saved;', '      await saved;')
    # Only update a previously approved path. Unconfirmed files get a
    # separate library copy with their own name and no inherited bindings.
    start=bundle.index('  const boundId = ',bundle.index('async function toolkitSaveClosedDocument(record, app) {'))
    end=bundle.index('  document.dispatchEvent(new Event("kulinna:archive-changed"));',start)
    bundle=bundle[:start]+r'''  const fileKey = SNe(record.workspace, record.id);
  const linked = yhe.get(fileKey) ?? await Br("fileLocations", fileKey);
  const original = linked?.original81 || linked;
  const previous = await Br("documents", original?.archiveId || fileKey);
  const suffix = name => name?.match(/\.[^.]+$/u)?.[0].toLowerCase();
  const compatible = !!suffix(blob.name) && suffix(original?.filename)===suffix(blob.name);
  const approved = compatible && original?.manual81 && !linked?.original81;
  let saved;
  if (approved && original.nativeFileId && eh) {
    saved = await xhe(blob, original.filename, "existing", original.nativeFileId);
    if (!saved) throw new Error("Die Datei wurde nicht gespeichert.");
  } else if (approved && original.browserFileHandle &&
             await original.browserFileHandle.queryPermission({mode:"readwrite"})==="granted") {
    saved = await toolkitWriteBrowserSave(original.browserFileHandle,blob,original.filename);
  }
  const reuse = previous && !previous.template && previous.workspace===record.workspace &&
      previous.documentId===record.id && suffix(previous.filename)===suffix(blob.name) &&
      (saved || !toolkitExternalSaveTarget(previous) && !toolkitExternalSaveTarget(linked));
  const recovered = !reuse && !saved && (await Br("documents")).find(row =>
      row.workspace===record.workspace && row.closeCopy82===record.id &&
      !toolkitExternalSaveTarget(row) && suffix(row.filename)===suffix(blob.name));
  const base = (reuse ? previous : recovered);
  const id = base?.id || $e();
  const name = saved?.filename || base?.filename || blob.name;
  const entry = await toolkitUniqueArchiveEntry({
    ...base, id, documentId:record.id, workspace:record.workspace,
    title:base?.title || toolkitDocumentNameParts(name).name || record.title,
    filename:name, folder:base?.folder ?? previous?.folder ?? "", blob,
    modified:saved?.modified ?? Date.now(),
    ...(saved ? {} : {destination:"library",closeCopy82:record.id})
  });
  await dr([{table:"documents",key:id,value:entry}]);
  if (!saved && toolkitExternalSaveTarget(original))
    P1("In Documents gesichert: "+entry.filename+" · Original unverändert.");
''' + bundle[end:]
    edit('let toolkitPendingClose;', '''async function toolkitPersistClose82(record, app) {
  const {workspace,id}=record;
  const current = () => app.documents().find(row=>row.id===id);
  const before = current();
  if (!before) throw new Error("Dokument nicht mehr geöffnet.");
  if (toolkitDocumentAutosave.enabled(workspace,id)) {
    if (!await toolkitDocumentVersions.flush(workspace,id))
      throw new Error("Die automatische Sicherung ist noch nicht abgeschlossen.");
  } else if (app.saveLocal) {
    if (await app.saveLocal(id)===false) throw new Error("Speichern abgebrochen.");
  } else await toolkitSaveClosedDocument(record,app);
  const after = current();
  if (after?.dirty && (before.revision!==after.revision || before.title!==after.title))
    throw new Error("Der Inhalt hat sich während des Speicherns geändert. Bitte erneut schließen.");
}

function toolkitCloseTabItems82(record, apps) {
  const ordered=toolkitStripDocuments(apps);
  const index=ordered.findIndex(row=>row.documentKey===record.documentKey);
  if(index<0) return [];
  const activeKey=document.querySelector('#global-document-tabs [aria-selected=true]')?.parentElement?.dataset.documentKey;
  const active=ordered.findIndex(row=>row.documentKey===activeKey);
  function item(label,rows) {
    if(!rows.length) return null;
    return {icon:"x",label,action:async()=>{
      for(const row of rows) {
        if(!await toolkitCloseDocument(row,apps,null,{grouped:true})) break;
      }
    }};
  }
  return [
    active>=0 && item("Dazwischen schließen",ordered.slice(Math.min(active,index)+1,Math.max(active,index))),
    item("Andere schließen",ordered.filter((_,i)=>i!==index)),
    item("Rechts schließen",ordered.slice(index+1)),
  ].filter(Boolean);
}

let toolkitPendingClose;''')
    edit('toolkitForceDocumentItem(w.record,m,t),toolkitDocumentHistoryItem(w.record,m)',
         '...toolkitCloseTabItems82(w.record,t),toolkitForceDocumentItem(w.record,m,t),toolkitDocumentHistoryItem(w.record,m)')
    # Standard browser + native suite exit use the same validated save routine.
    start=bundle.index('async function toolkitConfirmSuiteChanges(record, app) {')
    end=bundle.index('const toolkitDocumentVersions =',start)
    bundle=bundle[:start]+'''async function toolkitConfirmSuiteChanges(record, app) {
  await toolkitPersistClose82(record,app);
  return true;
}

''' + bundle[end:]
    edit('if (!record.dirty || toolkitIsEmptyNewDocument(record, app)) continue;',
         '''if ((!record.dirty && !app.documents().find(row=>row.id===record.id)?.pending) ||
          toolkitIsEmptyNewDocument(record, app)) continue;''')
    edit('    if (forUpdate) await toolkitCheckpointForUpdate(checkpoint);\n    else await checkpoint();',
         '    await toolkitCheckpointForUpdate(checkpoint);')
    edit('Alle Fenster werden geschlossen. Über offene Änderungen entscheidest du vor dem Beenden.',
         'Geänderte Dokumente werden gesichert und alle Toolkit-Fenster geschlossen. Externe Originale ohne Freigabe bleiben unverändert.')
    edit('      }], "Weiter"));\n    } : saveSession', '      }], "Speichern und beenden"));\n    } : saveSession')
    edit('    if (vC() && !await toolkitCloseReferenceDraft()) return false;',
         '    if (vC() && !await toolkitSaveReferenceDraft()) return false;')
    edit('    if (!await toolkitCloseReferenceDraft()) return {closed: false};',
         '    if (!await toolkitSaveReferenceDraft()) return {closed: false};')
    # A Toolkit hub can be a second window when its original startup window
    # became an editor. Closing that hub must also run the suite transaction.
    edit('u.isTrusted&&n(a)}),r.append(c)', '''u.isTrusted&&(a==="close" && !toolkitIsolationArea() &&
        !toolkitIsNativeDocumentsStartup() && toolkitAssignedWindowWorkspace==="home" &&
        !document.getElementById("home-workspace").hasAttribute("data-docs-explorer")
        ? toolkitCloseWorkspace(toolkitSuiteClose) : n(a))}),r.append(c)''')
    # The local editors use a modal workspace. Their native close hook
    # commits edits synchronously and refuses to close on a write conflict.
    edit('async function toolkitSaveWindowForSuiteExit(checkpoint = hk, forUpdate = Boolean(toolkitBrowserUpdateLease)) {',
         '''function toolkitCloseHub82() {
  const modal = document.querySelector("dialog:modal");
  if (modal && document.querySelector("dialog:modal:not(#kt-hub70)")) return false;
  return !modal || toolkitHub70.close()!==false;
}

async function toolkitSaveWindowForSuiteExit(checkpoint = hk, forUpdate = Boolean(toolkitBrowserUpdateLease)) {''')
    edit('if (document.querySelector("dialog:modal") || !await document.getElementById("toolkit-preferences").toolkitSaveSettingsForExit()) return false;',
         'if (!toolkitCloseHub82() || !await document.getElementById("toolkit-preferences").toolkitSaveSettingsForExit()) return false;')
    edit('if (document.querySelector("dialog:modal")) { requestAttention(); return {closed: false}; }',
         'if (suite ? !toolkitCloseHub82() : document.querySelector("dialog:modal")) { requestAttention(); return {closed: false}; }')
    edit('if (document.querySelector("dialog:modal")) return false;\n      return Boolean(await Kt("Toolkit beenden?",',
         'if (document.querySelector("dialog:modal:not(#kt-hub70)")) return false;\n      return Boolean(await Kt("Toolkit beenden?",')
    return header,bundle
