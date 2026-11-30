function installToolkitNavigation(apps, goTo, current) {
  const nav = document.querySelector(".workspace-switch");
  const buttons = new Map([...nav.querySelectorAll("[data-workspace]")].map(button => [button.dataset.workspace, button]));
  const settings = document.getElementById("toolkit-app-rows");
  const defaults = [...buttons.keys()].filter(id => !["home", "design", "motion", "invoice"].includes(id));
  const names = new Map([...buttons].map(([id, button]) => [id, button.textContent.trim()]));
  let preferences = read();
  let pending;

  function read() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem("kulinna.toolkit.app-bar")); } catch {}
    const ids = [...buttons.keys()].filter(id => id !== "home");
    return {
      order: [...new Set([...(Array.isArray(saved?.order) ? saved.order.filter(id => ids.includes(id)) : []), ...ids])],
      pinned: Array.isArray(saved?.pinned) ? saved.pinned.filter(id => ids.includes(id)) : defaults,
    };
  }

  function update() {
    const active = current();
    const overview = document.body.dataset.overview;
    let previous = nav.querySelector('.workspace-divider') ?? buttons.get('home');
    let previousSidebar = null;
    for (const id of preferences.order) {
      const button = buttons.get(id);
      const sidebar = document.querySelector(`#home-tool-list [data-home-area="${id}"]`)?.closest(".home-area");
      button.hidden = !preferences.pinned.includes(id) && id !== active && id !== overview && !apps[id]?.documents().length;
      if (previous.nextElementSibling !== button) previous.after(button);
      previous = button;
      if (sidebar) {
        if (previousSidebar && previousSidebar.nextElementSibling !== sidebar) previousSidebar.after(sidebar);
        else if (!previousSidebar && sidebar.parentElement.firstElementChild !== sidebar) sidebar.parentElement.prepend(sidebar);
        previousSidebar = sidebar;
      }
    }
  }

  function renderSettings(focusId, direction) {
    const rows = pending.order.map((id, index) => {
      const row = Po("li", "", "toolkit-app-setting");
      const label = Po("label");
      const input = Po("input");
      input.type = "checkbox";
      input.checked = pending.pinned.includes(id);
      input.addEventListener("change", () => {
        pending.pinned = pending.pinned.filter(item => item !== id);
        if (input.checked) pending.pinned.push(id);
      });
      label.append(input, Po("span", names.get(id)));
      row.append(label);
      for (const [offset, action, icon] of [[-1, "nach oben", "chevron-up"], [1, "nach unten", "chevron-down"]]) {
        const button = Frn(icon, names.get(id) + " " + action, () => {
          const next = index + offset;
          [pending.order[index], pending.order[next]] = [pending.order[next], pending.order[index]];
          renderSettings(id, offset);
        });
        button.disabled = index + offset < 0 || index + offset >= pending.order.length;
        button.dataset.orderAction = offset;
        row.append(button);
      }
      row.dataset.appSetting = id;
      return row;
    });
    settings.replaceChildren(...rows);
    if (focusId) {
      const row = settings.querySelector(`[data-app-setting="${focusId}"]`);
      const control = row.querySelector(`[data-order-action="${direction}"]:enabled`) ?? row.querySelector("input");
      control.focus({preventScroll: true});
    }
  }

  document.getElementById("toolkit-preferences").addEventListener("kulinna:settings-open", () => {
    pending = structuredClone(preferences);
    renderSettings();
  });
  document.getElementById("toolkit-preferences-form").addEventListener("submit", () => {
    preferences = pending;
    try { localStorage.setItem("kulinna.toolkit.app-bar", JSON.stringify(preferences)); }
    catch { e4("Die App-Leiste gilt für dieses Fenster."); }
    update();
  }, {capture: true});
  window.addEventListener("storage", event => {
    if (event.key !== "kulinna.toolkit.app-bar") return;
    preferences = read();
    update();
  });
  document.addEventListener("kulinna:documents", update);
  document.addEventListener("kulinna:workspace-changed", update);
  document.addEventListener("kulinna:overview", update);
  document.getElementById("home-settings-open").addEventListener("click", () => document.getElementById("toolkit-options").click());
  update();
  return function afterClosing(workspace) {
    if (current() === workspace && !preferences.pinned.includes(workspace) && !apps[workspace].documents().length) {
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
  const content = Po("div", "", "saved-preview-content");
  const status = Po("p", "Vorschau wird geladen …");
  status.setAttribute("role", "status");
  const download = Po("button", "Datei herunterladen");
  download.type = "button";
  download.onclick = () => Jf(record.blob, record.filename);
  dialog.append(header, status, content, download);
  document.body.append(dialog);
  const controller = new AbortController();
  let url;
  dialog.addEventListener("close", () => {
    controller.abort();
    if (url) URL.revokeObjectURL(url);
    dialog.remove();
  }, {once: true});
  dialog.showModal();
  try {
    if (record.workspace === "invoice") {
      const snapshot = JSON.parse(await record.blob.text());
      content.append(Po("p", snapshot.form?.recipientName || "Rechnungsentwurf"));
    } else if (record.workspace !== "external") {
      await HGt(record, content, controller.signal);
    } else if (/\.(?:jpe?g|png|gif|webp|avif|bmp)$/i.test(record.filename)) {
      const image = Po("img");
      image.alt = record.filename;
      url = URL.createObjectURL(record.blob);
      image.src = url;
      await image.decode();
      content.append(image);
    } else if (/\.(?:txt|md|csv|log|ini|json|xml|svg|html?|css|js|ts|yaml|yml)$/i.test(record.filename)) {
      content.append(Po("pre", await record.blob.slice(0, 32000).text()));
    }
    status.textContent = content.childNodes.length ? "" : "Für dieses Dateiformat ist ein Download verfügbar.";
  } catch {
    if (!controller.signal.aborted) status.textContent = "Die Vorschau konnte nicht geladen werden.";
  }
}

async function toolkitMoveToTrash(record) {
  const key = toolkitTrashPrefix + record.id;
  await dr([
    {table: "decks", key, value: {record, deletedAt: Date.now()}},
    {table: "documents", key: record.id},
  ]);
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
    const rows = recent.map(({record, deletedAt}) => {
      const row = Po("li", "", "home-document");
      row.dataset.id = record.id;
      const caption = Po("span", "", "home-document-name");
      caption.append(Po("strong", record.title), Po("small", "Wiederherstellbar bis " + IG.format(deletedAt + toolkitTrashLifetime)));
      row.append(caption);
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
        const key = toolkitTrashPrefix + record.id;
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
      action("trash-2", "Endgültig löschen", async () => {
        if (!await Kt("Datei endgültig löschen", [{message: "„" + record.title + "“ wird aus dem Papierkorb entfernt."}], "Endgültig löschen")) return;
        await dr([{table: "decks", key: toolkitTrashPrefix + record.id}]);
        await toolkitUpdateTrash();
      });
      return row;
    });
    list.replaceChildren(...(rows.length ? rows : [Po("li", "Der Papierkorb ist leer.", "home-list-empty")]));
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

async function toolkitSaveClosedDocument(record, app) {
  const file = await (app.sessionData?.(record.id) ?? app.documentFile(record.id));
  const blob = file instanceof Blob ? file : await app.documentFile(record.id);
  if (!(blob instanceof Blob)) throw new Error("Das Dokument konnte nicht lokal gespeichert werden.");
  const archived = (await Br("documents")).find(item => item.documentId === record.id && item.workspace === record.workspace);
  const id = archived?.id ?? $e();
  await dr([{table: "documents", key: id, value: {
    ...archived, id, documentId: record.id, workspace: record.workspace, title: record.title,
    filename: blob.name, blob, modified: Date.now(),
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

function toolkitCloseDocument(record, apps, anchor) {
  if (record.nativeWindow) {
    a7e(record, apps);
    return;
  }
  const app = apps[record.workspace];
  const live = app?.documents().find(item => item.id === record.id);
  if (!live) return;
  const key = toolkitDocumentKey(record.workspace, record.id);
  const empty = toolkitIsEmptyNewDocument(record, app) || !!app.isEmpty?.(record.id);
  async function finish(action) {
    if (toolkitClosing.has(key)) return;
    toolkitClosing.add(key);
    try {
      if (action === "save") {
        if (app.saveLocal) await app.saveLocal(record.id);
        else await toolkitSaveClosedDocument(record, app);
      }
      if (await app.closeDocument(record.id, {transferred: true, discardChanges: action === "discard"}) === false) return;
      toolkitNewDocuments.delete(key);
      toolkitAfterClosing?.(record.workspace);
      hk();
    } catch (error) { e4("Das Dokument konnte nicht geschlossen werden. " + error.message); }
    finally { toolkitClosing.delete(key); }
  }
  if (!live.dirty || empty) {
    finish(empty || app.saveLocal ? "discard" : "save");
    return;
  }
  const trigger = anchor?.isConnected ? anchor : document.getElementById("workspace-title");
  const box = trigger.getBoundingClientRect();
  sd({x: box.left, y: box.bottom, anchor: trigger, items: [
    {icon: "save", label: "Speichern", action: () => finish("save")},
    {icon: "undo-2", label: "Änderungen verwerfen", action: () => finish("discard")},
  ]});
}
