function installToolkitNavigation(apps, goTo, current) {
  const nav = document.querySelector(".workspace-switch");
  const buttons = new Map([...nav.querySelectorAll("[data-workspace]")].map(button => [button.dataset.workspace, button]));
  const catalog = ["writer", "slides", "data", "design", "motion", "separator:default", "pdf", "text", "references", "separator:billing", "invoice"];
  const appIds = catalog.filter(id => buttons.has(id));
  const names = new Map([...buttons].map(([id, button]) => [id, button.textContent.trim()]));
  const storageKey = "kulinna.toolkit.app-bar";
  const defaultLayout = ["writer", "slides", "data", "separator:default", "pdf", "text", "references"];
  const separatorPattern = /^separator:[a-z0-9-]+$/i;
  const separatorNodes = new Map();
  let settings = document.getElementById("toolkit-app-rows");
  if (settings.tagName === "UL") {
    const container = Po("div");
    container.id = settings.id;
    settings.replaceWith(container);
    settings = container;
  }
  nav.querySelectorAll(".workspace-divider").forEach(divider => divider.remove());
  const documentsDivider = Po("span", "", "workspace-divider");
  documentsDivider.setAttribute("aria-hidden", "true");
  documentsDivider.dataset.fixedDivider = "documents";
  buttons.get("home").after(documentsDivider);
  let preferences = read();
  // Keep the visual rail independent of temporary tabs for unpinned documents.
  nav.toolkitAppLayout = () => [...preferences];
  // Pinned items keep the saved order. Complete menus also include unpinned apps
  // next to their usual neighbours, without writing over an existing profile.
  function menuLayout(layout) {
    if (!layout.length) return ["home", "separator:documents", ...catalog];
    const result = [...layout];
    for (const [index, id] of catalog.entries()) {
      if (result.includes(id) || separatorPattern.test(id)) continue;
      const previous = catalog.slice(0, index).reverse().find(item => result.includes(item));
      const next = catalog.slice(index + 1).find(item => result.includes(item));
      const position = previous ? result.indexOf(previous) + 1 : next ? result.indexOf(next) : result.length;
      result.splice(position, 0, id);
    }
    // Old profiles used a single group without a dedicated billing separator.
    const billing = result.indexOf("invoice");
    if (billing > 0 && !layout.includes("invoice") && !layout.includes("separator:billing") && !separatorPattern.test(result[billing - 1])) {
      result.splice(billing, 0, "separator:billing");
    }
    return ["home", "separator:documents", ...result];
  }
  nav.toolkitMenuLayout = () => menuLayout(preferences);
  function refreshLayout() {
    const next = read();
    if (preferences.length === next.length && preferences.every((id, i) => id === next[i])) return;
    preferences = next;
    nav.dispatchEvent(new Event("kulinna:app-layout"));
  }
  let pending;
  let layoutAtOpen;
  let selected;
  let dragging;

  function placeLeadingSeparators(layout) {
    const first = layout.findIndex(id => appIds.includes(id));
    if (first < 0) return [];
    if (first === 0) return layout;
    return [layout[first], ...layout.slice(0, first), ...layout.slice(first + 1)];
  }

  function read() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(zC))?.appBar ?? JSON.parse(localStorage.getItem(storageKey));
    } catch {}
    if (Array.isArray(saved?.layout)) {
      return placeLeadingSeparators([...new Set(saved.layout.filter(id => typeof id === "string" && (appIds.includes(id) || separatorPattern.test(id))))]);
    }
    if (!Array.isArray(saved?.pinned)) return [...defaultLayout];
    const previousOrder = Array.isArray(saved.order) ? saved.order : [];
    const layout = [...new Set([...previousOrder, ...appIds])].filter(id => appIds.includes(id) && saved.pinned.includes(id));
    const lastOffice = Math.max(...["writer", "slides", "data"].map(id => layout.indexOf(id)));
    const firstUtility = layout.findIndex(id => ["pdf", "text", "references"].includes(id));
    if (lastOffice >= 0 && firstUtility > lastOffice) layout.splice(firstUtility, 0, "separator:default");
    return layout;
  }

  function update() {
    const active = current();
    const overview = document.body.dataset.overview;
    const ordered = [...new Set([...preferences, ...appIds])];
    const visibleNodes = new Set(preferences.filter(id => separatorPattern.test(id)));
    for (const [id, divider] of separatorNodes) {
      if (visibleNodes.has(id)) continue;
      divider.remove();
      separatorNodes.delete(id);
    }
    let previous = documentsDivider;
    let previousSidebar = null;
    let hasVisibleApp = false;
    for (const id of ordered) {
      if (separatorPattern.test(id)) {
        if (!separatorNodes.has(id)) {
          const divider = Po("span", "", "workspace-divider");
          divider.setAttribute("aria-hidden", "true");
          separatorNodes.set(id, divider);
        }
        const divider = separatorNodes.get(id);
        if (previous.nextElementSibling !== divider) previous.after(divider);
        previous = divider;
        continue;
      }
      const button = buttons.get(id);
      button.hidden = !preferences.includes(id) && id !== active && id !== overview && !apps[id]?.documents().length;
      hasVisibleApp ||= !button.hidden;
      if (previous.nextElementSibling !== button) previous.after(button);
      previous = button;
      const sidebar = document.querySelector(`#home-tool-list [data-home-area="${id}"]`)?.closest(".home-area");
      if (!sidebar) continue;
      if (previousSidebar && previousSidebar.nextElementSibling !== sidebar) previousSidebar.after(sidebar);
      else if (!previousSidebar && sidebar.parentElement.firstElementChild !== sidebar) sidebar.parentElement.prepend(sidebar);
      previousSidebar = sidebar;
    }
    documentsDivider.hidden = !hasVisibleApp;
  }

  const preview = Po("div", "", "toolkit-drawer-bar");
  preview.setAttribute("role", "group");
  preview.setAttribute("aria-label", "Reihenfolge in der App-Leiste");
  const controls = Po("div", "", "toolkit-drawer-actions");
  const selection = Po("span", "", "toolkit-drawer-selection");
  selection.setAttribute("aria-live", "polite");
  const drawer = Po("div", "", "toolkit-drawer-apps");
  drawer.setAttribute("role", "group");
  drawer.setAttribute("aria-label", "Verfügbare Apps und Trenner");
  const drawerTitle = Po("h3", "Anheften");
  const barTitle = Po("h3", "In der Seitenleiste");
  const hint = Po("p", "Verschiebe Apps und Trenner mit den Pfeilen oder durch Ziehen. Die Reihenfolge gilt auch für App-Menüs. Nicht angeheftete Apps bleiben dort verfügbar.");
  const left = action("chevron-up", "Nach oben verschieben", () => move(-1));
  const right = action("chevron-down", "Nach unten verschieben", () => move(1));
  const remove = action("x", "Aus der App-Leiste entfernen", () => removeEntry(selected));
  const reset = action("rotate-ccw", "Standardreihenfolge verwenden", () => {
    pending = [...defaultLayout];
    selected = undefined;
    renderSettings();
  });
  controls.append(selection, left, right, remove, reset);
  settings.classList.add("toolkit-drawer");
  settings.closest("fieldset").querySelector("legend").textContent = "App-Leiste und Seitenleiste";
  settings.append(hint, barTitle, drawerTitle, preview, drawer, controls);

  function action(icon, label, onClick) {
    const button = Frn(icon, label, onClick);
    button.className = "toolkit-drawer-action";
    return button;
  }

  function labelFor(id) {
    return names.get(id) ?? "Trenner";
  }

  function buttonFor(id, appLabel) {
    const label = labelFor(id);
    const button = Po("button", "", "toolkit-drawer-tile");
    button.type = "button";
    button.dataset.appEntry = id;
    button.title = appLabel;
    button.setAttribute("aria-label", appLabel);
    if (buttons.has(id)) {
      const original = buttons.get(id);
      const icon = original.querySelector(":scope > svg, :scope > .module-mark");
      if (icon) button.append(icon.cloneNode(true));
      else button.innerHTML = _t("file");
      button.dataset.appAppearance = id;
    } else button.append(Po("span", "", "toolkit-drawer-separator"));
    button.querySelector("svg")?.setAttribute("aria-hidden", "true");
    if (id === "home") button.title = label + " bleibt sichtbar";
    return button;
  }

  function focusEntry(id, region = preview) {
    const button = [...region.querySelectorAll("[data-app-entry]")].find(item => item.dataset.appEntry === id);
    if (!button) return;
    button.focus({preventScroll: true});
    button.scrollIntoView({block: "nearest", inline: "nearest"});
  }

  function reflectSelection() {
    const index = pending.indexOf(selected);
    for (const button of preview.querySelectorAll("[data-app-entry]:not([data-app-entry=home])")) {
      button.setAttribute("aria-pressed", String(button.dataset.appEntry === selected));
    }
    selection.textContent = index >= 0 ? labelFor(selected) + " · Position " + (index + 2) : "";
    left.disabled = !canMove(index, -1);
    right.disabled = !canMove(index, 1);
    remove.disabled = index < 0;
  }

  function canMove(index, distance) {
    const next = index + distance;
    return index >= 0 && next >= 0 && next < pending.length &&
      !(Math.min(index, next) === 0 && separatorPattern.test(pending[1]));
  }

  function move(distance, focusTile = false) {
    const index = pending.indexOf(selected);
    const destination = index + distance;
    if (!canMove(index, distance)) return;
    [pending[index], pending[destination]] = [pending[destination], pending[index]];
    renderSettings();
    if (focusTile) focusEntry(selected);
    else {
      const button = distance < 0 ? left : right;
      if (button.disabled) focusEntry(selected);
    }
  }

  function removeEntry(id) {
    const index = pending.indexOf(id);
    if (index < 0) return;
    pending.splice(index, 1);
    if (id === "invoice" && pending[index - 1] === "separator:billing") pending.splice(index - 1, 1);
    pending = placeLeadingSeparators(pending);
    selected = pending[Math.min(index, pending.length - 1)];
    renderSettings();
    focusEntry(separatorPattern.test(id) ? "new-separator" : id, drawer);
  }

  function insert(id, anchor, before = false) {
    if (id === "home" || id === anchor || (id === "new-separator" && !pending.length)) return;
    const entry = id === "new-separator" ? "separator:" + $e() : id;
    pending = pending.filter(item => item !== entry);
    const index = anchor === "home" ? 0 : pending.indexOf(anchor);
    const destination = anchor === "home" ? 0 : index < 0 ? pending.length : index + Number(!before);
    if (anchor === undefined && appIds.includes(entry)) {
      // A click restores the app to its menu position. A drop uses its exact target.
      const full = menuLayout(pending).slice(2);
      pending = full.filter(item => pending.includes(item) || item === entry ||
        (entry === "invoice" && item === "separator:billing" && pending.length && pending.length < 30));
    } else {
      pending.splice(destination, 0, entry);
    }
    pending = placeLeadingSeparators(pending);
    selected = entry;
    renderSettings();
    focusEntry(entry);
  }

  function renderSettings() {
    const fixed = buttonFor("home", "Documents · dauerhaft sichtbar");
    fixed.disabled = true;
    fixed.append(Po("span", labelFor("home")));
    const divider = Po("span", "", "toolkit-drawer-separator toolkit-drawer-fixed-separator");
    divider.setAttribute("aria-hidden", "true");
    divider.dataset.fixedDivider = "documents";
    preview.replaceChildren(fixed, ...(pending.length ? [divider] : []), ...pending.map(id => {
      const button = buttonFor(id, labelFor(id));
      button.append(Po("span", labelFor(id)));
      button.draggable = true;
      button.addEventListener("click", () => { selected = id; reflectSelection(); });
      button.addEventListener("keydown", event => {
        if (event.altKey || event.ctrlKey || event.metaKey || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Delete"].includes(event.key)) return;
        event.preventDefault();
        selected = id;
        if (event.key === "Delete") removeEntry(id);
        else move(["ArrowUp", "ArrowLeft"].includes(event.key) ? -1 : 1, true);
      });
      return button;
    }));
    const available = [...menuLayout(pending).filter(id => appIds.includes(id) && !pending.includes(id)), "new-separator"];
    drawer.replaceChildren(...available.map(id => {
      const button = buttonFor(id, labelFor(id) + " hinzufügen");
      button.append(Po("span", labelFor(id)));
      button.disabled = pending.length >= 31 || (id === "new-separator" && !pending.length);
      button.draggable = !button.disabled;
      button.addEventListener("click", () => insert(id));
      return button;
    }));
    reflectSelection();
  }

  function clearDropFeedback() {
    preview.removeAttribute("data-drop-active");
    drawer.removeAttribute("data-drop-active");
    preview.querySelectorAll("[data-drop-edge]").forEach(tile => tile.removeAttribute("data-drop-edge"));
  }

  function dropTarget(event) {
    const tile = event.target.closest("[data-app-entry]");
    if (tile && preview.contains(tile)) {
      const box = tile.getBoundingClientRect();
      return {tile, before: tile.dataset.appEntry !== "home" && event.clientY < box.top + box.height / 2};
    }
    const next = [...preview.querySelectorAll("[data-app-entry]")].find(item => event.clientY < item.getBoundingClientRect().top);
    return next ? {tile: next, before: next.dataset.appEntry !== "home"} : {tile: preview.lastElementChild, before: false};
  }

  settings.addEventListener("dragstart", event => {
    const tile = event.target.closest("[data-app-entry]");
    if (!tile?.draggable) return;
    dragging = tile.dataset.appEntry;
    event.dataTransfer.setData("text/plain", labelFor(dragging));
    event.dataTransfer.effectAllowed = "move";
  });
  settings.addEventListener("dragend", () => {
    dragging = undefined;
    clearDropFeedback();
  });
  preview.addEventListener("dragover", event => {
    if (!dragging) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const {tile, before} = dropTarget(event);
    clearDropFeedback();
    if (tile) tile.dataset.dropEdge = before ? "before" : "after";
    else preview.dataset.dropActive = "";
  });
  preview.addEventListener("drop", event => {
    if (!dragging) return;
    event.preventDefault();
    const {tile, before} = dropTarget(event);
    clearDropFeedback();
    const entry = dragging;
    dragging = undefined;
    insert(entry, tile?.dataset.appEntry, before);
  });
  drawer.addEventListener("dragover", event => {
    if (!pending?.includes(dragging)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    clearDropFeedback();
    drawer.dataset.dropActive = "";
  });
  drawer.addEventListener("drop", event => {
    if (!pending?.includes(dragging)) return;
    event.preventDefault();
    clearDropFeedback();
    const entry = dragging;
    dragging = undefined;
    removeEntry(entry);
  });
  for (const region of [preview, drawer]) {
    region.addEventListener("dragleave", event => {
      if (!region.contains(event.relatedTarget)) clearDropFeedback();
    });
  }

  const settingsPage = document.getElementById("toolkit-preferences");
  settingsPage.addEventListener("kulinna:settings-open", () => {
    pending = [...preferences];
    layoutAtOpen = JSON.stringify(pending);
    selected = undefined;
    renderSettings();
  });
  settingsPage.toolkitAppLayoutDraft = () => JSON.stringify(pending) === layoutAtOpen ? null : [...pending];
  settingsPage.addEventListener("kulinna:settings-saved", () => {
    refreshLayout();
    pending = [...preferences];
    layoutAtOpen = JSON.stringify(pending);
    update();
  });
  window.addEventListener("storage", event => {
    if (event.key !== storageKey && event.key !== zC) return;
    refreshLayout();
    update();
  });
  document.addEventListener("kulinna:documents", update);
  document.addEventListener("kulinna:workspace-changed", update);
  document.addEventListener("kulinna:overview", update);
  update();
  nav.dispatchEvent(new Event("kulinna:app-layout"));
  return function afterClosing(workspace) {
    if (current() === workspace && !preferences.includes(workspace) && !apps[workspace].documents().length) {
      goTo("home");
    }
    update();
  };
}

const toolkitTrashLifetime = 30 * 24 * 60 * 60 * 1000;
const toolkitTrashPrefix = "documents-trash-v1:";
let toolkitTrashRefresh = Promise.resolve();
let toolkitTrashTimer;
const toolkitNewDocuments = new Map();
const toolkitClosing = new Set();
let toolkitAfterClosing;

function toolkitDocumentKey(workspace, id) {
  return workspace + ":" + id;
}

function toolkitRememberBlank(workspace, id) {
  const app = Ls[workspace];
  const document = app?.documents().find(item => item.id === id);
  if (document) toolkitNewDocuments.set(toolkitDocumentKey(workspace, id), {title: document.title, revision: document.revision});
}

async function toolkitPreview(record) {
  const dialog = Po("dialog", "", "saved-template-preview toolkit-preview");
  const heading = Po("h2", record.title);
  heading.id = "toolkit-preview-heading";
  dialog.setAttribute("aria-labelledby", heading.id);
  const close = Po("button", "Vorschau schließen");
  close.type = "button";
  close.onclick = () => dialog.close();
  const header = Po("header");
  header.append(heading, close);
  const {frame, content} = toolkitDocumentPreviewSurface(record.filename, null, true);
  const status = Po("p", "Vorschau wird geladen …");
  status.setAttribute("role", "status");
  const download = Po("button", "Datei herunterladen");
  download.type = "button";
  download.onclick = () => Jf(record.blob, record.filename);
  dialog.append(header, ...(record.previewNotice ? [Po("p", record.previewNotice)] : []), status, frame, download);
  document.body.append(dialog);
  const controller = new AbortController();
  dialog.addEventListener("close", () => {
    controller.abort();
    dialog.remove();
  }, {once: true});
  dialog.showModal();
  // Keep the content measurable while rendering the first page at the dialog width.
  frame.dataset.preview = "loading";
  content.classList.add("toolkit-document-preview-measuring");
  try {
    const available = await toolkitRenderDocumentPreview(record, content,
      AbortSignal.any([controller.signal, AbortSignal.timeout(20000)]));
    if (controller.signal.aborted) return;
    if (available) frame.dataset.preview = "ready";
    status.textContent = available ? "" : "Für diese Datei ist keine Vorschau verfügbar.";
  } catch {
    if (!controller.signal.aborted) status.textContent = "Die Vorschau konnte nicht geladen werden.";
  } finally {
    content.classList.remove("toolkit-document-preview-measuring");
  }
}

async function toolkitMoveToTrash(record) {
  const latest = await Br("documents", record.id);
  if (!latest) return;
  const original = await toolkitTrashOriginal(latest);
  const key = toolkitTrashPrefix + record.id;
  try {
    await dr([
      {table:"decks", key, value:{record:{...latest, blob:record.blob}, deletedAt:Date.now(), nativeTrashId:original?.id}},
      {table:"documents", key:record.id},
    ]);
  } catch (issue) {
    if (original?.moved) await toolkitRestoreNativeOriginal(original.id).catch(() => {});
    throw issue;
  }
  document.dispatchEvent(new Event("kulinna:archive-changed"));
  return toolkitUpdateTrash();
}

function toolkitUpdateTrash() {
  const refresh = async () => {
    const entries = await xwe(toolkitTrashPrefix);
    const now = Date.now();
    const expired = entries.filter(({deletedAt}) => deletedAt + toolkitTrashLifetime <= now);
    await dr(expired.map(({record}) => ({table: "decks", key: toolkitTrashPrefix + record.id})));
    const recent = entries.filter(({deletedAt}) => deletedAt + toolkitTrashLifetime > now)
      .sort((left, right) => right.deletedAt - left.deletedAt);
    const list = document.getElementById("home-trash-list");
    const focused = list.contains(document.activeElement) ? document.activeElement.closest("li") : null;
    const focusId = focused?.dataset?.id;
    const focusAction = focused && document.activeElement.dataset.trashAction;
    const filter = list.closest("[role=tabpanel]:not([hidden])")
      ? document.getElementById("home-filter").value.trim().toLocaleLowerCase("de") : "";
    const rows = recent.filter(({record}) => !filter || [record.title, record.filename].some(name => name?.toLocaleLowerCase("de").includes(filter))).map(({record, deletedAt, nativeTrashId, reference}) => {
      const row = Po("li", "", "home-document");
      row.dataset.id = record.id;
      const caption = Po("span", "", "home-document-name");
      caption.append(Po("strong", record.title), Po("small", "Wiederherstellbar bis " + IG.format(deletedAt + toolkitTrashLifetime)));
      row.append(caption);
      toolkitHomeDocumentVisual(caption, record, true);
      toolkitStyleTrashFilename(caption);
      function action(icon, label, operation) {
        const button = Frn(icon, label + " · " + record.title, async () => {
          button.disabled = true;
          try { await operation(); } catch (error) { e4(error.message); }
          finally { button.disabled = false; }
        });
        button.dataset.trashAction = icon;
        row.append(button);
      }
      action("eye", "Vorschau", () => toolkitPreview(record));
      action("rotate-ccw", "Wiederherstellen", async () => {
        if (record.workspace === "invoice" && record.invoiceDraftTrash === true) {
          await Ls.invoice.restoreDraftFromTrash(record.id);
          document.dispatchEvent(new Event("kulinna:archive-changed"));
          await toolkitUpdateTrash();
          return;
        }
        const key = toolkitTrashPrefix + record.id;
        if (reference) {
          if (_n(reference.originalId)) throw new Error("Diese Quelle ist bereits in der Bibliothek vorhanden.");
          await toolkitDocumentVersionSaveReference(reference, true);
          await dr([{table:"decks",key}]);
          document.dispatchEvent(new Event("kulinna:archive-changed"));
          return;
        }
        if (nativeTrashId) {
          const restored = await qU("native-trash-restore", {fileId:nativeTrashId});
          toolkitNativeLinkChanged(restored.items?.[0]);
        }

        const db = await Kv();
        await new Promise((resolve, reject) => {
          const tx = db.transaction(["documents", "decks"], "readwrite");
          const decks = tx.objectStore("decks");
          const lookup = decks.get(key);
          lookup.onsuccess = () => {
            const entry = lookup.result;
            if (!entry || entry.deletedAt + toolkitTrashLifetime <= Date.now()) return;
            tx.objectStore("documents").put(entry.record, entry.record.id);
            decks.delete(key);
          };
          tx.oncomplete = resolve;
          tx.onabort = tx.onerror = () => reject(tx.error);
        });
        document.dispatchEvent(new Event("kulinna:archive-changed"));
        await toolkitUpdateTrash();
      });
      if (!nativeTrashId) action("trash-2", "Endgültig löschen", async () => {
        if (!await Kt("Datei endgültig löschen", [{message: "„" + record.title + "“ wird aus dem Papierkorb entfernt."}], "Endgültig löschen")) return;
        await dr([{table: "decks", key: toolkitTrashPrefix + record.id}]);
        await toolkitUpdateTrash();
      });
      return row;
    });
    list.replaceChildren(...(rows.length ? rows : [Po("li", filter ? "Keine passenden Dateien im Papierkorb." : "Der Papierkorb ist leer.", "home-list-empty")]));
    document.getElementById("home-trash-count").textContent = recent.length;
    if (focused) {
      (rows.find(row => row.dataset.id === focusId)?.querySelector(`[data-trash-action="${focusAction}"]`)
        ?? document.getElementById("home-tab-trash")).focus({preventScroll: true});
    }
    clearTimeout(toolkitTrashTimer);
    if (recent.length) {
      const delay = Math.max(100, recent.at(-1).deletedAt + toolkitTrashLifetime - Date.now() + 100);
      toolkitTrashTimer = setTimeout(() => toolkitUpdateTrash().catch(error => e4(error.message)), Math.min(delay, 2147483647));
    }
  };
  toolkitTrashRefresh = toolkitTrashRefresh.catch(() => {}).then(refresh);
  return toolkitTrashRefresh;
}

async function toolkitClosedFile(record, app) {
  const session = await app.sessionData?.(record.id);
  const file = session instanceof Blob ? session : await app.documentFile?.(record.id);
  if (!(file instanceof Blob)) throw new Error("Der aktuelle Dokumentstand konnte nicht gesichert werden.");
  return file;
}

async function toolkitTrashClosedDocument(record, app, nativeTrashId) {
  const blob = await toolkitClosedFile(record, app);
  const id = $e();
  const snapshot = {
    id, documentId: record.id, workspace: record.workspace, title: record.title, folder: "", filename: blob.name,
    blob, modified: Date.now(), saveDestination: "library",
  };
  await dr([{table: "decks", key: toolkitTrashPrefix + id, value: {record: snapshot, deletedAt: Date.now(), nativeTrashId}}]);
  document.dispatchEvent(new Event("kulinna:archive-changed"));
  toolkitUpdateTrash().catch(error => e4(error.message));
}

async function toolkitSaveClosedDocument(record, app) {
  const blob = await toolkitClosedFile(record, app);
  const boundId = yhe.get(SNe(record.workspace, record.id))?.archiveId;
  const copies = (await Br("documents")).filter(item =>
    (item.documentId === record.id || item.id === boundId) && item.workspace === record.workspace);
  if (copies.length && !record.dirty) return;
  const suffix = filename => filename?.match(/\.[^.]+$/u)?.[0].toLowerCase();
  const archived = copies.find(item => suffix(item.filename) === suffix(blob.name));
  const fileKey = SNe(record.workspace, record.id);
  const location = eh ? await Br("fileLocations", fileKey).catch(() => null) : null;
  let saved;
  if (location?.nativeFileId && suffix(location.filename) === suffix(blob.name)) {
    saved = await xhe(blob, location.filename, "existing", location.nativeFileId);
    if (!saved) throw new Error("Die Datei am bisherigen Speicherort konnte nicht geschrieben werden.");
  } else if (eh && !location?.nativeFileId) {
    saved = await xhe(blob, blob.name, "library");
    if (!saved) throw new Error("Die Datei konnte nicht in der Toolkit-Ablage geschrieben werden.");
  }
  const id = archived?.id ?? $e();
  const sourceCopies = copies.filter(item => item !== archived).map(item => {
    const {documentId, ...source} = item;
    return {table: "documents", key: source.id, value: source};
  });
  await dr([...sourceCopies, {table: "documents", key: id, value: {
    ...archived, id, documentId: record.id, workspace: record.workspace, title: record.title,
    folder: archived?.folder ?? copies[0]?.folder ?? "",
    filename: saved?.filename ?? blob.name, blob, modified: saved?.modified ?? Date.now(),
    nativeFileId: saved?.id ?? archived?.nativeFileId,
    path: saved?.path ?? archived?.path,
    saveDestination: saved ? "existing" : archived?.saveDestination ?? "library",
  }}]);
  document.dispatchEvent(new Event("kulinna:archive-changed"));
}

function toolkitIsEmptyNewDocument(record, app) {
  const key = toolkitDocumentKey(record.workspace, record.id);
  const created = toolkitNewDocuments.get(key);
  if (!created || created.title !== record.title) return false;
  const live = app.documents().find(item => item.id === record.id);
  if (record.workspace === "writer") {
    const writer = Ui.find(item => item.documentId === record.id);
    return writer?.editor.isEmpty && !writer.settings.latexDraft;
  }
  if (record.workspace === "text") {
    const code = wi.find(item => item.id === record.id);
    return !code?.project && !code?.state?.doc?.toString().trim() && !live?.dirty;
  }
  return created.revision === live?.revision && !live?.pending;
}

let toolkitPendingClose;

function toolkitForceDocumentItem(record, anchor, apps = Ls) {
  if (!apps[record.workspace]?.closeDocument) return null;
  return {icon: "power", label: "Schließen erzwingen",
    action: () => toolkitCloseDocument(record, apps, anchor, {force:true})};
}

async function toolkitCloseDocument(record, apps, anchor, {discard = false, grouped = false, force = false, background = false} = {}) {
  if (record.nativeWindow) {
    if (force) kE(record, "force-close");
    else a7e(record, apps);
    return;
  }
  const app = apps[record.workspace];
  const live = app?.documents().find(item => item.id === record.id);
  if (!live) return true;
  const key = toolkitDocumentKey(record.workspace, record.id);
  if (!force && toolkitPendingClose?.key === key && toolkitPendingClose.menu?.isConnected) {
    if (grouped) return toolkitPendingClose.result;
    toolkitPendingClose.resolve("discard");
    return;
  }
  const empty = toolkitIsEmptyNewDocument(record, app) || !!app.isEmpty?.(record.id);
  async function finish(action) {
    if (toolkitClosing.has(key)) return false;
    const afterClose = toolkitEditorControls?.beforeClose(record);
    toolkitClosing.add(key);
    try {
      if (action === "force") {
        await toolkitDocumentVersions.cancel(record.workspace, record.id);
        document.dispatchEvent(new CustomEvent("kulinna:document-force-close", {
          detail: {workspace:record.workspace, id:record.id}
        }));
      } else if (action === "clean") {
        await toolkitDocumentVersions.cancel(record.workspace, record.id);
      } else if (action === "save") {
        if (app.saveLocal) await app.saveLocal(record.id);
        else await toolkitSaveClosedDocument({...record, dirty: live.dirty}, app);
      } else if (live.dirty && !empty) {
        await toolkitTrashClosedDocument(record, app);
      }
      if (await app.closeDocument(record.id, {transferred: true, discardChanges: action === "discard" || action === "force"}) === false) return false;
      toolkitNewDocuments.delete(key);
      toolkitEditorControls?.closed(record, afterClose);
      toolkitAfterClosing?.(record.workspace);
      const saved = hk();
      if (grouped) await saved;
      return true;
    } catch (error) {
      e4("Das Dokument konnte nicht geschlossen werden. " + error.message);
      return false;
    }
    finally { toolkitClosing.delete(key); }
  }
  if (force) {
    if (live.dirty && !empty && !toolkitDocumentVersions.isSaved(record.workspace, record.id, live)) {
      const confirmed = await Kt("Schließen erzwingen", [{message:
        "„" + record.title + "“ wird geschlossen. Ungespeicherte Änderungen gehen verloren."}], "Schließen erzwingen");
      if (!confirmed) return false;
    }
    if (toolkitPendingClose?.key === key) toolkitPendingClose.resolve();
    return finish("force");
  }
  if (!live.dirty || toolkitDocumentVersions.isSaved(record.workspace, record.id, live)) return finish("clean");
  if (discard || empty) return finish("discard");
  if (typeof toolkitDocumentVersions !== "undefined" && await toolkitDocumentVersions.canAutoClose(record.workspace, record.id)) {
    return finish("save");
  }
  const trigger = anchor?.isConnected ? anchor : document.getElementById("workspace-title");
  const box = trigger.getBoundingClientRect();
  let settle;
  let selected = false;
  const result = new Promise(resolve => { settle = resolve; });
  function choose(action) {
    selected = true;
    settle(action ? finish(action) : false);
  }
  const menu = sd({x: box.left, y: box.bottom, anchor: trigger, keepTrigger: true, onClose: () => {
    toolkitPendingClose = undefined;
    queueMicrotask(() => { if (!selected) settle(false); });
  }, items: [
    {icon: "save", label: "Speichern", action: () => choose("save")},
    {icon: "trash-2", label: "Änderungen verwerfen · Papierkorb", action: () => choose("discard")},
    ...(grouped ? [{icon: "x", label: "Abbrechen", action: () => choose()}] : []),
  ]});
  toolkitPendingClose = {key, menu, result, resolve(action) {
    toolkitPendingClose = undefined;
    JU?.();
    choose(action);
  }};
  return result;
}
