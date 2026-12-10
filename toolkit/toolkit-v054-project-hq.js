function toolkitInstallProjectHq(explorer, {create, openFolder, openFile, reload}) {
  const panel = document.getElementById("home-projects-pane");
  const tab = document.getElementById("home-tab-projects");
  const page = Po("div", "", "toolkit-project-hq");
  const sidebar = Po("nav", "", "toolkit-project-nav");
  const projects = Po("ul", "", "toolkit-project-nav-list");
  const workspace = Po("div", "", "toolkit-project-workspace");
  const bar = Po("div", "", "toolkit-project-bar");
  const heading = Po("h3");
  const feedback = Po("p", "", "toolkit-project-feedback");
  const contents = Po("div", "", "toolkit-project-contents");
  const toolkitList = Po("ul", "", "toolkit-project-files");
  const otherList = Po("ul", "", "toolkit-project-files");
  const toolkitSection = Po("section", "", "toolkit-project-section");
  const otherSection = Po("section", "", "toolkit-project-section");
  const details = Po("section", "", "toolkit-project-section");
  const standard = Po("div");
  const pickCopies = Po("input");
  const pickPackage = Po("input");
  heading.tabIndex = -1;
  sidebar.setAttribute("aria-label", "Projekte auswählen");
  feedback.setAttribute("role", "status");
  feedback.hidden = true;
  standard.id = "toolkit-project-defaults";
  const recent = vr("archive.project.hq", "");
  let selected = typeof recent === "string" ? recent : "";
  let mountedDefault = null;
  let externalSequence = 0;
  let externalRows = new Map();

  function report(message = "", error = false) {
    feedback.textContent = message;
    feedback.hidden = !message;
    feedback.toggleAttribute("data-error", error);
  }
  function button(label, icon, action, onlyIcon = false) {
    const control = toolkitDocumentsControl(label, icon, async event => {
      if (control.disabled) return;
      control.disabled = true;
      try { await action(event); }
      catch (error) { report(error?.message || "Die Aktion konnte nicht abgeschlossen werden.", true); }
      finally { control.disabled = false; }
    }, onlyIcon);
    control.classList.add("toolkit-project-button");
    return control;
  }
  function section(section, title, list, ...controls) {
    const header = Po("div", "", "toolkit-project-section-header");
    header.append(Po("h4", title));
    if (controls.length) {
      const actions = Po("div", "", "toolkit-project-actions");
      actions.append(...controls);
      header.append(actions);
    }
    section.append(header, list);
  }
  function empty(list, hint) {
    list.replaceChildren(Po("li", hint, "toolkit-project-empty"));
  }
  function label(file, icon, click) {
    const target = button(file.name, icon, click);
    target.title = file.name;
    target.classList.add("toolkit-project-name");
    return target;
  }
  function showMenu(trigger, items, event) {
    const rect = trigger.getBoundingClientRect();
    sd({x: event?.clientX || rect.left, y: event?.clientY || rect.bottom, anchor: trigger, items, followAnchorOnScroll: true});
  }
  function menuFor(row, name, items) {
    const action = toolkitDocumentsControl("Optionen · " + name, "ellipsis", () => showMenu(action, items), true);
    action.classList.add("toolkit-project-more");
    action.setAttribute("aria-haspopup", "menu");
    row.append(action);
    row.addEventListener("contextmenu", event => {
      event.preventDefault();
      showMenu(action, items, event);
    });
    row.addEventListener("keydown", event => {
      if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
      event.preventDefault();
      showMenu(action, items);
    });
  }
  function checked(action) {
    return async () => {
      try { await action(); }
      catch (error) { report(error?.message || "Die Aktion konnte nicht abgeschlossen werden.", true); }
    };
  }
  function current() {
    const project = explorer.folders.get(selected);
    return project?.project ? project : null;
  }
  function members(id) {
    return explorer.files.filter(file =>
      file.workspace !== "external" && toolkitDocumentsFolderPath(explorer.folders, file.folder).findLast(folder => folder.project)?.id === id);
  }
  function use(id, focus = false) {
    if (selected !== id) {
      selected = id;
      Cr("archive.project.hq", id);
      report();
    }
    refresh();
    if (focus) heading.focus({preventScroll: true});
  }
  function open(id, focus = false) {
    tab.click();
    use(id, focus);
  }
  function renderProjects(entries) {
    const oldFocus = projects.contains(document.activeElement) ? document.activeElement.dataset.projectId : null;
    projects.replaceChildren(...entries.map(project => {
      const item = Po("li");
      const control = toolkitDocumentsControl(project.name, "folder-kanban", () => use(project.id));
      control.classList.add("toolkit-project-pick");
      control.dataset.projectId = project.id;
      control.title = explorer.pathName(project.id);
      if (selected === project.id) control.setAttribute("aria-current", "true");
      item.append(control);
      return item;
    }));
    if (oldFocus) [...projects.querySelectorAll("button")].find(node => node.dataset.projectId === oldFocus)?.focus({preventScroll: true});
  }
  function toolkitRecords(project) {
    const files = members(project.id);
    const previous = toolkitList.contains(document.activeElement) ? document.activeElement.dataset.projectToolkitId : "";
    if (!files.length) { empty(toolkitList, "Dieses Projekt enthält noch keine bearbeitbaren Dateien."); return; }
    toolkitList.replaceChildren(...files.map(file => {
      const row = Po("li", "", "toolkit-project-file");
      const name = toolkitHomeName(file, true);
      const control = label({name}, $k[file.workspace]?.icon || "file", () => openFile(file));
      control.dataset.projectToolkitId = file.id;
      row.append(control);
      menuFor(row, name, [{icon:"folder-minus", label:"Projektzuordnung lösen", action: checked(async () => {
        if (await toolkitMoveCatalogEntry(file, "") !== null) report("Datei ist wieder ohne Projekt zugeordnet.");
      })}]);
      return row;
    }));
    if (previous) [...toolkitList.querySelectorAll("[data-project-toolkit-id]")]
      .find(node => node.dataset.projectToolkitId === previous)?.focus({preventScroll: true});
  }
  async function attach(project, trigger) {
    const files = explorer.files.filter(file => file.workspace !== "external" &&
      toolkitDocumentsFolderPath(explorer.folders, file.folder).findLast(folder => folder.project)?.id !== project.id);
    const dialog = toolkitDocumentsDialog("Datei aus Documents zuordnen", trigger);
    const list = Po("ul", "", "toolkit-project-attach-list");
    const result = Po("p");
    result.setAttribute("role", "status");
    for (const file of files) {
      const row = Po("li");
      const name = toolkitHomeName(file, true);
      const select = label({name}, $k[file.workspace]?.icon || "file", async () => {
        try {
          await toolkitMoveCatalogEntry(file, project.id);
          dialog.close();
          report("Datei dem Projekt zugeordnet.");
        } catch (error) { result.textContent = error.message; }
      });
      const path = explorer.pathName(file.folder);
      if (path) select.append(Po("small", path));
      row.append(select);
      list.append(row);
    }
    if (!files.length) empty(list, "Es gibt keine weiteren bearbeitbaren Dateien in Documents.");
    dialog.append(list, result);
    dialog.showModal();
  }
  async function openExternal(project, file) {
    const extension = toolkitPreviewExtension(file.name);
    if (!/^(pdf|png|jpe?g|gif|webp|avif|bmp|tiff?|txt|md|log)$/i.test(extension)) {
      return toolkitProjectFiles.open(project.id, file.id);
    }
    const blob = await toolkitProjectFiles.read(project.id, file.id);
    await toolkitPreview({title:file.name, filename:blob.name, workspace:"external", blob});
  }
  function externalRow(project, file) {
    const row = Po("li", "", "toolkit-project-file");
    const copy = file.kind === "copy";
    const openFileControl = label(file, copy ? "file" : "link", () => openExternal(project, file));
    openFileControl.dataset.projectExternalId = file.id;
    const kind = Po("span", copy ? "Kopie" : "Externe Verknüpfung", "toolkit-project-kind");
    const availability = Po("span", "", "toolkit-project-availability");
    row.append(openFileControl, kind, availability);
    if (file.path) openFileControl.title = file.path;

    const actions = [];
    if (!copy && toolkitProjectFiles.canLink()) actions.push({icon:"link", label:"Neu verknüpfen", action:checked(async () => {
      const replacement = await toolkitProjectFiles.relink(project.id, file.id);
      if (replacement) report("Quelle neu verknüpft.");
      refreshExternal(project);
    })});
    if (toolkitProjectFiles.canReveal(file)) {
      actions.push({icon:"folder-open", label:"Im Datei-Explorer anzeigen", action:checked(() => toolkitProjectFiles.reveal(project.id, file.id))});
    }
    actions.push({icon:"x", label:"Aus Projektablage entfernen", action:checked(async () => {
      const message = copy ? "Die im Projekt gespeicherte Kopie wird entfernt. Die Originaldatei bleibt erhalten."
        : "Der Eintrag wird aus dem Projekt entfernt. Die Originaldatei bleibt erhalten.";
      if (!await Kt("„" + file.name + "“ entfernen?", [{message}], "Entfernen")) return;
      await toolkitProjectFiles.remove(project.id, file.id);
      report(copy ? "Kopie aus dem Projekt entfernt." : "Dateiverknüpfung entfernt.");
    })});
    menuFor(row, file.name, actions);
    return {row, availability, openFileControl};
  }
  async function refreshExternal(project) {
    const sequence = ++externalSequence;
    const isCurrent = () => sequence === externalSequence && selected === project.id && !panel.hidden;
    try {
      const records = await toolkitProjectFiles.list(project.id);
      if (!isCurrent()) return;
      const previous = otherList.contains(document.activeElement) ? document.activeElement.dataset.projectExternalId : "";
      if (!records.length) {
        externalRows.clear();
        empty(otherList, "Lege Bilder, PDFs, Briefings oder andere Dateien als Kopie oder Verknüpfung ab.");
        return;
      }
      records.sort((a, b) => toolkitDocumentsCollator.compare(a.name, b.name));
      const rows = records.map(file => {
        const signature = JSON.stringify([project.id, file, toolkitProjectFiles.canLink(), toolkitProjectFiles.canReveal(file)]);
        const existing = externalRows.get(file.id);
        return existing?.signature === signature ? existing : {file, signature, ...externalRow(project, file)};
      });
      externalRows = new Map(rows.map(entry => [entry.file.id, entry]));
      if (otherList.children.length !== rows.length || rows.some(({row}, index) => otherList.children[index] !== row)) {
        otherList.replaceChildren(...rows.map(({row}) => row));
        if (previous) rows.find(({file}) => file.id === previous)?.openFileControl.focus({preventScroll: true});
      }
      const descriptions = {missing:"Quelle fehlt", permission:"Zugriff bestätigen",
        unsupported:toolkitProjectFiles.canLink() ? "Neu verknüpfen" : "Quelle fehlt"};
      for (const {file, row, availability} of rows) {
        if (file.kind === "copy") continue;
        void toolkitProjectFiles.status(project.id, file.id).catch(() => "permission").then(state => {
          if (!isCurrent() || !row.isConnected) return;
          availability.textContent = descriptions[state] ?? "";
          availability.toggleAttribute("data-missing", state === "missing" || state === "unsupported");
        });
      }
    } catch (error) {
      if (isCurrent()) report(error.message || "Die Projektdateien konnten nicht geladen werden.", true);
    }
  }
  async function exportPackage(project) {
    const documents = [], documentWorkspaces = [];
    for (const item of members(project.id)) {
      documents.push(await toolkitArchivedDocumentFile(item));
      documentWorkspaces.push(item.workspace);
    }
    const file = await toolkitProjectFiles.exportProject(project.id, {
      name: project.name, documentWorkspaces,
      ...(project.toolkitProjectStandard && {toolkitProjectStandard: project.toolkitProjectStandard}),
    }, {documents});
    Jf(file, file.name);
    report("Projektpaket erstellt.");
  }
  async function importPackage(file) {
    const archive = await toolkitProjectFiles.inspectProject(file);
    const addProject = async () => {
      const currentFolders = toolkitDocumentsFolders(await Br("documents"));
      let id = archive.projectId;
      if (currentFolders.has(id) || (await toolkitProjectFiles.list(id)).length) id = $e();
      const base = toolkitDocumentsFolderName(typeof archive.metadata?.name === "string" ? archive.metadata.name.slice(0, 80) : "Importiertes Projekt");
      const profile = archive.metadata?.toolkitProjectStandard;
      const declaredWorkspaces = Array.isArray(archive.metadata?.documentWorkspaces) ? archive.metadata.documentWorkspaces : [];
      const workspaces = archive.documents.map((document, index) => {
        const discovered = p2(document.name);
        if (!Object.hasOwn(Ls, discovered) || discovered === "home") throw new Error("Unbekanntes Toolkit-Dateiformat: " + document.name);
        const declared = declaredWorkspaces[index];
        return Object.hasOwn(Ls, declared) && declared !== "home" ? declared : discovered;
      });
      const imported = await toolkitProjectFiles.importProject(file, {projectId:id});
      try {
        const prepared = imported.documents.map((document, index) => ({
          id:$e(), workspace:workspaces[index], filename:document.name, title:toolkitDocumentNameParts(document.name).name,
          folder:id, modified:document.lastModified || Date.now(), blob:document, destination:"library",
        }));
        await toolkitDocumentsMutate((entries, folders) => {
          if (folders.has(id)) throw new Error("Das Projekt wurde inzwischen in einem anderen Fenster importiert.");
          let name = base, version = 2;
          const rootNames = [...folders.values()].filter(item => item.parent === "").map(item => item.name);
          while (rootNames.some(other => toolkitDocumentsCollator.compare(other, name) === 0)) name = base + " (" + version++ + ")";
          const project = {id, kind:"folder", project:true, name, parent:"", position:Date.now(),
            ...(profile && typeof profile === "object" && {toolkitProjectStandard:Xr(profile)})};
          return [[id, project], ...prepared.map(document => [document.id, document])];
        });
      } catch (error) {
        await toolkitProjectFiles.removeProject(id).catch(() => {});
        throw error;
      }
      return id;
    };
    const id = navigator.locks?.request
      ? await navigator.locks.request("kulinna:project-import:" + archive.projectId, addProject) : await addProject();
    await reload();
    use(id, true);
    report("Projektpaket importiert.");
  }
  function refresh() {
    if (panel.hidden) return;
    const entries = toolkitDocumentsFolderOrder(explorer.folders).map(({folder}) => folder).filter(folder => folder.project);
    if (!current()) selected = entries[0]?.id ?? "";
    renderProjects(entries);
    const project = current();
    heading.textContent = project?.name || "Noch kein Projekt";
    contents.hidden = !project;
    barActions.hidden = !project;
    if (!project) {
      externalSequence++;
      mountedDefault = null;
      externalRows.clear();
      standard.replaceChildren();
      return;
    }
    toolkitRecords(project);
    if (mountedDefault !== project.id) {
      mountedDefault = project.id;
      externalRows.clear();
      standard.replaceChildren();
      if (typeof toolkitRenderProjectDefaults === "function") void toolkitRenderProjectDefaults(project.id, standard, openFile);
      empty(otherList, "Projektdateien werden geladen …");
    }
    refreshExternal(project);
  }

  const createProject = button("Projekt anlegen", "folder-plus", create);
  const readPackage = button("Projektpaket importieren", "package-open", () => pickPackage.click(), true);
  const folder = button("Projektordner öffnen", "folder-open", () => openFolder(selected), true);
  const exportControl = button("Projektpaket exportieren", "package", () => exportPackage(current()), true);
  exportControl.title = "Gespeicherten Projektstand exportieren";
  const attachFiles = button("Aus Documents", "file-plus", () => attach(current(), attachFiles));
  const copy = button("Kopie ablegen", "copy", () => {
    pickCopies.dataset.projectId = selected;
    pickCopies.click();
  });
  const link = button("Extern verknüpfen", "link", async () => {
    const id = selected;
    const files = await toolkitProjectFiles.pickLinks(id);
    if (files?.length) report(files.length === 1 ? "Datei verknüpft." : files.length + " Dateien verknüpft.");
  });
  function updateLinkAction() {
    link.hidden = !toolkitProjectFiles.canLink();
  }
  updateLinkAction();
  document.addEventListener("toolkit-project-files-capabilities", () => {
    updateLinkAction();
    if (!panel.hidden && current()) refreshExternal(current());
  });
  const navActions = Po("div", "", "toolkit-project-actions");
  navActions.append(createProject, readPackage);
  sidebar.append(navActions, projects);
  const barActions = Po("div", "", "toolkit-project-actions");
  barActions.append(folder, exportControl);
  bar.append(heading, barActions);
  section(toolkitSection, "Bearbeitbare Dateien", toolkitList, attachFiles);
  section(otherSection, "Projektablage", otherList, copy, link);
  details.append(standard);
  contents.append(details, toolkitSection, otherSection);
  workspace.append(bar, feedback, contents, pickCopies, pickPackage);
  page.append(sidebar, workspace);
  panel.append(page);

  pickCopies.type = pickPackage.type = "file";
  pickCopies.hidden = pickPackage.hidden = true;
  pickCopies.multiple = true;
  pickPackage.accept = ".kproject";
  pickCopies.addEventListener("change", checked(async () => {
    const files = [...pickCopies.files];
    pickCopies.value = "";
    if (!files.length) return;
    if (!(await Br("documents", pickCopies.dataset.projectId))?.project) {
      throw new Error("Das Projekt wurde inzwischen entfernt. Die Dateien wurden nicht verändert.");
    }
    await toolkitProjectFiles.addCopies(pickCopies.dataset.projectId, files);
    report(files.length === 1 ? "Kopie abgelegt." : files.length + " Kopien abgelegt.");
  }));
  pickPackage.addEventListener("change", checked(async () => {
    const file = pickPackage.files[0];
    pickPackage.value = "";
    if (!file) return;
    readPackage.disabled = true;
    try { await importPackage(file); }
    finally { readPackage.disabled = false; }
  }));
  document.addEventListener("toolkit-project-files-change", event => {
    const project = current();
    if (!panel.hidden && project?.id === event.detail?.projectId) refreshExternal(project);
  });
  window.addEventListener("focus", () => {
    if (!panel.hidden && current()) refreshExternal(current());
  });
  const observeTab = new MutationObserver(refresh);
  observeTab.observe(panel, {attributes:true, attributeFilter:["hidden"]});
  return {open, refresh, report};
}
