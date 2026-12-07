const toolkitPublishProfilePrefix = "documents-publish-profile:v1:";

function toolkitPublishSegment(value, fallback) {
  const reserved = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$)/iu;
  const name = Array.from(String(value ?? "").normalize("NFKC").replace(/[<>:"/\\|?*\p{Cc}]/gu, "-").trim())
    .slice(0, 170).join("").replace(/[. ]+$/u, "") || fallback;
  return reserved.test(name) ? "_" + name : name;
}

function toolkitPublishZipPlan(records, folders, names, retainFolders) {
  const children = new Map(), directoryNames = new Map();
  function unique(parent, preferred, file) {
    if (!children.has(parent)) children.set(parent, new Set());
    const used = children.get(parent);
    const dot = file ? preferred.lastIndexOf(".") : -1;
    const base = dot > 0 ? preferred.slice(0, dot) : preferred;
    const extension = dot > 0 ? preferred.slice(dot) : "";
    let candidate = preferred;
    let index = 2;
    while (used.has(candidate.toLocaleLowerCase("de"))) candidate = `${base} (${index++})${extension}`;
    used.add(candidate.toLocaleLowerCase("de"));
    return candidate;
  }
  function directory(id) {
    let path = "";
    if (!retainFolders) return path;
    for (const folder of toolkitDocumentsFolderPath(folders, id)) {
      if (!directoryNames.has(folder.id)) {
        const name = unique(path, toolkitPublishSegment(folder.name, "Ordner"), false);
        directoryNames.set(folder.id, path ? `${path}/${name}` : name);
      }
      path = directoryNames.get(folder.id);
    }
    return path;
  }
  const roots = records.map(record => directory(record.folder));
  return records.map((record, index) => {
    const root = roots[index];
    const original = toolkitPublishSegment(toolkitHomeName(record, true), "Datei");
    const custom = names.get(record.id)?.trim();
    const override = custom ? toolkitPublishSegment(custom, "Datei") : original;
    const fullName = unique(root, override, true);
    return {record, path: root ? `${root}/${fullName}` : fullName};
  });
}

async function toolkitPublishZip(plan, report, signal) {
  if (plan.length > 65535) throw new Error("Ein ZIP kann höchstens 65.535 Dateien enthalten.");
  const files = Object.create(null);
  const text = new TextEncoder();
  let length = 22;
  for (const [index, {record, path}] of plan.entries()) {
    signal.throwIfAborted();
    report(`Datei ${index + 1} von ${plan.length} wird geladen …`);
    const file = await toolkitArchivedDocumentFile(record);
    const nameSize = text.encode(path).length;
    length += file.size + 76 + 2 * nameSize;
    if (nameSize > 65535 || length >= 2 ** 32) throw new Error("Die Dateipfade oder die Gesamtgröße überschreiten das ZIP-Format.");
    const date = Number(file.lastModified) || Number(record.modified) || Date.now();
    const mtime = new Date(Math.min(Date.UTC(2107, 11, 31), Math.max(Date.UTC(1980, 0, 2), date)));
    files[path] = [new Uint8Array(await file.arrayBuffer()), {mtime, level: 0}];
  }
  signal.throwIfAborted();
  return new Blob([ap(files, {level: 0})], {type: "application/zip"});
}

async function toolkitOpenDocumentsPublish(explorer, trigger, selectedIds) {
  const [entries, saved] = await Promise.all([Br("documents"), xwe(toolkitPublishProfilePrefix)]);
  const folders = toolkitDocumentsFolders(entries);
  const records = toolkitHomeArchiveRecords(entries, Ls);
  const profiles = new Map(saved.filter(item => item?.id && Array.isArray(item.files)).map(item => [item.id, item]));
  const draft = toolkitDocumentsDialog("Publish als ZIP", trigger);
  const form = Po("form", "", "toolkit-publish-form");
  const toolbar = Po("div", "", "toolkit-publish-toolbar");
  const filename = Po("input");
  filename.type = "text";
  filename.required = true;
  filename.maxLength = 180;
  filename.value = explorer.pathName(explorer.folder).split(" / ").at(-1) || "Dokumente";
  const nameLabel = Po("label");
  nameLabel.append(Po("span", "ZIP-Dateiname"), filename);
  const profile = Po("select");
  const profileLabel = Po("label");
  profileLabel.append(Po("span", "Gespeicherte Projekte"), profile);
  const search = Po("input");
  search.type = "search";
  search.placeholder = "Archivdateien finden";
  search.setAttribute("aria-label", "Archivdateien finden");
  const hierarchy = Po("input");
  hierarchy.type = "checkbox";
  hierarchy.checked = true;
  const hierarchyLabel = Po("label", "", "toolkit-publish-checkbox");
  hierarchyLabel.append(hierarchy, document.createTextNode("Ordnerstruktur übernehmen"));
  const include = new Set(selectedIds ?? (explorer.folder ? records.filter(record =>
    toolkitDocumentsFolderPath(folders, record.folder).some(entry => entry.id === explorer.folder)).map(record => record.id) : []));
  const names = new Map();
  const list = Po("ul", "", "toolkit-publish-files");
  list.setAttribute("aria-label", "Dateien für das ZIP");
  const status = Po("p", "", "toolkit-publish-status");
  status.setAttribute("role", "status");
  const count = Po("output");
  count.setAttribute("aria-live", "polite");
  let visible = records;
  let busy = false;
  const controller = new AbortController();
  draft.addEventListener("close", () => controller.abort(), {once: true});

  function fillProfiles(selected = "") {
    profile.replaceChildren(new Option("Neue Zusammenstellung", ""), ...[...profiles.values()]
      .sort((a, b) => toolkitDocumentsCollator.compare(a.name, b.name)).map(item => new Option(item.name, item.id)));
    profile.value = selected;
  }
  function tell(message = "") { status.textContent = message; }
  function recount() {
    count.value = `${include.size} ${include.size === 1 ? "Datei" : "Dateien"} ausgewählt`;
    submit.disabled = busy || !include.size;
    save.disabled = busy || !include.size;
    all.disabled = busy || !visible.some(record => !include.has(record.id));
    none.disabled = busy || !visible.some(record => include.has(record.id));
    remove.disabled = busy || !profile.value;
  }
  function draw() {
    const query = search.value.trim().toLocaleLowerCase("de");
    const paths = new Map();
    function path(record) {
      if (!paths.has(record.folder)) paths.set(record.folder, explorer.pathName(record.folder));
      return paths.get(record.folder);
    }
    visible = records.filter(record => [toolkitHomeName(record, true), path(record)].some(value => value.toLocaleLowerCase("de").includes(query)));
    list.replaceChildren(...visible.map(record => {
      const item = Po("li");
      const label = Po("label", "", "toolkit-publish-file");
      const box = Po("input");
      box.type = "checkbox";
      box.checked = include.has(record.id);
      const archivedName = toolkitHomeName(record, true);
      const caption = Po("span");
      const name = Po("strong", archivedName);
      caption.append(name);
      if (path(record)) caption.append(Po("small", path(record)));
      const rename = Po("input");
      rename.type = "text";
      rename.maxLength = 170;
      rename.value = names.get(record.id) ?? "";
      rename.placeholder = archivedName;
      rename.setAttribute("aria-label", "Dateiname im ZIP · " + archivedName);
      rename.disabled = !box.checked;
      box.onchange = () => {
        if (box.checked) include.add(record.id);
        else include.delete(record.id);
        rename.disabled = !box.checked;
        recount();
      };
      rename.oninput = () => names.set(record.id, rename.value);
      label.append(box, caption);
      item.append(label, rename);
      return item;
    }));
    if (!visible.length) list.append(Po("li", records.length ? "Keine passenden Dateien." : "Die lokale Ablage enthält keine Dateien."));
    recount();
  }
  const all = toolkitDocumentsControl("Treffer auswählen", "list-checks", () => {
    for (const record of visible) include.add(record.id);
    draw();
    (all.disabled ? none : all).focus();
  });
  const none = toolkitDocumentsControl("Treffer abwählen", "list-x", () => {
    for (const record of visible) include.delete(record.id);
    draw();
    (none.disabled ? all : none).focus();
  });
  const submit = Po("button", "", "primary");
  submit.type = "submit";
  submit.append(kv("download"), document.createTextNode("ZIP exportieren"));
  const save = toolkitDocumentsControl("Zusammenstellung speichern", "bookmark-plus", async () => {
    if (!form.reportValidity() || busy) return;
    const name = filename.value.trim();
    if (!name) return;
    try {
      const id = profile.value || $e();
      const spec = {id, name, hierarchy: hierarchy.checked, files: [...include].map(id => ({id, name: names.get(id) ?? ""}))};
      await dr([{table: "decks", key: toolkitPublishProfilePrefix + id, value: spec}]);
      profiles.set(id, spec);
      fillProfiles(id);
      tell("Zusammenstellung gespeichert.");
      recount();
    } catch (error) { tell(error.message); }
  });
  const remove = toolkitDocumentsControl("Gespeicherte Zusammenstellung entfernen", "trash-2", async () => {
    const id = profile.value;
    if (!id || !await Kt("Zusammenstellung entfernen", [{message: "Die archivierten Dateien bleiben erhalten."}], "Entfernen")) return;
    try {
      await dr([{table: "decks", key: toolkitPublishProfilePrefix + id}]);
      profiles.delete(id);
      fillProfiles();
      tell("Zusammenstellung entfernt.");
      recount();
    } catch (error) { tell(error.message); }
  }, true);
  profile.onchange = () => {
    const spec = profiles.get(profile.value);
    include.clear();
    names.clear();
    if (!spec) { tell(); draw(); return; }
    filename.value = spec.name;
    hierarchy.checked = spec.hierarchy;
    let missing = 0;
    const available = new Set(records.map(record => record.id));
    for (const item of spec.files) {
      if (available.has(item.id)) { include.add(item.id); names.set(item.id, item.name); }
      else missing++;
    }
    tell(missing ? `${missing} ${missing === 1 ? "Datei fehlt" : "Dateien fehlen"} in der lokalen Ablage.` : "");
    draw();
  };
  search.oninput = draw;
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy || !include.size) return;
    busy = true;
    recount();
    const selected = new Set(include);
    const overrides = new Map(names);
    const useFolders = hierarchy.checked;
    const basename = filename.value.trim().replace(/\.zip$/iu, "");
    try {
      const entries = await Br("documents");
      const chosen = toolkitHomeArchiveRecords(entries, Ls).filter(record => selected.has(record.id));
      if (chosen.length !== selected.size) throw new Error("Mindestens eine ausgewählte Datei fehlt inzwischen in der lokalen Ablage.");
      const plan = toolkitPublishZipPlan(chosen, toolkitDocumentsFolders(entries), overrides, useFolders);
      const zip = await toolkitPublishZip(plan, tell, controller.signal);
      controller.signal.throwIfAborted();
      const result = await xhe(zip, P8(toolkitPublishSegment(basename, "Dokumente"), "zip"), eh ? "file" : "browser");
      if (!result) { tell("Der Export wurde abgebrochen."); return; }
      try {
        if (typeof toolkitRecordExport === "function") await toolkitRecordExport("home", result, "zip");
        tell(result.filename + " exportiert.");
      } catch {
        tell(result.filename + " exportiert. Der Exportverlauf konnte nicht aktualisiert werden.");
      }
    } catch (error) {
      if (!controller.signal.aborted) tell(error.message || "Das ZIP konnte nicht exportiert werden.");
    } finally { busy = false; recount(); }
  };
  const selection = Po("div", "", "toolkit-publish-selection");
  selection.append(search, all, none, count);
  const footer = Po("footer");
  footer.append(save, submit);
  toolbar.append(nameLabel, profileLabel, remove, hierarchyLabel);
  form.append(toolbar, selection, list, status, footer);
  draft.append(form);
  fillProfiles();
  draw();
  draft.showModal();
  filename.focus();
}
