function toolkitIsNativeDocumentsStartup() {
  return go && vh === "main" && new URLSearchParams(location.hash.slice(1)).has("documents-start");
}

const toolkitNativeSessionKey = "toolkit-native-resume-v1";

async function toolkitRememberNativeSession(slots) {
  if (!toolkitIsNativeDocumentsStartup() || !Array.isArray(slots) || !slots.includes("main")) return false;
  await dr([{table: "decks", key: toolkitNativeSessionKey, value: slots}]);
  return true;
}

async function toolkitCollectStartupDrafts(main) {
  const rows = new Map((main?.rows ?? []).map(row => [row.id, row]));
  const live = new Map();
  for (const [workspace, app] of Object.entries(wh)) {
    if (workspace === "home") continue;
    for (const document of app.documents()) {
      const id = Aet("main", workspace, document.id);
      const previous = rows.get(id);
      if (previous?.pending && app.applyPending) {
        const checkpoint = await Br("decks", id);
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

async function toolkitPrepareStartupWindows(main) {
  const drafts = await toolkitCollectStartupDrafts(main);
  const held = new Set(navigator.locks ? (await navigator.locks.query()).held.map(lock => lock.name) : []);
  const [lists, resumeSlots] = await Promise.all([xwe(Ef + "list:"), Br("decks", toolkitNativeSessionKey)]);
  const resume = Array.isArray(resumeSlots) ? new Set(resumeSlots) : null;
  const sources = [drafts.main, ...lists.filter(list =>
    list.slot !== "main" && Array.isArray(list.rows) && list.rows.length && !list.recoverySource &&
    !list.recoveryOnly && !held.has(Oet + list.slot) && (!resume || resume.has(list.slot)))];
  const updates = [];
  if (resume) {
    updates.push({table: "decks", key: toolkitNativeSessionKey});
    for (const list of lists) {
      if (list.slot !== "main" && !list.recoveryOnly && !resume.has(list.slot) &&
          Array.isArray(list.rows) && list.rows.length && !held.has(Oet + list.slot)) {
        updates.push({table: "decks", key: bwe(list.slot), value: {...list, recoveryOnly: true}});
      }
    }
  }
  const windows = [];
  const moved = new Set();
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
      for (const row of rows) {
        if (moved.has(row.id)) continue;
        const live = drafts.live.get(row.id);
        const [stored, clean] = await Promise.all([Br("decks", row.id), Br("decks", Ef + "clean:" + row.id)]);
        const snapshot = live?.snapshot ?? stored;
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
        target.push({...row, id});
      }
      if (target.length) {
        write(bwe(instance), {slot: instance, workspace, rows: target});
        plan(workspace, instance, target, source);
      }
    }

    if (source.slot === "main") {
      const retained = remaining.filter(row => row.workspace === "home");
      write(bwe("main"), {...source, workspace: "home", rows: retained});
      // Keep references to unresolved data visible in local recovery without claiming an editor window.
      if (retained.length !== remaining.length) {
        const slot = crypto.randomUUID();
        write(bwe(slot), {slot, recoverySource: "main", workspace: "home", rows: remaining.filter(row => row.workspace !== "home")});
      }
    } else {
      write(bwe(source.slot), remaining.length ? {...source, rows: remaining} : undefined);
    }
  }

  await dr(updates);
  for (const [id, draft] of drafts.live) {
    if (moved.has(id)) await draft.app.closeDocument(draft.documentId, {transferred: true});
  }
  return windows.sort((a, b) => Number(a.wasMain) - Number(b.wasMain) || a.latest - b.latest)
    .map(({workspace, instance}) => ({workspace, instance}));
}
