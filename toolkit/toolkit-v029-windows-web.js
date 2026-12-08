let toolkitAssignedWindowWorkspace = "home";
let toolkitBorrowedDocumentsOverview = "";
let toolkitPeerWindowAreas = new Set();

function toolkitSetPeerWindowAreas(workspaces) {
  toolkitPeerWindowAreas = new Set(Array.isArray(workspaces) ? workspaces.filter(toolkitIsEditorArea) : []);
}

function toolkitWindowWorkspace(activeWorkspace, documents) {
  if (!go) return activeWorkspace;
  if (toolkitBorrowedDocumentsOverview && !documents.length) return toolkitAssignedWindowWorkspace = "home";
  if (!document.getElementById("toolkit-preferences")?.hidden) return toolkitAssignedWindowWorkspace;
  const visible = document.body.dataset.overview || toolkitBorrowedDocumentsOverview || activeWorkspace;
  const activeDocumentArea = documents.some(record => record.workspace === visible);
  if (!documents.length || activeDocumentArea) toolkitAssignedWindowWorkspace = visible;
  return toolkitAssignedWindowWorkspace;
}

function toolkitIsDocumentsOrigin(documents = ure(Ls)) {
  return go && !toolkitIsolationArea() && !documents.length && (_u === "home" || Boolean(toolkitBorrowedDocumentsOverview));
}

function toolkitReturnToDocuments() {
  if (!toolkitIsDocumentsOrigin()) return;
  toolkitBorrowedDocumentsOverview = "";
  us("home", {focus: false});
}

const toolkitClosingWorkspaces = new Set();
const toolkitBrowserAppCloseRequests = new Map();

function toolkitWindowOwnsWorkspace(workspace) {
  return toolkitIsolationArea() === workspace || toolkitBorrowedDocumentsOverview === workspace ||
    (document.body.dataset.overview || _u) === workspace || Boolean(Ls[workspace]?.documents().length);
}

function toolkitIsBrowserAppPopup(workspace) {
  return !go && hg && window.opener && (vE === workspace || toolkitIsolationArea() === workspace);
}

function toolkitWorkspaceIsOpen(workspace) {
  return toolkitWindowOwnsWorkspace(workspace) || toolkitPeerWindowAreas.has(workspace) ||
    Cwt().some(record => record.workspace === workspace) ||
    (!go && [...UF.values()].some(peer => peer.workspace === workspace));
}

async function toolkitCloseReferenceDraft() {
  if (!vC()) return true;
  const id = Ah()?.id;
  if (id) {
    try { await toolkitDocumentVersions.flush("references", id); } catch {}
    if (!vC()) return true;
  }
  const ask = toolkitMenuExit({
    dirty: vC,
    name: () => "References",
    save: async () => {
      const event = new Event("submit", {cancelable: true});
      if (Nu) await Dtn(event);
      if (!Nu && (li || el) && Ne("refs-form").reportValidity()) await Atn(event);
      return !vC();
    },
    discard: () => { li = null; el = Nu = false; xh(); },
  });
  return new Promise(resolve => ask(() => resolve(true), undefined, () => resolve(false)));
}

async function toolkitCloseWorkspaceInWindow(workspace) {
  await kL;
  const canLeave = await new Promise(resolve => {
    if (!toolkitGuardWorkspaceChange(() => resolve(true), () => resolve(false))) resolve(true);
  });
  if (!canLeave || document.querySelector("dialog:modal")) return {closed: false};
  if (workspace === "references" && !await toolkitCloseReferenceDraft()) return {closed: false};
  for (const record of ure(Ls).filter(record => record.workspace === workspace)) {
    if (Ls[workspace].documents().find(item => item.id === record.id)?.dirty) Fm(record, Ls, us);
    const anchor = [...document.querySelectorAll(".global-document-tab")]
      .find(tab => tab.dataset.documentKey === record.documentKey)?.querySelector('[role="tab"]');
    if (!await toolkitCloseDocument(record, Ls, anchor, {grouped: true})) return {closed: false};
  }
  if (toolkitBorrowedDocumentsOverview === workspace) toolkitReturnToDocuments();
  else if (!go) {
    if (document.body.dataset.overview === workspace) Q0.close();
    if (_u === workspace && !toolkitIsolationArea()) us("home", {focus: false});
  }
  const empty = !ure(Ls).length && !vC();
  return {closed: !Ls[workspace]?.documents().length, empty};
}

function toolkitClearBrowserAppClosePeer(owner) {
  for (const request of toolkitBrowserAppCloseRequests.values()) {
    if (request.owner === owner) request.finish(false);
  }
}

function toolkitHandleAppCloseMessage(message) {
  if (!message) return false;
  const {type, owner, target, requestId, workspace} = message;
  if (type === "kulinna.app-close-started" || type === "kulinna.app-close-result") {
    if (!go && target === nb) {
      const request = toolkitBrowserAppCloseRequests.get(requestId);
      if (request?.owner === owner && request.workspace === workspace) {
        clearTimeout(request.timer);
        if (type === "kulinna.app-close-result") request.finish(message.closed === true);
      }
    }
    return true;
  }
  if (type !== "kulinna.app-close-request") return false;
  if (target !== nb || typeof requestId !== "string" || !toolkitIsEditorArea(workspace) ||
      (toolkitIsolationArea() && toolkitIsolationArea() !== workspace)) return true;

  const reply = (type, result) => {
    const response = {type, owner: nb, target: owner, requestId, workspace, ...result};
    if (go) bE(response);
    else Q8?.postMessage(response);
  };
  if (!go) {
    reply("kulinna.app-close-started");
    if (ure(Ls).some(record => record.workspace === workspace && record.dirty) ||
        (workspace === "references" && vC())) window.focus();
  }
  toolkitCloseWorkspaceInWindow(workspace).catch(error => {
    e4("Die App konnte nicht geschlossen werden. " + error.message);
    return {closed: false};
  }).then(result => {
    reply("kulinna.app-close-result", result);
    if (result.closed && result.empty && toolkitIsBrowserAppPopup(workspace)) window.close();
  });
  return true;
}

async function toolkitCloseWorkspace(workspace) {
  if (go) { bE({type: "kulinna.close-app", workspace}); return; }
  if (toolkitClosingWorkspaces.has(workspace)) return;
  toolkitClosingWorkspaces.add(workspace);
  try {
    if (toolkitWindowOwnsWorkspace(workspace)) {
      const result = await toolkitCloseWorkspaceInWindow(workspace);
      if (!result.closed) return;
    }
    for (const [owner, peer] of UF) {
      if (peer.workspace !== workspace && !peer.documents.some(record => record.workspace === workspace)) continue;
      const requestId = $e();
      const closed = await new Promise(resolve => {
        const request = {owner, workspace, finish(value) {
          clearTimeout(request.timer);
          toolkitBrowserAppCloseRequests.delete(requestId);
          resolve(value);
        }};
        request.timer = setTimeout(() => request.finish(false), 3500);
        toolkitBrowserAppCloseRequests.set(requestId, request);
        Q8.postMessage({type: "kulinna.app-close-request", owner: nb, target: owner, requestId, workspace});
      });
      if (!closed) return;
    }
    if (toolkitIsBrowserAppPopup(workspace) && !ure(Ls).length && !vC()) window.close();
  } catch (error) {
    e4("Die App konnte nicht geschlossen werden. " + error.message);
  } finally { toolkitClosingWorkspaces.delete(workspace); }
}

function toolkitWorkspaceNeedsWindow(workspace, {browse = false, view} = {}) {
  if (!go) return false;
  const visible = document.body.dataset.overview || _u;
  const local = ure(Ls);
  if (toolkitIsDocumentsOrigin(local)) return workspace !== "home" && view !== "overview";
  if (workspace === "references") return visible !== workspace;
  if (visible === workspace) return false;
  if (local.some(record => record.workspace === workspace)) return false;
  if (browse && Cwt().some(record => record.workspace === workspace)) return true;
  const owned = toolkitAssignedWindowWorkspace;
  return owned !== "home" && owned !== workspace && (workspace !== "home" || !!local.length);
}

function toolkitSendAppLaunch(workspace, options) {
  const returnToDocuments = toolkitIsDocumentsOrigin() && workspace !== "home" && options.view !== "overview";
  u7e(workspace, {...options, returnToDocuments});
  if (returnToDocuments) toolkitReturnToDocuments();
}

function toolkitRouteAppWindow(workspace, options = {}) {
  if (!toolkitWorkspaceNeedsWindow(workspace, options)) return false;
  if (toolkitGuardWorkspaceChange(() => toolkitRouteAppWindow(workspace, options))) return true;
  toolkitSendAppLaunch(workspace, options);
  return true;
}

function toolkitOpenWorkspaceOverview(workspace, details = {}) {
  if (toolkitGuardWorkspaceChange(() => toolkitOpenWorkspaceOverview(workspace, details))) return;
  const overview = !["home", "invoice", "references"].includes(workspace);
  const forceOverview = details.view === "overview";
  if (workspace === "references" && !details.sourceId) details = {...details, focus: false};
  if (go && !Ls[workspace]?.documents().length) {
    const remote = Cwt().filter(record => record.workspace === workspace);
    const active = remote.find(record => record.active) ?? remote[0];
    if (active) {
      if (forceOverview) u7e(workspace, {browse: true, view: "overview"});
      else Fm(active, Ls, us);
      return;
    }
    if (toolkitPeerWindowAreas.has(workspace)) {
      if (toolkitBorrowedDocumentsOverview) toolkitReturnToDocuments();
      u7e(workspace, {...details, browse: true, view: overview || forceOverview ? "overview" : undefined});
      return;
    }
  }
  if (workspace === "home" && toolkitIsDocumentsOrigin()) { toolkitReturnToDocuments(); return; }
  if (workspace !== "home" && !details.sourceId && toolkitIsDocumentsOrigin()) {
    toolkitBorrowedDocumentsOverview = workspace;
    if (overview) Q0.show(workspace);
    else us(workspace, details);
    return;
  }
  if (toolkitRouteAppWindow(workspace, {...details, browse: true, view: overview || forceOverview ? "overview" : undefined})) return;
  if (overview && (forceOverview || !Ls[workspace]?.documents().length)) Q0.show(workspace);
  else {
    us(workspace, details);
    if (forceOverview && workspace === "invoice") va("invoice-home").click();
    if (Ls[workspace]?.documents().length) toolkitPulseWindow(workspace);
  }
}

const toolkitWorkspaceClickTimers = new WeakMap();

function toolkitOpenWorkspaceFromBar(event) {
  const button = event.currentTarget;
  const workspace = button.dataset.workspace;
  if (event.type === "dblclick") {
    clearTimeout(toolkitWorkspaceClickTimers.get(button));
    toolkitOpenWorkspaceOverview(workspace, {view: "overview"});
    return;
  }
  if (event.detail > 1) return;
  // Raising another HWND on the first click would intercept the second click.
  if (event.detail === 1 && workspace !== "home" && workspace !== "references" &&
      go && !Ls[workspace]?.documents().length &&
      (toolkitPeerWindowAreas.has(workspace) || Cwt().some(record => record.workspace === workspace) ||
       toolkitWorkspaceNeedsWindow(workspace, {browse: true, view: "overview"}))) {
    toolkitWorkspaceClickTimers.set(button, setTimeout(() => toolkitOpenWorkspaceOverview(workspace), 420));
  } else toolkitOpenWorkspaceOverview(workspace);
}

const toolkitDocumentDragType = "application/x-kulinna-document-tab";
let toolkitDocumentTabOrder;
let toolkitDraggedDocumentTab;
let toolkitTabCollapse;
let toolkitPointerOverTabs = false;

function toolkitDocumentUiScope() {
  return typeof toolkitIsolationChannel === "function" ? toolkitIsolationChannel() : "";
}

function toolkitDocumentOrderKey() {
  return "kulinna.toolkit.document-tab-order" + toolkitDocumentUiScope();
}

function toolkitStoredTabOrder() {
  if (toolkitDocumentTabOrder) return toolkitDocumentTabOrder;
  let saved;
  try { saved = JSON.parse(localStorage.getItem(toolkitDocumentOrderKey())); } catch {}
  toolkitDocumentTabOrder = Array.isArray(saved) ? saved.filter(key => typeof key === "string").slice(0, 1000) : [];
  return toolkitDocumentTabOrder;
}

function toolkitStripDocuments(apps) {
  const ranks = new Map(toolkitStoredTabOrder().map((key, index) => [key, index]));
  const rank = record => ranks.get(record.documentKey) ?? ranks.size;
  return sp(apps).sort((left, right) => rank(left) - rank(right));
}

function toolkitPaintDocumentTab(tab, record, {area, selected, tabStop}) {
  const {node, button, label, close} = tab;
  const {title, workspace, dirty, nativeWindow} = record;
  const previous = tab.appearance;
  const compact = workspace !== area;
  // Keep the live routing/preview record even when the visible tab does not change.
  tab.record = record;
  if (previous && previous.title === title && previous.dirty === dirty && previous.nativeWindow === nativeWindow &&
      previous.selected === selected && previous.tabStop === tabStop && previous.compact === compact) return;
  tab.appearance = {title, dirty, nativeWindow, selected, tabStop, compact};
  if (previous?.compact !== compact) node.toggleAttribute("data-toolkit-compact", compact);
  if (previous?.nativeWindow !== nativeWindow) node.toggleAttribute("data-toolkit-remote", !!nativeWindow);
  if (previous?.selected !== selected) button.setAttribute("aria-selected", String(selected));
  if (previous?.tabStop !== tabStop) button.tabIndex = tabStop ? 0 : -1;
  if (previous?.dirty !== dirty) node.toggleAttribute("data-dirty", !!dirty);
  if (previous?.title !== title || previous?.dirty !== dirty) {
    button.setAttribute("aria-label", title + (dirty ? " · Ungespeicherte Änderungen" : ""));
  }
  if (previous?.title !== title) {
    label.textContent = title;
    node.style.setProperty("--tab-ideal", Math.min(217, Math.max(92, title.length * 7 + 58)) + "px");
    close?.setAttribute("aria-label", title + " schließen");
  }
  if (previous?.title !== title || previous?.nativeWindow !== nativeWindow) {
    button.title = title + " · " + record.app.name + (nativeWindow ? "" : " · Doppelklick zum Umbenennen");
  }
}

function toolkitMoveDocumentTab(apps, sourceKey, targetKey, after) {
  const keys = toolkitStripDocuments(apps).map(record => record.documentKey);
  if (sourceKey === targetKey || !keys.includes(sourceKey) || (targetKey && !keys.includes(targetKey))) return;
  keys.splice(keys.indexOf(sourceKey), 1);
  keys.splice(targetKey ? keys.indexOf(targetKey) + Number(after) : keys.length, 0, sourceKey);
  const current = new Set(keys);
  toolkitDocumentTabOrder = [...keys, ...toolkitStoredTabOrder().filter(key => !current.has(key))].slice(0, 1000);
  try { localStorage.setItem(toolkitDocumentOrderKey(), JSON.stringify(toolkitDocumentTabOrder)); } catch {}
  document.dispatchEvent(new Event("kulinna:documents"));
}

function toolkitBindDocumentTab(node, button, record) {
  node.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch") return;
    toolkitPointerOverTabs = true;
    clearTimeout(toolkitTabCollapse);
    toolkitTabCollapse = undefined;
    node.dataset.toolkitExpanded = "";
  });
  node.addEventListener("focusin", () => { node.dataset.toolkitExpanded = ""; });
  node.addEventListener("focusout", () => queueMicrotask(toolkitScheduleTabCollapse));
  button.addEventListener("dragstart", event => {
    toolkitDraggedDocumentTab = record().documentKey;
    event.dataTransfer.setData(toolkitDocumentDragType, toolkitDraggedDocumentTab);
    event.dataTransfer.effectAllowed = "move";
  });
  button.addEventListener("dragend", () => { toolkitDraggedDocumentTab = undefined; });
}

function toolkitScheduleTabCollapse() {
  if (toolkitPointerOverTabs || toolkitTabCollapse !== undefined) return;
  toolkitTabCollapse = setTimeout(() => {
    toolkitTabCollapse = undefined;
    for (const node of va("global-document-tabs").querySelectorAll("[data-toolkit-expanded]:not(:has(:focus-visible))")) {
      delete node.dataset.toolkitExpanded;
    }
  }, 1000);
}

function toolkitInstallTabOrder(apps) {
  const tabs = va("global-document-tabs");
  const strip = tabs.parentElement;
  function leaveTabs() {
    toolkitPointerOverTabs = false;
    toolkitScheduleTabCollapse();
  }
  tabs.addEventListener("pointerleave", leaveTabs);
  window.addEventListener("blur", leaveTabs);
  let indicator;
  function clear() {
    if (indicator) delete indicator.dataset.dropEdge;
    indicator = null;
  }
  function accepts(event) {
    return toolkitDraggedDocumentTab && event.dataTransfer.types.includes(toolkitDocumentDragType);
  }
  function dropEdge(event) {
    const target = event.target.closest(".global-document-tab");
    const bounds = target?.getBoundingClientRect();
    return {target, after: Boolean(bounds && event.clientX >= bounds.left + bounds.width / 2)};
  }
  strip.addEventListener("dragover", event => {
    if (!accepts(event)) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    clear();
    const {target, after} = dropEdge(event);
    if (target && target.dataset.documentKey !== toolkitDraggedDocumentTab) {
      indicator = target;
      target.dataset.dropEdge = after ? "after" : "before";
    }
  }, true);
  strip.addEventListener("drop", event => {
    if (!accepts(event)) return;
    event.preventDefault();
    event.stopPropagation();
    clear();
    const {target, after} = dropEdge(event);
    toolkitMoveDocumentTab(apps, toolkitDraggedDocumentTab, target?.dataset.documentKey, after);
  }, true);
  strip.addEventListener("dragleave", event => { if (!strip.contains(event.relatedTarget)) clear(); });
  strip.addEventListener("dragend", clear);
  window.addEventListener("storage", event => {
    if (event.key !== toolkitDocumentOrderKey() && event.key !== null) return;
    toolkitDocumentTabOrder = undefined;
    document.dispatchEvent(new Event("kulinna:documents"));
  });
}

function toolkitTabLogo(workspace, fallback = "file-text") {
  return BF(workspace) || _t(fallback);
}

function toolkitPulseWindow(workspace) {
  if ((document.body.dataset.overview || document.body.dataset.activeWorkspace) !== workspace) return;
  document.dispatchEvent(new CustomEvent("kulinna:focus-window", {detail:{workspace}}));
}

const toolkitBrowserFileKeys = new Map();
const toolkitBrowserFileReads = new WeakMap();
const toolkitPendingBrowserFiles = new Map();
const toolkitRemoteFileReused = Symbol("remote file reused");

async function toolkitFingerprintBrowserFile(file) {
  // Browser pickers hide the path. Hash fixed-size slices so large PDFs stay range-readable.
  const sliceBytes = 4 * 1024 * 1024;
  let contents;
  if (file.size <= sliceBytes) contents = await file.arrayBuffer();
  else {
    contents = new Uint8Array(Math.ceil(file.size / sliceBytes) * 32);
    for (let offset = 0; offset < file.size; offset += sliceBytes) {
      const slice = await file.slice(offset, offset + sliceBytes).arrayBuffer();
      contents.set(new Uint8Array(await crypto.subtle.digest("SHA-256", slice)), offset / sliceBytes * 32);
    }
  }
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", contents));
  return JSON.stringify([file.name, file.size, Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("")]);
}

function toolkitBrowserFileKey(file) {
  if (!toolkitBrowserFileReads.has(file)) {
    const read = globalThis.crypto?.subtle
      ? toolkitFingerprintBrowserFile(file).catch(() => $e())
      : Promise.resolve($e());
    toolkitBrowserFileReads.set(file, read);
  }
  return toolkitBrowserFileReads.get(file);
}

function toolkitPublishBrowserFileKeys(records) {
  if (go) return records;
  const live = new Set(records.map(record => record.documentKey));
  for (const key of toolkitBrowserFileKeys.keys()) if (!live.has(key)) toolkitBrowserFileKeys.delete(key);
  return records.map(record => ({...record, browserFileKey:toolkitBrowserFileKeys.get(record.documentKey)}));
}

function toolkitInstallBrowserFileReuse(apps, goTo) {
  if (go) return;
  for (const [workspace, app] of Object.entries(apps)) {
    const open = app.openFile;
    if (!open) continue;
    app.openFile = async function (file, options, ...args) {
      if (!(file instanceof File) || options?.recoveredDirty || options?.sourceId || options?.receive) {
        return open.call(app, file, options, ...args);
      }
      const key = await toolkitBrowserFileKey(file);
      const pendingKey = workspace + ":" + key;
      const previous = toolkitPendingBrowserFiles.get(pendingKey);
      const opening = Promise.resolve(previous).catch(() => {}).then(async () => {
        const records = sp(apps);
        const existing = records.find(record => record.workspace === workspace &&
          (record.browserFileKey ?? toolkitBrowserFileKeys.get(record.documentKey)) === key);
        if (existing) {
          Fm(existing, apps, goTo);
          if (existing.nativeWindow) return toolkitRemoteFileReused;
          if (document.body.dataset.activeWorkspace === workspace) toolkitPulseWindow(workspace);
          return true;
        }
        const before = new Set(records.filter(record => !record.nativeWindow).map(record => record.documentKey));
        const result = await open.call(app, file, options, ...args);
        if (result !== false) {
          const opened = ure(apps).find(record => record.workspace === workspace && record.active && !before.has(record.documentKey));
          if (opened) {
            toolkitBrowserFileKeys.set(opened.documentKey, key);
            document.dispatchEvent(new Event("kulinna:documents"));
          }
        }
        return result;
      });
      toolkitPendingBrowserFiles.set(pendingKey, opening);
      try { return await opening; }
      finally {
        if (toolkitPendingBrowserFiles.get(pendingKey) === opening) toolkitPendingBrowserFiles.delete(pendingKey);
      }
    };
  }
}

async function toolkitSendWorkspaceData(workspace, data) {
  if (!toolkitWorkspaceNeedsWindow(workspace)) return false;
  const handoff = $e();
  const key = "handoff:" + handoff;
  await dr([{table: "decks", key, value: {...data, workspace}}]);
  try { toolkitSendAppLaunch(workspace, {handoff}); }
  catch (error) {
    await dr([{table: "decks", key}]).catch(() => {});
    throw error;
  }
  return true;
}

function toolkitSendWorkspaceFile(workspace, file, details = {}) {
  const offlineArchive = toolkitOfflineArchiveFiles.has(file);
  return toolkitSendWorkspaceData(workspace, {
    blob: file, filename: file.name, modified: file.lastModified,
    sourceId: details.sourceId, documentId: details.documentId, recoveredDirty: details.recoveredDirty, receive: details.receive,
    nativeFileId: offlineArchive ? undefined : details.nativeFileId,
    path: offlineArchive ? undefined : details.path, archiveEntryId: details.archiveEntryId,
    editorTab: details.editorTab, activateSlide: details.activateSlide,
  });
}

async function toolkitOpenHandedOffDocument(launch, app) {
  const archive = launch.archive;
  const key = archive || "handoff:" + launch.handoff;
  const table = archive ? "documents" : "decks";
  const record = await Br(table, key);
  if (!record || record.workspace !== launch.workspace) throw new Error("Die Dateikopie ist nicht mehr verfügbar.");
  if (record.sessionId || launch.workspace === "invoice" && record.invoiceId) {
    const opened = record.sessionId ? await Tet(record.sessionId) : app.openDocument(record.invoiceId);
    if (!opened) throw new Error("Dieser Arbeitsstand ist nicht mehr verfügbar.");
    if (launch.handoff) await dr([{table, key}]);
    return;
  }
  if (!record.blob) throw new Error("Die Dateikopie ist nicht mehr verfügbar.");
  const file = new File([record.blob], record.filename, {type: record.blob.type, lastModified: record.modified});
  if (launch.workspace === "references") {
    await lA([file]);
    if (launch.handoff) await dr([{table, key}]);
    return;
  }
  const archiveEntryId = archive || record.archiveEntryId;
  const archived = archiveEntryId ? await Br("documents", archiveEntryId) : null;
  const documentId = archived?.documentId ?? record.documentId;
  if (documentId && app.documents().some(document => document.id === documentId)) {
    app.openDocument(documentId, {focus: true});
    if (launch.handoff) await dr([{table, key}]);
    return;
  }
  const open = record.receive && app.receive ? app.receive : app.openFile;
  if (await open(file, {sourceId: record.sourceId, restoreId: documentId, recoveredDirty: record.recoveredDirty}) === false) {
    throw new Error("Das Dateiformat wird in diesem Arbeitsbereich nicht unterstützt.");
  }
  const active = app.documents().find(document => document.active);
  if (active && record.nativeFileId && record.path) {
    await MNe(launch.workspace, active.id, {...record, id: record.nativeFileId}).catch(() => {});
  }
  if (active && archived && archived.workspace === launch.workspace && archived.documentId !== active.id) {
    await dr([{table: "documents", key: archiveEntryId, value: {...archived, documentId: active.id}}]);
    document.dispatchEvent(new Event("kulinna:archive-changed"));
  }
  const workspace = va(launch.workspace + "-workspace");
  if (launch.workspace === "slides" && record.activateSlide === 2) {
    workspace.querySelector("#slides-thumbnails [aria-label='Folie 2']")?.click();
  }
  const tab = typeof record.editorTab === "string" && va(record.editorTab);
  if (tab && workspace.contains(tab) && tab.matches('[role="tab"]')) tab.click();
  if (launch.handoff) await dr([{table, key}]);
}

function installToolkitWindowDocuments(apps, goTo, current) {
  toolkitInstallTabOrder(apps);
  toolkitInstallBrowserFileReuse(apps, goTo);
  if (go) bE({type: "kulinna.app-close-ready"});
  va("refs-new").addEventListener("click", event => {
    if (toolkitBorrowedDocumentsOverview !== "references") return;
    event.stopImmediatePropagation();
    toolkitRouteAppWindow("references");
  }, true);
  const trigger = va("toolkit-open-documents");
  const panel = va("toolkit-open-documents-panel");
  const entries = va("toolkit-open-documents-list");
  const empty = va("toolkit-open-documents-empty");
  let rendered;
  let previousArea;
  let previousCount = 0;

  function update(opening = false) {
    const area = document.body.dataset.overview || current();
    const records = toolkitStripDocuments(apps);
    const localCount = records.filter(record => !record.nativeWindow && record.workspace === area).length;
    if (previousArea === area && previousCount && !localCount && !document.body.dataset.overview && va("toolkit-preferences").hidden) {
      previousCount = 0;
      queueMicrotask(() => {
        if (current() === area && !document.body.dataset.overview && va("toolkit-preferences").hidden && !apps[area]?.documents().length) {
          goTo("home", {focus: false});
        }
      });
    }
    previousArea = area;
    previousCount = localCount;
    const title = records.length === 1 ? "1 offenes Dokument" : `${records.length} offene Dokumente`;
    if (trigger.title !== title) trigger.title = title;
    if (opening !== true && !panel.matches(":popover-open")) return;
    const signature = JSON.stringify([area, records.map(({documentKey, title, dirty, active, nativeWindow}) => [documentKey, title, dirty, active, nativeWindow])]);
    if (rendered === signature) return;
    rendered = signature;
    const previousFocus = entries.contains(document.activeElement) ? document.activeElement.dataset.documentKey : null;
    const list = Po("ul", "", "toolkit-open-documents-group-list");
    for (const record of records) {
      const {workspace} = record;
      const row = Po("li");
      const button = Po("button");
      button.type = "button";
      button.dataset.documentKey = record.documentKey;
      button.title = record.title + " · " + apps[workspace].name;
      button.innerHTML = toolkitTabLogo(workspace);
      button.append(Po("span", record.title, "toolkit-open-document-name"));
      if (record.dirty) {
        const dirty = Po("span", "", "toolkit-open-document-dirty");
        dirty.setAttribute("role", "img");
        dirty.setAttribute("aria-label", "Ungespeicherte Änderungen");
        button.append(dirty);
      }
      if (record.nativeWindow) {
        const windowMark = Po("span", "", "toolkit-open-document-window");
        windowMark.innerHTML = _t("external-link");
        windowMark.setAttribute("role", "img");
        windowMark.setAttribute("aria-label", "Anderes Fenster");
        button.append(windowMark);
      } else if (record.active && record.workspace === area) button.setAttribute("aria-current", "true");
      button.addEventListener("click", () => {
        panel.hidePopover();
        Fm(record, apps, goTo);
        if (!record.nativeWindow) toolkitPulseWindow(record.workspace);
      });
      row.append(button);
      list.append(row);
    }
    entries.replaceChildren(list);
    empty.hidden = !!records.length;
    if (previousFocus) ([...entries.querySelectorAll("button")].find(button => button.dataset.documentKey === previousFocus) ?? trigger).focus({preventScroll: true});
  }

  function position() {
    const rect = toolkitInterfaceRect(trigger);
    panel.style.setProperty("--open-documents-x", `${rect.left}px`);
    panel.style.setProperty("--open-documents-y", `${rect.bottom + 5}px`);
  }

  panel.addEventListener("beforetoggle", event => {
    if (event.newState === "open") { position(); update(true); }
  });
  panel.addEventListener("toggle", event => trigger.setAttribute("aria-expanded", String(event.newState === "open")));
  trigger.addEventListener("keydown", event => {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    if (!panel.matches(":popover-open")) panel.showPopover();
    update();
    entries.querySelector("button")?.focus();
  });
  window.addEventListener("resize", () => { if (panel.matches(":popover-open")) position(); });
  for (const event of ["kulinna:documents", "kulinna:workspace-changed", "kulinna:overview"]) {
    document.addEventListener(event, update);
  }
  update();
}
