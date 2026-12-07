const toolkitDocumentsCollator = new Intl.Collator("de", {numeric: true, sensitivity: "base"});
let toolkitDocumentsExplorer;

function toolkitDocumentsFolders(entries) {
  const folders = new Map(entries.filter(entry => entry?.kind === "folder" && typeof entry.id === "string" && entry.id && typeof entry.name === "string")
    .map(entry => [entry.id, {...entry}]));
  const resolved = new Set([""]);
  for (const folder of folders.values()) {
    if (!folders.has(folder.parent)) folder.parent = "";
  }
  for (const folder of folders.values()) {
    const path = new Set();
    let next = folder;
    while (next && !resolved.has(next.id)) {
      path.add(next.id);
      if (path.has(next.parent)) { next.parent = ""; break; }
      next = folders.get(next.parent);
    }
    for (const id of path) resolved.add(id);
  }
  return folders;
}

function toolkitDocumentsFolderPath(folders, id) {
  const path = [];
  for (let folder = folders.get(id); folder; folder = folders.get(folder.parent)) path.push(folder);
  return path.reverse();
}

function toolkitDocumentsFolderOrder(folders) {
  const siblings = new Map();
  for (const folder of folders.values()) {
    if (!siblings.has(folder.parent)) siblings.set(folder.parent, []);
    siblings.get(folder.parent).push(folder);
  }
  for (const group of siblings.values()) group.sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || toolkitDocumentsCollator.compare(a.name, b.name));
  const ordered = [];
  const stack = [...(siblings.get("") ?? [])].reverse().map(folder => [folder, 0]);
  while (stack.length) {
    const [folder, depth] = stack.pop();
    ordered.push({folder, depth});
    for (const child of [...(siblings.get(folder.id) ?? [])].reverse()) stack.push([child, depth + 1]);
  }
  return ordered;
}

function toolkitDocumentsFolderName(value) {
  const name = value?.trim().normalize("NFC");
  if (!name || name === "." || name === ".." || /[/\\\u0000-\u001f]/u.test(name)) {
    throw new Error("Gib einen Ordnernamen ohne Schrägstriche ein.");
  }
  return name;
}

async function toolkitDocumentsMutate(change) {
  const db = await Kv();
  await new Promise((resolve, reject) => {
    const tx = db.transaction("documents", "readwrite");
    const store = tx.objectStore("documents");
    const lookup = store.getAll();
    let failure;
    tx.oncomplete = resolve;
    tx.onabort = tx.onerror = () => reject(failure ?? tx.error ?? new Error("Die lokale Ablage konnte nicht geändert werden."));
    lookup.onsuccess = () => {
      try {
        const entries = lookup.result;
        for (const [id, value] of change(entries, toolkitDocumentsFolders(entries))) {
          if (value) store.put(value, id);
          else store.delete(id);
        }
      } catch (error) {
        failure = error;
        tx.abort();
      }
    };
  });
  document.dispatchEvent(new Event("kulinna:archive-changed"));
}

function toolkitDocumentsControl(text, icon, click, iconOnly = false) {
  const button = Po("button", "", iconOnly ? "toolkit-icon-only" : "");
  button.type = "button";
  if (icon) button.append(kv(icon));
  if (!iconOnly) button.append(document.createTextNode(text));
  else {
    button.setAttribute("aria-label", text);
    button.title = text;
  }
  button.addEventListener("click", click);
  return button;
}

function toolkitDocumentsDialog(title, trigger) {
  const dialog = Po("dialog", "", "toolkit-dialog toolkit-documents-dialog");
  const head = Po("header");
  const heading = Po("h2", title);
  heading.id = "toolkit-documents-dialog-" + $e();
  dialog.setAttribute("aria-labelledby", heading.id);
  const close = toolkitDocumentsControl("Schließen", "x", () => dialog.close(), true);
  head.append(heading, close);
  dialog.append(head);
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (dialog.returnValue !== "selected" && trigger?.isConnected) trigger.focus({preventScroll: true});
  }, {once: true});
  document.body.append(dialog);
  return dialog;
}

function toolkitInstallDocumentsExplorer(host, {render, status, clearSearch, openFile}) {
  const rootName = "Lokal abgelegt";
  const breadcrumb = Po("nav", "", "toolkit-documents-breadcrumb");
  breadcrumb.setAttribute("aria-label", "Ordnerpfad");
  const actions = Po("div", "", "toolkit-documents-folder-actions");
  const listing = Po("ul", "", "toolkit-documents-folder-list");
  listing.setAttribute("aria-label", "Unterordner");
  const sort = Po("select");
  sort.setAttribute("aria-label", "Dateien sortieren");
  sort.append(new Option("Neueste zuerst", "recent"), new Option("Älteste zuerst", "oldest"), new Option("Name A–Z", "title"));
  sort.value = vr("archive.sort.home", "recent");
  sort.onchange = () => { Cr("archive.sort.home", sort.value); render(); };
  let folders = new Map(), files = [], folder = vr("archive.folder.home", "") || "";
  let ready = false;

  function run(action) {
    return async () => { try { await action(); } catch (error) { status(error.message); } };
  }
  function pathName(id) {
    return toolkitDocumentsFolderPath(folders, id).map(item => item.name).join(" / ");
  }
  function select(id, focus = false) {
    folder = folders.has(id) ? id : "";
    Cr("archive.folder.home", folder);
    clearSearch();
    render();
    if (focus) {
      breadcrumb.scrollLeft = breadcrumb.scrollWidth;
      breadcrumb.querySelector('[aria-current="location"]')?.focus({preventScroll: true});
    }
  }
  function tree(trigger) {
    const dialog = toolkitDocumentsDialog("Ordner", trigger);
    const list = Po("ul", "", "toolkit-documents-tree");
    for (const {folder: entry, depth} of [{folder: {id: "", name: rootName}, depth: 0}, ...toolkitDocumentsFolderOrder(folders)]) {
      const item = Po("li");
      const button = toolkitDocumentsControl(entry.name, entry.project ? "folder-kanban" : "folder", () => {
        dialog.close("selected");
        select(entry.id, true);
      });
      button.style.setProperty("--depth", Math.min(depth, 9));
      if (entry.id === folder) button.setAttribute("aria-current", "location");
      item.append(button);
      list.append(item);
    }
    list.addEventListener("keydown", event => {
      const buttons = [...list.querySelectorAll("button")];
      const index = buttons.indexOf(document.activeElement);
      const to = {ArrowDown: Math.min(buttons.length - 1, index + 1), ArrowUp: Math.max(0, index - 1), Home: 0, End: buttons.length - 1}[event.key];
      if (to === undefined) return;
      event.preventDefault();
      buttons[to]?.focus();
    });
    dialog.append(list);
    dialog.showModal();
    list.querySelector('[aria-current="location"]')?.focus();
  }
  function checkName(latest, name, parent, ignore) {
    if (parent && !latest.has(parent)) throw new Error("Der Zielordner wurde inzwischen entfernt.");
    if ([...latest.values()].some(entry => entry.id !== ignore && entry.parent === parent && toolkitDocumentsCollator.compare(entry.name, name) === 0)) {
      throw new Error("In diesem Ordner gibt es den Namen bereits.");
    }
  }
  async function create(project) {
    const parent = folder;
    const input = await Kt(project ? "Projekt anlegen" : "Ordner anlegen", [
      {name: "name", label: project ? "Projektname" : "Ordnername", required: true, maxLength: 80},
    ], "Anlegen");
    if (!input) return;
    const name = toolkitDocumentsFolderName(input.name);
    const id = $e();
    await toolkitDocumentsMutate((entries, latest) => {
      checkName(latest, name, parent);
      return [[id, {id, kind: "folder", name, parent, position: Date.now(), ...(project && {project})}]];
    });
    folders.set(id, {id, kind: "folder", name, parent, project});
    select(id, true);
    status(project ? "Projekt angelegt." : "Ordner angelegt.");
  }
  async function rename(id) {
    const entry = folders.get(id);
    if (!entry) return;
    const input = await Kt(entry.project ? "Projekt umbenennen" : "Ordner umbenennen", [
      {name: "name", label: "Name", value: entry.name, required: true, maxLength: 80},
    ], "Umbenennen");
    if (!input) return;
    const name = toolkitDocumentsFolderName(input.name);
    await toolkitDocumentsMutate((entries, latest) => {
      const previous = latest.get(id);
      if (!previous) throw new Error("Der Ordner wurde inzwischen entfernt.");
      checkName(latest, name, previous.parent, id);
      return [[id, {...previous, name}]];
    });
  }
  function targets(exclude) {
    return [{label: rootName, value: ""}, ...toolkitDocumentsFolderOrder(folders)
      .filter(({folder: entry}) => !exclude || !toolkitDocumentsFolderPath(folders, entry.id).some(ancestor => ancestor.id === exclude))
      .map(({folder: entry}) => ({label: pathName(entry.id), value: entry.id}))];
  }
  async function moveFile(record, to) {
    if (to === undefined) {
      const input = await Kt("Datei verschieben", [{name: "folder", label: "Zielordner", value: record.folder ?? "", options: targets()}], "Verschieben");
      if (!input) return;
      to = input.folder;
    }
    await toolkitDocumentsMutate((entries, latest) => {
      const previous = entries.find(entry => entry.id === record.id && entry.blob instanceof Blob);
      if (!previous) throw new Error("Die Datei ist inzwischen nicht mehr in der Ablage.");
      if (to && !latest.has(to)) throw new Error("Der Zielordner wurde inzwischen entfernt.");
      return previous.folder === to ? [] : [[previous.id, {...previous, folder: to}]];
    });
    status("Datei verschoben.");
  }
  async function moveFolder(id) {
    const entry = folders.get(id);
    if (!entry) return;
    const input = await Kt("Ordner verschieben", [{name: "folder", label: "Zielordner", value: entry.parent, options: targets(id)}], "Verschieben");
    if (!input) return;
    await toolkitDocumentsMutate((entries, latest) => {
      const previous = latest.get(id);
      if (!previous) throw new Error("Der Ordner wurde inzwischen entfernt.");
      const parent = input.folder;
      if (toolkitDocumentsFolderPath(latest, parent).some(ancestor => ancestor.id === id)) throw new Error("Wähle einen Zielordner außerhalb dieses Ordners.");
      checkName(latest, previous.name, parent, id);
      return [[id, {...previous, parent, position: Date.now()}]];
    });
  }
  async function reorder(id, direction) {
    await toolkitDocumentsMutate((entries, latest) => {
      const siblings = toolkitDocumentsFolderOrder(latest).map(item => item.folder).filter(entry => entry.parent === latest.get(id)?.parent);
      const from = siblings.findIndex(entry => entry.id === id);
      const to = from + direction;
      if (from < 0 || !siblings[to]) return [];
      [siblings[from], siblings[to]] = [siblings[to], siblings[from]];
      return siblings.map((entry, position) => [entry.id, {...entry, position}]);
    });
  }
  async function dissolve(id) {
    const entry = folders.get(id);
    if (!entry || !await Kt("Ordner auflösen", [{message: "Dateien und Unterordner werden eine Ebene nach oben verschoben."}], "Auflösen")) return;
    await toolkitDocumentsMutate((entries, latest) => {
      const current = latest.get(id);
      if (!current) throw new Error("Der Ordner wurde inzwischen entfernt.");
      const parent = current.parent;
      const occupied = [...latest.values()].filter(item => item.parent === parent && item.id !== id).map(item => item.name);
      const changes = [[id, null]];
      for (const child of entries) {
        if (child.kind === "folder" && latest.get(child.id)?.parent === id) {
          let name = child.name;
          let count = 2;
          while (occupied.some(value => toolkitDocumentsCollator.compare(value, name) === 0)) name = `${child.name} (${count++})`;
          occupied.push(name);
          changes.push([child.id, {...child, name, parent}]);
        } else if (child.blob instanceof Blob && child.folder === id) changes.push([child.id, {...child, folder: parent}]);
      }
      return changes;
    });
    if (folder === id) select(entry.parent, true);
  }
  async function setRelation(source, target, connected) {
    await toolkitDocumentsMutate(entries => {
      const pair = [source, target].map(id => entries.find(entry => entry.id === id && entry.blob instanceof Blob));
      if (source === target || pair.some(entry => !entry)) throw new Error("Eine der Dateien fehlt inzwischen in der Ablage.");
      return pair.map((entry, index) => {
        const related = new Set(Array.isArray(entry.related) ? entry.related : []);
        const peer = pair[1 - index].id;
        if (connected) related.add(peer);
        else related.delete(peer);
        return [entry.id, {...entry, related: [...related]}];
      });
    });
  }
  async function relations(record, trigger) {
    const dialog = toolkitDocumentsDialog("Verknüpfte Dateien", trigger);
    const list = Po("ul", "", "toolkit-documents-relations");
    const controls = Po("div", "", "toolkit-documents-relation-controls");
    const select = Po("select");
    select.setAttribute("aria-label", "Datei zum Verknüpfen auswählen");
    const feedback = Po("p");
    feedback.setAttribute("role", "status");
    async function refresh() {
      const entries = await Br("documents");
      const source = entries.find(entry => entry.id === record.id);
      if (!source) throw new Error("Die Datei ist inzwischen nicht mehr in der Ablage.");
      const candidates = toolkitHomeArchiveRecords(entries, Ls).filter(entry => entry.id !== source.id);
      const related = new Set(Array.isArray(source.related) ? source.related : []);
      const linked = candidates.filter(entry => related.has(entry.id));
      select.replaceChildren(new Option("Datei auswählen", ""), ...candidates.filter(entry => !related.has(entry.id)).map(entry =>
        new Option([pathName(entry.folder), toolkitHomeName(entry, true)].filter(Boolean).join(" / "), entry.id)));
      add.disabled = true;
      list.replaceChildren(...linked.map(entry => {
        const row = Po("li");
        const name = toolkitHomeName(entry, true);
        row.append(toolkitDocumentsControl(name, "file", () => {
          dialog.close("selected");
          void run(() => openFile(entry))();
        }), toolkitDocumentsControl("Verknüpfung lösen · " + name, "unlink", () => change(entry.id, false), true));
        return row;
      }));
      if (!list.children.length) list.append(Po("li", "Keine Dateien verknüpft."));
    }
    async function change(id, linked) {
      try {
        await setRelation(record.id, id, linked);
        await refresh();
        feedback.textContent = linked ? "Dateien verknüpft." : "Verknüpfung gelöst.";
      } catch (error) { feedback.textContent = error.message; }
    }
    const add = toolkitDocumentsControl("Verknüpfen", "link", () => change(select.value, true));
    select.onchange = () => { add.disabled = !select.value; };
    controls.append(select, add);
    dialog.append(list, controls, feedback);
    dialog.showModal();
    try { await refresh(); } catch (error) { feedback.textContent = error.message; }
  }
  function dropTarget(node, id) {
    node.addEventListener("dragover", event => {
      if (!event.dataTransfer.types.includes("application/x-kulinna-archive-entry")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      node.dataset.documentDrop = "true";
    });
    node.addEventListener("dragleave", () => { delete node.dataset.documentDrop; });
    node.addEventListener("drop", event => {
      delete node.dataset.documentDrop;
      const record = files.find(item => item.id === event.dataTransfer.getData("application/x-kulinna-archive-entry"));
      if (!record) return;
      event.preventDefault();
      event.stopPropagation();
      void run(() => moveFile(record, id))();
    });
  }
  function menu(trigger, id, event) {
    const bounds = trigger.getBoundingClientRect();
    const point = [event?.clientX || bounds.left, event?.clientY || bounds.bottom];
    const items = [];
    if (id) {
      items.push({icon: "pencil", label: "Umbenennen", action: run(() => rename(id))},
        {icon: "folder-input", label: "Ordner verschieben", action: run(() => moveFolder(id))},
        {icon: "arrow-up", label: "Nach oben", action: run(() => reorder(id, -1))},
        {icon: "arrow-down", label: "Nach unten", action: run(() => reorder(id, 1))},
        {icon: "folder-x", label: "Ordner auflösen", action: run(() => dissolve(id))});
    } else {
      items.push({icon: "folder-kanban", label: "Projekt anlegen", action: run(() => create(true))});
      if (typeof toolkitCanTrackLinkedFiles === "function" && toolkitCanTrackLinkedFiles()) {
        items.push({icon: "folder-search", label: "Ordner zur Dateiverfolgung hinzufügen", action: run(toolkitSelectTrackingFolder)});
      }
      if (typeof toolkitCanTrackLinkedFiles === "function" && toolkitCanTrackLinkedFiles() && typeof toolkitManageTrackingFolders === "function") {
        items.push({icon: "link", label: "Verknüpfte Ordner verwalten", action: run(toolkitManageTrackingFolders)});
      }
    }
    sd({x: point[0], y: point[1], anchor: trigger, items});
  }
  function renderFolders(query = "") {
    const oldFocus = document.activeElement?.dataset.documentsFolderFocus;
    const trail = [{id: "", name: rootName}, ...toolkitDocumentsFolderPath(folders, folder)];
    breadcrumb.replaceChildren(...trail.map(entry => {
      const button = toolkitDocumentsControl(entry.name, entry.id ? null : "folder", () => select(entry.id, true));
      button.dataset.documentsFolderFocus = "crumb:" + entry.id;
      if (entry.id === folder) button.setAttribute("aria-current", "location");
      dropTarget(button, entry.id);
      return button;
    }));
    const search = query.trim().toLocaleLowerCase("de");
    const visible = toolkitDocumentsFolderOrder(folders).map(item => item.folder).filter(entry => search
      ? entry.name.toLocaleLowerCase("de").includes(search) : entry.parent === folder);
    listing.replaceChildren(...visible.map(entry => {
      const item = Po("li");
      const open = toolkitDocumentsControl(search ? pathName(entry.id) : entry.name, entry.project ? "folder-kanban" : "folder", () => select(entry.id, true));
      open.title = pathName(entry.id);
      open.dataset.documentsFolderFocus = "folder:" + entry.id;
      if (entry.project) open.setAttribute("aria-label", "Projekt · " + entry.name);
      open.addEventListener("contextmenu", event => { event.preventDefault(); menu(open, entry.id, event); });
      open.addEventListener("keydown", event => {
        if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") { event.preventDefault(); menu(open, entry.id); }
      });
      const options = toolkitDocumentsControl("Optionen · " + entry.name, "ellipsis", () => menu(options, entry.id), true);
      options.setAttribute("aria-haspopup", "menu");
      options.dataset.documentsFolderFocus = "menu:" + entry.id;
      if (entry.project) item.dataset.project = "true";
      item.append(open, options);
      dropTarget(item, entry.id);
      return item;
    }));
    listing.hidden = !visible.length;
    if (oldFocus) [...host.querySelectorAll("[data-documents-folder-focus]")]
      .find(button => button.dataset.documentsFolderFocus === oldFocus)?.focus({preventScroll: true});
  }
  const browse = toolkitDocumentsControl("Ordnerbaum öffnen", "list-tree", () => tree(browse), true);
  const createFolder = toolkitDocumentsControl("Ordner anlegen", "folder-plus", run(() => create(false)), true);
  const more = toolkitDocumentsControl("Ablageoptionen", "ellipsis", () => menu(more, ""), true);
  more.setAttribute("aria-haspopup", "menu");
  actions.append(browse, createFolder, more, sort);
  host.replaceChildren(breadcrumb, actions);
  host.after(listing);
  host.classList.add("toolkit-documents-folders");
  toolkitDocumentsExplorer = {
    update(entries, records) {
      folders = toolkitDocumentsFolders(entries);
      files = records;
      if (!folders.has(folder)) folder = "";
      ready = true;
    },
    records(records, search) {
      renderFolders(search);
      const filtered = search.trim() ? records : records.filter(record => (folders.has(record.folder) ? record.folder : "") === folder);
      return MG(filtered, "", sort.value);
    },
    get folder() { return ready ? folder : ""; },
    get files() { return files; },
    get folders() { return folders; },
    pathName,
    move: moveFile,
    fileItems(record, trigger) {
      const count = Array.isArray(record.related) ? files.filter(entry => record.related.includes(entry.id)).length : 0;
      return [{icon: "link", label: count ? `Verknüpfte Dateien (${count})` : "Dateien verknüpfen",
        action: run(() => relations(record, trigger))}];
    },
    makeDraggable(main, record) {
      main.draggable = true;
      main.addEventListener("dragstart", event => {
        event.dataTransfer.setData("application/x-kulinna-archive-entry", record.id);
        event.dataTransfer.effectAllowed = "move";
      });
    },
  };
  return toolkitDocumentsExplorer;
}
