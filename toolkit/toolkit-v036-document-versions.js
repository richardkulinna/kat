const toolkitDocumentVersionSettingsKey = "kulinna.toolkit.document-version-settings";
const toolkitDocumentVersionPrefix = "document-versions:v1:";
const toolkitDocumentVersionMinute = 60000;
const toolkitDocumentVersionDay = 86400000;
const toolkitDocumentVersionIdle = 900;
const toolkitDocumentVersionMaxLatency = 4800;
const toolkitDocumentVersionAreas = new Set(["writer", "slides", "data", "design", "motion", "pdf", "text", "invoice", "references"]);

function toolkitDocumentVersionSettings(value) {
  return {
    interval: [0, 5, 15, 60, 360, 1440].includes(value?.interval) ? value.interval : 60,
    retention: [1, 7, 30].includes(value?.retention) ? value.retention : 7,
  };
}

function toolkitReadDocumentVersionSettings() {
  try { return toolkitDocumentVersionSettings(JSON.parse(localStorage.getItem(toolkitDocumentVersionSettingsKey))); }
  catch { return toolkitDocumentVersionSettings(); }
}

function toolkitDocumentVersionScope() {
  return encodeURIComponent(toolkitIsolationPrefix() || "shared");
}

function toolkitDocumentVersionKey(workspace, id) {
  return `${toolkitDocumentVersionScope()}:${workspace}:${encodeURIComponent(id)}`;
}

function toolkitDocumentVersionLatest(key) {
  return toolkitDocumentVersionPrefix + "latest:" + key;
}

function toolkitDocumentVersionHistory(key, id = "") {
  return toolkitDocumentVersionPrefix + "history:" + key + ":" + id;
}

function toolkitDocumentVersionIndex(key, id = "") {
  return toolkitDocumentVersionPrefix + "index:" + key + ":" + id;
}

function toolkitDocumentVersionEvent(workspace, id) {
  document.dispatchEvent(new CustomEvent("kulinna:document-versions", {detail: {workspace, id}}));
}

const toolkitDocumentVersionBlobHashes = new WeakMap();

function toolkitDocumentVersionHash(blob) {
  let pending = toolkitDocumentVersionBlobHashes.get(blob);
  if (!pending) {
    pending = blob.arrayBuffer().then(buffer => crypto.subtle.digest("SHA-256", buffer))
      .then(buffer => Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join(""));
    toolkitDocumentVersionBlobHashes.set(blob, pending);
    pending.catch(() => toolkitDocumentVersionBlobHashes.delete(blob));
  }
  return pending;
}

async function toolkitDocumentVersionFile(snapshot) {
  const {workspace, data, title} = snapshot;
  if (data instanceof Blob) return data.name ? data :
    new File([data], P8(title, toolkitHomeExtensions[workspace] || "json"), {type: data.type});
  if (workspace === "text" && typeof data?.text === "string") {
    const name = data.filename || (data.named || /\.[^.]+$/u.test(data.name ?? "") ? data.name : P8(title, "txt"));
    const bytes = data.originalUnchanged && data.bytes ? data.bytes :
      Fqe(data.text, data.format ?? Ufe, data.lineEnding ?? "\n");
    const type = /\.m(?:d|arkdown)$/iu.test(name) ? "text/markdown" : "text/plain";
    return new File([bytes], name || P8(title, "txt"), {type});
  }
  if (workspace === "invoice" && data?.form) return toolkitInvoiceDraftFile(title, data.form, {
    id: snapshot.originalId, baseVersion: data.baseVersion,
  });
  if (workspace === "references" && data?.source) return new File([JSON.stringify(data.source, null, 2)],
    P8(title, "kref"), {type: "application/json"});
  const file = await toolkitSessionPreviewFile(snapshot, data);
  if (!(file instanceof Blob)) return null;
  const extension = file.name?.split(".").at(-1);
  return extension && ["pdf", "data"].includes(workspace)
    ? new File([file], P8(title, extension), {type: file.type}) : file;
}

async function toolkitDocumentVersionFingerprint(snapshot) {
  const {workspace, data, title} = snapshot;
  let bytes = 0;
  let value;
  switch (workspace) {
    case "pdf":
      if (data?.file instanceof Blob && data.project) {
        bytes = data.file.size;
        value = [await toolkitDocumentVersionHash(data.file), data.project];
      }
      break;
    case "text":
      if (typeof data?.text === "string") {
        const {name, filename, text, mode, project, standard, sources, bookmarks, format, lineEnding} = data;
        value = {name, filename, text, mode, project, standard, sources, bookmarks, format, lineEnding};
      }
      break;
    case "data":
      if (typeof data?.source === "string") {
        const file = await toolkitDocumentVersionFile(snapshot);
        bytes = file.size;
        value = await toolkitDocumentVersionHash(file);
      }
      break;
    case "invoice":
      value = data?.form;
      break;
    case "references":
      if (data?.attachment instanceof Blob) {
        bytes = data.attachment.size;
        value = [data.source, await toolkitDocumentVersionHash(data.attachment)];
      } else value = data?.source;
      break;
  }
  if (value === undefined && data instanceof Blob) {
    bytes = data.size;
    value = await toolkitDocumentVersionHash(data);
  }
  if (value === undefined) throw new Error("Der Dokumentstand konnte nicht gesichert werden.");
  const serialized = new Blob([JSON.stringify([workspace, title, value])]);
  return {fingerprint: await toolkitDocumentVersionHash(serialized), bytes: bytes || serialized.size};
}

// Keep the newest checkpoint, version metadata, and the library record together.
async function toolkitDocumentVersionCommit(key, record, {saveLatest, backup, force, interval, archive}) {
  const db = await Kv();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(archive ? ["decks", "documents", "fileLocations"] : ["decks"], "readwrite");
    const decks = tx.objectStore("decks");
    const latestKey = toolkitDocumentVersionLatest(key);
    const request = decks.get(latestKey);
    let result = {accepted: false, saved: false, archived: false, version: null};
    tx.oncomplete = () => resolve(result);
    tx.onabort = tx.onerror = () => reject(tx.error ?? new Error("Die Sicherung konnte nicht gespeichert werden."));
    request.onsuccess = () => {
      const previous = request.result;
      if (previous?.updated > record.updated) return;
      result.accepted = true;
      const through = (oldArchive, location) => {
        if (archive && !toolkitExternalSaveTarget(location) && !toolkitExternalSaveTarget(oldArchive) &&
            (!location?.archiveId || location.archiveId === archive.id) &&
            (!oldArchive || oldArchive.workspace === record.snapshot.workspace &&
              (oldArchive.documentId === record.snapshot.originalId || location?.archiveId === archive.id &&
                oldArchive.documentId === archive.priorDocumentId))) {
          if (!oldArchive || !(oldArchive.blob instanceof Blob) || (oldArchive.modified ?? 0) <= record.updated) {
            if (oldArchive?.versionFingerprint !== record.fingerprint || !(oldArchive.blob instanceof Blob)) {
              const {snapshot, fingerprint, updated} = record;
              tx.objectStore("documents").put({
                ...oldArchive, id: archive.id, documentId: snapshot.originalId, workspace: snapshot.workspace,
                title: oldArchive?.title ?? snapshot.title, folder: oldArchive?.folder ?? "", filename: oldArchive?.filename ?? archive.file.name,
                blob: archive.file, modified: updated, saveDestination: "library", versionFingerprint: fingerprint,
              }, archive.id);
              result.archived = true;
            }
            result.saved = true;
          }
        }
        const hours = interval * toolkitDocumentVersionMinute;
        const due = !previous?.lastVersionAt || Date.now() - previous.lastVersionAt >= hours;
        const distinct = previous?.versionFingerprint !== record.fingerprint;
        const createVersion = (force || (backup && interval > 0 && due)) && distinct;
        if (createVersion) {
          const id = $e();
          result.version = {id, created: Date.now(), title: record.snapshot.title,
            workspace: record.snapshot.workspace, bytes: record.bytes, reason: force || "automatic"};
          decks.put(record.snapshot, toolkitDocumentVersionHistory(key, id));
          decks.put({...result.version, documentKey: key}, toolkitDocumentVersionIndex(key, id));
        }
        if (saveLatest && (previous?.fingerprint !== record.fingerprint || result.version) || result.version) {
          decks.put({...saveLatest ? record : previous, workspace: record.snapshot.workspace, id: record.snapshot.originalId,
            updated: saveLatest ? record.updated : previous?.updated ?? record.updated,
            lastVersionAt: result.version?.created ?? previous?.lastVersionAt,
            versionFingerprint: result.version ? record.fingerprint : previous?.versionFingerprint,
          }, latestKey);
        }
        result.lastVersionAt = result.version?.created ?? previous?.lastVersionAt;
        result.versionFingerprint = result.version ? record.fingerprint : previous?.versionFingerprint;
      };
      if (!archive) { through(); return; }
      const docs = tx.objectStore("documents").get(archive.id);
      const binding = tx.objectStore("fileLocations").get(archive.binding);
      let completed = 0;
      docs.onsuccess = binding.onsuccess = () => {
        if (++completed === 2) through(docs.result, binding.result);
      };
    };
  });
}

async function toolkitDocumentVersionPrune(retention, key) {
  const prefix = key ? toolkitDocumentVersionIndex(key) : toolkitDocumentVersionPrefix + "index:" +
    toolkitDocumentVersionScope() + ":";
  const cutoff = Date.now() - retention * toolkitDocumentVersionDay;
  const db = await Kv();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("decks", "readwrite");
    const cursor = tx.objectStore("decks").openCursor(IDBKeyRange.bound(prefix, prefix + "\uFFFF"));
    cursor.onsuccess = () => {
      const entry = cursor.result;
      if (!entry) return;
      if (entry.value.created <= cutoff) {
        tx.objectStore("decks").delete(toolkitDocumentVersionHistory(entry.value.documentKey, entry.value.id));
        entry.delete();
      }
      entry.continue();
    };
    tx.oncomplete = resolve;
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

function toolkitDocumentVersionReference(id) {
  const active = typeof Ah === "function" ? Ah() : null;
  if (active?.id !== id) return typeof _n === "function" ? _n(id) : null;
  const source = el || li ? qZ() : active;
  if (source !== active && active.csl.author && Ne("refs-form").elements.namedItem("authors").value === Otn(active)) {
    source.csl.author = active.csl.author;
  }
  return {...source, notes: Nu ? document.getElementById("refs-notes-text").value : source.notes};
}

async function toolkitDocumentVersionReferenceSnapshot(id) {
  const source = toolkitDocumentVersionReference(id);
  if (!source?.csl?.title?.trim()) return null;
  const attachment = source.attachment ? await M2(id) : null;
  return {workspace: "references", originalId: id, title: source.csl.title, updated: Date.now(),
    dirty: Ah()?.id === id && Boolean(el || li || Nu), data: {source, attachment}};
}

async function toolkitDocumentVersionSaveReference(snapshot, restore = false) {
  const {source, attachment} = snapshot.data;
  await dl(source, attachment ?? undefined);
  if (Ah()?.id !== source.id) return;
  if (!restore && JSON.stringify(toolkitDocumentVersionReference(source.id)) !== JSON.stringify(source)) return;
  vi = source.id;
  li = null;
  el = Nu = false;
  if (restore) xh();
  else vye();
  $l();
}

function toolkitDocumentVersionLive(workspace, id) {
  return workspace === "references" ? (toolkitDocumentVersionReference(id) ? {id, versionable: true} : null)
    : Ls[workspace]?.documents().find(item => item.id === id);
}

function toolkitDocumentVersionCapture(workspace, id) {
  if (workspace === "references") return toolkitDocumentVersionReferenceSnapshot(id);
  if (!toolkitDocumentVersionLive(workspace, id)) return null;
  return jG(workspace, id);
}

function toolkitVersionMotionEdit(entry) {
  if (qu?.entry !== entry || !qu.editor) return null;
  const layer = entry.project.layers.find(item => item.id === qu.layerId);
  return layer && layer.text !== qu.editor.value ? {id: layer.id, text: qu.editor.value} : null;
}

function toolkitVersionMotionFile(id) {
  const entry = ls.get(id);
  if (!entry) return null;
  const edit = toolkitVersionMotionEdit(entry);
  const project = edit ? {...entry.project, layers: entry.project.layers.map(layer =>
    layer.id === edit.id ? {...layer, text: edit.text} : layer)} : entry.project;
  return new File([VT(project)], P8(project.title, "kmotion"), {type: "application/json"});
}

function toolkitVersionSlideEdit(id, entry) {
  if (id !== zi) return null;
  const field = document.getElementById("slides-stage")?.querySelector(".slide-inline-edit,.slide-table-cell-edit");
  if (!field) return null;
  const stage = entry.deck.slides[entry.activeIndex];
  const object = stage?.objects.find(item => item.id === field.closest(".slide-object")?.dataset.id);
  if (!object) return null;
  const cell = field.closest("[data-table-cell]");
  const row = cell ? Number(cell.dataset.row) : null;
  const column = cell ? Number(cell.dataset.column) : null;
  const value = cell ? object.rows?.[row]?.[column] : object.text;
  return field.value !== value ? {object: object.id, row, column, value: field.value} : null;
}

function toolkitVersionSlideFile(id) {
  Ey();
  const entry = Pc.get(id);
  if (!entry) return null;
  const edit = toolkitVersionSlideEdit(id, entry);
  if (!edit) return lqe(id);
  const deck = structuredClone(entry.deck);
  const object = deck.slides[entry.activeIndex].objects.find(item => item.id === edit.object);
  if (edit.row !== null) object.rows[edit.row][edit.column] = edit.value;
  else object.text = edit.value;
  return new File([JSON.stringify(q6(deck))], P8(deck.title, "kpresent"), {type: "application/json"});
}

function toolkitInstallDocumentVersionReferences() {
  document.addEventListener("input", event => {
    if (event.target.closest?.("#refs-form,#refs-notes-form")) toolkitDocumentVersions.referenceChanged(Ah()?.id);
  });
  document.addEventListener("change", event => {
    if (event.target.closest?.("#refs-form,#refs-notes-form")) toolkitDocumentVersions.referenceChanged(Ah()?.id);
  });
  document.addEventListener("kulinna:source-saved", event => toolkitDocumentVersions.referenceChanged(event.detail?.id));
}

const toolkitDocumentVersions = (() => {
  let settings = toolkitReadDocumentVersionSettings();
  let pruneAt = 0;
  const entries = new Map();
  const restored = new Set();
  const ready = Promise.resolve().then(Kv).then(() => undefined);
  ready.catch(() => {});
  void ready.then(() => prune()).catch(() => {});

  function getEntry(workspace, id) {
    const key = toolkitDocumentVersionKey(workspace, id);
    if (!entries.has(key)) entries.set(key, {key, workspace, id, firstPending: 0, chain: Promise.resolve()});
    return entries.get(key);
  }

  function supports(workspace, id) {
    if (!toolkitDocumentVersionAreas.has(workspace) || typeof id !== "string" || !id ||
        toolkitIsolationArea() && toolkitIsolationArea() !== workspace) return false;
    const live = toolkitDocumentVersionLive(workspace, id);
    if (workspace === "references") return Boolean(live);
    if (workspace === "invoice") return Boolean(live && live.versionable !== false);
    return live?.versionable !== false;
  }

  async function location(workspace, id) {
    const binding = SNe(workspace, id);
    const linked = yhe.get(binding) ?? await Br("fileLocations", binding);
    const primary = await Br("documents", linked?.archiveId ?? binding);
    const archive = primary ?? (await Br("documents")).find(record =>
      record.workspace === workspace && record.documentId === id);
    const external = toolkitExternalSaveTarget(linked) || toolkitExternalSaveTarget(archive) ||
      !!(archive && (archive.workspace !== workspace || archive.template ||
        !linked?.archiveId && archive.documentId !== id) || linked?.archiveId && linked.archiveId !== archive?.id);
    return {external, archive, binding};
  }

  async function canAutoClose(workspace, id) {
    if (!toolkitDocumentAutosave.enabled(workspace, id) || !supports(workspace, id)) return false;
    if (workspace === "invoice" || workspace === "references") return true;
    try { return !(await location(workspace, id)).external; } catch { return false; }
  }

  function active(entry) {
    return toolkitDocumentAutosave.enabled(entry.workspace, entry.id);
  }

  function same(record, previous) {
    return previous && record && Object.is(previous.revision, record.revision) && previous.title === record.title;
  }

  function isSaved(workspace, id, record) {
    if (!record?.dirty || !toolkitDocumentVersionAreas.has(workspace)) return false;
    const entry = entries.get(toolkitDocumentVersionKey(workspace, id));
    return Boolean(entry?.saved && same(record, entry.saved));
  }

  function hasUnsaved(workspace) {
    return Ls[workspace]?.documents().some(record => record.dirty && !isSaved(workspace, record.id, record)) ?? false;
  }

  function failure(entry, error) {
    toolkitDocumentAutosave.forget(entry.workspace, entry.id);
    void stop(entry.workspace, entry.id);
    document.dispatchEvent(new CustomEvent("kulinna:status", {detail:
      "Der Dokumentstand konnte nicht automatisch gesichert werden. " + (error?.message || "")}));
  }

  function schedule(entry, snapshot, record, reference = false) {
    if (entry.suppressed || restored.has(entry.key) || !active(entry)) return;
    clearTimeout(entry.timer);
    entry.pending = {snapshot, record, reference};
    entry.firstPending ||= Date.now();
    const wait = Math.max(0, Math.min(toolkitDocumentVersionIdle, entry.firstPending + toolkitDocumentVersionMaxLatency - Date.now()));
    entry.timer = setTimeout(() => drain(entry).catch(error => failure(entry, error)), wait);
  }

  function observe(workspace, record, snapshot) {
    if (!toolkitDocumentAutosave.enabled(workspace, record.id) || !snapshot?.data || !supports(workspace, record.id)) return;
    const entry = getEntry(workspace, record.id);
    if (entry.suppressed || restored.has(entry.key)) return;
    const previous = entry.observed;
    entry.observed = record;
    if (!snapshot.dirty) {
      clearTimeout(entry.timer);
      entry.pending = null;
      entry.firstPending = 0;
      entry.baseline = snapshot;
      return;
    }
    if (same(record, previous)) return;
    schedule(entry, snapshot, record);
  }

  function referenceChanged(id) {
    if (!id || !toolkitDocumentAutosave.enabled("references", id) || !supports("references", id)) return;
    const entry = getEntry("references", id);
    schedule(entry, null, null, true);
  }

  async function prune() {
    const now = Date.now();
    if (pruneAt > now) return;
    pruneAt = now + toolkitDocumentVersionDay;
    try { await toolkitDocumentVersionPrune(settings.retention); }
    catch (error) { pruneAt = 0; throw error; }
  }

  function scheduleVersion(entry, record, result) {
    clearTimeout(entry.versionTimer);
    if (!active(entry) || !settings.interval || entry.suppressed || result.versionFingerprint === record.fingerprint || !result.lastVersionAt) return;
    const wait = Math.max(0, result.lastVersionAt + settings.interval * toolkitDocumentVersionMinute - Date.now());
    entry.versionTimer = setTimeout(() => enqueue(entry, async () => {
      if (!active(entry) || !settings.interval || entry.suppressed) return;
      const current = entry.backupCandidate;
      if (!current) return;
      const saved = await toolkitDocumentVersionCommit(entry.key, current, {
        saveLatest: false, backup: true, interval: settings.interval,
      });
      if (saved.version) toolkitDocumentVersionEvent(entry.workspace, entry.id);
    }).catch(error => failure(entry, error)), wait);
  }

  function enqueue(entry, operation) {
    const result = entry.chain.catch(() => {}).then(operation);
    entry.chain = result;
    return result;
  }

  async function persist(entry, pending, {force, restore = false, initial = false} = {}) {
    if (!pending || entry.suppressed || !restore && !active(entry)) return false;
    const {workspace, id} = entry;
    if (!restore && !supports(workspace, id)) return false;
    const snapshot = pending.snapshot ?? await toolkitDocumentVersionCapture(workspace, id);
    if (!snapshot?.data || !initial && !restore && !snapshot.dirty) return false;
    const record = {updated: snapshot.updated, snapshot, ...await toolkitDocumentVersionFingerprint(snapshot)};
    if (entry.suppressed || !restore && !active(entry)) return false;
    if (!restore && workspace !== "references") {
      const current = toolkitDocumentVersionLive(workspace, id);
      if (!initial && !current?.dirty || !same(current, pending.record)) return false;
    }
    let archive;
    let savedInApp = false;
    if (snapshot.dirty || restore || initial) {
      if (workspace === "invoice") {
        if (initial || toolkitDocumentVersionLive(workspace, id)?.dirty) await Ls.invoice.saveLocal(id);
        savedInApp = true;
      } else if (workspace === "references") {
        await toolkitDocumentVersionSaveReference(snapshot, restore);
        savedInApp = true;
      } else {
        const target = await location(workspace, id);
        const archiveId = target.archive?.id ?? target.binding;
        const optedIn = toolkitDocumentAutosave.target(workspace, id);
        if (!restore && (target.external || optedIn?.archiveId !== archiveId)) {
          toolkitDocumentAutosave.forget(workspace, id);
          throw new Error("Der Speicherort hat sich geändert. Aktiviere automatisches Speichern erneut.");
        }
        if (!target.external) {
          const file = await toolkitDocumentVersionFile(snapshot);
          if (!file || target.archive?.filename && whe(target.archive.filename) !== whe(file.name)) {
            throw new Error("Wähle mit „Speichern unter“ das Toolkit-Format für dieses Dokument.");
          }
          archive = {file, id: archiveId, binding: target.binding, priorDocumentId: target.archive?.documentId};
        }
      }
    }
    if (entry.suppressed || !restore && !active(entry)) return false;
    if (entry.baseline && snapshot.dirty && active(entry) && settings.interval && !force) {
      const baseline = entry.baseline;
      entry.baseline = null;
      const existing = await Br("decks", toolkitDocumentVersionLatest(entry.key));
      if (!existing?.lastVersionAt) {
        const before = {updated: baseline.updated, snapshot: baseline, ...await toolkitDocumentVersionFingerprint(baseline)};
        if (active(entry) && !entry.suppressed && before.fingerprint !== record.fingerprint) {
          await toolkitDocumentVersionCommit(entry.key, before, {
            saveLatest: false, force: "automatic", interval: settings.interval,
          });
        }
      }
    }
    if (entry.suppressed || !restore && !active(entry)) return false;
    const result = await toolkitDocumentVersionCommit(entry.key, record, {
      saveLatest: true, backup: active(entry) && !force, force, interval: settings.interval, archive,
    });
    if (!result.accepted || archive && !result.saved) {
      throw new Error("Der lokale Stand hat sich geändert. Prüfe den Speicherort vor dem Speichern.");
    }
    entry.backupCandidate = record;
    scheduleVersion(entry, record, result);
    if (result.archived) document.dispatchEvent(new Event("kulinna:archive-changed"));
    if (result.saved && pending.record) {
      entry.saved = pending.record;
      document.dispatchEvent(new Event("kulinna:documents"));
    }
    toolkitDocumentVersionEvent(workspace, id);
    if (result.version) void prune().catch(() => {});
    return result.saved || savedInApp;
  }

  function drain(entry) {
    clearTimeout(entry.timer);
    const pending = entry.pending;
    entry.pending = null;
    entry.firstPending = 0;
    return pending ? enqueue(entry, () => persist(entry, pending)) : entry.chain;
  }

  async function flush(workspace, id, {initial = false} = {}) {
    if (!workspace) {
      return Promise.all([...entries.values()].map(entry => drain(entry)));
    }
    if (!toolkitDocumentAutosave.enabled(workspace, id) || !supports(workspace, id)) return false;
    const entry = getEntry(workspace, id);
    clearTimeout(entry.timer);
    entry.pending = null;
    entry.firstPending = 0;
    return enqueue(entry, async () => {
      const live = toolkitDocumentVersionLive(workspace, id);
      if (!live || (!initial && !live.dirty && workspace !== "references")) return false;
      if (!initial && isSaved(workspace, id, live) && await canAutoClose(workspace, id)) return true;
      return persist(entry, {snapshot: await toolkitDocumentVersionCapture(workspace, id), record: live}, {initial});
    });
  }

  async function pin(workspace, id) {
    if (!supports(workspace, id)) return null;
    const entry = getEntry(workspace, id);
    return enqueue(entry, async () => {
      if (entry.suppressed) return null;
      const snapshot = await toolkitDocumentVersionCapture(workspace, id);
      if (!snapshot?.data || entry.suppressed) return null;
      const record = {updated: snapshot.updated, snapshot, ...await toolkitDocumentVersionFingerprint(snapshot)};
      if (entry.suppressed) return null;
      const result = await toolkitDocumentVersionCommit(entry.key, record, {
        saveLatest: false, force: "manual", interval: settings.interval,
      });
      if (result.version) {
        toolkitDocumentVersionEvent(workspace, id);
        void prune().catch(() => {});
      }
      return result.accepted ? Boolean(result.version) : null;
    });
  }

  async function cancel(workspace, id) {
    const entry = getEntry(workspace, id);
    entry.suppressed = true;
    clearTimeout(entry.timer);
    clearTimeout(entry.versionTimer);
    entry.pending = null;
    await entry.chain.catch(() => {});
  }

  async function stop(workspace, id) {
    const entry = entries.get(toolkitDocumentVersionKey(workspace, id));
    if (!entry) return;
    clearTimeout(entry.timer);
    clearTimeout(entry.versionTimer);
    entry.pending = entry.backupCandidate = entry.observed = null;
    entry.firstPending = 0;
    await entry.chain.catch(() => {});
  }

  function closed(workspace, id) {
    toolkitDocumentAutosave.forget(workspace, id);
    const key = toolkitDocumentVersionKey(workspace, id);
    const entry = entries.get(key);
    if (!entry) return;
    clearTimeout(entry.timer);
    clearTimeout(entry.versionTimer);
    entries.delete(key);
  }

  function resume(workspace, id) {
    const entry = entries.get(toolkitDocumentVersionKey(workspace, id));
    if (entry) entry.suppressed = false;
  }

  async function list(workspace, id) {
    if (!supports(workspace, id)) return [];
    const key = toolkitDocumentVersionKey(workspace, id);
    const rows = await xwe(toolkitDocumentVersionIndex(key));
    const cutoff = Date.now() - settings.retention * toolkitDocumentVersionDay;
    return rows.filter(row => row.created > cutoff).sort((a, b) => b.created - a.created)
      .map(({documentKey, ...row}) => row);
  }

  async function savedSnapshot(workspace, id, versionId) {
    if (!supports(workspace, id) || typeof versionId !== "string" || !versionId) return null;
    const key = toolkitDocumentVersionKey(workspace, id);
    const index = await Br("decks", toolkitDocumentVersionIndex(key, versionId));
    if (!index || index.created <= Date.now() - settings.retention * toolkitDocumentVersionDay) return null;
    return Br("decks", toolkitDocumentVersionHistory(key, versionId));
  }

  async function read(workspace, id, versionId) {
    const snapshot = await savedSnapshot(workspace, id, versionId);
    return snapshot ? toolkitDocumentVersionFile(snapshot) : null;
  }

  async function current(workspace, id) {
    if (!supports(workspace, id)) return null;
    const live = await toolkitDocumentVersionCapture(workspace, id);
    if (live) return toolkitDocumentVersionFile(live);
    const prior = await Br("decks", toolkitDocumentVersionLatest(toolkitDocumentVersionKey(workspace, id)));
    if (prior?.snapshot) return toolkitDocumentVersionFile(prior.snapshot);
    const {archive} = await location(workspace, id);
    return archive?.blob instanceof Blob ? new File([archive.blob], archive.filename, {type: archive.blob.type}) : null;
  }

  async function restore(workspace, id, versionId) {
    const source = await savedSnapshot(workspace, id, versionId);
    if (!source) return false;
    const entry = getEntry(workspace, id);
    return enqueue(entry, async () => {
      if (!supports(workspace, id)) return false;
      restored.add(entry.key);
      clearTimeout(entry.timer);
      clearTimeout(entry.versionTimer);
      entry.pending = null;
      try {
        const live = toolkitDocumentVersionLive(workspace, id);
        const previous = await toolkitDocumentVersionCapture(workspace, id) ??
          (await Br("decks", toolkitDocumentVersionLatest(entry.key)))?.snapshot;
        if (previous?.data) {
          await toolkitDocumentVersionCommit(entry.key, {
            snapshot: previous, updated: Date.now(), ...await toolkitDocumentVersionFingerprint(previous),
          }, {saveLatest: false, force: "before-restore", interval: settings.interval});
        }
        const snapshot = {...source, updated: Date.now(), dirty: true};
        if (workspace === "references") await toolkitDocumentVersionSaveReference(snapshot, true);
        else if (workspace === "invoice") await Ls.invoice.restoreVersion(id, source.data);
        else {
          if (live && await Ls[workspace].closeDocument(id, {transferred: true}) === false) return false;
          try { await PG(snapshot, {preserveId: true, activate: true}); }
          catch (error) {
            if (previous && !toolkitDocumentVersionLive(workspace, id)) await PG(previous, {preserveId: true, activate: true});
            throw error;
          }
        }
        const restoredRecord = toolkitDocumentVersionLive(workspace, id);
        await persist(entry, {snapshot, record: restoredRecord}, {restore: true});
        toolkitDocumentVersionEvent(workspace, id);
        if (workspace !== "references") await hk();
        return true;
      } finally { restored.delete(entry.key); }
    });
  }

  async function applySettings(next) {
    settings = next;
    for (const entry of entries.values()) {
      clearTimeout(entry.versionTimer);
      if (!active(entry)) continue;
      if (entry.backupCandidate) {
        const previous = await Br("decks", toolkitDocumentVersionLatest(entry.key));
        if (settings !== next) return;
        if (previous) scheduleVersion(entry, entry.backupCandidate, previous);
      }
    }
  }

  async function configure(values) {
    const next = toolkitDocumentVersionSettings({...settings, ...values});
    localStorage.setItem(toolkitDocumentVersionSettingsKey, JSON.stringify(next));
    await applySettings(next);
    pruneAt = 0;
    document.dispatchEvent(new Event("kulinna:document-version-settings"));
    await prune();
    return {...settings};
  }

  window.addEventListener("storage", event => {
    if (event.key !== toolkitDocumentVersionSettingsKey) return;
    void applySettings(toolkitReadDocumentVersionSettings()).catch(() => {});
    document.dispatchEvent(new Event("kulinna:document-version-settings"));
  });
  window.addEventListener("pagehide", () => { void flush().catch(() => {}); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) void flush().catch(() => {});
  });

  return {ready, settings: () => ({...settings}), configure, supports, list, current, read, restore,
    observe, referenceChanged, flush, pin, cancel, closed, resume, canAutoClose, isSaved, hasUnsaved, location, stop};
})();
