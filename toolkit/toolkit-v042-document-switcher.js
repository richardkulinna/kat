function toolkitDocumentQueryWords(value) {
  return value.toLocaleLowerCase("de").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ß", "ss");
}

function toolkitDocumentSearchWords(value) {
  const source = value.normalize("NFC").toLocaleLowerCase("de");
  return toolkitDocumentQueryWords(source + " " + source.replace(/[äöü]/gu, letter => ({ä:"ae", ö:"oe", ü:"ue"})[letter]));
}

function toolkitInstallDocumentSwitcher(apps, goTo, current) {
  const trigger = va("toolkit-open-documents");
  const panel = va("toolkit-open-documents-panel");
  const entries = va("toolkit-open-documents-list");
  const empty = va("toolkit-open-documents-empty");
  const searchFrame = Po("label", "", "toolkit-document-switcher-search");
  const search = Po("input");
  search.type = "search";
  search.placeholder = "Offene Dokumente suchen";
  search.setAttribute("aria-label", search.placeholder);
  search.autocomplete = "off";
  searchFrame.append(kv("search"), search);
  const column = Po("div", "", "toolkit-switcher-list");
  const pane = Po("aside", "", "toolkit-switcher-preview");
  pane.setAttribute("aria-label", "Dokumentvorschau");
  const previewName = Po("strong", "Vorschau");
  const previewViewport = Po("div", "", "toolkit-document-peek-content");
  previewViewport.inert = true;
  const previewStatus = Po("p", "Wähle ein Dokument für die Vorschau.", "toolkit-document-peek-status");
  pane.append(previewName, previewViewport, previewStatus);
  const list = Po("ul", "", "toolkit-open-documents-group-list");
  const rows = new Map();
  entries.append(list);
  column.append(searchFrame, entries, empty);
  panel.append(column, pane);
  empty.setAttribute("role", "status");
  let previousArea;
  let previousCount = 0;
  let frame;
  let matches = [];
  let orderedRows = [];
  let focusSearch = true;
  let preview;

  function clearPreview() {
    preview?.controller.abort();
    clearTimeout(preview?.timer);
    preview?.row.node.removeAttribute("data-previewed");
    preview = undefined;
    previewViewport.replaceChildren();
    previewName.textContent = "Vorschau";
    previewStatus.hidden = false;
    previewStatus.textContent = "Wähle ein Dokument für die Vorschau.";
  }

  function showPreview(row, delay = 150) {
    if (!row || row.node.hidden || preview?.row === row || !panel.matches(":popover-open")) return;
    clearPreview();
    const controller = new AbortController();
    const {signal} = controller;
    const request = preview = {row, controller};
    row.node.setAttribute("data-previewed", "");
    const filename = toolkitHomeName(row.record, true);
    previewName.textContent = filename;
    previewStatus.textContent = "Vorschau wird geladen …";
    const inner = Po("div", "", "toolkit-document-peek-scroll");
    request.timer = setTimeout(async () => {
      try {
        const available = await toolkitFillDocumentPeek(row.record, filename, inner,
          AbortSignal.any([signal, AbortSignal.timeout(12000)]));
        signal.throwIfAborted();
        previewStatus.hidden = available;
        previewStatus.textContent = available ? "" : "Keine Vorschau verfügbar.";
        if (available) {
          previewViewport.append(inner);
          toolkitAnimateDocumentPeek(inner, signal);
        }
      } catch {
        if (!signal.aborted) previewStatus.textContent = "Die Vorschau konnte nicht geladen werden.";
      }
    }, delay);
  }

  function createRow(record) {
    const node = Po("li");
    const button = Po("button");
    button.type = "button";
    button.dataset.documentKey = record.documentKey;
    button.innerHTML = toolkitTabLogo(record.workspace);
    const name = Po("span", "", "toolkit-open-document-name");
    const type = Po("span", "", "toolkit-switcher-extension");
    type.dir = "ltr";
    const dirty = Po("span", "", "toolkit-open-document-dirty");
    dirty.setAttribute("aria-hidden", "true");
    button.append(name, type, dirty);
    toolkitBindDocumentNameMotion(button, name);
    const peek = Po("button", "", "toolkit-switcher-peek-button");
    peek.type = "button";
    peek.append(kv("eye"));
    node.append(button, peek);
    const row = {node, button, peek, name, type, record, words:""};
    button.addEventListener("pointerenter", event => { if (event.pointerType !== "touch") showPreview(row); });
    button.addEventListener("focus", () => showPreview(row));
    peek.addEventListener("click", () => showPreview(row, 0));
    button.onclick = () => {
      const target = row.record;
      panel.hidePopover();
      Fm(target, apps, goTo);
      if (!target.nativeWindow) toolkitPulseWindow(target.workspace);
    };
    if (apps[record.workspace]?.closeDocument) {
      button.setAttribute("aria-haspopup", "menu");
      const menu = event => {
        event.preventDefault();
        const box = button.getBoundingClientRect();
        panel.hidePopover();
        const item = toolkitForceDocumentItem(row.record, trigger, apps);
        const recall = toolkitRemoteDocumentRecallItem(row.record);
        sd({x:event.clientX || box.left, y:event.clientY || box.bottom, anchor:trigger, items:[item, recall].filter(Boolean)});
      };
      button.addEventListener("contextmenu", menu);
      button.addEventListener("keydown", event => {
        if (event.key === "ContextMenu" || event.shiftKey && event.key === "F10") menu(event);
      });
    }
    return row;
  }

  function updateRow(row, record, area) {
    row.record = record;
    const filename = toolkitHomeName(record, false);
    const app = apps[record.workspace].name;
    const title = record.title || filename || "Unbenannt";
    if (row.title !== title || row.filename !== filename) {
      const {name, extension, fullName} = toolkitOpenDocumentNameParts(title, filename);
      row.title = title;
      row.filename = filename;
      row.label = fullName + " · " + app;
      row.button.title = row.label;
      row.peek.setAttribute("aria-label", "Vorschau für " + fullName);
      toolkitSetDocumentNameMotion(row.name, name);
      row.type.textContent = extension;
      row.type.hidden = !extension;
      row.basename = toolkitDocumentQueryWords(name);
      row.fullname = toolkitDocumentQueryWords(fullName);
      row.words = toolkitDocumentSearchWords([fullName, filename, app, record.workspace, extension].join(" "));
    }
    const accessibleName = row.label + (record.dirty ? " · Ungespeicherte Änderungen" : "");
    if (row.button.getAttribute("aria-label") !== accessibleName) row.button.setAttribute("aria-label", accessibleName);
    row.button.toggleAttribute("data-dirty", !!record.dirty);
    const active = !record.nativeWindow && record.active && record.workspace === area;
    if (active && !row.button.hasAttribute("aria-current")) row.button.setAttribute("aria-current", "true");
    else if (!active && row.button.hasAttribute("aria-current")) row.button.removeAttribute("aria-current");
  }

  function filter() {
    const query = toolkitDocumentQueryWords(search.value).trim();
    const terms = query.split(/\s+/u).filter(Boolean);
    const ordered = orderedRows.map(row => {
      const shown = terms.every(term => row.words.includes(term));
      const rank = row.fullname === query || row.basename === query ? 3 :
        row.basename.startsWith(query) ? 2 : row.basename.includes(query) ? 1 : 0;
      row.node.hidden = !shown;
      return {row, rank: shown ? rank : -1};
    });
    if (query) ordered.sort((left, right) => right.rank - left.rank);
    matches = [];
    for (const [index, {row, rank}] of ordered.entries()) {
      if (list.children[index] !== row.node) list.insertBefore(row.node, list.children[index] ?? null);
      if (rank >= 0) matches.push(row.button);
    }
    const message = rows.size ? "Keine passenden offenen Dokumente." : "Keine Dokumente geöffnet.";
    if (empty.textContent !== message) empty.textContent = message;
    if (empty.hidden !== Boolean(matches.length)) empty.hidden = Boolean(matches.length);
    if (preview?.row.node.hidden || preview && !rows.has(preview.row.record.documentKey)) clearPreview();
  }

  function update(opening = false) {
    const area = document.body.dataset.overview || current();
    const open = opening || panel.matches(":popover-open");
    const records = open ? toolkitStripDocuments(apps) : sp(apps);
    const localCount = records.filter(record => !record.nativeWindow && record.workspace === area).length;
    if (previousArea === area && previousCount && !localCount && !document.body.dataset.overview && va("toolkit-preferences").hidden) {
      queueMicrotask(() => {
        if (current() === area && !document.body.dataset.overview && va("toolkit-preferences").hidden && !apps[area]?.documents().length) {
          goTo("home", {focus: false});
        }
      });
    }
    previousArea = area;
    previousCount = localCount;
    const title = records.length === 1 ? "1 offenes Dokument" : `${records.length} offene Dokumente`;
    if (trigger.title !== title) trigger.title = title;
    if (!open) return;
    const focused = document.activeElement?.dataset.documentKey;
    const currentKeys = new Set(records.map(record => record.documentKey));
    for (const [key, row] of rows) {
      if (currentKeys.has(key)) continue;
      row.node.remove();
      rows.delete(key);
    }
    orderedRows = records.map(record => {
      const row = rows.get(record.documentKey) ?? createRow(record);
      rows.set(record.documentKey, row);
      updateRow(row, record, area);
      return row;
    });
    filter();
    if (focused && document.activeElement === document.body) (rows.get(focused)?.button ?? search).focus({preventScroll:true});
  }

  function position() {
    const rect = toolkitInterfaceRect(trigger);
    panel.style.setProperty("--open-documents-x", `${rect.left}px`);
    panel.style.setProperty("--open-documents-y", `${rect.bottom + 5}px`);
  }

  search.addEventListener("input", filter);
  panel.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const inSearch = event.target === search;
    const index = matches.indexOf(event.target);
    if (inSearch && event.key === "Escape" && search.value) {
      event.preventDefault();
      event.stopPropagation();
      search.value = "";
      filter();
      return;
    }
    const first = matches[0];
    const last = matches.at(-1);
    let target;
    if (event.key === "ArrowDown") target = matches[index + 1] ?? first;
    if (event.key === "ArrowUp") target = inSearch ? last : matches[index - 1] ?? search;
    if (!inSearch && event.key === "Home") target = first;
    if (!inSearch && event.key === "End") target = last;
    if (inSearch && event.key === "Enter" && first) {
      event.preventDefault();
      first.click();
    } else if (target) {
      event.preventDefault();
      target.focus();
    }
  });
  panel.addEventListener("beforetoggle", event => {
    if (event.newState === "open") { toolkitStopDocumentPeek(); position(); update(true); }
  });
  panel.addEventListener("toggle", event => {
    const open = event.newState === "open";
    trigger.setAttribute("aria-expanded", String(open));
    if (open && focusSearch) search.focus({preventScroll:true});
    if (!open) { search.value = ""; clearPreview(); }
    focusSearch = true;
  });
  trigger.addEventListener("keydown", event => {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    focusSearch = false;
    if (!panel.matches(":popover-open")) panel.showPopover();
    (matches[0] ?? search).focus();
  });
  window.addEventListener("resize", () => { if (panel.matches(":popover-open")) position(); });
  for (const event of ["kulinna:documents", "kulinna:workspace-changed", "kulinna:overview"]) {
    document.addEventListener(event, () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => { frame = undefined; update(); });
    });
  }
  update();
}
