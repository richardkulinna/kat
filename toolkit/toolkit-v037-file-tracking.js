const toolkitTrackedFoldersKey = "toolkit:linked-folders:v1";
const toolkitTrackedNativeFiles = new Map();
const toolkitTrackingLiveRows = new Set();
let toolkitTrackQueue = Promise.resolve();
let toolkitLinkedNativeSupported = false;
let toolkitNativeRecoverySupported = false;
let toolkitNativeRenameSupported = false;

function toolkitPreferredSaveDestination(destinations, fallback = "library") {
  let value;
  try { value = localStorage.getItem("toolkit:last-save-destination"); } catch {}
  return destinations.some(destination => destination.value === value) ? value : fallback;
}

function toolkitRememberSaveDestination(value) {
  try { localStorage.setItem("toolkit:last-save-destination", value); } catch {}
}

const toolkitNativeLocationLabels = {
  "missing": "Original nicht erreichbar",
  "removed": "Verknüpfung entfernt",
  "toolkit-trash": "Original im Toolkit-Papierkorb",
  "windows-trash": "Original im Windows-Papierkorb",
};

function toolkitNativeLinkId(record) {
  return record.nativeFileId ?? (record.path && typeof record.exists === "boolean" ? record.id : null);
}

function toolkitConfigureNativeRecovery() {
  if (!toolkitNativeRecoverySupported) return;
  document.getElementById("toolkit-file-recovery").hidden = false;
  document.dispatchEvent(new Event("kulinna:archive-changed"));
}

async function toolkitFileRecoverySettings(request = "tracking-settings", advanced) {
  const control = document.getElementById("toolkit-file-recovery-advanced");
  if (!toolkitNativeRecoverySupported || control.disabled) return;
  control.disabled = true;
  try {
    const response = await qU(request, {destination:advanced ? "on" : "off"});
    control.checked = response.items?.[0]?.advanced === true;
    toolkitRefreshTrackedFiles(true);
  } catch (error) {
    if (typeof advanced === "boolean") control.checked = !advanced;
    e4(error.message);
  } finally { control.disabled = false; }
}

function toolkitCanTrackLinkedFiles() {
  return gy() ? toolkitLinkedNativeSupported : typeof showDirectoryPicker === "function";
}

async function toolkitTrackingFolders() {
  return gy() ? (await qU("tracking-folders")).items ?? [] : await Br("decks", toolkitTrackedFoldersKey) ?? [];
}

async function toolkitSelectTrackingFolder() {
  try {
    if (!toolkitCanTrackLinkedFiles()) return;
    if (gy()) {
      if ((await qU("tracking-folder-add")).state === "cancelled") return;
    } else if (typeof showDirectoryPicker === "function") {
      const handle = await showDirectoryPicker({id: "kulinna-track-files", mode: "read"});
      const folders = await toolkitTrackingFolders();
      for (const folder of folders) if (await folder.handle.isSameEntry(handle)) return;
      if (folders.length >= 12) throw new Error("Es können bis zu 12 Ordner verknüpft werden.");
      await dr([{table:"decks", key:toolkitTrackedFoldersKey, value:[...folders, {id:$e(), path:handle.name, handle}]}]);
    }
    toolkitRefreshTrackedFiles(true);
    P1("Ordner für die Dateiverfolgung hinzugefügt.");
  } catch (error) {
    if (error.name !== "AbortError") e4(error.message);
  }
}

async function toolkitManageTrackingFolders() {
  try {
    if (!toolkitCanTrackLinkedFiles()) return;
    const folders = await toolkitTrackingFolders();
    if (!folders.length) { P1("Es sind keine Ordner für die Dateiverfolgung verknüpft."); return; }
    const choice = await Kt("Ordner für die Dateiverfolgung", [{name:"folder", label:"Ordner",
      value:folders[0].id, options:folders.map(folder => ({value:folder.id, label:folder.path}))}], "Verknüpfung entfernen");
    if (!choice) return;
    if (gy()) await qU("tracking-folder-remove", {fileId:choice.folder});
    else await dr([{table:"decks", key:toolkitTrackedFoldersKey, value:folders.filter(folder => folder.id !== choice.folder)}]);
    toolkitRefreshTrackedFiles(true);
    P1("Ordnerverknüpfung entfernt.");
  } catch (error) { e4(error.message); }
}

function toolkitRememberNativeLink(item) {
  if (!item?.id || typeof item.path !== "string") return;
  const previous = toolkitTrackedNativeFiles.get(item.id);
  toolkitTrackedNativeFiles.set(item.id, {...previous, value:item, last:Date.now()});
  return item;
}

function toolkitResolveNativeLink(id, refresh = false) {
  const cached = toolkitTrackedNativeFiles.get(id);
  if (cached?.pending) return cached.pending;
  if (!refresh && cached?.value && Date.now() - cached.last < 10000) return Promise.resolve(cached.value);
  const pending = toolkitTrackQueue.then(async () => {
    try {
      const item = (await qU("locate", {fileId:id})).items?.[0];
      return item ? toolkitRememberNativeLink(item) : {id, exists:false};
    } catch { return cached?.value; }
    finally {
      const value = toolkitTrackedNativeFiles.get(id);
      if (value?.pending === pending) toolkitTrackedNativeFiles.set(id, {...value, pending:null});
    }
  });
  toolkitTrackedNativeFiles.set(id, {...cached, pending});
  toolkitTrackQueue = pending.catch(() => {});
  return pending;
}

let toolkitTrackingCursor = 0;
function toolkitRefreshTrackedFiles(explicit = false) {
  if (document.getElementById("home-workspace")?.hidden) return;
  if (!gy()) {
    if (explicit === true) document.dispatchEvent(new Event("kulinna:archive-changed"));
    return;
  }
  if (!toolkitLinkedNativeSupported) return;
  const ids = [...toolkitTrackingLiveRows];
  if (!ids.length) return;
  const start = toolkitTrackingCursor % ids.length;
  const batch = [...ids.slice(start), ...ids.slice(0, start)].slice(0, 20);
  toolkitTrackingCursor = start + batch.length;
  const before = batch.map(id => toolkitTrackedNativeFiles.get(id)?.value);
  Promise.all(batch.map(id => toolkitResolveNativeLink(id, true))).then(results => {
    if (results.some((item, index) => item?.path !== before[index]?.path || item?.exists !== before[index]?.exists ||
      item?.locationState !== before[index]?.locationState ||
      item?.filename !== before[index]?.filename)) document.dispatchEvent(new Event("kulinna:archive-changed"));
  });
}

function toolkitInstallFileTracking() {
  window.addEventListener("focus", () => toolkitRefreshTrackedFiles());
  if (go) setInterval(toolkitRefreshTrackedFiles, 15000);
  const settings = document.getElementById("toolkit-preferences");
  const advanced = document.getElementById("toolkit-file-recovery-advanced");
  new MutationObserver(() => {
    if (!settings.hidden) toolkitFileRecoverySettings();
  }).observe(settings, {attributes:true, attributeFilter:["hidden"]});
  advanced.addEventListener("change", () => toolkitFileRecoverySettings("tracking-settings-set", advanced.checked));
  document.getElementById("toolkit-file-recovery-bin").addEventListener("click", () => {
    qU("windows-recycle-bin").catch(error => e4(error.message));
  });
}

function toolkitNativeLinkChanged(item) {
  if (item) toolkitRememberNativeLink(item);
  document.dispatchEvent(new Event("kulinna:downloads"));
  document.dispatchEvent(new Event("kulinna:archive-changed"));
}

async function toolkitRememberNativeRename(item) {
  toolkitRememberNativeLink(item);
  for (const [key, record] of yhe) {
    if (record.nativeFileId === item.id) yhe.set(key, {...record, path:item.path, filename:item.filename});
  }
  const db = await Kv();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(["documents", "fileLocations"], "readwrite");
    for (const table of ["documents", "fileLocations"]) {
      const request = tx.objectStore(table).openCursor();
      request.onsuccess = () => {
        const row = request.result;
        if (!row) return;
        if (row.value.nativeFileId === item.id) {
          const value = {...row.value, path:item.path, filename:item.filename};
          if (table === "documents") value.title = toolkitDocumentNameParts(item.filename).name;
          row.update(value);
        }
        row.continue();
      };
    }
    tx.oncomplete = resolve;
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

async function toolkitRelinkNativeOriginal(id) {
  const response = await qU("relink", {fileId:id});
  const item = response.state === "linked" && response.items?.[0];
  if (!item) return null;
  await toolkitRememberNativeRename(item);
  toolkitNativeLinkChanged(item);
  return item;
}

async function toolkitWritableNativeOriginal(id) {
  const item = await toolkitResolveNativeLink(id,true);
  if (item?.canRename) return item;
  if (!await Kt("Verknüpfte Originaldatei auswählen", [{message:
    "Für diese Verknüpfung braucht Toolkit eine eindeutig bestätigte Windows-Datei. Wähle das passende Original aus."}], "Datei auswählen")) return null;
  const linked = await toolkitRelinkNativeOriginal(id);
  if (linked && !linked.canRename) throw new Error("Windows lässt für diese Datei keine eindeutig geprüfte Änderung zu.");
  return linked;
}

function toolkitRenameFilename(value, extension) {
  const entered = value.trim();
  const base = extension && entered.toLowerCase().endsWith(extension.toLowerCase())
    ? entered.slice(0,-extension.length).trimEnd() : entered;
  if (!base || /[<>:"/\\|?*\u0000-\u001f]|[. ]$/u.test(base))
    throw new Error("Gib einen gültigen Dateinamen ein.");
  if (!extension && toolkitDocumentNameParts(base).extension)
    throw new Error("Die Datei hat keine Endung. Gib einen Namen ohne Endung ein.");
  return base + extension;
}

async function toolkitRenameNativeOriginal(id) {
  const item = await toolkitWritableNativeOriginal(id);
  if (!item) return null;
  const parts = toolkitDocumentNameParts(item.filename);
  const choice = await Kt("Datei umbenennen", [
    {name:"name",label:"Dateiname ohne Endung",value:parts.name,required:true,maxLength:180},
  ], "Umbenennen");
  if (!choice) return null;
  const filename = toolkitRenameFilename(choice.name,parts.extension);
  if (filename === item.filename) return null;
  return toolkitFinishNativeFileChange(await qU("native-rename",{fileId:id,filename}),"renamed","Datei umbenannt.");
}

async function toolkitMoveNativeOriginal(id) {
  const item = await toolkitWritableNativeOriginal(id);
  if (!item) return null;
  return toolkitFinishNativeFileChange(await qU("native-move",{fileId:id}),"moved","Datei im Windows-Explorer verschoben.");
}

async function toolkitFinishNativeFileChange(response, state, message) {
  const item = response.state === state && response.items?.[0];
  if (!item) return null;
  let updated = true;
  try { await toolkitRememberNativeRename(item); }
  catch { updated = false; }
  toolkitNativeLinkChanged(item);
  document.dispatchEvent(new Event("kulinna:documents"));
  P1(updated ? message : message + " Die lokale Ablage konnte gerade nicht aktualisiert werden.");
  return item;
}

function toolkitCatalogueRenameItem(record, status = e4) {
  if (!(record.blob instanceof Blob) || toolkitNativeLinkId(record) || record.browserFileHandle) return null;
  return {icon:"pencil",label:"In Documents umbenennen",action:async () => {
    try {
      const current = await Br("documents",record.id);
      if (!current) throw new Error("Die Datei ist nicht mehr in der Ablage.");
      const parts = toolkitDocumentNameParts(toolkitHomeName(current,true));
      const choice = await Kt("In Documents umbenennen", [{name:"name",label:"Dateiname ohne Endung",
        value:parts.name,required:true,maxLength:180}], "Umbenennen");
      if (!choice) return;
      const filename = toolkitRenameFilename(choice.name,parts.extension);
      await toolkitDocumentsMutate(entries => {
        const latest = entries.find(item => item.id === record.id);
        if (!latest || latest.nativeFileId || latest.browserFileHandle) throw new Error("Die Verknüpfung wurde inzwischen geändert.");
        return [[latest.id,{...latest,filename,title:toolkitDocumentNameParts(filename).name}]];
      });
      P1("Datei in Documents umbenannt.");
    } catch (issue) { status(issue.message); }
  }};
}

async function toolkitRenameBoundFromTab(record) {
  if (!toolkitNativeRenameSupported || record.nativeWindow) return false;
  const location = await toolkitRecordedFileLocation(record);
  const id = location?.nativeFileId ?? toolkitNativeLinkId(record);
  if (!id) return false;
  try {
    const item = await toolkitRenameNativeOriginal(id);
    if (item) Ls[record.workspace]?.renameDocument?.(record.id,
      record.workspace === "text" ? item.filename : toolkitDocumentNameParts(item.filename).name);
  } catch (error) { e4(error.message); }
  return true;
}

async function toolkitRestoreNativeOriginal(id) {
  const response = await qU("native-trash-restore", {fileId:id});
  if (response.state !== "restored") return;
  toolkitNativeLinkChanged(response.items?.[0]);
  P1("Original am bisherigen Speicherort wiederhergestellt.");
}

function toolkitNativeOriginalActions(record, status) {
  const id = toolkitNativeLinkId(record);
  if (!toolkitNativeRecoverySupported || !id) return [];
  const linked = toolkitTrackedNativeFiles.get(id)?.value;
  const action = (icon, label, run) => ({icon, label, action:async () => {
    try { await run(); } catch (error) { status(error.message); }
  }});
  if (linked?.locationState === "toolkit-trash")
    return [action("rotate-ccw", "Original wiederherstellen", () => toolkitRestoreNativeOriginal(id))];
  if (linked?.locationState === "removed") return [];
  const items = [];
  if (toolkitNativeRenameSupported && linked?.locationState !== "windows-trash") {
    items.push(action("pencil","Datei umbenennen",() => toolkitRenameNativeOriginal(id)),
      action("folder-input","Im Windows-Explorer verschieben …",() => toolkitMoveNativeOriginal(id)));
  }
  if (linked?.locationState === "windows-trash") items.push(action("external-link", "Windows-Papierkorb öffnen",
    () => qU("windows-recycle-bin")));
  const disconnected = linked ? linked.exists === false : record.exists === false;
  const removeTitle = disconnected ? "Eintrag löschen" : "Dateiverknüpfung entfernen";
  items.push(action("unlink", removeTitle, async () => {
    if (!await Kt(removeTitle, [{message:
      "Die Verknüpfung aus Toolkit entfernen? Das Original und gespeicherte Kopien bleiben erhalten."}],
      disconnected ? "Eintrag löschen" : "Verknüpfung entfernen")) return;
    const response = await qU("native-unlink", {fileId:id});
    if (response.state !== "removed") return;
    toolkitNativeLinkChanged(response.items?.[0]);
    P1("Dateiverknüpfung entfernt.");
  }));
  return items;
}

async function toolkitNativeTrashRows(filter, listed = new Set()) {
  if (!toolkitNativeRecoverySupported) return {rows:[], total:0};
  const items = ((await qU("native-trash-list")).items ?? []).filter(item => !listed.has(item.id));
  const rows = items.filter(item => !filter || item.filename.toLocaleLowerCase("de").includes(filter)).map(item => {
    const row = Po("li", "", "home-document");
    row.dataset.id = item.id;
    const caption = Po("span", "", "home-document-name");
    caption.append(Po("strong", item.filename), Po("small", item.path));
    row.append(caption);
    toolkitHomeDocumentVisual(caption, {...item, title:item.filename}, true);
    toolkitStyleTrashFilename(caption);
    function action(icon, label, run) {
      const button = Frn(icon, label + " · " + item.filename, async () => {
        button.disabled = true;
        try { await run(); } catch (error) { e4(error.message); }
        finally { button.disabled = false; }
      });
      button.dataset.trashAction = icon;
      row.append(button);
    }
    action("eye", "Original in Vorschau öffnen", async () => {
      const response = await qU("native-trash-open", {fileId:item.id});
      const handle = response.objects?.[0];
      if (!handle) throw new Error("Das Original ist im Papierkorb nicht erreichbar.");
      return toolkitPreview({...item, id:undefined, title:item.filename, blob:await handle.getFile()});
    });
    action("rotate-ccw", "Original wiederherstellen", () => toolkitRestoreNativeOriginal(item.id));
    return row;
  });
  return {rows, total:items.length};
}

const toolkitBrowserRecoveryLocations = new Map();

async function toolkitResolveBrowserLink(record, result) {
  const current = record.browserFileHandle;
  if (!current) return null;
  try {
    const file = await current.getFile();
    return {file, path:file.name};
  } catch (issue) { result?.(issue.name === "NotFoundError" ? "missing" : "unavailable"); }
  let remaining = 240;
  const stop = performance.now() + 500;
  for (const root of await toolkitTrackingFolders()) {
    try {
      if (!root.handle || await root.handle.queryPermission({mode:"read"}) !== "granted") continue;
      const dirs = [{handle:root.handle, path:root.path}];
      for (const directory of dirs) {
        for await (const candidate of directory.handle.values()) {
          if (--remaining < 0 || performance.now() >= stop) return null;
          const path = `${directory.path}/${candidate.name}`;
          if (candidate.kind === "directory") dirs.push({handle:candidate, path});
          else if (await candidate.isSameEntry(current)) return {file:await candidate.getFile(), path};
        }
      }
    } catch { /* The folder might have been removed or its permission revoked. */ }
  }
  return null;
}

async function toolkitResolveLinkedLocation(record, original) {
  const base = await original;
  if (gy()) {
    if (!toolkitLinkedNativeSupported) return base;
    const id = base?.nativeFileId ?? toolkitNativeLinkId(record);
    if (!id) return base;
    toolkitTrackingLiveRows.add(id);
    if (toolkitTrackingLiveRows.size > 200) toolkitTrackingLiveRows.delete(toolkitTrackingLiveRows.values().next().value);
    const value = await toolkitResolveNativeLink(id);
    if (value) return {...base, ...value, nativeFileId:id};
  } else if (record.browserFileHandle || base?.browserFileHandle) {
    let state;
    const live = await toolkitResolveBrowserLink({...record,browserFileHandle:record.browserFileHandle ?? base.browserFileHandle},
      result => { state = result; });
    const previous = toolkitBrowserRecoveryLocations.get(record.id);
    if (live) toolkitBrowserRecoveryLocations.delete(record.id);
    else toolkitBrowserRecoveryLocations.set(record.id,state);
    if ((previous === "missing") !== (!live && state === "missing")) toolkitScheduleCatalogueReview();
    return live ? {...base,filename:live.file.name,path:live.path,exists:true} :
      {...base,exists:false,locationState:state};
  }
  return base;
}

function toolkitLinkedFileMenu(record, status) {
  const nativeId = toolkitNativeLinkId(record);
  if (gy() && toolkitLinkedNativeSupported && nativeId) return {icon:"link", label:"Datei neu verknüpfen", action:async () => {
    try {
      if (await toolkitRelinkNativeOriginal(nativeId)) P1("Datei neu verknüpft.");
    } catch (error) { status(error.message); }
  }};
  if (!gy() && record.id && (record.blob instanceof Blob || record.keepForRelink) && typeof showOpenFilePicker === "function") {
    return {icon:"link", label:record.browserFileHandle ? "Datei neu verknüpfen" : "Datei verknüpfen", action:async () => {
      try {
        const [handle] = await showOpenFilePicker({id:"kulinna-link-file", multiple:false});
        if (!handle) return;
        const file = await handle.getFile();
        const suffix = name => name.match(/\.[^.]+$/u)?.[0].toLowerCase();
        if (suffix(file.name) !== suffix(record.filename)) throw new Error("Wähle eine Datei mit der passenden Endung " + (suffix(record.filename) ?? "") + ".");
        const current = await Br("documents", record.id);
        if (!current) throw new Error("Der Eintrag wurde inzwischen entfernt.");
        await dr([{table:"documents", key:record.id, value:{...current, browserFileHandle:handle, filename:file.name,
          browserArchivePreferred:false, blob:file, modified:file.lastModified}}]);
        document.dispatchEvent(new Event("kulinna:archive-changed"));
        P1("Datei verknüpft.");
      } catch (error) { if (error.name !== "AbortError") status(error.message); }
    }};
  }
  return null;
}
const toolkitTrashDocumentQueue = new Set();

async function toolkitTrashOriginal(record) {
  const id = toolkitNativeLinkId(record);
  if (!id || !toolkitNativeRecoverySupported) return null;
  const current = await toolkitResolveNativeLink(id, true);
  if (current?.locationState === "toolkit-trash") return {id, moved:false};
  if (["windows-trash", "missing", "removed"].includes(current?.locationState)) return null;
  if (!current?.canTrash) throw new Error("Toolkit kann die Originaldatei nicht sicher verschieben. Prüfe die Verknüpfung und die Windows-Dateiberechtigungen.");
  const response = await qU("native-trash", {fileId:id});
  if (response.state !== "trashed" || !response.items?.[0]) throw new Error("Die Originaldatei wurde nicht verschoben.");
  toolkitNativeLinkChanged(response.items[0]);
  return {id, moved:true};
}

async function toolkitShareFile(record, trigger, fileFromRow) {
  const dialog = toolkitDocumentsDialog("Datei teilen", trigger);
  const title = toolkitHomeName(record, record.blob instanceof Blob);
  const status = Po("p", "Datei wird vorbereitet …");
  status.setAttribute("role", "status");
  const actions = Po("div", "", "dialog-actions");
  dialog.append(Po("p", title), status, actions);
  dialog.showModal();
  const id = toolkitNativeLinkId(record);
  const error = issue => { if (issue.name !== "AbortError") status.textContent = issue.message; };
  if (gy() && id && !record.dirty) {
    actions.append(
      toolkitDocumentsControl("Datei kopieren", "copy", async () => {
        try {
          const result = await qU("native-copy-file", {fileId:id});
          if (result.state === "copied") status.textContent = "Datei kopiert. Du kannst sie zum Beispiel in einen Chat einfügen.";
        } catch (issue) { error(issue); }
      }),
      toolkitDocumentsControl("Im Explorer zeigen", "folder-open", () => khe(id).catch(error))
    );
  }
  try {
    let source;
    if (fileFromRow) source = await fileFromRow();
    else if (record.snapshotId) source = await toolkitOverviewSnapshotFile(record);
    else if (record.blob instanceof Blob) source = await toolkitArchivedDocumentFile(record);
    else if (record.dirty || !id) source = record.nativeWindow
      ? await toolkitReadRemoteDocumentPreview(record, AbortSignal.timeout(3500)) : await toolkitOpenDocumentPreviewFile(record);
    if (!(source instanceof Blob) && id) source = await OO(id);
    if (!(source instanceof Blob)) throw new Error("Die Datei ist gerade nicht verfügbar.");
    if (!dialog.open) return;
    const filename = source.name && !source.name.startsWith("Vorschau.") ? source.name : toolkitSuggestedSaveFilename(record.title, toolkitPreviewExtension(source.name || toolkitHomeName(record)));
    const file = new File([source], filename, {type:source.type, lastModified:source.lastModified ?? Date.now()});
    const share = {title:filename, files:[file]};
    if (navigator.canShare?.(share)) {
      actions.prepend(toolkitDocumentsControl("Teilen …", "share-2", () =>
        navigator.share(share).then(() => dialog.close("selected"), error)));
    }
    actions.append(toolkitDocumentsControl("Datei herunterladen", "download", () => Jf(file, filename)));
    status.textContent = "";
  } catch (issue) { error(issue); }
}

function toolkitShareFileItem(record, trigger, fileFromRow) {
  return {icon:"share-2", label:"Datei teilen …", action:() => toolkitShareFile(record, trigger, fileFromRow).catch(issue => e4(issue.message))};
}

async function toolkitTrashSavedSnapshot(record) {
  const file = await toolkitOverviewSnapshotFile(record);
  if (!(file instanceof Blob)) throw new Error("Der gesicherte Arbeitsstand ist nicht mehr verfügbar.");
  const id = $e();
  const filename = toolkitRecordedDocumentFilename(record) || toolkitSuggestedSaveFilename(record.title, toolkitPreviewExtension(file.name || toolkitHomeName(record)));
  const saved = {id, title:record.title, workspace:record.workspace, filename, blob:file, folder:"", modified:record.updated};
  const db = await Kv();
  await new Promise((resolve, reject) => {
    const tx = db.transaction("decks", "readwrite");
    const decks = tx.objectStore("decks");
    const snapshot = decks.get(record.snapshotId);
    snapshot.onsuccess = () => {
      if (!snapshot.result) { tx.abort(); return; }
      decks.put({record:saved, deletedAt:Date.now()}, toolkitTrashPrefix + id);
      decks.delete(record.snapshotId);
      decks.delete(Ef + "history:" + record.snapshotId);
      const cursor = decks.openCursor(IDBKeyRange.bound(Ef + "list:", Ef + "list:\uffff"));
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (!row) return;
        const rows = row.value.rows?.filter(item => item.id !== record.snapshotId);
        if (rows && rows.length !== row.value.rows.length) row.update({...row.value, rows});
        row.continue();
      };
    };
    tx.oncomplete = resolve;
    tx.onabort = tx.onerror = () => reject(tx.error ?? new Error("Die Sicherung wurde bereits geändert."));
  });
  document.dispatchEvent(new Event("kulinna:archive-changed"));
}

async function toolkitTrashLiveDocument(record, confirmed = false) {
  const key = toolkitDocumentKey(record.workspace, record.id);
  if (toolkitTrashDocumentQueue.has(key)) return;
  toolkitTrashDocumentQueue.add(key);
  try {
    if (!confirmed && !await toolkitConfirmDocumentTrash(record)) return;
    if (record.nativeWindow) { kE(record, "trash-document"); return; }
    const app = Ls[record.workspace];
    const live = app?.documents().find(item => item.id === record.id);
    if (!live || !app.closeDocument) return;
    record = {...record, ...live};
    if (record.workspace === "invoice" && app.trashDraft) { await app.trashDraft(record.id); return; }
    const location = await toolkitRecordedFileLocation(record);
    const nativeFileId = location?.nativeFileId ?? toolkitNativeLinkId(record);
    const documents = await Br("documents");
    const stored = documents.find(entry => entry.id === location?.archiveId) ??
      documents.find(entry => nativeFileId && entry.nativeFileId === nativeFileId) ??
      documents.find(entry => !entry.template && entry.documentId === record.id && entry.workspace === record.workspace);
    const afterClose = toolkitEditorControls?.beforeClose(record);
    await toolkitDocumentVersions.cancel(record.workspace, record.id);
    if (stored) {
      const current = live.dirty ? await toolkitClosedFile(record, app) : null;
      await toolkitMoveToTrash({...stored, ...(current && {blob:current})});
    } else {
      const original = nativeFileId && await toolkitTrashOriginal({...record, nativeFileId});
      try { await toolkitTrashClosedDocument(record, app, original?.id); }
      catch (issue) {
        if (original?.moved) await toolkitRestoreNativeOriginal(original.id).catch(() => {});
        throw issue;
      }
    }
    if (await app.closeDocument(record.id, {transferred:true, discardChanges:true}) === false) {
      throw new Error("Die Datei liegt im Papierkorb, der Editor konnte gerade nicht geschlossen werden.");
    }
    toolkitNewDocuments.delete(key);
    toolkitEditorControls?.closed(record, afterClose);
    toolkitAfterClosing?.(record.workspace);
    await hk();
    P1("Datei in den Papierkorb verschoben.");
  } finally { toolkitTrashDocumentQueue.delete(key); }
}

async function toolkitConfirmDocumentTrash(record) {
  const native = toolkitNativeLinkId(record) && toolkitNativeRecoverySupported;
  const title = "„" + toolkitHomeName(record, true) + "“";
  const message = native
    ? title + " und das verknüpfte Original werden in den Toolkit-Papierkorb verschoben."
    : title + " wird in den Toolkit-Papierkorb verschoben." +
      (record.browserFileHandle ? " Die verknüpfte Datei am Betriebssystem-Speicherort bleibt erhalten." : "");
  return Kt("In den Papierkorb verschieben", [{message}], "In den Papierkorb");
}

function toolkitDocumentTrashItem(record, status = e4) {
  return {icon:"trash-2", label:"In den Papierkorb verschieben", action:async () => {
    try {
      if (!(record.blob instanceof Blob) && !record.snapshotId && typeof record.exists !== "boolean") {
        await toolkitTrashLiveDocument(record);
        return;
      }
      if (!await toolkitConfirmDocumentTrash(record)) return;
      if (record.snapshotId) await toolkitTrashSavedSnapshot(record);
      else if (record.blob instanceof Blob) {
        const open = record.documentId && sp(Ls).find(item =>
          item.workspace === record.workspace && item.id === record.documentId);
        if (open) await toolkitTrashLiveDocument(open, true);
        else await toolkitMoveToTrash(record);
      }
      else if (!await toolkitTrashOriginal(record)) throw new Error("Das Original ist nicht mehr erreichbar.");
      P1("Datei in den Papierkorb verschoben.");
    } catch (issue) { status(issue.message); }
  }};
}

function toolkitBindWorkspaceFileMenu(row, record) {
  const trigger = row.firstElementChild;
  const show = event => {
    event.preventDefault();
    const box = trigger.getBoundingClientRect();
    const shortcuts = [...row.querySelectorAll("button:not(:first-child)[title]")].map(button => ({
      icon:button.querySelector("svg")?.classList[1]?.replace("lucide-", "") ?? "chevron-right",
      label:button.title,
      action:() => button.click()
    }));
    sd({x:event.clientX || box.left, y:event.clientY || box.bottom, anchor:trigger, items:[
      {icon:"folder-open", label:"Öffnen", action:() => trigger.click()},
      toolkitShareFileItem(record, trigger), toolkitDocumentTrashItem(record),
      ...[toolkitCatalogueRenameItem(record),toolkitLinkedFileMenu(record,e4)].filter(Boolean),
      ...toolkitNativeOriginalActions(record,e4), ...shortcuts,
    ]});
  };
  trigger.setAttribute("aria-haspopup", "menu");
  row.addEventListener("contextmenu", show);
  trigger.addEventListener("keydown", event => {
    if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") show(event);
  });
}
