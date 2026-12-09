const toolkitDeliveryStamps = new WeakMap();
const toolkitDeliveryDate = new Intl.DateTimeFormat("de-DE", {dateStyle: "medium", timeStyle: "short"});
const toolkitDeliveryStates = {
  current: ["Aktuell", "circle-check"],
  stale: ["Veraltet", "history"],
  never: ["Kein Export erfasst", "circle-minus"],
  unknown: ["Stand ungeprüft", "circle-help"],
  trash: ["Im Papierkorb", "trash-2"],
  missing: ["Datei fehlt", "file-question"],
};

function toolkitDeliveryKey(kind, ...parts) {
  return ["project-delivery-export-v1", toolkitDocumentVersionScope(), kind, ...parts.map(encodeURIComponent)].join(":");
}

function toolkitDeliveryStamp(blob) {
  if (!(blob instanceof Blob)) return Promise.resolve(null);
  if (!toolkitDeliveryStamps.has(blob)) {
    const stamp = toolkitFingerprintBrowserFile(blob).then(value => JSON.parse(value)[2]);
    toolkitDeliveryStamps.set(blob, stamp);
    stamp.catch(() => toolkitDeliveryStamps.delete(blob));
  }
  return toolkitDeliveryStamps.get(blob);
}

async function toolkitCaptureDeliveryExport(workspace, id, offered) {
  if (!id) return null;
  const live = toolkitDocumentVersionLive(workspace, id);
  if (!live || !offered || !Object.is(live.revision, offered.revision) || live.title !== offered.title) return null;
  const {revision, title, dirty} = live;
  const unchanged = () => {
    const now = toolkitDocumentVersionLive(workspace, id);
    return now && Object.is(now.revision, revision) && now.title === title && now.dirty === dirty;
  };
  try {
    const snapshot = await toolkitDocumentVersionCapture(workspace, id);
    if (!snapshot) return null;
    const binding = SNe(workspace, id);
    const [identity, direct, preview] = await Promise.all([
      toolkitDocumentVersionFingerprint(snapshot),
      Br("documents", binding),
      Promise.resolve().then(() => toolkitOpenDocumentPreviewFile({workspace, id})).then(toolkitDeliveryStamp).catch(() => null),
    ]);
    const archive = direct?.documentId === id ? direct
      : (await Br("documents")).find(record => record.workspace === workspace && record.documentId === id);
    const archived = archive?.blob instanceof Blob &&
      (archive.versionFingerprint === identity.fingerprint || !live.dirty && !archive.nativeFileId && !archive.path)
      ? await toolkitDeliveryStamp(archive.blob) : null;
    if (!unchanged()) return null;
    return {workspace, id, revision, unchanged, fingerprint: identity.fingerprint, preview, archived};
  } catch { return null; }
}

async function toolkitVerifyDeliveryExport(source) {
  if (!source?.unchanged()) return null;
  if (source.revision !== undefined) return source;
  try {
    const snapshot = await toolkitDocumentVersionCapture(source.workspace, source.id);
    const {fingerprint} = await toolkitDocumentVersionFingerprint(snapshot);
    return source.fingerprint === fingerprint ? source : null;
  } catch { return null; }
}

async function toolkitSaveDeliveryEvidence(result, format, sources) {
  if (!result?.filename || !sources.length) return;
  const at = Date.now();
  const receipt = {format, at, filename: String(result.filename).slice(0, 260)};
  if (typeof result.id === "string" && /^[a-f0-9-]{36}$/iu.test(result.id)) receipt.fileId = result.id;
  try {
    const db = await Kv();
    await new Promise((resolve, reject) => {
      const tx = db.transaction("decks", "readwrite");
      const store = tx.objectStore("decks");
      tx.oncomplete = resolve;
      tx.onabort = tx.onerror = () => reject(tx.error);
      for (const {key, ...source} of sources) {
        const old = store.get(key);
        old.onsuccess = () => {
          if (!old.result || old.result.at <= at) store.put({...source, ...receipt}, key);
        };
      }
    });
    document.dispatchEvent(new Event("kulinna:delivery-evidence"));
  } catch {
    vhe("Die Datei wurde exportiert. Der Abgabestatus konnte nicht aktualisiert werden.");
  }
}

function toolkitRecordDeliveryEditorExport(result, format, workspace, id, source) {
  if (!id) return;
  const {fingerprint, preview, archived} = source ?? {};
  return toolkitSaveDeliveryEvidence(result, format,
    [{key: toolkitDeliveryKey("editor", workspace, id), kind: "editor", fingerprint, preview, archived}]);
}

function toolkitRecordDeliveryZipExport(result, members) {
  return toolkitSaveDeliveryEvidence(result, "zip", members.map(({id, stamp}) =>
    ({key: toolkitDeliveryKey("file", id), kind: "zip", stamp})));
}

async function toolkitDeliveryLast(record) {
  const ids = [toolkitDeliveryKey("file", record.id)];
  if (record.documentId) ids.push(toolkitDeliveryKey("editor", record.workspace, record.documentId));
  const receipts = await Promise.all(ids.map(id => Br("decks", id)));
  return receipts.filter(receipt => receipt?.at).sort((left, right) => right.at - left.at)[0];
}

async function toolkitDeliveryArchiveStamp(record) {
  if (record.browserFileHandle && !record.browserArchivePreferred) {
    const linked = await toolkitResolveBrowserLink(record);
    return toolkitDeliveryStamp(linked?.file);
  }
  if (!record.nativeFileId) return toolkitDeliveryStamp(record.blob);
  const file = await toolkitArchivedDocumentFile(record);
  return toolkitOfflineArchiveFiles.has(file) ? null : toolkitDeliveryStamp(file);
}

async function toolkitDeliveryCompare(record, live, receipt, signal) {
  if (!receipt) return "never";
  try {
    signal.throwIfAborted();
    if (receipt.kind === "zip") {
      if (!receipt.stamp) return "unknown";
      if (live?.dirty) return "stale";
      const stamp = await toolkitDeliveryArchiveStamp(record);
      return stamp ? stamp === receipt.stamp ? "current" : "stale" : "unknown";
    }
    if (!receipt.fingerprint) return "unknown";
    if (live && !live.nativeWindow) {
      const snapshot = await toolkitDocumentVersionCapture(live.workspace, live.id);
      const {fingerprint} = await toolkitDocumentVersionFingerprint(snapshot);
      return fingerprint === receipt.fingerprint ? "current" : "stale";
    }
    if (live?.nativeWindow && receipt.preview) {
      const blob = await toolkitReadRemoteDocumentPreview(live, signal);
      const stamp = await toolkitDeliveryStamp(blob);
      return stamp ? stamp === receipt.preview ? "current" : "stale" : "unknown";
    }
    if (live?.dirty) return "unknown";
    if (record.versionFingerprint && !record.nativeFileId && !record.path &&
        (!record.browserFileHandle || record.browserArchivePreferred)) {
      return record.versionFingerprint === receipt.fingerprint ? "current" : "stale";
    }
    const stamp = await toolkitDeliveryArchiveStamp(record);
    if (stamp && receipt.archived) return stamp === receipt.archived ? "current" : "stale";
    return stamp && stamp === receipt.preview ? "current" : "unknown";
  } catch { return "unknown"; }
}

function toolkitDeliveryMember(record) {
  return {id: record.id, title: record.title, workspace: record.workspace,
    ...(record.documentId && {documentId: record.documentId}),
    ...(record.nativeFileId && {nativeFileId: record.nativeFileId})};
}

function toolkitDeliveryMembers(project) {
  return Array.isArray(project?.deliveryFiles) ? project.deliveryFiles.filter(item => item && typeof item.id === "string") : [];
}

function toolkitDeliveryChecklist(project, items) {
  const line = value => String(value ?? "").replace(/\s+/gu, " ").trim();
  const current = items.filter(item => item.state === "current").length;
  return [
    "Abgabe · " + line(project),
    `${current} von ${items.length} Dateien aktuell.`,
    "",
    ...items.map(({title, state, receipt}) => {
      const last = receipt ? ` (${receipt.format.toUpperCase()}, ${toolkitDeliveryDate.format(receipt.at)})` : "";
      return `- ${line(title)} — ${toolkitDeliveryStates[state][0]}${last}`;
    }),
  ].join("\n");
}

async function toolkitRevealDeliveryTrash(id) {
  const tab = document.getElementById("home-tab-trash");
  tab.click();
  const search = document.getElementById("home-filter");
  if (search?.value) {
    search.value = "";
    search.dispatchEvent(new Event("input", {bubbles:true}));
  }
  await toolkitUpdateTrash();
  const row = [...document.getElementById("home-trash-list").children].find(item => item.dataset.id === id);
  if (!row) {
    tab.focus();
    vhe("Die Datei ist nicht mehr im Papierkorb.");
    return;
  }
  row.querySelector('[data-trash-action="rotate-ccw"]')?.focus({preventScroll:true});
  row.scrollIntoView({block:"nearest"});
}

async function toolkitSaveDeliveryMembers(projectId, members) {
  await toolkitDocumentsMutate((entries, folders) => {
    const project = folders.get(projectId);
    if (!project?.project) throw new Error("Das Projekt wurde inzwischen entfernt.");
    return [[project.id, {...project, deliveryFiles: [...new Map(members.map(item => [item.id, item])).values()]}]];
  });
}

async function toolkitOpenDeliveryStatus(explorer, trigger, openFile, initialProject) {
  const dialog = toolkitDocumentsDialog("Abgabestatus", trigger);
  dialog.classList.add("toolkit-delivery-dialog");
  const controls = Po("div", "", "toolkit-delivery-controls");
  const projectSelect = Po("select");
  const projectLabel = Po("label");
  projectLabel.append(Po("span", "Projekt"), projectSelect);
  const feedback = Po("p", "Abgabestatus wird geladen …", "toolkit-delivery-feedback");
  feedback.setAttribute("role", "status");
  const review = Po("div", "", "toolkit-delivery-review");
  const filter = Po("select");
  filter.append(new Option("Alle Dateien", "all"), new Option("Offene Punkte", "open"));
  const filterLabel = Po("label");
  filterLabel.append(Po("span", "Status"), filter);
  const copy = toolkitDocumentsControl("Abgabeliste kopieren", "copy", copyChecklist);
  review.hidden = copy.disabled = true;
  review.append(filterLabel, copy);
  const copied = Po("p", "", "toolkit-delivery-copy-feedback");
  copied.setAttribute("role", "status");
  const rows = Po("ul", "", "toolkit-delivery-list");
  rows.setAttribute("aria-label", "Für die Abgabe erwartete Dateien");
  const empty = Po("p", "Keine offenen Punkte.", "toolkit-delivery-feedback");
  empty.hidden = true;
  const edit = toolkitDocumentsControl("Dateien auswählen", "list-checks", () => beginEdit());
  edit.setAttribute("aria-expanded", "false");
  edit.setAttribute("aria-controls", "toolkit-delivery-selection");
  const zip = toolkitDocumentsControl("ZIP vorbereiten", "package", () => {
    const ids = members().map(item => resolved(item)?.id).filter(Boolean);
    if (!ids.length) return;
    dialog.close("selected");
    toolkitOpenDocumentsZip({folder:project, pathName:explorer.pathName}, trigger, ids).catch(error => vhe(error.message));
  });
  const treePane = Po("section", "", "toolkit-delivery-selection");
  treePane.id = "toolkit-delivery-selection";
  treePane.hidden = true;
  const profiles = Po("select");
  const profilesLabel = Po("label");
  profilesLabel.append(Po("span", "Aus ZIP-Zusammenstellung übernehmen"), profiles);
  const choices = Po("fieldset", "", "toolkit-delivery-choices");
  const selectionActions = Po("div", "", "toolkit-inline-actions");
  const cancel = toolkitDocumentsControl("Abbrechen", "x", endEdit);
  const save = toolkitDocumentsControl("Auswahl speichern", "check", saveSelection);
  save.classList.add("primary");
  selectionActions.append(cancel, save);
  treePane.append(profilesLabel, choices, selectionActions);
  controls.append(projectLabel, edit, zip);
  dialog.append(controls, feedback, review, rows, empty, copied, treePane);
  let project = initialProject ?? toolkitDocumentsFolderPath(explorer.folders, explorer.folder).findLast(item => item.project)?.id;
  let folders = new Map(), files = new Map(), nativeIds = new Map(), trash = new Map(), savedProfiles = new Map();
  let activeChecks, pending, editSelection, editChoices, editing = false, busy = false;
  let deliveryRows = [];
  let copiedText;
  const controller = new AbortController();
  const {signal} = controller;
  dialog.addEventListener("close", () => {
    controller.abort();
    activeChecks?.abort();
    clearTimeout(pending);
  }, {once: true});

  function members() { return toolkitDeliveryMembers(folders.get(project)); }
  function resolved(item) { return files.get(item.id) ?? nativeIds.get(item.nativeFileId); }
  function inProject(record) {
    return toolkitDocumentsFolderPath(folders, record.folder).some(folder => folder.id === project);
  }
  function setStatus(node, state) {
    const [label, icon] = toolkitDeliveryStates[state];
    node.dataset.state = state;
    node.replaceChildren(kv(icon), document.createTextNode(label));
  }

  function applyFilter() {
    const onlyOpen = filter.value === "open";
    for (const {row, state} of deliveryRows) {
      row.hidden = onlyOpen && state === "current";
      if (row.hidden && row.contains(document.activeElement)) filter.focus();
    }
    empty.hidden = editing || !onlyOpen || !deliveryRows.length || deliveryRows.some(item => !item.row.hidden);
  }
  filter.onchange = applyFilter;

  function clearCopy() {
    copied.textContent = "";
    copiedText?.remove();
    copiedText = undefined;
  }

  async function copyChecklist() {
    clearCopy();
    const sourceProject = project;
    const text = toolkitDeliveryChecklist(folders.get(project)?.name, deliveryRows);
    try {
      await navigator.clipboard.writeText(text);
      if (dialog.open && !editing && project === sourceProject) copied.textContent = "Abgabeliste kopiert.";
    } catch {
      if (!dialog.open || editing || project !== sourceProject) return;
      copiedText = Po("textarea");
      copiedText.className = "toolkit-delivery-copy-text";
      copiedText.readOnly = true;
      copiedText.setAttribute("aria-label", "Abgabeliste zum Kopieren");
      copiedText.value = text;
      copied.after(copiedText);
      copiedText.focus();
      copiedText.select();
      copied.textContent = "Der Text ist ausgewählt. Kopiere ihn in die Zwischenablage.";
    }
  }

  function beginEdit() {
    if (!project || editing) return;
    editing = true;
    activeChecks?.abort();
    selectionActions.querySelector("output")?.remove();
    editSelection = new Map(members().map(item => [item.id, item]));
    editChoices = new Map([...files.values()].filter(inProject).map(record => [record.id, toolkitDeliveryMember(record)]));
    for (const [id, item] of editSelection) if (!editChoices.has(id)) editChoices.set(id, item);
    edit.setAttribute("aria-expanded", "true");
    controls.hidden = rows.hidden = feedback.hidden = review.hidden = empty.hidden = true;
    clearCopy();
    treePane.hidden = false;
    drawChoices();
    (profilesLabel.hidden ? choices.querySelector("input") ?? cancel : profiles).focus();
  }

  function endEdit() {
    editing = false;
    editSelection = undefined;
    editChoices = undefined;
    edit.setAttribute("aria-expanded", "false");
    controls.hidden = rows.hidden = feedback.hidden = false;
    treePane.hidden = true;
    refresh();
    edit.focus({preventScroll: true});
  }

  function drawChoices() {
    profiles.replaceChildren(new Option("Zusammenstellung wählen", ""), ...[...savedProfiles.values()]
      .sort((left, right) => toolkitDocumentsCollator.compare(left.name, right.name)).map(item => new Option(item.name, item.id)));
    profilesLabel.hidden = !savedProfiles.size;
    choices.replaceChildren(Po("legend", "Für die Abgabe erwartete Dateien"), ...[...editChoices.values()]
      .sort((left, right) => toolkitDocumentsCollator.compare(left.title ?? "", right.title ?? "")).map(item => {
        const label = Po("label");
        const checkbox = Po("input");
        checkbox.type = "checkbox";
        checkbox.checked = editSelection.has(item.id);
        checkbox.onchange = () => {
          if (checkbox.checked) editSelection.set(item.id, item);
          else editSelection.delete(item.id);
        };
        const record = resolved(item);
        const deleted = trash.get(item.id)?.record;
        const suffix = record ? "" : deleted ? " · im Papierkorb" : " · Datei fehlt";
        label.append(checkbox, Po("span", (record || deleted ? toolkitHomeName(record ?? deleted, true) : item.title || "Unbenannt") + suffix));
        return label;
      }));
    if (!editChoices.size) choices.append(Po("p", "In diesem Projekt liegen noch keine Dateien."));
  }

  profiles.onchange = () => {
    const profile = savedProfiles.get(profiles.value);
    if (!profile || !editSelection) return;
    for (const item of profile.files) {
      if (!item || typeof item.id !== "string") continue;
      const record = files.get(item.id);
      const candidate = record ? toolkitDeliveryMember(record)
        : editChoices.get(item.id) ?? {id: item.id, title: item.name || "Datei aus ZIP-Zusammenstellung"};
      editChoices.set(item.id, candidate);
      editSelection.set(item.id, candidate);
    }
    profiles.value = "";
    drawChoices();
  };

  async function saveSelection() {
    if (!editing || busy) return;
    busy = save.disabled = true;
    try {
      await toolkitSaveDeliveryMembers(project, [...editSelection.values()]);
      endEdit();
    } catch (error) {
      selectionActions.querySelector("output")?.remove();
      const message = Po("output", error.message);
      message.setAttribute("role", "alert");
      selectionActions.append(message);
    } finally { busy = save.disabled = false; }
  }

  function drawRows() {
    activeChecks?.abort();
    activeChecks = new AbortController();
    const checks = activeChecks.signal;
    const expected = members();
    const liveDocs = new Map(sp(Ls).map(record => [record.workspace + ":" + record.id, record]));
    edit.hidden = !project;
    review.hidden = !expected.length;
    copy.disabled = true;
    zip.hidden = !project;
    zip.disabled = !expected.some(resolved);
    zip.querySelector(".toolkit-documents-control-label").textContent = expected.every(resolved)
      ? "ZIP vorbereiten" : "Verfügbare Dateien als ZIP";
    feedback.textContent = !project ? "Lege im Explorer ein Projekt an."
      : !expected.length ? "Wähle die Dateien aus, die zu dieser Abgabe gehören." : "Abgabestatus wird geprüft …";
    const work = expected.map(item => {
      const record = resolved(item);
      const deleted = trash.get(item.id);
      const row = Po("li", "", "toolkit-delivery-row");
      row.dataset.deliveryId = item.id;
      const identity = Po("div", "", "toolkit-delivery-identity");
      const title = record || deleted ? toolkitHomeName(record ?? deleted.record, true) : item.title || "Unbenannt";
      if (record) {
        const open = toolkitDocumentsControl(title, "file-text", async () => {
          dialog.close("selected");
          try { await openFile(record); } catch (error) { vhe(error.message); }
        });
        open.dataset.deliveryFocus = "open:" + item.id;
        identity.append(open);
      } else {
        identity.append(Po("strong", title));
        if (deleted) {
          identity.append(Po("small", "Wiederherstellbar bis " + IG.format(deleted.deletedAt + toolkitTrashLifetime),
            "toolkit-delivery-last"));
        }
      }
      const status = Po("span", "Wird geprüft …", "toolkit-delivery-state");
      const last = Po("small", "", "toolkit-delivery-last");
      row.append(identity, status, last);
      const state = record ? null : deleted ? "trash" : "missing";
      if (state) setStatus(status, state);
      if (state === "trash") {
        const reveal = toolkitDocumentsControl("Im Papierkorb anzeigen · " + title, "trash-2", () => {
          dialog.close("selected");
          toolkitRevealDeliveryTrash(item.id).catch(error => vhe(error.message));
        }, true);
        reveal.dataset.deliveryFocus = "trash:" + item.id;
        row.append(reveal);
      }
      return {record:record ?? deleted?.record ?? item, state, row, status, last, key:item.id, title, receipt:null};
    });
    deliveryRows = work;
    rows.replaceChildren(...work.map(item => item.row));
    applyFilter();
    let remaining = 0, current = 0;
    async function inspect() {
      while (remaining < work.length && !checks.aborted) {
        const item = work[remaining++];
        const {record, row, status, last, key} = item;
        const live = liveDocs.get(record.workspace + ":" + record.documentId);
        try {
          const receipt = await toolkitDeliveryLast(record);
          const state = item.state ?? await toolkitDeliveryCompare(record, live, receipt, checks);
          if (checks.aborted) return;
          item.state = state;
          item.receipt = receipt;
          setStatus(status, state);
          if (state === "current") current++;
          if (!receipt) continue;
          last.textContent = `${receipt.format.toUpperCase()} · ${toolkitDeliveryDate.format(receipt.at)}`;
          last.title = receipt.filename;
          if (eh && receipt.fileId) {
            const reveal = toolkitDocumentsControl("Letzten Export im Explorer anzeigen", "folder-open",
              () => khe(receipt.fileId).catch(error => vhe(error.message)), true);
            reveal.dataset.deliveryFocus = "export:" + key;
            row.append(reveal);
          }
        } catch {
          if (!checks.aborted && !item.state) {
            item.state = "unknown";
            setStatus(status, item.state);
          }
        }
      }
    }
    if (expected.length) void Promise.all(Array.from({length: Math.min(4, work.length)}, inspect)).then(() => {
      if (checks.aborted) return;
      feedback.textContent = `${current} von ${expected.length} Dateien aktuell.`;
      applyFilter();
      copy.disabled = false;
    });
  }

  async function refresh() {
    if (signal.aborted || editing) return;
    const generation = Symbol();
    refresh.current = generation;
    try {
      const [entries, deleted, saved] = await Promise.all([Br("documents"), xwe(toolkitTrashPrefix), xwe(toolkitPublishProfilePrefix)]);
      if (signal.aborted || editing || refresh.current !== generation) return;
      folders = toolkitDocumentsFolders(entries);
      const records = toolkitHomeArchiveRecords(entries, Ls);
      files = new Map(records.map(record => [record.id, record]));
      nativeIds = new Map(records.filter(record => record.nativeFileId).map(record => [record.nativeFileId, record]));
      const now = Date.now();
      trash = new Map(deleted.filter(item => item.record?.id && item.deletedAt + toolkitTrashLifetime > now)
        .map(item => [item.record.id, item]));
      savedProfiles = new Map(saved.filter(item => item?.id && Array.isArray(item.files)).map(item => [item.id, item]));
      const projects = toolkitDocumentsFolderOrder(folders).map(item => item.folder).filter(folder => folder.project);
      if (!projects.some(folder => folder.id === project)) {
        project = projects[0]?.id;
        clearCopy();
      }
      projectSelect.replaceChildren(...projects.map(folder => new Option(folder.name, folder.id)));
      projectSelect.value = project ?? "";
      projectLabel.hidden = !projects.length;
      const focus = document.activeElement?.dataset.deliveryFocus;
      drawRows();
      if (focus) [...rows.querySelectorAll("[data-delivery-focus]")].find(node => node.dataset.deliveryFocus === focus)
        ?.focus({preventScroll: true});
    } catch (error) { if (!signal.aborted) feedback.textContent = error.message; }
  }

  projectSelect.onchange = () => { project = projectSelect.value; clearCopy(); drawRows(); };
  function schedule() {
    clearTimeout(pending);
    pending = setTimeout(refresh, 220);
  }
  for (const type of ["kulinna:archive-changed", "kulinna:delivery-evidence", "kulinna:document-versions", "kulinna:documents"]) {
    document.addEventListener(type, schedule, {signal});
  }
  window.addEventListener("storage", event => { if (event.key === toolkitExportHistoryKey()) schedule(); }, {signal});
  window.addEventListener("focus", schedule, {signal});
  dialog.showModal();
  await refresh();
  if (dialog.open) (projectLabel.hidden ? dialog.querySelector("header button") : projectSelect).focus();
}
