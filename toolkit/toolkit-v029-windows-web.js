let toolkitAssignedWindowWorkspace = "home";
let toolkitBorrowedDocumentsOverview = "";
let toolkitBorrowedEditorOverview;
let toolkitPeerWindowAreas = new Set();

function toolkitSetPeerWindowAreas(workspaces) {
  toolkitPeerWindowAreas = new Set(Array.isArray(workspaces) ? workspaces.filter(toolkitIsEditorArea) : []);
}

function toolkitWindowWorkspace(activeWorkspace, documents) {
  if (!go) return activeWorkspace;
  if (toolkitBorrowedDocumentsOverview && !documents.length) return toolkitAssignedWindowWorkspace = "home";
  if (!document.getElementById("toolkit-preferences")?.hidden) return toolkitAssignedWindowWorkspace;
  if (toolkitBorrowedEditorOverview || document.body.dataset.overview && document.body.dataset.overview !== _u) {
    return toolkitAssignedWindowWorkspace;
  }
  const visible = document.body.dataset.overview || toolkitBorrowedDocumentsOverview || activeWorkspace;
  const activeDocumentArea = documents.some(record => record.workspace === visible);
  if (!documents.length && toolkitWindowHadDocument && !toolkitIsNativeDocumentsStartup()) return toolkitAssignedWindowWorkspace;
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

function toolkitDismissWorkspaceOverview(workspace) {
  if (toolkitBorrowedDocumentsOverview && (!workspace || toolkitBorrowedDocumentsOverview === workspace)) {
    toolkitReturnToDocuments();
  } else if (toolkitBorrowedEditorOverview && (!workspace || toolkitBorrowedEditorOverview.workspace === workspace)) {
    const {returnTo} = toolkitBorrowedEditorOverview;
    toolkitBorrowedEditorOverview = undefined;
    us(returnTo, {focus: false});
  } else if (document.body.dataset.overview && (!workspace || document.body.dataset.overview === workspace)) {
    us(_u, {focus: false});
  }
}

const toolkitClosingWorkspaces = new Set();
const toolkitBrowserAppCloseRequests = new Map();
const toolkitSuiteClose = "suite";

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

async function toolkitSaveReferenceDraft() {
  const event = new Event("submit", {cancelable: true});
  if (Nu) await Dtn(event);
  if (!Nu && (li || el) && Ne("refs-form").reportValidity()) await Atn(event);
  return !vC();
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
    save: toolkitSaveReferenceDraft,
    discard: () => { li = null; el = Nu = false; xh(); },
  });
  return new Promise(resolve => ask(() => resolve(true), undefined, () => resolve(false)));
}

async function toolkitCloseWorkspaceInWindow(workspace, requestAttention = () => {}) {
  await kL;
  const suite = workspace === toolkitSuiteClose;
  const canLeave = await new Promise(resolve => {
    if (toolkitGuardWorkspaceChange(() => resolve(true), () => resolve(false))) requestAttention();
    else resolve(true);
  });
  if (!canLeave) return {closed: false};
  if (document.querySelector("dialog:modal")) { requestAttention(); return {closed: false}; }
  if ((suite || workspace === "references") && vC()) {
    requestAttention();
    if (!await toolkitCloseReferenceDraft()) return {closed: false};
  }
  for (const record of ure(Ls).filter(record => suite || record.workspace === workspace)) {
    if (Ls[record.workspace].documents().find(item => item.id === record.id)?.dirty) {
      requestAttention();
      Fm(record, Ls, us);
    }
    const anchor = [...document.querySelectorAll(".global-document-tab")]
      .find(tab => tab.dataset.documentKey === record.documentKey)?.querySelector('[role="tab"]');
    if (!await toolkitCloseDocument(record, Ls, anchor, {grouped: true})) return {closed: false};
  }
  if (suite) {
    toolkitBorrowedDocumentsOverview = "";
    toolkitBorrowedEditorOverview = undefined;
    us("home", {focus: false});
  } else {
    toolkitDismissWorkspaceOverview(workspace);
    if (!go && _u === workspace && !toolkitIsolationArea()) us("home", {focus: false});
  }
  const empty = !ure(Ls).length && !vC();
  return {closed: suite ? empty : !Ls[workspace]?.documents().length, empty};
}

function toolkitClearBrowserAppClosePeer(owner) {
  for (const request of toolkitBrowserAppCloseRequests.values()) {
    if (request.owner === owner) request.finish(false);
  }
}

let toolkitSuiteInert;
let toolkitWindowHadDocument = false;
let toolkitEmptyWindowCheck = 0;

function toolkitInstallWindowLifecycle() {
  if (!go && !toolkitIsIntegratedPopup() && !toolkitIsolationArea()) return;
  const watch = () => {
    const attempt = ++toolkitEmptyWindowCheck;
    if (ure(Ls).length) { toolkitWindowHadDocument = true; return; }
    if (!toolkitWindowHadDocument || vC()) return;
    if (go && toolkitIsNativeDocumentsStartup()) return;
    void hk().then(() => {
      if (attempt !== toolkitEmptyWindowCheck || ure(Ls).length || vC()) return;
      if (go) bE({type: "kulinna.close-empty"});
      else if (window.opener) window.close();
    }).catch(error => e4("Die Sitzung konnte nicht gespeichert werden. " + error.message));
  };
  document.addEventListener("kulinna:documents", watch);
  void kL.then(watch);
}

async function toolkitCloseIncomingDocument(record, apps, goTo) {
  const anchor = document.querySelector('#global-document-tabs [aria-selected="true"]');
  if (record.background !== true) {
    if (record.action !== "force-close") goTo(record.workspace, {focus: false});
    return toolkitCloseDocument(record, apps, anchor, {force: record.action === "force-close"});
  }
  const closed = await toolkitCloseDocument(record, apps, anchor, {background: true, grouped: true});
  if (!closed && record.requester) {
    const response = {type: "kulinna.document-close-failed", target: record.requester};
    if (go) bE(response);
    else Q8?.postMessage(response);
  }
  return closed;
}

async function toolkitCheckpointForUpdate(checkpoint) {
  // A background window cannot answer a second save prompt. Preserve the
  // editable session, including pending edits, without replacing linked files.
  if (!Swe) throw new Error("Die Sitzung ist noch nicht bereit. Versuche es gleich erneut.");
  if (vC()) {
    // References uses its own recovery slot, outside the document tabs.
    const draft = {selected:vi, draft:li, pane:hm, detailsChanged:el, notesChanged:Nu,
      fields:Object.fromEntries(new FormData(Ne("refs-form"))), notes:Ne("refs-notes-text").value};
    const lease = !go && toolkitBrowserUpdateLease;
    if (lease?.instance) lease.referenceDraft = draft;
    else await dr([{table:"decks", key:Rat, value:draft}]);
  }
  for (const [area, app] of Object.entries(wh)) {
    for (const record of app.documents()) {
      if (record.dirty || record.pending) toolkitSessionKept.add(Aet(vh, area, record.id));
    }
  }
  // Serialize after any pending idle write. Rebuild dirty rows even if a
  // pending text overlay has not yet advanced the editor revision counter.
  await TG.catch(() => {});
  for (const [area, app] of Object.entries(wh)) {
    for (const record of app.documents()) {
      if (record.dirty || record.pending) vwe.delete(Aet(vh, area, record.id));
    }
  }
  await checkpoint();
}

async function toolkitSaveWindowForSuiteExit(checkpoint = hk, forUpdate = Boolean(toolkitBrowserUpdateLease)) {
  await kL;
  if (document.querySelector("dialog:modal") || !await document.getElementById("toolkit-preferences").toolkitSaveSettingsForExit()) return false;
  document.activeElement?.blur();
  if (!forUpdate) {
    if (vC() && !await toolkitCloseReferenceDraft()) return false;
    for (const record of ure(Ls)) {
      const app = Ls[record.workspace];
      if (!record.dirty || toolkitIsEmptyNewDocument(record, app)) continue;
      if (!await toolkitConfirmSuiteChanges(record, app)) return false;
    }
  }
  toolkitSuiteInert = document.body.inert;
  document.body.inert = true;
  try {
    if (forUpdate) await toolkitCheckpointForUpdate(checkpoint);
    else await checkpoint();
    return true;
  } catch (error) {
    toolkitReleaseSuiteExit();
    throw error;
  }
}

function toolkitReleaseSuiteExit() {
  if (typeof toolkitSuiteInert !== "boolean") return;
  document.body.inert = toolkitSuiteInert;
  toolkitSuiteInert = undefined;
}

function toolkitHandleAppCloseMessage(message) {
  if (!message) return false;
  if (toolkitHandleBrowserUpdateMessage(message)) return true;
  const {type, owner, target, requestId, workspace, mode} = message;
  if (type === "kulinna.document-close-failed") {
    if (target === nb) e4("Das Dokument konnte im anderen Fenster nicht gespeichert und geschlossen werden.");
    return true;
  }
  if (type === "kulinna.app-close-release") {
    toolkitReleaseSuiteExit();
    if (message.failed) e4("Das Toolkit bleibt geöffnet. Prüfe offene Dialoge und speichere Änderungen, die noch ausstehen.");
    return true;
  }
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
  const suite = workspace === toolkitSuiteClose;
  if (target !== nb || typeof requestId !== "string" || (!suite && !toolkitIsEditorArea(workspace)) ||
      (toolkitIsolationArea() && toolkitIsolationArea() !== workspace)) return true;

  const reply = (type, result) => {
    const response = {type, owner: nb, target: owner, requestId, workspace, ...result};
    if (go) bE(response);
    else Q8?.postMessage(response);
  };
  const saveSession = mode === "save-session" || mode === "save-update-session";
  if (go && mode && (suite || saveSession && toolkitIsolationArea() === workspace)) {
    if (!saveSession && !["confirm", "record-session"].includes(mode)) return true;
    const operation = mode === "confirm" ? async () => {
      if (document.querySelector("dialog:modal")) return false;
      return Boolean(await Kt("Toolkit beenden?", [{
        message: "Alle Fenster werden geschlossen. Über offene Änderungen entscheidest du vor dem Beenden.",
      }], "Weiter"));
    } : saveSession ? () => toolkitSaveWindowForSuiteExit(hk,
      mode === "save-update-session" || typeof toolkitNativeUpdatePending === "function" && toolkitNativeUpdatePending()) :
      () => toolkitRememberNativeSession(message.slots);
    void operation().then(closed => reply("kulinna.app-close-result", {closed}), error => {
      toolkitReleaseSuiteExit();
      e4("Dokumente konnten nicht gespeichert werden. " + error.message);
      reply("kulinna.app-close-result", {closed: false});
    });
    return true;
  }
  if (!go) reply("kulinna.app-close-started");
  const requestAttention = () => {
    if (go) reply("kulinna.app-close-attention");
    else window.focus();
  };
  toolkitCloseWorkspaceInWindow(workspace, requestAttention).catch(error => {
    e4((suite ? "Toolkit konnte nicht beendet werden. " : "Die App konnte nicht geschlossen werden. ") + error.message);
    return {closed: false};
  }).then(result => {
    reply("kulinna.app-close-result", result);
    if (result.closed && result.empty && (suite ? toolkitIsIntegratedPopup() : toolkitIsBrowserAppPopup(workspace))) window.close();
  });
  return true;
}

function toolkitIsIntegratedPopup() {
  return !go && hg && window.opener && !toolkitIsolationArea();
}

async function toolkitCloseWorkspace(workspace) {
  const suite = workspace === toolkitSuiteClose;
  if (suite && toolkitIsolationArea()) return;
  if (go) {
    if (!suite) toolkitDismissWorkspaceOverview(workspace);
    bE(suite ? {type: "kulinna.quit-suite"} : {type: "kulinna.close-app", workspace});
    return;
  }
  if (toolkitClosingWorkspaces.has(workspace) || toolkitClosingWorkspaces.has(toolkitSuiteClose) ||
      suite && toolkitClosingWorkspaces.size) return;
  toolkitClosingWorkspaces.add(workspace);
  try {
    if (suite || toolkitWindowOwnsWorkspace(workspace)) {
      const result = await toolkitCloseWorkspaceInWindow(workspace);
      if (!result.closed) return;
    }
    for (const [owner, peer] of UF) {
      if (!suite && peer.workspace !== workspace && !peer.documents.some(record => record.workspace === workspace)) continue;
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
    if ((suite ? toolkitIsIntegratedPopup() : toolkitIsBrowserAppPopup(workspace)) && !ure(Ls).length && !vC()) window.close();
  } catch (error) {
    e4((suite ? "Toolkit konnte nicht beendet werden. " : "Die App konnte nicht geschlossen werden. ") + error.message);
  } finally { toolkitClosingWorkspaces.delete(workspace); }
}

function toolkitWorkspaceNeedsWindow(workspace, {view} = {}) {
  if (!go) return false;
  if (view === "overview") return false;
  const local = ure(Ls);
  if (toolkitIsDocumentsOrigin(local)) return workspace !== "home";
  if (local.some(record => record.workspace === workspace)) return false;
  return toolkitAssignedWindowWorkspace !== workspace;
}

function toolkitSendAppLaunch(workspace, options) {
  const returnToDocuments = toolkitIsDocumentsOrigin() && workspace !== "home" && options.view !== "overview";
  u7e(workspace, {...options, returnToDocuments});
  if (options.view !== "overview") toolkitDismissWorkspaceOverview(workspace);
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
  if (go && !forceOverview && !details.sourceId && !Ls[workspace]?.documents().length) {
    const remote = Cwt().filter(record => record.workspace === workspace);
    const active = remote.find(record => record.active) ?? remote[0];
    if (active) {
      toolkitDismissWorkspaceOverview();
      Fm(active, Ls, us);
      return;
    }
  }
  if ((workspace === "home" || details.sourceId) &&
      toolkitRouteAppWindow(workspace, {...details, browse: true, view: undefined})) {
    toolkitDismissWorkspaceOverview();
    return;
  }
  if (workspace === "home" && toolkitIsDocumentsOrigin()) { toolkitReturnToDocuments(); return; }
  if (toolkitBorrowedEditorOverview && toolkitBorrowedEditorOverview.workspace !== workspace) toolkitDismissWorkspaceOverview();
  if (workspace !== "home" && !details.sourceId && toolkitIsDocumentsOrigin()) {
    toolkitBorrowedDocumentsOverview = workspace;
    if (overview) Q0.show(workspace);
    else us(workspace, details);
    return;
  }
  if (overview && (forceOverview || !Ls[workspace]?.documents().length)) Q0.show(workspace);
  else {
    if (go && !overview && toolkitIsEditorArea(workspace) && toolkitAssignedWindowWorkspace !== workspace &&
        !toolkitBorrowedEditorOverview) toolkitBorrowedEditorOverview = {workspace, returnTo: _u};
    // Re-selecting the current editor needs focus, not a document rebuild.
    const sameEditor = !forceOverview && !Object.keys(details).length &&
      document.body.dataset.activeWorkspace === workspace && !document.body.dataset.overview &&
      va("toolkit-preferences").hidden && Ls[workspace]?.documents().length;
    if (sameEditor) {
      Ls[workspace].focus?.();
      toolkitPulseWindow(workspace);
      return;
    }
    us(workspace, details);
    if (forceOverview && workspace === "invoice") va("invoice-home").click();
    // A newly activated editor already has its tab and icon highlighted.
  }
}

// Delayed app switches and file reads must yield to newer navigation.
let toolkitNavigation77 = 0;
let toolkitWorkspaceClickTimer;
function toolkitNewNavigation77() {
  clearTimeout(toolkitWorkspaceClickTimer);
  return ++toolkitNavigation77;
}
document.addEventListener("click", event => {
  if (event.target.closest?.("#at-rail button,#at-actions button,#toolkit-options,#global-document-tabs button,#global-document-tabs [role=tab],.workspace-switch button,.home-document-open,#at-covers button,#at-samples button")) toolkitNewNavigation77();
},true);
window.addEventListener("hashchange",toolkitNewNavigation77);
window.addEventListener("blur",()=>clearTimeout(toolkitWorkspaceClickTimer));

function toolkitOpenWorkspaceFromBar(event) {
  const button = event.currentTarget;
  const workspace = button.dataset.workspace;
  if (event.type === "dblclick") {
    clearTimeout(toolkitWorkspaceClickTimer);
    toolkitOpenWorkspaceOverview(workspace, {view: "overview"});
    return;
  }
  if (event.detail > 1) return;
  // Raising another HWND on the first click would intercept the second click.
  if (event.detail === 1 && go && !Ls[workspace]?.documents().length &&
      Cwt().some(record => record.workspace === workspace)) {
    toolkitWorkspaceClickTimer = setTimeout(() => toolkitOpenWorkspaceOverview(workspace), 420);
  } else toolkitOpenWorkspaceOverview(workspace);
}

const toolkitDocumentDragType = "application/x-kulinna-document-tab";
let toolkitDocumentTabOrder;
let toolkitDocumentTabRanks;
let toolkitDraggedDocumentTab;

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

function toolkitSaveTabOrder(keys) {
  toolkitDocumentTabOrder = [...new Set(keys.filter(key => typeof key === "string"))].slice(0, 1000);
  try { localStorage.setItem(toolkitDocumentOrderKey(), JSON.stringify(toolkitDocumentTabOrder)); } catch {}
  document.dispatchEvent(new Event("kulinna:documents"));
}

function toolkitStripDocuments(apps) {
  const order = toolkitStoredTabOrder();
  const records = sp(apps);
  if (!order.length || records.length < 2) return records;
  if (toolkitDocumentTabRanks?.order !== order) {
    toolkitDocumentTabRanks = {order, ranks: new Map(order.map((key, index) => [key, index]))};
  }
  const {ranks} = toolkitDocumentTabRanks;
  const rank = record => ranks.get(record.documentKey) ?? ranks.size;
  return records.sort((left, right) => rank(left) - rank(right));
}

function toolkitPaintDocumentTab(tab, record, {area, selected, tabStop}) {
  const {node, button, label, close} = tab;
  const {workspace, dirty, nativeWindow} = record;
  const filename = toolkitHomeName(record, false);
  const title = record.title || filename || "Unbenannt";
  const previous = tab.appearance;
  const muted = workspace !== area;
  // Keep the live routing/preview record even when the visible tab does not change.
  tab.record = record;
  if (previous && previous.title === title && previous.filename === filename && previous.dirty === dirty &&
      previous.nativeWindow === nativeWindow && previous.selected === selected && previous.tabStop === tabStop &&
      previous.muted === muted) return;
  const renamed = !previous || previous.title !== title || previous.filename !== filename;
  const parts = renamed ? toolkitOpenDocumentNameParts(title, filename) : previous.parts;
  if (renamed) toolkitDocumentTabLabel(label, parts.name);
  const name = parts.fullName;
  tab.appearance = {title, filename, parts, dirty, nativeWindow, selected, tabStop, muted};
  if (previous?.muted !== muted) node.toggleAttribute("data-toolkit-tab-muted", muted);
  if (previous?.nativeWindow !== nativeWindow) node.toggleAttribute("data-toolkit-remote", !!nativeWindow);
  if (previous?.selected !== selected) button.setAttribute("aria-selected", String(selected));
  if (previous?.tabStop !== tabStop) button.tabIndex = tabStop ? 0 : -1;
  if (previous?.dirty !== dirty) node.toggleAttribute("data-dirty", !!dirty);
  if (renamed || previous?.dirty !== dirty) {
    button.setAttribute("aria-label", name + (dirty ? " · Ungespeicherte Änderungen" : ""));
  }
  if (renamed) close?.setAttribute("aria-label", name + " schließen");
  if (renamed || previous?.nativeWindow !== nativeWindow || previous?.dirty !== dirty) {
    button.title = name + " · " + record.app.name +
      (dirty ? " · Ungespeicherte Änderungen" : "") + (nativeWindow ? "" : " · Doppelklick zum Umbenennen");
  }
}

function toolkitMoveDocumentTab(apps, sourceKey, targetKey, after) {
  const keys = toolkitStripDocuments(apps).map(record => record.documentKey);
  if (sourceKey === targetKey || !keys.includes(sourceKey) || (targetKey && !keys.includes(targetKey))) return;
  keys.splice(keys.indexOf(sourceKey), 1);
  keys.splice(targetKey ? keys.indexOf(targetKey) + Number(after) : keys.length, 0, sourceKey);
  const current = new Set(keys);
  toolkitSaveTabOrder([...keys, ...toolkitStoredTabOrder().filter(key => !current.has(key))]);
}

function toolkitIsPrimaryDocumentWindow() {
  return vh === undefined || vh === "main" || vh === "home" || vh === toolkitIsolationPrefix();
}

function toolkitRemoteDocumentRecallItem(record) {
  if (!US || !record.nativeWindow || !record.owner ||
      !(record.detachedFromMain ?? (go && record.owner !== "home"))) return null;
  return {icon:"arrow-down-left", label:"Ins Hauptfenster zurückholen", action:() => {
    const here = toolkitIsPrimaryDocumentWindow();
    const target = toolkitIsolationPrefix() || "main";
    if (!here && !JGt(record.workspace, target, true)) {
      P1("Das Hauptfenster konnte nicht geöffnet werden. Prüfe die Pop-up-Einstellung.");
      return;
    }
    sB({type:"pull", from:here ? Uh : go ? "home" : null, target, owner:record.owner,
      workspace:record.workspace, id:record.id});
  }};
}

function toolkitBindDocumentTab(button, record) {
  toolkitBindOpenDocumentPeek(button, record);
  button.addEventListener("dragstart", event => {
    toolkitDraggedDocumentTab = record().documentKey;
    event.dataTransfer.setData(toolkitDocumentDragType, toolkitDraggedDocumentTab);
    event.dataTransfer.effectAllowed = "move";
  });
  button.addEventListener("dragend", () => { toolkitDraggedDocumentTab = undefined; });
}

function toolkitInstallTabOrder(apps) {
  const tabs = va("global-document-tabs");
  const strip = tabs.parentElement;
  toolkitInstallDocumentTabSizing(tabs);
  tabs.addEventListener("keydown", event => {
    if (!event.altKey || !event.shiftKey || event.ctrlKey || event.metaKey ||
        !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    const button = event.target.closest('[role="tab"]');
    const tab = button?.closest(".global-document-tab");
    if (!tab) return;
    const after = event.key === "ArrowRight";
    const sibling = after ? tab.nextElementSibling : tab.previousElementSibling;
    if (!sibling?.dataset.documentKey) return;
    event.preventDefault();
    event.stopPropagation();
    toolkitMoveDocumentTab(apps, tab.dataset.documentKey, sibling.dataset.documentKey, after);
    requestAnimationFrame(() => { if (button.isConnected) button.focus({preventScroll:true}); });
  });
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
  const detachedFromMain = !toolkitIsPrimaryDocumentWindow();
  if (go) return records.map(record => ({...record, detachedFromMain}));
  const live = new Set(records.map(record => record.documentKey));
  for (const key of toolkitBrowserFileKeys.keys()) if (!live.has(key)) toolkitBrowserFileKeys.delete(key);
  return records.map(record => ({...record, detachedFromMain, browserFileKey:toolkitBrowserFileKeys.get(record.documentKey)}));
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
  const file = archive ? await toolkitArchivedDocumentFile(record) :
    new File([record.blob], record.filename, {type: record.blob.type, lastModified: record.modified});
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
  if (active && archived && archived.workspace === launch.workspace &&
      (!archived.nativeFileId || record.nativeFileId) && !toolkitOfflineArchiveFiles.has(file)) {
    await toolkitBindSavedArchive(launch.workspace, active.id, archived).catch(() => {});
  } else if (active && record.nativeFileId && record.path && !toolkitOfflineArchiveFiles.has(file)) {
    await MNe(launch.workspace, active.id, {...record, id: record.nativeFileId}).catch(() => {});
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
    if (toolkitBorrowedDocumentsOverview !== "references" && toolkitBorrowedEditorOverview?.workspace !== "references") return;
    event.stopImmediatePropagation();
    toolkitRouteAppWindow("references", {view:"new"});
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
