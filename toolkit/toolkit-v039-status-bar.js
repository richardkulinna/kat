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
    ["selection", "Ebenenauswahl", "#design-status-selection"],
  ]},
  motion: {row: ".motion-status", items: [
    ["timecode", "Abspielposition", "[data-tk-status-readout=timecode]", false],
    ["frame-rate", "Bildrate", "[data-tk-status-readout=frame-rate]", false],
  ]},
  pdf: {row: ".pdf-status", items: [
    ["history", "Rückgängig und Wiederholen", ".pdf-action-group:not(.pdf-pagination)"],
    ["navigation", "Seitennavigation", ".pdf-pagination"],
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

function toolkitAddStatusReadout(row, id, label) {
  const readout = Po("span");
  readout.dataset.tkStatusReadout = id;
  readout.title = label;
  row.append(readout);
  return readout;
}

function toolkitInstallMotionStatusReadouts(row) {
  const readouts = [["motion-timecode", "timecode", "Abspielposition"], ["motion-project-rate", "frame-rate", "Bildrate"]];
  for (const [sourceId, id, label] of readouts) {
    const source = document.getElementById(sourceId);
    if (!source) continue;
    const readout = toolkitAddStatusReadout(row, id, label);
    const update = () => { readout.textContent = source.textContent; };
    new MutationObserver(update).observe(source, {childList: true, characterData: true, subtree: true});
    update();
  }
}

function toolkitInstallInvoiceStatusReadouts(row) {
  const state = toolkitAddStatusReadout(row, "invoice-state", "Bearbeitungsstand");
  const lines = toolkitAddStatusReadout(row, "invoice-lines", "Anzahl der Positionen");
  const editor = document.getElementById("invoice-editor");
  if (!editor) return;
  const update = () => {
    const record = Ls.invoice?.documents().find(item => item.active);
    const count = editor.querySelectorAll(".toolkit-invoice-line").length;
    row.tabIndex = record ? 0 : -1;
    state.textContent = record ? record.versionable ? "Entwurf" : "Ausgestellt" : "";
    lines.textContent = count ? `${count} ${count === 1 ? "Position" : "Positionen"}` : "";
  };
  document.addEventListener("kulinna:documents", event => {
    if (event.detail?.workspace === "invoice") update();
  });
  update();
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
  if (area === "motion") toolkitInstallMotionStatusReadouts(row);
  if (area === "invoice") toolkitInstallInvoiceStatusReadouts(row);
  const items = config.items.map(([id, label, selector, initial = true]) => ({id, label, selector, initial}));
  let panel;

  function update() {
    let changed = false;
    for (const item of items) {
      const visible = toolkitStatusBarVisible(area, item);
      if (visible !== item.initial) changed = true;
      const nodes = area === "text" ? editor.querySelectorAll(item.selector) : row.querySelectorAll(item.selector);
      for (const node of nodes) node.toggleAttribute("data-toolkit-status-off", !visible);
      const toggle = panel?.toggles.get(item.id);
      if (toggle) toggle.checked = visible;
    }
    if (panel) panel.reset.disabled = !changed;
  }

  function set(item, visible) {
    toolkitStatusBarSet(area, item, visible);
    update();
  }

  function reset() {
    for (const item of items) toolkitStatusBarSet(area, item, item.initial);
    update();
    panel?.toggles.values().next().value?.focus();
  }

  function menu(event) {
    if (event.defaultPrevented || event.target.closest("input,select,textarea,[contenteditable=true]") ||
      event.type === "contextmenu" && event.shiftKey && event.button === 2) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = row.getBoundingClientRect();
    sd({x: event.clientX || rect.left + 8, y: event.clientY || rect.top,
      anchor: row, restoreFocus: row, items: [
        ...items.map(item => {
          const checked = toolkitStatusBarVisible(area, item);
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
    container.append(choices, restore);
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
