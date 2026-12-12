const toolkitUnboundCatalogue = new Map();
const toolkitRecoveryHidden = new Set();
let toolkitRecoveryTimer;
let toolkitRecoveryScan;
let toolkitRecoveryAgain = false;

const toolkitCatalogueImportHandles = new WeakMap();

async function toolkitChooseCatalogueImports(input, add) {
  if (gy() || window.top !== window || typeof showOpenFilePicker !== "function") {
    input.click();
    return;
  }
  try {
    const handles = await showOpenFilePicker({id:"kulinna-import-documents",multiple:true});
    const files = [];
    for (const handle of handles) {
      const file = await handle.getFile();
      toolkitCatalogueImportHandles.set(file,handle);
      files.push(file);
    }
    await add(files);
  } catch (issue) {
    if (issue.name === "AbortError") return;
    if (issue.name === "SecurityError" || issue.name === "NotSupportedError") input.click();
    else e4(issue.message);
  }
}

function toolkitCatalogueDropHandles(transfer, files) {
  const items = [...transfer.items].filter(item => item.kind === "file");
  if (gy() || items.length !== files.length) return null;
  return Promise.all(items.map((item,index) => {
    try {
      return item.getAsFileSystemHandle?.().then(handle => {
        if (handle?.kind === "file" && handle.name === files[index].name)
          toolkitCatalogueImportHandles.set(files[index],handle);
      }).catch(() => {});
    } catch { return undefined; }
  }));
}

function toolkitCatalogueRecord(record) {
  return typeof record?.id === "string" && record.kind !== "folder" && !record.template &&
    typeof record.workspace === "string" && Boolean(record.filename || record.title);
}

function toolkitCatalogueFileBinding(record, bindings) {
  if (record.nativeFileId || record.browserFileHandle || record.path) return record;
  return bindings.get(record.id) ?? record;
}

function toolkitCatalogueLiveKeys() {
  const keys = new Set();
  for (const document of sp(Ls)) {
    keys.add(document.workspace + ":" + document.id);
    keys.add(SNe(document.workspace,document.id));
  }
  return keys;
}

function toolkitCatalogueLive(record, keys = toolkitCatalogueLiveKeys()) {
  return keys.has(record.id) || keys.has(record.workspace + ":" + record.documentId);
}

async function toolkitCatalogueRecoveryFile(record) {
  if (record.blob instanceof Blob)
    return new File([record.blob], toolkitHomeName(record,true), {type:record.blob.type,lastModified:record.modified ?? Date.now()});
  const id = record.documentId;
  if (!id) return null;
  let file = await toolkitDocumentVersions.current(record.workspace,id).catch(() => null);
  if (file instanceof Blob) return file;
  const versions = await toolkitDocumentVersions.list(record.workspace,id).catch(() => []);
  for (const version of versions) {
    file = await toolkitDocumentVersions.read(record.workspace,id,version.id).catch(() => null);
    if (file instanceof Blob) return file;
  }
  return null;
}

async function toolkitTrashUnboundCatalogue(record, recovery, {automatic = false} = {}) {
  const db = await Kv();
  const moved = await new Promise((resolve,reject) => {
    const tx = db.transaction(["documents","fileLocations","decks"],"readwrite");
    const docs = tx.objectStore("documents"), decks = tx.objectStore("decks");
    const current = docs.get(record.id);
    const locations = tx.objectStore("fileLocations").getAll();
    let changed = false;
    function write() {
      if (current.readyState !== "done" || locations.readyState !== "done") return;
      const latest = current.result;
      if (!toolkitCatalogueRecord(latest) || toolkitCatalogueLive(latest)) return;
      if (automatic && (latest.blob instanceof Blob || latest.nativeFileId || latest.browserFileHandle ||
          latest.path || latest.keepForRelink || locations.result.some(item => item.archiveId === latest.id &&
            (item.nativeFileId || item.browserFileHandle || item.path)))) return;
      const key = toolkitTrashPrefix + latest.id;
      const lookup = decks.get(key);
      lookup.onsuccess = () => {
        if (lookup.result) return;
        const {nativeFileId,browserFileHandle,path,...metadata} = latest;
        const kept = {...metadata, ...(recovery && !(latest.blob instanceof Blob) && {blob:recovery})};
        decks.put({record:kept,deletedAt:Date.now(),catalogueCleanup:true},key);
        docs.delete(latest.id);
        changed = true;
      };
    }
    current.onsuccess = locations.onsuccess = write;
    tx.oncomplete = () => resolve(changed);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
  if (moved) document.dispatchEvent(new Event("kulinna:archive-changed"));
  return moved;
}

async function toolkitPersistRecoveredCatalogue(record, file, saved, handle, destination) {
  let updated = false;
  await toolkitDocumentsMutate(entries => {
    const current = entries.find(item => item.id === record.id);
    if (!current || toolkitCatalogueLive(current)) return [];
    if (current.nativeFileId !== record.nativeFileId || current.browserFileHandle?.name !== record.browserFileHandle?.name ||
        current.modified !== record.modified) return [];
    updated = true;
    return [[current.id,{...current,filename:saved.filename,title:toolkitDocumentNameParts(saved.filename).name,
      modified:saved.modified,blob:file,path:saved.path,nativeFileId:saved.id,destination,keepForRelink:false,
      browserFileHandle:handle,browserArchivePreferred:false}]];
  });
  if (!updated) throw new Error("Die Datei wurde separat gespeichert. Der Ablageeintrag hat sich währenddessen geändert.");
  if (record.documentId) {
    const current = await Br("documents",record.id);
    if (current) await toolkitBindSavedArchive(current.workspace,record.documentId,current);
  }
  document.dispatchEvent(new Event("kulinna:archive-changed"));
  P1("Datei wiederhergestellt und verknüpft.");
}

async function toolkitSaveRecoveryFile(record,file) {
  const filename = file.name || toolkitHomeName(record,true);
  if (gy()) {
    const saved = await xhe(file,filename,"file");
    if (!saved?.id) return false;
    await toolkitPersistRecoveredCatalogue(record,file,saved,undefined,"file");
    return true;
  }
  if (typeof showSaveFilePicker === "function" && window.top === window) {
    try {
      const handle = await showSaveFilePicker({id:"kulinna-recover-document",suggestedName:filename});
      const saved = await toolkitWriteBrowserSave(handle,file,filename);
      await toolkitPersistRecoveredCatalogue(record,file,saved,handle,"browser-file");
      return true;
    } catch (issue) {
      if (issue.name !== "AbortError") throw issue;
      return false;
    }
  }
  Jf(file,filename);
  P1("Datei heruntergeladen. Dieser Browser kann den Speicherort nicht verknüpfen.");
}

function toolkitScheduleCatalogueReview() {
  clearTimeout(toolkitRecoveryTimer);
  toolkitRecoveryTimer = setTimeout(toolkitReviewCatalogue,240);
}

function toolkitReviewCatalogue() {
  const workspace = document.getElementById("home-workspace");
  if (workspace.hidden || document.documentElement.hasAttribute("data-toolkit-booting") || toolkitIsolationArea()) return;
  if (toolkitRecoveryScan) { toolkitRecoveryAgain = true; return; }
  toolkitRecoveryScan = (async () => {
    const [records, locations] = await Promise.all([Br("documents"),Br("fileLocations")]);
    const bindings = new Map(locations.filter(item => item?.archiveId).map(item => [item.archiveId,item]));
    const folders = toolkitDocumentsFolders(records);
    const pending = new Map(), hide = new Set();
    const live = toolkitCatalogueLiveKeys();
    for (const record of records) {
      if (!toolkitCatalogueRecord(record) || toolkitCatalogueLive(record,live)) continue;
      const binding = toolkitCatalogueFileBinding(record,bindings);
      const native = binding.nativeFileId && toolkitTrackedNativeFiles.get(binding.nativeFileId)?.value;
      const physicallyBound = binding.nativeFileId || binding.browserFileHandle || binding.path;
      // A local library copy needs no external file to be reachable after closing.
      if (!physicallyBound && record.blob instanceof Blob &&
          (record.saveDestination === "library" || record.destination === "library" || binding.destination === "library")) continue;
      if (!physicallyBound && record.blob instanceof Blob &&
          toolkitDocumentsFolderPath(folders, record.folder).some(folder => folder.project)) continue;
      const unresolved = native?.locationState === "missing" || native?.locationState === "removed" ||
        toolkitBrowserRecoveryLocations.get(record.id) === "missing";
      if (physicallyBound && !unresolved) continue;
      const file = await toolkitCatalogueRecoveryFile(record);
      if (file || physicallyBound || record.keepForRelink) {
        pending.set(record.id,{record,file,binding});
        if (!physicallyBound) hide.add(record.id);
      } else {
        await toolkitTrashUnboundCatalogue(record,null,{automatic:true});
      }
    }
    const membershipChanged = hide.size !== toolkitRecoveryHidden.size || [...hide].some(id => !toolkitRecoveryHidden.has(id));
    toolkitUnboundCatalogue.clear(); toolkitRecoveryHidden.clear();
    for (const [id,entry] of pending) toolkitUnboundCatalogue.set(id,entry);
    for (const id of hide) toolkitRecoveryHidden.add(id);
    const button = document.getElementById("home-file-recovery");
    button.hidden = !pending.size;
    button.querySelector("span:last-child").textContent = pending.size===1 ?
      "Datei wiederherstellen" : pending.size + " Dateien prüfen";
    if (membershipChanged) document.dispatchEvent(new Event("kulinna:archive-changed"));
  })().catch(issue => e4(issue.message)).finally(() => {
    toolkitRecoveryScan = null;
    if (toolkitRecoveryAgain) { toolkitRecoveryAgain = false; toolkitScheduleCatalogueReview(); }
  });
}

function toolkitOpenCatalogueRecovery(trigger) {
  const dialog = toolkitDocumentsDialog("Dateien ohne erreichbare Verknüpfung",trigger);
  const list = Po("ul","","toolkit-file-recovery-list");
  const feedback = Po("p"); feedback.setAttribute("role","status");
  dialog.append(list,feedback);
  for (const {record,file,binding} of toolkitUnboundCatalogue.values()) {
    const row = Po("li");
    const name = toolkitHomeName(record,true);
    const text = Po("span",name);
    const actions = Po("div","","toolkit-inline-actions");
    function action(label,icon,run) {
      const button = toolkitDocumentsControl(label,icon,async () => {
        for (const control of actions.querySelectorAll("button")) control.disabled = true;
        try { await run(); } catch (issue) { feedback.textContent = issue.message; }
        finally { for (const control of actions.querySelectorAll("button")) control.disabled = false; }
      });
      actions.append(button);
    }
    if (file) action(gy() || typeof showSaveFilePicker === "function" ? "Wiederherstellen und speichern …" : "Wiederherstellung herunterladen",
      "save",async () => {
        if (await toolkitSaveRecoveryFile(record,file)) row.remove();
        if (!list.children.length) dialog.close();
      });
    const relink = toolkitLinkedFileMenu({...record,...binding,id:record.id},message => { feedback.textContent = message; });
    if (relink) action(relink.label,relink.icon,relink.action);
    action("Eintrag in den Papierkorb","trash-2",async () => {
      if (await toolkitTrashUnboundCatalogue(record,file)) row.remove();
      if (!list.children.length) dialog.close();
    });
    text.title = name;
    row.append(text,actions); list.append(row);
  }
  if (!list.children.length) list.append(Po("li","Es liegen keine Einträge zur Prüfung vor."));
  dialog.showModal();
}

function toolkitInstallCatalogueRecovery() {
  const button = document.getElementById("home-file-recovery");
  button.addEventListener("click",() => toolkitOpenCatalogueRecovery(button));
  for (const name of ["kulinna:archive-changed","kulinna:documents","kulinna:workspace-changed","kulinna:downloads"])
    document.addEventListener(name,toolkitScheduleCatalogueReview);
  window.addEventListener("focus",toolkitScheduleCatalogueReview);
  toolkitScheduleCatalogueReview();
}
