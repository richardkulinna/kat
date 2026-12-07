const toolkitTrackedFoldersKey = "toolkit:linked-folders:v1";
const toolkitTrackedNativeFiles = new Map();
const toolkitTrackingLiveRows = new Set();
let toolkitTrackQueue = Promise.resolve();
let toolkitLinkedNativeSupported = false;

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
      item?.filename !== before[index]?.filename)) document.dispatchEvent(new Event("kulinna:archive-changed"));
  });
}

function toolkitInstallFileTracking() {
  window.addEventListener("focus", () => toolkitRefreshTrackedFiles());
  if (go) setInterval(toolkitRefreshTrackedFiles, 15000);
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
    const id = base?.nativeFileId ?? record.nativeFileId ?? (record.path && typeof record.exists === "boolean" ? record.id : null);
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
  const nativeId = record.nativeFileId ?? (record.path && typeof record.exists === "boolean" ? record.id : null);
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
