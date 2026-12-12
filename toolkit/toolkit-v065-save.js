// An opt-in belongs to an open document, never to a user profile or a filename.
const toolkitDocumentAutosave = (() => {
  const targets = new Map();
  const key = toolkitDocumentVersionKey;
  const target = (workspace, id) => targets.get(key(workspace, id));
  const enabled = (workspace, id) => !!target(workspace, id);
  const supports = (workspace, id) => toolkitDocumentVersions.supports(workspace, id) &&
    Boolean(toolkitDocumentVersionLive(workspace, id));

  function changed(workspace, id) {
    window.dispatchEvent(new CustomEvent("toolkit-autosave-change", {detail: {workspace, id}}));
  }

  function forget(workspace, id) {
    if (targets.delete(key(workspace, id))) changed(workspace, id);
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
      const current = toolkitDocumentVersionLive(workspace, id);
      const title = current.title || current.csl?.title || "Dokument";
      const local = workspace === "invoice" || workspace === "references";
      const location = local ? null : await toolkitDocumentVersions.location(workspace, id);
      if (location?.external) {
        e4("Speichere zuerst mit „Speichern unter“ eine lokale Kopie. Die externe Datei bleibt unverändert.");
        return false;
      }
      const destination = workspace === "invoice" ? "als lokalen Rechnungsentwurf" :
        workspace === "references" ? "in der Quellenbibliothek" :
        location.archive ? "in „Lokal“ unter „" + location.archive.filename + "“" : "als neues Dokument in „Lokal“";
      if (!await Kt("Automatisch speichern?", [{message:
        "Bis zum Schließen speichert das Toolkit Änderungen an „" + title + "“ " + destination +
        ". Das gilt auch für bereits offene Änderungen."}], "Aktivieren")) return false;
      if (!supports(workspace, id)) return false;
      const record = toolkitDocumentVersionLive(workspace, id);
      const snapshot = await toolkitDocumentVersionCapture(workspace, id);
      if (!snapshot?.data || !supports(workspace, id)) {
        e4("Ergänze zuerst einen Titel und versuche es erneut.");
        return false;
      }
      targets.set(key(workspace, id), {workspace, id, archiveId: location?.archive?.id ?? location?.binding});
      toolkitDocumentVersions.observe(workspace, record, snapshot);
      changed(workspace, id);
      return true;
    } catch (error) {
      forget(workspace, id);
      e4("Automatisches Speichern konnte nicht aktiviert werden. " + error.message);
      return false;
    }
  }

  return {enabled, supports, target, set, forget};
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
