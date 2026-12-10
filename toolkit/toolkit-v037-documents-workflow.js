const toolkitDocumentsCollator = new Intl.Collator("de", {numeric: true, sensitivity: "base"});
const toolkitDocumentsExplorerViews = [
  {id: "tree", label: "Baum", icon: "list-tree", description: "Projekte, Ordner und Dateien"},
  {id: "projects", label: "Projekte", icon: "folder-kanban", description: "Projekte und weitere Ablage"},
  {id: "folders", label: "Ordner", icon: "folders", description: "Unterordner der aktuellen Ebene"},
];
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

async function toolkitMoveCatalogEntry(record, to) {
  if (to === undefined) {
    const folders = toolkitDocumentsFolders(await Br("documents"));
    const options = [{label:"Ohne Ordner",value:""}, ...toolkitDocumentsFolderOrder(folders).map(({folder}) =>
      ({label:toolkitDocumentsFolderPath(folders,folder.id).map(entry => entry.name).join(" / "),value:folder.id}))];
    if (options.length === 1) throw new Error("Lege in Documents zuerst einen Ordner an.");
    const choice = await Kt("In Documents verschieben", [
      {name:"folder",label:"Zielordner",value:folders.has(record.folder) ? record.folder : "",options},
    ], "Verschieben");
    if (!choice) return null;
    to = choice.folder;
  }
  let folder;
  await toolkitDocumentsMutate((entries, folders) => {
    const entry = entries.find(item => item.id === record.id && item.kind !== "folder");
    if (!entry || !(entry.blob instanceof Blob || entry.nativeFileId || entry.browserFileHandle))
      throw new Error("Die Datei ist nicht mehr in der Ablage.");
    if (to && !folders.has(to)) throw new Error("Der Zielordner wurde inzwischen entfernt.");
    folder = toolkitDocumentsFolderPath(folders,to).map(item => item.name).join(" / ");
    return (entry.folder ?? "") === to ? [] : [[entry.id,{...entry,folder:to}]];
  });
  return folder || "Ohne Ordner";
}

function toolkitDocumentsControl(text, icon, click, iconOnly = false) {
  const button = Po("button", "", iconOnly ? "toolkit-icon-only" : "");
  button.type = "button";
  if (icon) button.append(kv(icon));
  if (!iconOnly) button.append(Po("span", text, "toolkit-documents-control-label"));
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

function toolkitDocumentsTree(container, {label, expanded = [""], onExpand, onFolder, onFile, onOptions, onDrop, onDrag, selection} = {}) {
  const list = Po("ul", "", "toolkit-documents-tree");
  list.setAttribute("role", "tree");
  list.setAttribute("aria-label", label);
  list.addEventListener("focusin", event => {
    if (!event.target.dataset.treeKey) return;
    for (const button of list.querySelectorAll("[data-tree-key]")) button.tabIndex = button === event.target ? 0 : -1;
  });
  container.append(list);
  const open = new Set(expanded);
  let snapshot;

  function reveal(path) {
    for (const id of path) open.add(id);
  }
  function toggle(entry) {
    if (open.has(entry.id)) open.delete(entry.id);
    else open.add(entry.id);
    onExpand?.([...open]);
    draw(snapshot);
  }
  function draw(data) {
    snapshot = data;
    const {folders, files, current = "", filter = false, mode = "tree"} = data;
    const isTree = mode === "tree";
    const folderView = mode === "folders";
    list.dataset.treeLayout = mode;
    const previous = list.contains(document.activeElement) ? document.activeElement.dataset.treeFocus : null;
    const parents = new Map(), branches = new Map([["", {folder: {id: "", name: "Lokal"}, folders: [], files: []}]]);
    const reachable = filter ? new Set(files.flatMap(record => toolkitDocumentsFolderPath(folders, record.folder).map(folder => folder.id))) : null;
    for (const {folder, depth} of toolkitDocumentsFolderOrder(folders)) {
      if (reachable && !reachable.has(folder.id)) continue;
      const branch = {folder, folders: [], files: [], depth: depth + 1};
      branches.set(folder.id, branch);
      branches.get(folder.parent).folders.push(branch);
      parents.set("folder:" + folder.id, "folder:" + folder.parent);
    }
    for (const file of [...files].sort((a, b) => toolkitDocumentsCollator.compare(toolkitHomeName(a, true), toolkitHomeName(b, true)))) {
      const parent = branches.get(file.folder) ?? branches.get("");
      parent.files.push(file);
      parents.set("file:" + file.id, "folder:" + parent.folder.id);
    }
    const root = branches.get("");
    const activePath = toolkitDocumentsFolderPath(folders, current);
    const currentProject = activePath.findLast(folder => folder.project);
    const marked = mode === "projects" ? currentProject?.id ?? activePath[0]?.id ?? "" : current;

    function subtree(branch) {
      const ids = [], pending = [branch];
      while (pending.length) {
        const node = pending.pop();
        ids.push(...node.files.map(file => file.id));
        pending.push(...node.folders);
      }
      return ids;
    }
    function check(ids, name, key) {
      const input = Po("input");
      input.type = "checkbox";
      input.setAttribute("aria-label", name);
      input.dataset.treeFocus = "checkbox:" + key;
      const count = ids.filter(selection.includes).length;
      input.checked = count > 0 && count === ids.length;
      input.indeterminate = count > 0 && count < ids.length;
      input.disabled = selection.busy() || !ids.length;
      input.onchange = () => selection.change(ids, input.checked);
      return input;
    }
    function bind(item, key, title, action, icon, depth, ancestors, last) {
      const row = Po("div", "", "toolkit-documents-tree-row");
      row.style.setProperty("--depth", Math.min(depth, 6));
      if (depth && (isTree || folderView)) {
        const structure = Po("span", "", "toolkit-documents-branches");
        structure.setAttribute("aria-hidden", "true");
        const visibleAncestors = ancestors.slice(0, 5);
        for (const [level, continues] of visibleAncestors.entries()) {
          if (!continues) continue;
          const rail = Po("i", "", "toolkit-documents-branch-rail");
          rail.style.setProperty("--rail", level);
          structure.append(rail);
        }
        const elbow = Po("i", "", "toolkit-documents-branch-elbow");
        elbow.style.setProperty("--rail", Math.min(depth - 1, 5));
        elbow.toggleAttribute("data-last", last);
        structure.append(elbow);
        row.append(structure);
      }
      const button = toolkitDocumentsControl(title, icon, action);
      button.classList.add("toolkit-documents-tree-name");
      button.setAttribute("role", "treeitem");
      button.setAttribute("aria-level", String(depth + 1));
      button.dataset.treeKey = key;
      button.dataset.treeFocus = key;
      button.title = title;
      button.tabIndex = -1;
      if (previous === key || !previous && key === "folder:" + marked) button.tabIndex = 0;
      item.setAttribute("role", "none");
      item.append(row);
      return {row, button};
    }
    const nodes = [], renderState = new Map();
    const atLevel = branch => ({branch, depth: 0, ancestors:[], last:true});
    let rows = [atLevel(root)];
    if (mode === "projects") {
      const projects = [...branches.values()].filter(branch => branch.folder.project);
      rows = [
        {heading: "Projekte"}, ...(projects.length ? projects.map(atLevel) : [{hint: "Noch keine Projekte."}]),
        {heading: "Weitere Ablage"}, atLevel(root), ...root.folders.filter(branch => !branch.folder.project).map(atLevel),
      ];
    } else if (folderView) {
      rows = [atLevel(branches.get(current) ?? root)];
    }
    const pending = rows.reverse();
    while (pending.length) {
      const {branch, file, depth, ancestors, last, heading, hint} = pending.pop();
      const item = Po("li");
      if (heading || hint) {
        item.className = heading ? "toolkit-documents-view-group" : "toolkit-documents-tree-empty";
        item.setAttribute("role", "presentation");
        item.textContent = heading || hint;
        nodes.push(item);
        continue;
      }
      if (file) {
        item.classList.add("toolkit-documents-tree-file");
        const name = toolkitHomeName(file, true);
        const icon = $k[file.workspace]?.icon || "file";
        const activate = () => selection ? selection.change([file.id], !selection.includes(file.id)) : onFile?.(file);
        const {row, button} = bind(item, "file:" + file.id, name, activate, icon, depth, ancestors, last);
        if (selection) {
          const box = check([file.id], "Für ZIP auswählen · " + name, "file:" + file.id);
          button.setAttribute("aria-selected", String(box.checked));
          row.append(box, button);
          if (box.checked) {
            const rename = Po("input", "", "toolkit-documents-tree-rename");
            rename.type = "text";
            rename.maxLength = 170;
            rename.value = selection.name(file.id);
            rename.placeholder = name;
            rename.setAttribute("aria-label", "Dateiname im ZIP · " + name);
            rename.dataset.treeFocus = "rename:" + file.id;
            rename.disabled = selection.busy();
            rename.oninput = () => selection.rename(file.id, rename.value);
            row.append(rename);
          }
        } else {
          row.append(button);
          onDrag?.(button, file);
          if (onOptions) {
            const more = toolkitDocumentsControl("Optionen · " + name, "ellipsis", event => onOptions(more, file, event), true);
            more.setAttribute("aria-haspopup", "menu");
            row.append(more);
            button.addEventListener("contextmenu", event => onOptions(button, file, event));
          }
        }
      } else {
        const entry = branch.folder;
        const expandable = (isTree || folderView) && (branch.folders.length > 0 || branch.files.length > 0);
        const opened = expandable && (isTree ? filter || open.has(entry.id) : depth === 0);
        const activate = () => {
          if (isTree && expandable && !filter) toggle(entry);
          if (!selection) onFolder?.(entry.id, isTree);
        };
        const {row, button} = bind(item, "folder:" + entry.id, entry.name, activate,
          entry.project ? "folder-kanban" : opened ? "folder-open" : "folder", depth, ancestors, last);
        if (!selection && marked === entry.id) button.setAttribute("aria-current", "location");
        if (expandable) button.setAttribute("aria-expanded", String(opened));
        if (mode === "projects" && entry.project && entry.parent) {
          const location = toolkitDocumentsFolderPath(folders, entry.parent).map(parent => parent.name).join(" / ");
          button.title = `${location} / ${entry.name}`;
          button.setAttribute("aria-label", `${entry.name} · ${location}`);
          button.querySelector(".toolkit-documents-control-label").append(Po("small", location, "toolkit-documents-mode-parent"));
        }
        if (selection) {
          const box = check(subtree(branch), "Ordner für ZIP auswählen · " + entry.name, "folder:" + entry.id);
          button.setAttribute("aria-selected", String(box.checked));
          row.append(box);
        }
        row.append(button);
        if (onOptions && entry.id) button.addEventListener("contextmenu", event => onOptions(button, entry, event));
        onDrop?.(row, entry.id);
        renderState.set(button.dataset.treeKey, {entry, expandable, opened, activate});
        if (opened) {
          const children = [...branch.folders.map(branch => ({branch})), ...branch.files.map(file => ({file}))];
          const nextAncestors = depth ? [...ancestors, !last] : [];
          for (let index = children.length - 1; index >= 0; index--) {
            pending.push({...children[index], depth: depth + 1, ancestors:nextAncestors, last:index === children.length - 1});
          }
        }
      }
      nodes.push(item);
    }
    list.replaceChildren(...nodes);
    const buttons = [...list.querySelectorAll("[data-tree-key]")];
    const focused = previous && [...list.querySelectorAll("[data-tree-focus]")].find(node => node.dataset.treeFocus === previous);
    if (!buttons.some(button => button.tabIndex === 0)) buttons[0]?.setAttribute("tabindex", "0");
    if (focused) focused.focus({preventScroll: true});
    list.onkeydown = event => {
      const button = event.target.closest("[data-tree-key]");
      if (!button) return;
      const key = button.dataset.treeKey;
      const state = renderState.get(key);
      const index = buttons.indexOf(button);
      const move = {ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: buttons.length - 1};
      if (Object.hasOwn(move, event.key)) {
        event.preventDefault();
        buttons[Math.max(0, Math.min(move[event.key], buttons.length - 1))]?.focus();
      } else if (event.key === "ArrowRight" && state?.expandable) {
        event.preventDefault();
        if (!state.opened && folderView) state.activate();
        else if (!state.opened) toggle(state.entry);
        else buttons[index + 1]?.focus();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (folderView && current && key === "folder:" + current) onFolder?.(folders.get(current)?.parent ?? "");
        else if (state?.expandable && state.opened && !filter) toggle(state.entry);
        else buttons.find(item => item.dataset.treeKey === parents.get(key))?.focus();
      } else if (onOptions && (event.key === "ContextMenu" || event.shiftKey && event.key === "F10")) {
        event.preventDefault();
        button.dispatchEvent(new MouseEvent("contextmenu", {bubbles: true}));
      }
    };
  }
  return {draw, reveal, list};
}

function toolkitInstallDocumentsExplorer(host, {render, status, clearSearch, openFile, activateLocal}) {
  const rootName = "Lokal";
  const sidebar = document.getElementById("home-documents-explorer");
  const sidebarActions = document.getElementById("home-documents-explorer-actions");
  const savedView = vr("archive.explorer-view.home", "tree");
  let viewIndex = Math.max(0, toolkitDocumentsExplorerViews.findIndex(view => view.id === savedView));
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
  function select(id, focus = false, keepTree = false) {
    folder = folders.has(id) ? id : "";
    Cr("archive.folder.home", folder);
    clearSearch();
    activateLocal();
    if (!keepTree) sidebarTree.reveal(["", ...toolkitDocumentsFolderPath(folders, folder).map(entry => entry.id)]);
    drawTree();
    render();
    if (focus) {
      breadcrumb.scrollLeft = breadcrumb.scrollWidth;
      breadcrumb.querySelector('[aria-current="location"]')?.focus({preventScroll: true});
    }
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
    const folder = await toolkitMoveCatalogEntry(record,to);
    if (folder) status("In Documents verschoben · " + folder);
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
      items.push({icon: "folder-kanban", label: "Projekt anlegen", action: run(() => create(true))},
        {icon: "archive", label: "Ablage sichern (.kdoc)", action: run(backup)});
      if (gy() && toolkitLinkedNativeSupported) {
        items.push({icon:"folder-open", label:"Toolkit-Ordner in Windows öffnen", action:run(() => qU("managed-documents-reveal"))});
      }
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
      if (entry.project) item.dataset.project = "true";
      item.append(open);
      dropTarget(item, entry.id);
      return item;
    }));
    listing.hidden = !visible.length;
    if (oldFocus) [...host.querySelectorAll("[data-documents-folder-focus]")]
      .find(button => button.dataset.documentsFolderFocus === oldFocus)?.focus({preventScroll: true});
  }
  async function backup() {
    const entries = await Br("documents");
    Jf(Y9e(entries), "Dokumentenverzeichnis.kdoc");
    status(`${entries.length} Einträge in der lokalen Ablage gesichert.`);
  }
  function sidebarOptions(trigger, record, event) {
    event?.preventDefault();
    if (!(record.blob instanceof Blob)) return menu(trigger, record.id, event);
    const box = trigger.getBoundingClientRect();
    const byPointer = event?.type === "contextmenu" && (event.clientX || event.clientY);
    sd({x: byPointer ? event.clientX : box.left, y: byPointer ? event.clientY : box.bottom, anchor: trigger, items: [
      {icon: "folder-open", label: "Öffnen", action: run(() => openFile(record))},
      toolkitShareFileItem(record, trigger), toolkitDocumentTrashItem(record, status),
      {icon: "folder", label: "Im Ordner anzeigen", action: () => {
        select(record.folder, false);
        document.getElementById("home-archived-documents").querySelector('[data-document-id="' + CSS.escape(record.id) + '"] .home-document-open')?.focus();
      }},
      {icon: "folder-input", label: "In Ordner verschieben", action: run(() => moveFile(record))},
      {icon: "package", label: "ZIP-Export", action: run(() => toolkitOpenDocumentsZip(toolkitDocumentsExplorer, trigger, [record.id]))},
    ]});
  }
  const storedExpanded = vr("archive.tree.home", [""]);
  const levelPath = Po("nav", "", "toolkit-documents-level-path");
  levelPath.setAttribute("aria-label", "Aktuelle Ordnerebene");
  const up = toolkitDocumentsControl("Übergeordneten Ordner öffnen", "arrow-up", () => browseFolder(folders.get(folder)?.parent ?? ""), true);
  const levelName = Po("span");
  levelName.setAttribute("aria-current", "location");
  levelPath.append(up, levelName);
  sidebar.append(levelPath);
  const sidebarTree = toolkitDocumentsTree(sidebar, {label: "Projekte, Ordner und Dateien",
    expanded: Array.isArray(storedExpanded) ? storedExpanded : [""], onExpand: ids => Cr("archive.tree.home", ids),
    onFolder: browseFolder, onFile: runFile => run(() => openFile(runFile))(), onOptions: sidebarOptions, onDrop: dropTarget,
    onDrag: (button, record) => toolkitDocumentsExplorer?.makeDraggable(button, record),
  });
  function browseFolder(id, keepTree = false) {
    const fromSidebar = sidebar.contains(document.activeElement);
    select(id, false, keepTree);
    if (fromSidebar && toolkitDocumentsExplorerViews[viewIndex].id === "folders") {
      (sidebarTree.list.querySelector('[role="treeitem"]') || (up.disabled ? cycle : up)).focus({preventScroll: true});
    }
  }
  function drawTree() {
    const view = toolkitDocumentsExplorerViews[viewIndex];
    sidebar.dataset.explorerView = view.id;
    sidebarTree.list.setAttribute("aria-label", view.description);
    levelPath.hidden = view.id !== "folders";
    const path = [rootName, pathName(folder)].filter(Boolean).join(" / ");
    levelName.textContent = path;
    levelName.title = path;
    up.disabled = !folder;
    sidebarTree.draw({folders, files: view.id === "projects" ? [] : files, current: folder, mode: view.id});
    const empty = sidebar.querySelector(".toolkit-documents-tree-empty");
    if (empty) empty.hidden = view.id !== "tree" || Boolean(folders.size || files.length);
  }
  function drawViewButton() {
    const view = toolkitDocumentsExplorerViews[viewIndex];
    const next = toolkitDocumentsExplorerViews[(viewIndex + 1) % toolkitDocumentsExplorerViews.length];
    cycle.replaceChildren(kv(view.icon), Po("span", view.label));
    cycle.title = `Ansicht: ${view.label}. Zu „${next.label}“ wechseln`;
    cycle.setAttribute("aria-label", cycle.title);
  }
  const cycle = toolkitDocumentsControl("Explorer-Ansicht wechseln", "list-tree", () => {
    viewIndex = (viewIndex + 1) % toolkitDocumentsExplorerViews.length;
    Cr("archive.explorer-view.home", toolkitDocumentsExplorerViews[viewIndex].id);
    drawViewButton();
    drawTree();
  });
  cycle.id = "home-documents-view-cycle";
  cycle.setAttribute("aria-controls", sidebar.id);
  drawViewButton();
  const createFolder = toolkitDocumentsControl("Ordner anlegen", "folder-plus", run(() => create(false)), true);
  const more = toolkitDocumentsControl("Ablageoptionen", "ellipsis", () => menu(more, ""), true);
  more.setAttribute("aria-haspopup", "menu");
  sidebarActions.prepend(cycle, createFolder, more);
  actions.append(sort);
  host.replaceChildren(breadcrumb, actions);
  host.after(listing);
  host.classList.add("toolkit-documents-folders");
  toolkitDocumentsExplorer = {
    update(entries, records) {
      folders = toolkitDocumentsFolders(entries);
      files = records;
      if (!folders.has(folder)) folder = "";
      if (!ready && folder) sidebarTree.reveal(["", ...toolkitDocumentsFolderPath(folders, folder).map(entry => entry.id)]);
      ready = true;
      drawTree();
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
