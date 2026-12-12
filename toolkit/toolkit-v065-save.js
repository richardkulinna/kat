// An opt-in belongs to an open document, never to a user profile or a filename.
const toolkitDocumentAutosave = (() => {
  const targets = new Map();
  const key = toolkitDocumentVersionKey;
  const target = (workspace, id) => targets.get(key(workspace, id));
  const enabled = (workspace, id) => !!target(workspace, id);
  const supports = (workspace, id) => toolkitDocumentVersions.supports(workspace, id) &&
    Boolean(toolkitDocumentVersionLive(workspace, id));

  const storageKey = (area,id) => "autosave-target-v1:" + key(area,id);
  async function remember(area,id) {
    const value = target(area,id);
    if (!value) return;
    try {
      await dr([{table:"decks",key:storageKey(area,id),value}]);
    } catch {
      e4("Die automatische Sicherung ist aktiv, muss aber nach einem Neustart erneut freigegeben werden.");
    }
  }
  async function resume(area,id) {
    try {
      const value = await Br("decks",storageKey(area,id));
      if (!value || value.workspace!==area || value.id!==id || !supports(area,id)) return;
      if (area!=="invoice" && area!=="references") {
        const loc=await toolkitDocumentVersions.location(area,id);
        if (loc.external || (loc.archive?.id??loc.binding)!==value.archiveId) return;
      }
      const disk=value.disk;
      if (disk?.handle && await disk.handle.queryPermission({mode:"readwrite"})!=="granted")
        throw new Error();
      if (!supports(area,id)) return;
      targets.set(key(area,id),value);
      changed(area,id);
    } catch { e4("Gib den Speicherort zum automatischen Speichern erneut frei."); }
  }

  function changed(workspace, id) {
    _S();
    window.dispatchEvent(new CustomEvent("toolkit-autosave-change", {detail: {workspace, id}}));
  }

  function forget(workspace, id) {
    if (targets.delete(key(workspace, id))) {
      void dr([{table:"decks",key:storageKey(workspace,id)}]).catch(()=>{});
      changed(workspace,id);
    }
  }

  async function set(workspace, id, on) {
    if (!on) {
      forget(workspace, id);
      await toolkitDocumentVersions.stop(workspace, id);
      return false;
    }
    if (enabled(workspace, id)) return true;
    if (!supports(workspace, id)) return false;
    try {
      const local = workspace === "invoice" || workspace === "references";
      const location = local ? null : await toolkitDocumentVersions.location(workspace, id);
      const record = toolkitDocumentVersionLive(workspace, id);
      const snapshot = await toolkitDocumentVersionCapture(workspace, id);
      if (!snapshot?.data || !supports(workspace, id)) {
        e4("Ergänze zuerst einen Titel und versuche es erneut.");
        return false;
      }
      let archiveId = location?.archive?.id ?? location?.binding;
      const filename = location?.archive?.filename;
      const file = !local && (location.external || filename) ? await toolkitDocumentVersionFile(snapshot) : null;
      if (location?.external || filename && whe(filename) !== whe(file?.name ?? "")) {
        if (!file) throw new Error("Dieses Format kann nicht lokal gespeichert werden.");
        const choice = await Kt("Lokale Kopie speichern", [
          {message:"Die Originaldatei bleibt unverändert. Weitere Änderungen und Strg+S gelten für die lokale Kopie."},
          {name:"name", label:"Dateiname", value:toolkitDocumentNameParts(file.name).name, required:true, maxLength:180},
        ], "Lokal speichern");
        if (!choice || !supports(workspace, id)) return false;
        archiveId = $e();
        const name = toolkitSuggestedSaveFilename(choice.name, whe(file.name));
        const entry = {id:archiveId, workspace, documentId:id, title:toolkitDocumentNameParts(name).name,
          filename:name, blob:file, folder:"", modified:snapshot.updated, destination:"library"};
        const binding = toolkitSavedFileLocation({...entry, archiveId, editorTitle:record.title});
        await dr([{table:"documents", key:archiveId, value:entry},
          {table:"fileLocations", key:location.binding, value:binding}]);
        yhe.set(location.binding, binding);
        document.dispatchEvent(new Event("kulinna:archive-changed"));
      }
      targets.set(key(workspace, id), {workspace, id, archiveId});
      // Resolve only after the actual local write, even on a pristine first save.
      if (!await toolkitDocumentVersions.flush(workspace, id, {initial:true})) {
        throw new Error("Prüfe den aktuellen Dokumentstand und versuche es erneut.");
      }
      changed(workspace, id);
      return true;
    } catch (error) {
      forget(workspace, id);
      await toolkitDocumentVersions.stop(workspace, id);
      e4("Automatisches Speichern konnte nicht aktiviert werden. " + error.message);
      return false;
    }
  }

  return {enabled, supports, target, set, forget, remember, resume};
})();

function toolkitExternalSaveTarget(item) {
  return !!(item?.nativeFileId || item?.path || item?.browserFileHandle ||
    item?.destination && item.destination !== "library");
}

// Updates and native suite exits may originate in a different window. Ask here
// before writing any document that has no active local autosave target.
async function toolkitConfirmSuiteChanges(record, app) {
  if (await toolkitDocumentVersions.canAutoClose(record.workspace, record.id)) {
    if (await toolkitDocumentVersions.flush(record.workspace, record.id)) return true;
  }
  let discard = false;
  const ask = toolkitMenuExit({
    dirty: () => true,
    name: () => record.title,
    save: async () => {
      if (app.saveLocal) await app.saveLocal(record.id);
      else await toolkitSaveClosedDocument(record, app);
      return true;
    },
    discard: () => { discard = true; },
  });
  const proceed = await new Promise(resolve => ask(() => resolve(true), undefined, () => resolve(false)));
  if (!proceed || !discard) return proceed;
  return toolkitCloseDocument(record, Ls, null, {discard:true, grouped:true});
}
