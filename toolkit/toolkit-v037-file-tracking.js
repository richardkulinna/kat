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

async function toolkitRenameNativeOriginal(id) {
  const item = await toolkitResolveNativeLink(id, true);
  if (!item?.canRename) throw new Error("Das Original ist zum Umbenennen nicht verfügbar. Prüfe die Verknüpfung und deine Windows-Dateiberechtigungen.");
  const parts = toolkitDocumentNameParts(item.filename);
  const choice = await Kt("Datei umbenennen", [
    {name:"name", label:"Dateiname ohne Endung", value:parts.name, required:true, maxLength:180},
  ], "Umbenennen");
  if (!choice) return null;
  const filename = choice.name.trim() + parts.extension;
  if (filename === item.filename) return null;
  const response = await qU("native-rename", {fileId:id, filename});
  const renamed = response.state === "renamed" && response.items?.[0];
  if (!renamed) return null;
  let updated = true;
  try { await toolkitRememberNativeRename(renamed); }
  catch { updated = false; }
  toolkitNativeLinkChanged(renamed);
  document.dispatchEvent(new Event("kulinna:documents"));
  P1(updated ? "Datei umbenannt." : "Datei umbenannt. Die lokale Ablage konnte gerade nicht aktualisiert werden.");
  return renamed;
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
  if (toolkitNativeRenameSupported && (linked?.canRename === true || !linked && record.exists !== false)) {
    items.push(action("pencil", "Datei umbenennen", () => toolkitRenameNativeOriginal(id)));
  }
  if (linked?.locationState === "windows-trash") items.push(action("external-link", "Windows-Papierkorb öffnen",
    () => qU("windows-recycle-bin")));
  if (!linked || linked.canTrash === true) items.push(action("trash-2", "Original in den Papierkorb verschieben", async () => {
    const current = await toolkitResolveNativeLink(id, true);
    if (!current?.canTrash) throw new Error("Das verknüpfte Original ist nicht mehr erreichbar.");
    if (!await Kt("Original in den Papierkorb verschieben", [{message:
      "„" + current.path + "“ wird in den Toolkit-Papierkorb verschoben. Gespeicherte Kopien bleiben erhalten."}], "In den Papierkorb")) return;
    const response = await qU("native-trash", {fileId:id});
    if (response.state !== "trashed") return;
    toolkitNativeLinkChanged(response.items?.[0]);
    P1("Original in den Toolkit-Papierkorb verschoben.");
  }));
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

async function toolkitNativeTrashRows(filter) {
  if (!toolkitNativeRecoverySupported) return {rows:[], total:0};
  const items = (await qU("native-trash-list")).items ?? [];
  const rows = items.filter(item => !filter || item.filename.toLocaleLowerCase("de").includes(filter)).map(item => {
    const row = Po("li", "", "home-document");
    row.dataset.id = item.id;
    const caption = Po("span", "", "home-document-name");
    caption.append(Po("strong", item.filename), Po("small", item.path));
    row.append(caption);
    toolkitHomeDocumentVisual(caption, {...item, title:item.filename}, true);
    caption.classList.add("toolkit-trash-file-label");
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

async function toolkitResolveBrowserLink(record) {
  const current = record.browserFileHandle;
  if (!current) return null;
  try {
    const file = await current.getFile();
    return {file, path:file.name};
  } catch { /* A retained browser handle can become inaccessible after a move. */ }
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
  } else if (record.browserFileHandle) {
    const live = await toolkitResolveBrowserLink(record);
    return live ? {...base, filename:live.file.name, path:live.path, exists:true} : {...base, exists:false};
  }
  return base;
}

function toolkitLinkedFileMenu(record, status) {
  const nativeId = toolkitNativeLinkId(record);
  if (gy() && toolkitLinkedNativeSupported && nativeId) return {icon:"link", label:"Datei neu verknüpfen", action:async () => {
    try {
      const response = await qU("relink", {fileId:nativeId});
      if (response.state !== "linked") return;
      toolkitRememberNativeLink(response.items?.[0]);
      document.dispatchEvent(new Event("kulinna:archive-changed"));
      P1("Datei neu verknüpft.");
    } catch (error) { status(error.message); }
  }};
  if (!gy() && record.id && record.blob instanceof Blob && typeof showOpenFilePicker === "function") {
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
