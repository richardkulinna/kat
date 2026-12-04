let toolkitAssignedWindowWorkspace = "home";
let toolkitBorrowedDocumentsOverview = "";

function toolkitWindowWorkspace(activeWorkspace, documents) {
  if (!go) return activeWorkspace;
  if (!document.getElementById("toolkit-preferences")?.hidden) return toolkitAssignedWindowWorkspace;
  const visible = document.body.dataset.overview || toolkitBorrowedDocumentsOverview || activeWorkspace;
  const activeDocumentArea = documents.some(record => record.workspace === visible);
  if (!documents.length || activeDocumentArea) toolkitAssignedWindowWorkspace = visible;
  return toolkitAssignedWindowWorkspace;
}

function toolkitIsDocumentsOrigin(documents = ure(Ls)) {
  return go && !documents.length && (_u === "home" || Boolean(toolkitBorrowedDocumentsOverview));
}

function toolkitReturnToDocuments() {
  if (!toolkitIsDocumentsOrigin()) return;
  toolkitBorrowedDocumentsOverview = "";
  us("home", {focus: false});
}

function toolkitWorkspaceNeedsWindow(workspace, {browse = false, view} = {}) {
  if (!go) return false;
  const visible = document.body.dataset.overview || _u;
  if (workspace === "references") return visible !== workspace;
  const local = ure(Ls);
  if (toolkitIsDocumentsOrigin(local)) return workspace !== "home" && view !== "overview";
  if (visible === workspace) return false;
  if (local.some(record => record.workspace === workspace)) return false;
  if (browse && Cwt().some(record => record.workspace === workspace)) return true;
  const owned = toolkitAssignedWindowWorkspace;
  return owned !== "home" && owned !== workspace && (workspace !== "home" || !!local.length);
}

function toolkitSendAppLaunch(workspace, options) {
  const returnToDocuments = toolkitIsDocumentsOrigin() && workspace !== "references" && workspace !== "home";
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
  if (go && !Ls[workspace]?.documents().length) {
    const remote = Cwt().filter(record => record.workspace === workspace);
    const active = remote.find(record => record.active) ?? remote[0];
    if (active) {
      Fm(active, Ls, us);
      return;
    }
  }
  const overview = !["home", "invoice", "references"].includes(workspace);
  if (workspace === "home" && toolkitIsDocumentsOrigin()) { toolkitReturnToDocuments(); return; }
  if (workspace !== "home" && workspace !== "references" && toolkitIsDocumentsOrigin()) {
    toolkitBorrowedDocumentsOverview = workspace;
    if (overview) Q0.show(workspace);
    else us(workspace);
    return;
  }
  if (toolkitRouteAppWindow(workspace, {...details, browse: true, view: overview ? "overview" : undefined})) return;
  if (overview && !Ls[workspace]?.documents().length) Q0.show(workspace);
  else {
    us(workspace, details);
    if (Ls[workspace]?.documents().length) document.dispatchEvent(new Event("kulinna:focus-window"));
  }
}

function toolkitStripDocuments(apps, workspace) {
  const documents = sp(apps);
  return [...documents.filter(record => record.workspace === workspace), ...documents.filter(record => record.workspace !== workspace)];
}

function toolkitTabLogo(workspace, fallback = "file-text") {
  return BF(workspace) || _t(fallback);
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
  return toolkitSendWorkspaceData(workspace, {
    blob: file, filename: file.name, modified: file.lastModified,
    sourceId: details.sourceId, documentId: details.documentId, recoveredDirty: details.recoveredDirty, receive: details.receive,
    nativeFileId: details.nativeFileId, path: details.path, archiveEntryId: details.archiveEntryId,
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
  const trigger = va("toolkit-open-documents");
  const panel = va("toolkit-open-documents-panel");
  const entries = va("toolkit-open-documents-list");
  const split = va("toolkit-split-window");
  const empty = va("toolkit-open-documents-empty");
  let rendered;
  let previousArea;
  let previousCount = 0;

  function update(opening = false) {
    const area = document.body.dataset.overview || current();
    const records = sp(apps);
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
    split.hidden = !go || area === "home" || !Object.hasOwn(apps, area);
    split.disabled = !split.hidden && !!localCount && !US;
    trigger.title = records.length === 1 ? "1 offenes Dokument" : `${records.length} offene Dokumente`;
    if (opening !== true && !panel.matches(":popover-open")) return;
    const signature = JSON.stringify([area, records.map(({documentKey, title, dirty, active, nativeWindow}) => [documentKey, title, dirty, active, nativeWindow])]);
    if (rendered === signature) return;
    rendered = signature;
    const previousFocus = entries.contains(document.activeElement) ? document.activeElement.dataset.documentKey : null;
    const groups = new Map();
    for (const record of records) {
      if (!groups.has(record.workspace)) groups.set(record.workspace, []);
      groups.get(record.workspace).push(record);
    }
    const fragments = document.createDocumentFragment();
    for (const [workspace, documents] of groups) {
      const heading = Po("h3", apps[workspace].name, "toolkit-open-documents-group");
      const list = Po("ul", "", "toolkit-open-documents-group-list");
      for (const record of documents) {
        const row = Po("li");
        const button = Po("button");
        button.type = "button";
        button.dataset.documentKey = record.documentKey;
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
          if (!record.nativeWindow) document.dispatchEvent(new Event("kulinna:focus-window"));
        });
        row.append(button);
        list.append(row);
      }
      fragments.append(heading, list);
    }
    entries.replaceChildren(fragments);
    empty.hidden = !!records.length;
    if (previousFocus) ([...entries.querySelectorAll("button")].find(button => button.dataset.documentKey === previousFocus) ?? trigger).focus({preventScroll: true});
  }

  function position() {
    const rect = trigger.getBoundingClientRect();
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
  split.addEventListener("click", () => {
    if (toolkitGuardWorkspaceChange(() => split.click())) return;
    const area = document.body.dataset.overview || current();
    if (!Object.hasOwn(apps, area)) return;
    const eligible = !document.body.dataset.overview && apps[area].documents().find(record => record.active);
    if (!eligible) { u7e(area, {split: true, browse: true, view: "overview", placement: "right"}); return; }
    if (!US) { e4("Das Dokument kann derzeit nicht in ein anderes Fenster verschoben werden."); return; }
    const instance = $e();
    if (JGt(area, instance, false, "right")) Ret(area, eligible.id, instance, null).catch(error => e4(error.message));
  });
  for (const event of ["kulinna:documents", "kulinna:workspace-changed", "kulinna:overview"]) {
    document.addEventListener(event, update);
  }
  update();
}
