"""Install document-scoped disk mirrors and optional native launcher capabilities."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Disk autosave integration point changed: {old[:90]}")
        bundle = bundle.replace(old, new)

    anchor = '<fieldset id="toolkit-native-file-types" hidden>'
    if header.count(anchor) != 1:
        raise ValueError("Missing document preferences")
    header = header.replace(anchor, '''<fieldset id="kt-save-folder">
        <legend>Automatisch speichern</legend><div class="toolkit-settings-group-rows">
        <p id="kt-save-path" role="status" style="overflow-wrap:anywhere"></p>
        <div class="kit-setting-links">
          <button type="button" id="kt-save-choose" hidden>Ordner wählen</button>
          <button type="button" id="kt-save-reset" hidden>Ordner zurücksetzen</button>
        </div>
        <p class="toolkit-interface-help">Die Ordnerwahl gilt sofort für neu aktivierte Sicherungen auf diesem Gerät. Bereits geöffnete Sicherungen behalten ihren Speicherort. Originale bleiben unverändert.</p>
        </div></fieldset>''' + anchor)
    edit('r.push({id:u,workspace:s,originalId:c.id,',
         'r.push({id:u,workspace:s,originalId:c.id,autosave76:toolkitDocumentAutosave.enabled(s,c.id),')
    edit('    for (const row of e?.rows??[]) {',
         '    for (const row of e?.rows??[]) {\n      if (row.autosave76===true) await toolkitDocumentAutosave.resume(row.workspace,row.originalId);')
    anchor = 'const toolkitDocumentAutosave = (() => {'
    edit(anchor, (root / 'toolkit-v068-save.js').read_text(encoding="utf-8") + '\n' + anchor)
    edit('const local = workspace === "invoice" || workspace === "references";',
         'const disk = await toolkitDiskAutosave.destination();\n      const local = workspace === "invoice" || workspace === "references";')
    edit('targets.set(key(workspace, id), {workspace, id, archiveId});',
         'targets.set(key(workspace, id), {workspace, id, archiveId, disk});')
    edit('e4("Automatisches Speichern konnte nicht aktiviert werden. " + error.message);',
         'if(error.name !== "AbortError") e4("Automatisches Speichern konnte nicht aktiviert werden. " + error.message);')
    edit('  // Serialize after any pending idle write.', """  // A just-typed change can still be waiting for the normal debounce.
  // Wait for opted-in mirrors before relinquishing the window to the updater.
  for (const [area, app] of Object.entries(wh)) {
    for (const record of app.documents()) {
      if (record.dirty && toolkitDocumentAutosave.enabled(area,record.id)) {
        if (!await toolkitDocumentVersions.flush(area,record.id))
          throw new Error("Sicherung noch nicht abgeschlossen. Versuche es gleich erneut.");
      }
    }
  }
  // Serialize after any pending idle write.""")
    edit('    entry.backupCandidate = record;', '''    if (!restore && active(entry)) {
      try { await toolkitDiskAutosave.write(toolkitDocumentAutosave.target(workspace,id)?.disk, snapshot, archive?.file); await toolkitDocumentAutosave.remember(workspace,id); }
      catch (error) {
        entry.saved = null;
        toolkitDocumentAutosave.forget(workspace,id);
        void stop(workspace,id);
        throw error;
      }
    }
    entry.backupCandidate = record;''')
    edit('if (previous !== next) e4(next ? "Lokal gespeichert. Weitere Änderungen werden automatisch gespeichert." : "Automatisches Speichern ist aus.");',
         '''if (previous !== next) {
        const path = toolkitDocumentAutosave.target(workspace,id)?.disk?.label;
        e4(!next ? "Automatisches Speichern ist aus." : path ? "Datei gesichert in " + path :
          "Nur in der App gespeichert. Für eine Datei auf dem PC brauchst du einen Browser mit Ordnerzugriff oder das aktuelle Windows-Setup.");
      }''')
    edit('    toolkitDocumentAutosave.forget(entry.workspace, entry.id);\n    void stop(entry.workspace, entry.id);',
         '''    toolkitDocumentAutosave.forget(entry.workspace, entry.id);
    entry.saved = null;
    e4("Automatisches Speichern angehalten. " + (error?.message || ""));
    void stop(entry.workspace, entry.id);''')
    anchor = 'let toolkitAssignedWindowWorkspace = "home";'
    edit(anchor, (root / 'toolkit-v068-hub.js').read_text(encoding="utf-8") + '\n' + anchor)
    edit('if (!go) return activeWorkspace;', '''if (!go) return activeWorkspace;
  if (toolkitNativeHubs && document.getElementById("toolkit-preferences")?.hidden) {
    if (!documents.length && document.body.dataset.overview) return toolkitAssignedWindowWorkspace = document.body.dataset.overview;
    if (!documents.length && activeWorkspace === "home") return toolkitAssignedWindowWorkspace = "home";
  }''')
    edit('return go && !toolkitIsolationArea() && !documents.length && (_u === "home" || Boolean(toolkitBorrowedDocumentsOverview));',
         '''if (toolkitNativeHubs && !document.getElementById("home-workspace").hasAttribute("data-docs-explorer")) return false;
  return go && !toolkitIsolationArea() && !documents.length && (_u === "home" || Boolean(toolkitBorrowedDocumentsOverview));''')
    edit('if (toolkitIsDocumentsOrigin(local)) return workspace !== "home";',
         '''if (toolkitIsDocumentsOrigin(local)) return workspace !== "home";
  if (toolkitNativeHubs && !local.length && toolkitAssignedWindowWorkspace === "home" && !toolkitPeerWindowAreas.has(workspace)) return false;''')
    edit('windowWorkspace,borrowedOverview:toolkitBorrowedDocumentsOverview,',
         'windowWorkspace,documentsHub:toolkitNativeHubs && windowWorkspace==="home" && va("home-workspace").hasAttribute("data-docs-explorer"),borrowedOverview:toolkitBorrowedDocumentsOverview,')
    edit('if (event.detail === 1 && go && !Ls[workspace]?.documents().length &&',
         'if (event.detail === 1 && go && !toolkitNativeHubs && !Ls[workspace]?.documents().length &&')
    return header, bundle
