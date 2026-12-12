function toolkitIsNativeDocumentsStartup() {
  return go && vh === "main" && new URLSearchParams(location.hash.slice(1)).has("documents-start");
}

function toolkitIsNativeStandaloneStartup() {
  return go && Boolean(toolkitIsolationArea()) && new URLSearchParams(location.hash.slice(1)).has("standalone-start");
}

// Session records are independent reads from one database. Enqueue them in the
// same transaction to avoid reopening a transaction and waiting between tabs.
async function toolkitReadStartupDecks(keys, includeLists = false) {
  const values = new Map();
  if (!keys.length && !includeLists) return {values, lists: []};
  const store = (await Kv()).transaction("decks").objectStore("decks");
  const read = request => new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const lists = includeLists
    ? read(store.getAll(IDBKeyRange.bound(Ef + "list:", Ef + "list:\uFFFF")))
    : [];
  const requests = [...new Set(keys)].map(key => read(store.get(key)).then(value => values.set(key, value)));
  const [results] = await Promise.all([lists, ...requests]);
  return {values, lists: results};
}

async function toolkitPrepareStandaloneWindows() {
  const workspace = toolkitIsolationArea();
  const prefix = toolkitIsolationPrefix() + "-";
  const [{lists}, locks] = await Promise.all([toolkitReadStartupDecks([], true), navigator.locks?.query()]);
  const held = new Set(locks?.held.map(lock => lock.name));
  return lists.flatMap(list => {
    if (typeof list.slot !== "string" || !list.slot.startsWith(prefix) || !Array.isArray(list.rows) ||
        !list.rows.some(row => row.workspace === workspace) || held.has(Oet + list.slot)) return [];
    const instance = list.slot.slice(prefix.length);
    if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu.test(instance)) return [];
    return [{workspace, instance, last: list.rows.reduce((latest, row) => Math.max(latest, Number(row.updated) || 0), 0)}];
  }).sort((a, b) => a.last - b.last).map(({workspace, instance}) => ({workspace, instance}));
}

const toolkitNativeSessionKey = "toolkit-native-resume-v1";

async function toolkitRememberNativeSession(slots) {
  if (!toolkitIsNativeDocumentsStartup() || !Array.isArray(slots) || !slots.includes("main")) return false;
  const tabOrder = toolkitStripDocuments(Ls).map(record => record.documentKey);
  await dr([{table: "decks", key: toolkitNativeSessionKey, value: {slots, tabOrder}}]);
  return true;
}

async function toolkitCollectStartupDrafts(main) {
  const rows = new Map((main?.rows ?? []).map(row => [row.id, row]));
  const live = new Map();
  // Read only pending documents that are already open in this process.
  const pendingIds = [];
  for (const [area, app] of Object.entries(wh)) {
    if (area === "home" || !app.applyPending) continue;
    for (const doc of app.documents()) {
      const key = Aet("main", area, doc.id);
      if (rows.get(key)?.pending) pendingIds.push(key);
    }
  }
  const {values: checkpoints} = await toolkitReadStartupDecks(pendingIds);
  for (const [workspace, app] of Object.entries(wh)) {
    if (workspace === "home") continue;
    for (const document of app.documents()) {
      const id = Aet("main", workspace, document.id);
      const previous = rows.get(id);
      if (previous?.pending && app.applyPending) {
        const checkpoint = checkpoints.get(id);
        if (checkpoint) app.applyPending(document.id, checkpoint.data);
      }
      const snapshot = await jG(workspace, document.id);
      rows.set(id, {
        ...previous, id, workspace, originalId: document.id, title: snapshot.title,
        order: previous?.order ?? snapshot.order, dirty: snapshot.dirty,
        pending: document.pending ?? previous?.pending, active: document.active, updated: snapshot.updated,
      });
      live.set(id, {app, documentId: document.id, snapshot});
    }
  }
  return {main: {slot: "main", workspace: main?.workspace ?? "home", rows: [...rows.values()]}, live};
}

async function toolkitPrepareStartupWindows(main, lists, previous) {
  const [drafts, locks] = await Promise.all([toolkitCollectStartupDrafts(main), navigator.locks?.query()]);
  const held = new Set(locks?.held.map(lock => lock.name));
  const resumeSlots = Array.isArray(previous) ? previous : previous?.slots;
  const resume = Array.isArray(resumeSlots) ? new Set(resumeSlots) : null;
  const sources = [drafts.main, ...lists.filter(list =>
    list.slot !== "main" && Array.isArray(list.rows) && list.rows.length && !list.recoverySource &&
    !list.recoveryOnly && !held.has(Oet + list.slot) && (!resume || resume.has(list.slot)))];
  const updates = [];
  if (resume) {
    updates.push({table: "decks", key: toolkitNativeSessionKey});
    for (const list of lists) {
      if (list.slot !== "main" && toolkitSavedSlotInScope(list.slot) && !list.recoveryOnly && !resume.has(list.slot) &&
          Array.isArray(list.rows) && list.rows.length && !held.has(Oet + list.slot)) {
        updates.push({table: "decks", key: bwe(list.slot), value: {...list, recoveryOnly: true}});
      }
    }
  }
  const windows = [];
  const moved = new Set();
  const movedTabs = new Map();
  let retainedMain = main;
  const write = (key, value) => updates.push({table: "decks", key, value});

  function plan(workspace, instance, rows, source) {
    windows.push({
      workspace, instance,
      latest: rows.reduce((time, row) => Math.max(time, Number(row.updated) || 0), 0),
      wasMain: source.slot === "main" && source.workspace === workspace,
    });
  }

  for (const source of sources) {
    const groups = new Map();
    const remaining = [];
    const recoverySlot = source.recoverySource === "main" ? "main" : source.slot;
    for (const row of source.rows) {
      if (row.workspace === "home" || !Met(row.workspace) || !row.originalId ||
          row.id !== Aet(recoverySlot, row.workspace, row.originalId)) {
        remaining.push(row);
        continue;
      }
      if (!groups.has(row.workspace)) groups.set(row.workspace, []);
      groups.get(row.workspace).push(row);
    }

    if (groups.size === 1 && remaining.length === 0 && recoverySlot === source.slot) {
      const [[workspace, rows]] = groups;
      if (source.slot === workspace || /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/iu.test(source.slot)) {
        plan(workspace, source.slot, rows, source);
        continue;
      }
    }

    if (!groups.size && source.slot !== "main") continue;
    for (const [workspace, rows] of groups) {
      const instance = crypto.randomUUID();
      const target = [];
      const keys = rows.filter(row => !moved.has(row.id)).flatMap(row => {
        const cleanKey = Ef + "clean:" + row.id;
        return drafts.live.has(row.id) ? [cleanKey] : [row.id, cleanKey];
      });
      const {values: snapshots} = await toolkitReadStartupDecks(keys);
      for (const row of rows) {
        if (moved.has(row.id)) continue;
        const clean = snapshots.get(Ef + "clean:" + row.id);
        const snapshot = drafts.live.get(row.id)?.snapshot ?? snapshots.get(row.id);
        if (!snapshot && !clean) {
          remaining.push(row);
          continue;
        }
        const id = Aet(instance, workspace, row.originalId);
        write(id, snapshot ?? clean);
        if (snapshot && !snapshot.dirty) write(Ef + "clean:" + id, snapshot);
        else if (clean) write(Ef + "clean:" + id, clean);
        write(row.id, undefined);
        write(Ef + "clean:" + row.id, undefined);
        moved.add(row.id);
        const owner = source.slot === "main" ? "home" : source.slot;
        const documentKey = row.workspace + ":" + row.originalId;
        movedTabs.set(owner + ":" + documentKey, instance + ":" + documentKey);
        target.push({...row, id});
      }
      if (target.length) {
        write(bwe(instance), {slot: instance, workspace, rows: target});
        plan(workspace, instance, target, source);
      }
    }

    if (source.slot === "main") {
      const retained = remaining.filter(row => row.workspace === "home");
      retainedMain = {...source, workspace: "home", rows: retained};
      if (main?.slot !== "main" || main.workspace !== "home" || main.rows?.length !== retained.length) {
        write(bwe("main"), retainedMain);
      }
      // Keep references to unresolved data visible in local recovery without claiming an editor window.
      if (retained.length !== remaining.length) {
        const slot = crypto.randomUUID();
        write(bwe(slot), {slot, recoverySource: "main", workspace: "home", rows: remaining.filter(row => row.workspace !== "home")});
      }
    } else {
      write(bwe(source.slot), remaining.length ? {...source, rows: remaining} : undefined);
    }
  }

  if (updates.length) await dr(updates);
  if (Array.isArray(previous?.tabOrder) || movedTabs.size) {
    const savedOrder = Array.isArray(previous?.tabOrder) ? previous.tabOrder : toolkitStoredTabOrder();
    toolkitSaveTabOrder(savedOrder.map(key => movedTabs.get(key) ?? key));
  }
  for (const [id, draft] of drafts.live) {
    if (moved.has(id)) await draft.app.closeDocument(draft.documentId, {transferred: true});
  }
  windows.sort((a, b) => Number(a.wasMain) - Number(b.wasMain) || a.latest - b.latest);
  return {main: retainedMain, windows: windows.map(({workspace, instance}) => ({workspace, instance}))};
}
