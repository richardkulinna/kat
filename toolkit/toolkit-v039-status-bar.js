const toolkitStatusBarEditors = {
  writer: {row: ".writer-status", items: [
    ["statistics", "Dokumentstatistik", "#writer-count"],
    ["page-format", "Seitenformat", "#writer-page-format"],
    ["zoom", "Zoom", ".writer-zoom"],
  ]},
  slides: {row: ".slides-status", items: [
    ["slide", "Foliennummer", "#slides-position"],
    ["aspect", "Folienformat", "#slides-ratio"],
    ["zoom", "Zoom", ".slides-zoom-status"],
    ["history", "Rückgängig und Wiederholen", "#slides-undo, #slides-redo"],
  ]},
  data: {row: ".data-status", items: [
    ["address", "Zelladresse", ".data-status-selection"],
    ["statistics", "Auswahlstatistik", "#data-summary"],
    ["zoom", "Zoom", ".data-zoom"],
  ]},
  design: {row: ".design-status", items: [
    ["board", "Zeichenfläche wechseln", "#design-board-selection"],
    ["selection", "Ebenenauswahl", "#design-status-selection"],
  ]},
  motion: {row: ".motion-status", items: [
    ["timecode", "Abspielposition", "[data-tk-status-readout=timecode]", false],
    ["frame-rate", "Bildrate", "[data-tk-status-readout=frame-rate]", false],
  ]},
  pdf: {row: ".pdf-status", items: [
    ["history", "Rückgängig und Wiederholen", ".pdf-action-group:not(.pdf-pagination)"],
    ["navigation", "Seitennavigation", ".pdf-pagination"],
    ["unsaved", "Ungespeicherte Änderungen", "#pdf-unsaved"],
  ]},
  text: {row: ".status-bar", items: [
    ["cursor", "Zeile und Spalte", "#code-status-position"],
    ["language", "Sprache", "#code-status-language"],
    ["encoding", "Zeichenkodierung", "#code-status-encoding"],
    ["line-ending", "Zeilenende", "#code-status-eol"],
    ["project", "Projekt", "#code-status-project"],
    ["zoom", "Zoom", ".code-status-zoom"],
  ]},
  references: {row: "footer.suite-status", items: [
    ["count", "Anzahl der Quellen", "#refs-count"],
  ]},
  invoice: {row: "#toolkit-invoice-status", items: [
    ["state", "Bearbeitungsstand", "[data-tk-status-readout=invoice-state]", false],
    ["lines", "Anzahl der Positionen", "[data-tk-status-readout=invoice-lines]", false],
  ]},
};

const toolkitStatusBarPreference = "kulinna.toolkit.status-bar.v1.";
const toolkitStatusBarMemory = new Map();
const toolkitStatusBarRefresh = new Map();

function toolkitStatusBarKey(area, id) {
  return `${toolkitStatusBarPreference}${area}.${id}`;
}

function toolkitStatusBarVisible(area, item) {
  const key = toolkitStatusBarKey(area, item.id);
  if (toolkitStatusBarMemory.has(key)) return toolkitStatusBarMemory.get(key);
  let value;
  try { value = localStorage.getItem(key); } catch {}
  return value === "show" ? true : value === "hide" ? false : item.initial;
}

function toolkitStatusBarSet(area, item, visible) {
  const key = toolkitStatusBarKey(area, item.id);
  const value = visible ? "show" : "hide";
  try {
    if (visible === item.initial) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    toolkitStatusBarMemory.delete(key);
  } catch { toolkitStatusBarMemory.set(key, visible); }
}

const toolkitStatusReadouts = {
  writer: [["language", "Dokumentsprache", "#writer-language"], ["citation", "Zitierstil", "#writer-citation-style"]],
  slides: [["document", "Präsentationsname", "#slides-title"], ["citation", "Zitierstil", "#slides-citation-style"]],
  data: [["document", "Tabellenname", "#data-title"], ["citation", "Zitierstil", "#data-citation-style"]],
  design: [["format", "Zeichenflächenformat", "#design-board-format"], ["layers", "Ebenenanzahl", "#design-layer-count"]],
  motion: [["duration", "Projektdauer", "#motion-duration", value => value ? value + " s" : ""], ["tracks", "Spuren", "#motion-track-count"]],
  pdf: [["marks", "Anmerkungen", "#pdf-mark-count"], ["zoom", "Zoom", "#pdf-zoom"]],
  text: [["characters", "Zeichenanzahl", null, () => typeof zn !== "undefined" && zn.state ? `${zn.state.doc.length.toLocaleString("de")} Zeichen` : ""]],
  references: [["style", "Zitierstil", "#refs-preview-style"], ["selection", "Ausgewählte Quellen", "#refs-selection-count"]],
  invoice: [["recipient", "Empfänger", "[data-invoice-field=recipientName]"]],
};

function toolkitAddStatusReadout(row, id, label) {
  const readout = Po("span");
  readout.dataset.tkStatusReadout = id;
  readout.title = label;
  row.append(readout);
  return readout;
}

function toolkitStatusBarReadouts(area, editor, row) {
  const readouts = [...(toolkitStatusReadouts[area] ?? [])];
  if (area === "motion") readouts.push(["timecode", "Abspielposition", "#motion-timecode"], ["frame-rate", "Bildrate", "#motion-project-rate"]);
  if (area === "invoice") readouts.push(
    ["state", "Bearbeitungsstand", null, () => {
      const record = Ls.invoice?.documents().find(item => item.active);
      return record ? record.versionable ? "Entwurf" : "Ausgestellt" : "";
    }],
    ["lines", "Anzahl der Positionen", null, () => {
      const count = editor.querySelectorAll(".toolkit-invoice-line").length;
      return count ? count + (count === 1 ? " Position" : " Positionen") : "";
    }]);
  const destination = row.querySelector("#code-document-status") ?? row;
  const sources = new Set();
  const controls = [];
  const update = () => {
    if (editor.hidden) return;
    if (area === "invoice") row.tabIndex = editor.dataset.invoiceEditor === "true" ? 0 : -1;
    for (const {out, selector, format, source} of controls) {
      if (out.hasAttribute("data-toolkit-status-off")) continue;
      const field = source?.isConnected ? source : selector ? editor.querySelector(selector) : null;
      const value = field?.selectedOptions?.[0]?.textContent ?? field?.value ?? field?.textContent ?? "";
      const next = format(value.trim());
      if (out.textContent !== next) out.textContent = next;
    }
  };
  let frame;
  const queue = () => {
    if (frame !== undefined || editor.hidden || area !== "invoice" && !controls.some(({out}) => !out.hasAttribute("data-toolkit-status-off"))) return;
    frame = requestAnimationFrame(() => { frame = undefined; update(); });
  };
  const observer = new MutationObserver(queue);
  for (const [id, label, selector, format = value => value] of readouts) {
    const source = selector && editor.querySelector(selector);
    if (source) {
      sources.add(source);
      observer.observe(source, {childList:true, characterData:true, subtree:true});
    }
    controls.push({out:toolkitAddStatusReadout(destination, id, label), selector, format, source});
  }
  for (const event of ["input", "change"]) editor.addEventListener(event, ({target}) => {
    if (sources.has(target) || area === "invoice" && target.matches?.("[data-invoice-field=recipientName]")) queue();
  }, {passive:true});
  document.addEventListener("kulinna:documents", event => { if (event.detail?.workspace === area) queue(); });
  document.addEventListener("kulinna:workspace-changed", queue);
  return {update, items:readouts.filter(([id]) => !["timecode", "frame-rate", "state", "lines"].includes(id))
    .map(([id, label]) => [id, label, `[data-tk-status-readout=${id}]`, false])};
}

function toolkitStatusSettings(area, key, value) {
  const path = toolkitStatusBarKey(area, key);
  if (value !== undefined) {
    try { localStorage.setItem(path, value); toolkitStatusBarMemory.delete(path); }
    catch { toolkitStatusBarMemory.set(path, value); }
    return value;
  }
  if (toolkitStatusBarMemory.has(path)) return toolkitStatusBarMemory.get(path);
  try { return localStorage.getItem(path); } catch { return null; }
}

function toolkitStatusBarSlots(row, items) {
  const order = new Map();
  const groups = new Map();
  for (const item of items) {
    for (const node of row.querySelectorAll(item.selector)) order.set(node, item);
  }
  for (const [node, item] of order) {
    const host = node.parentElement;
    if (!groups.has(host)) groups.set(host, []);
    groups.get(host).push({node, item, slot:document.createComment("Status")});
  }
  for (const members of groups.values()) {
    members.sort((left, right) => left.node.compareDocumentPosition(right.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
    for (const {node, slot} of members) node.after(slot);
  }
  return (ids, profile) => {
    for (const [host, members] of groups) {
      const wanted = profile === "own" && ids ? [...members].sort((a, b) => ids.indexOf(a.item.id) - ids.indexOf(b.item.id)) : members;
      members.forEach(({slot}, index) => {
        const node = wanted[index].node;
        if (slot.previousSibling !== node) host.insertBefore(node, slot);
      });
    }
  };
}

function toolkitInstallEditorStatusBar(area, config) {
  const editor = document.getElementById(`${area}-workspace`);
  const row = editor?.querySelector(config.row);
  if (!row) return;
  row.classList.add("toolkit-custom-status");
  row.tabIndex = 0;
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Statusleiste");
  row.setAttribute("aria-keyshortcuts", "Shift+F10");
  const readouts = toolkitStatusBarReadouts(area, editor, row);
  const items = [...config.items, ...readouts.items].map(([id, label, selector, initial = true]) => ({id, label, selector, initial}));
  const applyOrder = toolkitStatusBarSlots(row, items);
  const defaults = items.map(item => item.id);
  const profiles = [["own", "Eigen"], ["compact", "Kompakt"], ["full", "Vollständig"]];
  const profile = () => profiles.find(([id]) => id === toolkitStatusSettings(area, "profile"))?.[0] ?? "own";
  const isVisible = (item, mode = profile()) => mode === "full" || (mode === "compact" ? item.initial : toolkitStatusBarVisible(area, item));
  const layout = () => {
    const stored = toolkitStatusSettings(area, "order");
    try { return [...new Set([...(JSON.parse(stored) ?? []).filter(id => defaults.includes(id)), ...defaults])]; }
    catch { return defaults; }
  };
  let panel, editorBar, dragged, lastOrder;

  function setProfile(mode) {
    toolkitStatusSettings(area, "profile", mode);
    update();
  }

  function move(item, target) {
    const ids = [...layout()];
    const prior = ids.indexOf(item);
    if (target < 0 || target >= ids.length || target === prior) return;
    ids.splice(prior, 1);
    ids.splice(target, 0, item);
    toolkitStatusSettings(area, "order", JSON.stringify(ids));
    setProfile("own");
    if (editorBar) editorBar.announcement.textContent = `${items.find(entry => entry.id === item).label}, Position ${target + 1}`;
    editorBar?.chips.get(item)?.focus({preventScroll:true});
  }

  function showEditor() {
    if (editorBar) { editorBar.host.querySelector("button")?.focus(); return; }
    const host = Po("div", "", "toolkit-status-editor");
    host.setAttribute("role", "group");
    host.setAttribute("aria-label", "Statusleiste bearbeiten");
    host.setAttribute("popover", "manual");
    const place = () => {
      const rowBox = toolkitInterfaceRect(row);
      const zoom = toolkitInterfaceScale();
      const available = document.documentElement.clientWidth / zoom;
      const width = Math.min(rowBox.right - rowBox.left, available - 16, 580);
      host.style.inlineSize = Math.max(0, width) + "px";
      host.style.left = Math.max(8, Math.min(rowBox.left, available - width - 8)) + "px";
      host.style.bottom = Math.max(8, document.documentElement.clientHeight / zoom - rowBox.top + 6) + "px";
    };
    const closeOnSwitch = () => {
      if (editor.hidden || row.getClientRects().length === 0) close(false);
    };
    const controls = Po("div", "", "toolkit-status-editor-controls");
    const switcher = Po("div", "", "toolkit-status-profiles");
    switcher.setAttribute("role", "group");
    switcher.setAttribute("aria-label", "Leistenprofil");
    const modes = new Map(profiles.map(([mode, label]) => {
      const button = Po("button", label);
      button.type = "button";
      button.dataset.toolkitNoIcon = "";
      button.onclick = () => setProfile(mode);
      switcher.append(button);
      return [mode, button];
    }));
    const done = Po("button", "", "toolkit-status-editor-done");
    done.type = "button";
    done.setAttribute("aria-label", "Leistenbearbeitung schließen");
    done.title = "Leistenbearbeitung schließen";
    done.append(kv("x"));
    const close = (refocus = true) => {
      window.removeEventListener("resize", place);
      document.removeEventListener("kulinna:workspace-changed", closeOnSwitch);
      if (host.matches(":popover-open")) host.hidePopover();
      host.remove();
      row.removeAttribute("data-toolkit-status-editing");
      editorBar = undefined;
      dragged = undefined;
      if (refocus) row.focus({preventScroll:true});
    };
    done.onclick = () => close();
    controls.append(switcher, done);
    const list = Po("div", "", "toolkit-status-edit-items");
    const announcement = Po("span", "", "toolkit-status-announcement");
    announcement.setAttribute("role", "status");
    const chips = new Map(items.map(item => {
      const button = Po("button", "", "toolkit-status-edit-item");
      button.type = "button";
      button.draggable = true;
      button.title = "Ziehen oder mit Pfeiltasten verschieben. Klicken zum Ein- oder Ausblenden.";
      button.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight");
      const handle = kv("grip-vertical");
      button.append(handle, Po("span", item.label));
      let suppressClickUntil = 0;
      button.onclick = () => { if (performance.now() > suppressClickUntil) set(item, !isVisible(item)); };
      button.onkeydown = event => {
        if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        move(item.id, layout().indexOf(item.id) + (event.key === "ArrowLeft" ? -1 : 1));
      };
      button.ondragstart = event => {
        dragged = item.id;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("application/x-kulinna-status-item", item.id);
      };
      button.ondragover = event => {
        if (!dragged || dragged === item.id) return;
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = "move";
        button.dataset.toolkitStatusDrop = "";
      };
      button.ondragleave = () => button.removeAttribute("data-toolkit-status-drop");
      button.ondrop = event => {
        if (!dragged) return;
        event.preventDefault();
        event.stopPropagation();
        move(dragged, layout().indexOf(item.id));
        dragged = undefined;
        button.removeAttribute("data-toolkit-status-drop");
      };
      button.ondragend = () => {
        dragged = undefined;
        list.querySelector("[data-toolkit-status-drop]")?.removeAttribute("data-toolkit-status-drop");
      };
      let touchTarget;
      function stopTouch(event, apply) {
        if (!handle.hasPointerCapture(event.pointerId)) return;
        handle.releasePointerCapture(event.pointerId);
        touchTarget?.removeAttribute("data-toolkit-status-drop");
        if (apply && touchTarget && touchTarget !== button) {
          const targetId = [...chips].find(([, chip]) => chip === touchTarget)?.[0];
          move(item.id, layout().indexOf(targetId));
        }
        touchTarget = undefined;
        suppressClickUntil = performance.now() + 350;
      }
      handle.addEventListener("pointerdown", event => {
        if (event.pointerType !== "touch") return;
        event.preventDefault();
        handle.setPointerCapture(event.pointerId);
      });
      handle.addEventListener("pointermove", event => {
        if (!handle.hasPointerCapture(event.pointerId)) return;
        const next = document.elementFromPoint(event.clientX, event.clientY)?.closest(".toolkit-status-edit-item");
        if (next === touchTarget) return;
        touchTarget?.removeAttribute("data-toolkit-status-drop");
        touchTarget = list.contains(next) ? next : undefined;
        if (touchTarget && touchTarget !== button) touchTarget.dataset.toolkitStatusDrop = "";
      });
      handle.addEventListener("pointerup", event => stopTouch(event, true));
      handle.addEventListener("pointercancel", event => stopTouch(event, false));
      return [item.id, button];
    }));
    host.append(controls, list, announcement);
    row.append(host);
    row.dataset.toolkitStatusEditing = "";
    place();
    host.showPopover();
    window.addEventListener("resize", place, {passive:true});
    document.addEventListener("kulinna:workspace-changed", closeOnSwitch);
    editorBar = {host, list, chips, modes, announcement, order:undefined};
    host.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      close();
    });
    update();
    editorBar.chips.values().next().value?.focus({preventScroll:true});
  }

  function update() {
    const mode = profile();
    const savedOrder = layout();
    const orderKey = mode === "own" ? savedOrder.join() : "";
    if (lastOrder !== orderKey) {
      applyOrder(savedOrder, mode);
      lastOrder = orderKey;
    }
    let changed = Boolean(toolkitStatusSettings(area, "order")) || mode !== "own";
    for (const item of items) {
      const visible = isVisible(item, mode);
      if (toolkitStatusBarVisible(area, item) !== item.initial) changed = true;
      const nodes = row.querySelectorAll(item.selector);
      for (const node of nodes) node.toggleAttribute("data-toolkit-status-off", !visible);
      const toggle = panel?.toggles.get(item.id);
      if (toggle) toggle.checked = visible;
      editorBar?.chips.get(item.id)?.setAttribute("aria-pressed", String(visible));
    }
    if (editorBar) {
      for (const [id, button] of editorBar.modes) button.setAttribute("aria-pressed", String(id === mode));
      if (editorBar.order !== orderKey) {
        const ids = mode === "own" ? savedOrder : defaults;
        for (const id of ids) editorBar.list.append(editorBar.chips.get(id));
        editorBar.order = orderKey;
      }
    }
    if (panel) panel.reset.disabled = !changed;
    readouts.update();
  }

  function set(item, visible) {
    toolkitStatusBarSet(area, item, visible);
    setProfile("own");
  }

  function reset() {
    for (const item of items) toolkitStatusBarSet(area, item, item.initial);
    toolkitStatusSettings(area, "order", "");
    setProfile("own");
    panel?.toggles.values().next().value?.focus();
  }

  function menu(event) {
    if (event.defaultPrevented || event.target.closest("input,select,textarea,[contenteditable=true],.toolkit-status-editor") ||
      event.type === "contextmenu" && event.shiftKey && event.button === 2) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = row.getBoundingClientRect();
    sd({x: event.clientX || rect.left + 8, y: event.clientY || rect.top,
      anchor: row, restoreFocus: row, items: [
        {label: "In der Statusleiste bearbeiten", icon: "sliders-horizontal", action: showEditor},
        null,
        ...items.map(item => {
          const checked = isVisible(item);
          return {label: item.label, icon: checked ? "check" : "square", checked, action: () => set(item, !checked)};
        }),
        null,
        {label: "Statusleiste anpassen", icon: "sliders-horizontal", action: () => {
          toolkitOpenAdvanced(area, {panel: "status-bar", focus: row});
        }},
      ]});
  }

  row.addEventListener("contextmenu", menu);
  row.addEventListener("keydown", event => {
    if (event.key === "ContextMenu" || event.key === "F10" && event.shiftKey) menu(event);
  });

  registerToolkitAdvancedPanel(area, {key: "status-bar", title: "Statusleiste", mount(container) {
    const choices = Po("fieldset", "", "toolkit-status-choices");
    choices.setAttribute("aria-label", "Anzeigen in der Statusleiste");
    const toggles = new Map();
    for (const item of items) {
      const label = Po("label", "", "kit-setting-inline");
      const toggle = Po("input");
      toggle.type = "checkbox";
      toggle.addEventListener("change", () => set(item, toggle.checked));
      label.append(toggle, Po("span", item.label));
      choices.append(label);
      toggles.set(item.id, toggle);
    }
    const restore = Po("button", "", "toolkit-status-reset");
    restore.type = "button";
    restore.append(kv("rotate-ccw"), Po("span", "Standard wiederherstellen"));
    restore.addEventListener("click", reset);
    const customize = Po("button", "", "toolkit-status-reset");
    customize.type = "button";
    customize.append(kv("sliders-horizontal"), Po("span", "In der Statusleiste bearbeiten"));
    customize.onclick = showEditor;
    container.append(choices, customize, restore);
    panel = {toggles, reset: restore};
    update();
  }});

  toolkitStatusBarRefresh.set(area, update);
  update();
}

function toolkitInstallStatusBars() {
  for (const [area, config] of Object.entries(toolkitStatusBarEditors)) toolkitInstallEditorStatusBar(area, config);
  window.addEventListener("storage", event => {
    if (!event.key) {
      toolkitStatusBarMemory.clear();
      for (const update of toolkitStatusBarRefresh.values()) update();
    } else if (event.key.startsWith(toolkitStatusBarPreference)) {
      toolkitStatusBarMemory.delete(event.key);
      const area = event.key.slice(toolkitStatusBarPreference.length).split(".", 1)[0];
      toolkitStatusBarRefresh.get(area)?.();
    }
  });
}

queueMicrotask(toolkitInstallStatusBars);
