const toolkitInvoiceClipboardMime = "application/x-kulinna-invoice-element+json";
const toolkitInvoiceElementStyle = ["font", "fontSize", "weight", "color", "lineHeight", "padding", "align"];
const toolkitInvoiceClipboardGeometry = ["x", "y", "width", "height", "rotation", "keepAspect"];
const toolkitInvoiceHistoryDepth = 60;

function toolkitInvoiceLayoutEqual(before, after) {
  if (before === after) return true;
  if (!before || !after || typeof before !== "object" || typeof after !== "object") return false;
  if (Array.isArray(before) !== Array.isArray(after)) return false;
  const keys = Object.keys(before);
  return keys.length === Object.keys(after).length &&
    keys.every(key => Object.hasOwn(after, key) && toolkitInvoiceLayoutEqual(before[key], after[key]));
}

function toolkitInvoiceCopyFields(source, keys) {
  return Object.fromEntries(keys.filter(key => Object.hasOwn(source, key)).map(key => [key, source[key]]));
}

function toolkitInvoiceClipboardData(data) {
  const format = data.getData(toolkitInvoiceClipboardMime);
  if (format && format.length <= 2048) {
    try {
      const {version, type, box} = JSON.parse(format);
      if (version === 1 && ["style", "rule", "text"].includes(type) && box && typeof box === "object" && !Array.isArray(box)) {
        const fields = toolkitInvoiceCopyFields(box, [...toolkitInvoiceElementStyle, ...toolkitInvoiceClipboardGeometry, "text"]);
        const scalars = Object.entries(fields).filter(([key, value]) => typeof value === "string" ||
          Number.isFinite(value) || key === "keepAspect" && typeof value === "boolean");
        return {type, box: Object.fromEntries(scalars)};
      }
    } catch { /* use the plain text form of the clipboard */ }
  }
  const text = data.getData("text/plain").replace(/\r\n?/gu, "\n").replace(/\0/gu, "").trim().slice(0, 240);
  return text ? {type: "text", box: {text}, plain: true} : null;
}

function toolkitInvoiceTemplateHistory({section, toolbar, tool, getState, restore, focusedBox, remove, updateStyle, add, announce: say, busy}) {
  const undoStack = [];
  const redoStack = [];
  let applying = false;
  let groupedBy = null;
  let lastGroup = null;

  const group = Po("div", "", "invoice-editorial-history");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Bearbeitungsverlauf");
  const undo = tool("Rückgängig", "undo-2", () => step(undoStack, redoStack, "Rückgängig gemacht."), true);
  const redo = tool("Wiederholen", "redo-2", () => step(redoStack, undoStack, "Wiederholt."), true);
  undo.title = "Rückgängig (Strg+Z)";
  redo.title = "Wiederholen (Strg+Y)";
  undo.setAttribute("aria-keyshortcuts", "Control+Z Meta+Z");
  redo.setAttribute("aria-keyshortcuts", "Control+Y Control+Shift+Z Meta+Shift+Z");
  group.append(undo, redo);
  toolbar.prepend(group);

  function sync() {
    undo.disabled = !undoStack.length;
    redo.disabled = !redoStack.length;
  }

  function step(from, to, message) {
    if (!from.length || busy()) return;
    const active = document.activeElement;
    const restoreButton = group.contains(active);
    const focus = focusedBox();
    const previous = from.pop();
    to.push(getState());
    lastGroup = null;
    applying = true;
    sync();
    try { restore(previous, Boolean(focus)); }
    finally { applying = false; }
    if (restoreButton && active.disabled) (undo.disabled ? redo : undo).focus({preventScroll: true});
    say(message);
  }

  function active(event) {
    if (event.defaultPrevented || event.isComposing || busy() || !(event.target instanceof Element) ||
        event.target.closest("input,textarea,select,[contenteditable]:not([contenteditable=false])")) return false;
    const selection = document.getSelection();
    return !selection || selection.isCollapsed || !section.contains(selection.anchorNode);
  }

  section.addEventListener("keydown", event => {
    if (!active(event) || event.altKey) return;
    const key = event.key.toLowerCase();
    const command = event.ctrlKey || event.metaKey;
    const backwards = command && key === "z" && !event.shiftKey;
    const forwards = command && (key === "z" && event.shiftKey || key === "y" && !event.shiftKey);
    if (backwards || forwards) {
      event.preventDefault();
      event.stopPropagation();
      if (backwards) step(undoStack, redoStack, "Rückgängig gemacht.");
      else step(redoStack, undoStack, "Wiederholt.");
      return;
    }
    if (command || event.shiftKey || key !== "delete") return;
    const {layout, selected} = getState();
    const box = event.target.closest("[data-box-key]")?.dataset.boxKey ?? selected;
    if (!layout.editorial?.decorations.some(item => item.id === box)) return;
    event.preventDefault();
    event.stopPropagation();
    remove(box);
    say("Element entfernt.");
  });

  function copy(event) {
    if (!active(event) || !event.clipboardData) return;
    const {layout, selected} = getState();
    const key = event.target.closest("[data-box-key]")?.dataset.boxKey ?? selected;
    const decoration = layout.editorial?.decorations.find(item => item.id === key);
    const box = decoration ?? layout.editorial?.blocks[key];
    if (!box) return;
    const cut = event.type === "cut";
    event.preventDefault();
    event.stopPropagation();
    if (cut && !decoration) {
      say("Ausschneiden ist für Freitext und Trennlinien verfügbar.");
      return;
    }
    const style = key === "logo" ? ["align", "padding"] : toolkitInvoiceElementStyle;
    const fields = decoration ? [...style, ...toolkitInvoiceClipboardGeometry, "text"] : style;
    try {
      event.clipboardData.setData(toolkitInvoiceClipboardMime, JSON.stringify({
        version: 1, type: decoration?.type ?? "style", box: toolkitInvoiceCopyFields(box, fields),
      }));
      if (decoration?.type === "text") event.clipboardData.setData("text/plain", decoration.text);
    } catch {
      say("Die Zwischenablage ist gerade nicht verfügbar.");
      return;
    }
    if (cut) remove(key);
    say(cut ? "Element ausgeschnitten." : decoration ? "Element kopiert." : "Gestaltung kopiert.");
  }

  function paste(event) {
    if (!active(event) || !event.clipboardData) return;
    const {layout, selected} = getState();
    if (!layout.editorial) return;
    const item = toolkitInvoiceClipboardData(event.clipboardData);
    if (!item) return;
    const key = event.target.closest("[data-box-key]")?.dataset.boxKey ?? selected;
    event.preventDefault();
    event.stopPropagation();
    if (item.type === "style") {
      const decoration = layout.editorial.decorations.find(box => box.id === key);
      const keys = key === "logo" ? ["align", "padding"] : decoration?.type === "rule" ? ["color"] : toolkitInvoiceElementStyle;
      const style = toolkitInvoiceCopyFields(item.box, keys);
      if (style.font === "Custom" && !layout.customFont) delete style.font;
      if (Object.keys(style).length) updateStyle(key, style);
      say(Object.keys(style).length ? "Gestaltung eingefügt." : "Wähle ein passendes Element für diese Gestaltung.");
    } else if (layout.editorial.decorations.length >= 12) {
      say("Eine Vorlage kann bis zu zwölf freie Elemente enthalten.");
    } else if (add(item, key)) {
      say("Element eingefügt.");
    }
  }

  section.addEventListener("copy", copy);
  section.addEventListener("cut", copy);
  section.addEventListener("paste", paste);
  sync();

  return {
    record() {
      if (applying) return;
      if (!groupedBy || groupedBy !== lastGroup) {
        undoStack.push(getState());
        if (undoStack.length > toolkitInvoiceHistoryDepth) undoStack.shift();
      }
      redoStack.length = 0;
      lastGroup = groupedBy;
      sync();
    },
    batch(input, change) {
      groupedBy = input;
      try { change(); } finally { groupedBy = null; }
    },
    endBatch(input) {
      if (lastGroup === input) lastGroup = null;
    },
  };
}
