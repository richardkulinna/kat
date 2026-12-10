const toolkitCommentAreas = ["home", "writer", "slides", "data", "design", "motion", "pdf", "text", "references", "invoice"];
const toolkitCommentRows = new WeakMap();
const toolkitCommentDrafts = new Map();
let toolkitCommentMenuContext;
let toolkitCommentChannel;
let toolkitCommentSelection;
let toolkitCommentCreateInline;
const toolkitPresentTextSelector = ".slide-inline-edit, .slide-table-cell-edit, #slides-notes";
const toolkitPresentTextCommits = new WeakMap();
const toolkitPresentHeldSelections = new WeakMap();
const toolkitPresentPointerSelections = new WeakMap();

function toolkitBindPresentTextCommit(field, commit) {
  const finish = () => {
    field.removeEventListener("blur", blur);
    toolkitPresentTextCommits.delete(field);
    commit();
  };
  const blur = () => {
    if (!toolkitPresentHeldSelections.has(field)) finish();
  };
  toolkitPresentTextCommits.set(field, finish);
  field.addEventListener("blur", blur);
}

function toolkitPresentContextSelection() {
  return toolkitCommentMenuContext?.presentSelection;
}

function toolkitHoldPresentContextSelection(selection) {
  if (!selection?.field.isConnected) return;
  const {field, start, end, direction} = selection;
  toolkitPresentHeldSelections.set(field, selection);
  return () => {
    if (toolkitPresentHeldSelections.get(field) !== selection) return;
    toolkitPresentHeldSelections.delete(field);
    if (!field.isConnected) return;
    field.setSelectionRange(start, end, direction);
    // Mouse dismissal can leave focus elsewhere. Publish the original editor's draft then.
    queueMicrotask(() => {
      if (field.isConnected && document.activeElement !== field && !toolkitPresentHeldSelections.has(field)) {
        toolkitPresentTextCommits.get(field)?.();
      }
    });
  };
}

function toolkitKeepPresentContextFocus(menu, actions, selection, closeMenu, options) {
  const field = selection?.field;
  if (!field || selection.keyboard || field !== document.activeElement) return false;
  // Preserve the browser's visible highlight until the mouse selects an action.
  // Keyboard navigation still hands normal focus to the actual menu items.
  menu.addEventListener("mousedown", event => {
    if (event.button === 0 && event.target.closest("[role=menuitem]")) event.preventDefault();
  }, options);
  field.addEventListener("keydown", event => {
    if (event.key === "Escape" || event.key === "Tab") {
      event.stopImmediatePropagation();
      if (event.key === "Escape") event.preventDefault();
      closeMenu();
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      (event.key === "ArrowUp" || event.key === "End" ? actions.at(-1) : actions[0]).focus();
    } else closeMenu();
  }, {...options, capture: true});
  return true;
}

function toolkitSnapshotPresentSelection(field) {
  return {field, start: field.selectionStart, end: field.selectionEnd, direction: field.selectionDirection};
}

function toolkitCommentScope(area, target) {
  const prefix = toolkitIsolationPrefix() || "shared";
  if (area === "home") {
    const row = target?.closest(".toolkit-home-file-row");
    const file = row && toolkitCommentRows.get(row);
    if (!file) return toolkitCommentSelection?.scope.area === "home" ? toolkitCommentSelection.scope : null;
    return {...file, area, key: `document-comments:v1:${prefix}:${file.workspace}:${encodeURIComponent(file.id)}`};
  }
  if (area !== document.body.dataset.activeWorkspace || Q0?.area) return null;
  const record = area === "references" ? Ah() : Ls[area]?.documents().find(item => item.active);
  if (!record?.id) return null;
  return {area, workspace: area, id: record.id, title: record.title || record.csl?.title || "Quelle",
    key: `document-comments:v1:${prefix}:${area}:${encodeURIComponent(record.id)}`};
}

function toolkitCommentsBindDocumentRow(row, main, record, archive) {
  const workspace = toolkitCommentAreas.includes(record.workspace) ? record.workspace : "home";
  const id = String(record.documentId ?? record.id ?? "");
  if (!id) return;
  toolkitCommentRows.set(row, {workspace, id, rowId: String(record.id), title: toolkitHomeName(record, archive)});
  main.addEventListener("focus", () => {
    const scope = toolkitCommentScope("home", main);
    toolkitCommentSelection = {scope, anchor: {kind: "file", label: scope.title, rowId: scope.rowId}};
  });
}

async function toolkitCommentUpdate(scope, change) {
  const database = await Kv();
  const comments = await new Promise((resolve, reject) => {
    const transaction = database.transaction("decks", "readwrite");
    const store = transaction.objectStore("decks");
    let next;
    const request = store.get(scope.key);
    request.onsuccess = () => {
      next = change(Array.isArray(request.result) ? request.result : []);
      if (next.length) store.put(next, scope.key);
      else store.delete(scope.key);
    };
    transaction.oncomplete = () => resolve(next);
    transaction.onabort = () => reject(transaction.error ?? new Error("Kommentar konnte nicht gespeichert werden."));
  });
  document.dispatchEvent(new CustomEvent("kulinna:comments", {detail: scope.key}));
  toolkitCommentChannel?.postMessage(scope.key);
  return comments;
}

function toolkitCommentTextTarget(text, start, end, kind = "text") {
  if (!Number.isInteger(start) || end <= start) return null;
  // Avoid retaining the remainder of the source document in comment metadata.
  const quote = text.slice(start, Math.min(end, start + 512));
  if (!quote.trim()) return null;
  return {kind, label: quote.trim().replace(/\s+/gu, " ").slice(0, 100), offset: start, quote,
    repeated: text.indexOf(quote) !== text.lastIndexOf(quote),
    prefix: text.slice(Math.max(0, start - 45), start), suffix: text.slice(start + quote.length, start + quote.length + 45)};
}

function toolkitCommentMatchText(text, anchor) {
  const {quote, prefix, suffix, offset} = anchor;
  if (!quote || typeof text !== "string") return -1;
  let best = -1;
  let highest = -1;
  let ties = 0;
  let count = 0;
  for (let found = text.indexOf(quote); found >= 0; found = text.indexOf(quote, found + 1)) {
    count++;
    let before = 0;
    let after = 0;
    while (before < prefix.length && found - before > 0 && text[found - before - 1] === prefix.at(-before - 1)) before++;
    while (after < suffix.length && text[found + quote.length + after] === suffix[after]) after++;
    const score = before + after;
    if (score > highest) { highest = score; best = found; ties = 1; }
    else if (score === highest) ties++;
  }
  if (count === 1 && !anchor.repeated || ties === 1 && highest >= Math.min(5, prefix.length + suffix.length) && highest > 0) return best;
  if (!anchor.repeated && highest === prefix.length + suffix.length && text.startsWith(quote, offset) &&
      text.slice(Math.max(0, offset - prefix.length), offset) === prefix &&
      text.startsWith(suffix, offset + quote.length)) return offset;
  return -1;
}

function toolkitCommentInvoiceRow(rows, anchor) {
  const matches = rows.filter(row => row.querySelector('[data-toolkit-comment-invoice-column="description"]')?.value.trim() === anchor.description);
  if (matches.length > 1 && anchor.fingerprint) {
    const exact = matches.filter(row => toolkitCommentInvoiceFingerprint(row) === anchor.fingerprint);
    if (exact.length === 1) return exact[0];
  }
  return matches.length === 1 ? matches[0] : null;
}

function toolkitCommentInvoiceFingerprint(row) {
  return JSON.stringify(["description", "quantity", "unit", "price"].map(field =>
    row.querySelector(`[data-toolkit-comment-invoice-column="${field}"]`)?.value.trim() ?? ""));
}

function toolkitCommentWriterText(doc, to = doc.content.size) {
  return doc.textBetween(0, to, "\n", "\ufffc");
}

function toolkitCommentWriterPosition(doc, offset) {
  let start = 1;
  let end = doc.content.size;
  while (start < end) {
    const middle = Math.floor((start + end) / 2);
    if (toolkitCommentWriterText(doc, middle).length >= offset) end = middle;
    else start = middle + 1;
  }
  // Between two blocks the separator and the next character can share one position.
  // Move past document/block boundaries without dropping the first text character.
  for (let position = start; position < Math.min(start + 5, doc.content.size); position++) {
    if (doc.resolve(position).parent.inlineContent && toolkitCommentWriterText(doc, position).length === offset) return position;
  }
  return start;
}

function toolkitCommentCapture(area, target, event) {
  const scope = toolkitCommentScope(area, target);
  if (!scope) return null;
  if (area === "home" && !target?.closest(".toolkit-home-file-row")) return toolkitCommentSelection;
  const result = toolkitCommentAnchor(scope, target, event);
  if (!result) return null;
  const {nativeSelection, ...anchor} = result;
  return {scope, anchor, nativeSelection, target};
}

function toolkitCommentAnchor(scope, target, event) {
  const {area} = scope;
  const inWorkspace = target?.closest(`#${area}-workspace`);
  if (event && !inWorkspace) return null;
  if (area === "home") return {kind: "file", label: scope.title, rowId: scope.rowId};
  if (area === "text" && (!event || zn.contentDOM.contains(target))) {
    const {doc, selection: {main}} = zn.state;
    return main.empty ? null : toolkitCommentTextTarget(toolkitCodeSourceText(nt, doc), main.from, main.to);
  }
  if (area === "writer") {
    if (target?.id === "writer-tex-source") return toolkitCommentTextTarget(target.value, target.selectionStart, target.selectionEnd, "latex");
    const editor = De?.editor;
    if (!editor || event && !editor.view.dom.contains(target)) return null;
    const {doc, selection} = editor.state;
    if (selection.empty) return null;
    const quote = doc.textBetween(selection.from, selection.to, "\n", "\ufffc");
    const start = toolkitCommentWriterText(doc, selection.to).length - quote.length;
    return toolkitCommentTextTarget(toolkitCommentWriterText(doc), start, start + quote.length);
  }
  if (area === "slides") {
    const slide = yt();
    const node = target?.closest("#slides-stage .slide-object[data-id]");
    const field = target?.closest(toolkitPresentTextSelector);
    const object = node ? slide?.objects.find(item => item.id === node.dataset.id) : !event && Ho().at(-1);
    if (field instanceof HTMLTextAreaElement) {
      const previous = event && toolkitPresentPointerSelections.get(field);
      if (previous) toolkitPresentPointerSelections.delete(field);
      const {start, end, direction} = previous ?? toolkitSnapshotPresentSelection(field);
      const text = toolkitCommentTextTarget(field.value, start, end, "slide-text");
      if (text) {
        const cell = field.closest("[data-table-cell]");
        const notes = field.id === "slides-notes";
        return {...text, slideId: slide.id, objectId: notes ? null : object?.id, notes,
          row: cell ? Number(cell.dataset.row) : null, column: cell ? Number(cell.dataset.column) : null,
          label: `Folie ${Jr + 1} · ${text.label}`,
          nativeSelection: {field, start, end, direction, keyboard: event?.clientX === 0 && event.clientY === 0}};
      }
    }
    return object ? {kind: "slide", slideId: slide.id, objectId: object.id,
      label: `Folie ${Jr + 1} · ${object.text?.trim().slice(0, 60) || object.alt || object.type || "Objekt"}`} : null;
  }
  if (area === "design") {
    const node = target?.closest("[data-layer], [data-layer-id]");
    const id = node?.dataset.layer ?? node?.dataset.layerId;
    const layer = id ? Re?.document.layers.find(item => item.id === id) : !event && q0().at(-1);
    return layer ? {kind: "artboard", artboardId: Re.document.artboardId, layerId: layer.id,
      label: `${Re.document.artboardLabel} · ${layer.name || layer.text?.slice(0, 60) || layer.type || "Ebene"}`} : null;
  }
  if (area === "motion") {
    const node = target?.closest("[data-layer]");
    const layer = !Ue ? null : node ? qt().layers.find(item => item.id === node.dataset.layer)
      : event && target.closest("#motion-canvas") ? QT(qt(), Ue.time, wA(event)) : !event && sa();
    return layer ? {kind: "motion", layerId: layer.id, label: layer.name || layer.text?.slice(0, 60) || "Ebene"} : null;
  }
  if (area === "data") {
    if (ve?.chart && target?.closest("#data-chart-panel")) return {kind: "chart", label: "Diagramm"};
    const cell = target?.closest(".data-grid-cell[data-row], [data-media-cell]");
    const raw = cell?.dataset.mediaCell;
    const coordinates = cell?.dataset.row != null ? {row: Number(cell.dataset.row), column: Number(cell.dataset.column)}
      : raw != null ? {row: Math.floor(Number(raw) / 80), column: Number(raw) % 80}
      : !event || target?.matches("#data-expression, .data-cell-editor") ? ve?.selected : null;
    return coordinates ? {kind: "cell", ...coordinates, label: Ma(coordinates.row, coordinates.column)} : null;
  }
  if (area === "pdf" && Be) {
    const mark = target?.closest("[data-mark-id]");
    if (mark) return {kind: "pdf-mark", page: Be.page, pageId: Di()?.id, markId: mark.dataset.markId, label: `Seite ${Be.page + 1} · Markierung`};
    const selection = target && toolkitSpeechSelection(target);
    const layer = selection?.element?.closest(".textLayer");
    if (!layer) return null;
    const offset = toolkitSpeechSelectionOffset(layer, selection);
    const anchor = toolkitCommentTextTarget(layer.textContent, offset, offset + selection.text.length, "pdf-text");
    return anchor ? {...anchor, page: Be.page, pageId: Di()?.id, label: `Seite ${Be.page + 1} · ${anchor.label}`} : null;
  }
  if (area === "references") {
    const note = target?.closest("[data-toolkit-comment-reference-note]");
    if (note) return {kind: "reference-note", noteId: note.dataset.toolkitCommentReferenceNote,
      label: note.querySelector("blockquote")?.textContent.trim().slice(0, 100) || "Anmerkung"};
    const input = target?.closest("#refs-form [name], #refs-notes-text");
    if (input) return {kind: "reference-field", field: input.id === "refs-notes-text" ? "notes" : input.name,
      label: toolkitCommentFieldLabel(input)};
  }
  if (area === "invoice") {
    const input = target?.closest("[data-invoice-field], [data-toolkit-comment-invoice-column], [data-toolkit-comment-invoice-issued]");
    if (!input) return null;
    const field = input.dataset.invoiceField;
    if (field) return {kind: "invoice-field", field, label: toolkitCommentFieldLabel(input)};
    const issued = input.dataset.toolkitCommentInvoiceIssued;
    if (issued) return {kind: "invoice-issued", field: issued, label: input.textContent.trim().slice(0, 100)};
    const row = input.closest(".toolkit-invoice-line");
    return {kind: "invoice-line", line: Number(row.dataset.invoiceDraftLine), field: input.dataset.toolkitCommentInvoiceColumn,
      description: row.querySelector('[data-toolkit-comment-invoice-column="description"]').value.trim(),
      fingerprint: toolkitCommentInvoiceFingerprint(row),
      label: `${row.querySelector("legend").textContent} · ${toolkitCommentFieldLabel(input)}`};
  }
  return null;
}

function toolkitCommentFieldLabel(input) {
  return input.labels?.[0]?.querySelector("span")?.textContent.trim() || input.labels?.[0]?.textContent.trim().slice(0, 80) ||
    input.getAttribute("aria-label") || input.name || (input.id === "refs-notes-text" ? "Notizen" : input.dataset.invoiceField);
}

function toolkitCommentPdfPage(anchor) {
  const pages = Be?.project.pages ?? [];
  if (!anchor.pageId) return anchor.page;
  const index = pages.findIndex(page => page.id === anchor.pageId);
  return index;
}

function toolkitCommentDomRange(node, start, end) {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let offset = 0;
  let started = false;
  while (walker.nextNode()) {
    const text = walker.currentNode;
    const next = offset + text.length;
    if (!started && start < next) {
      range.setStart(text, start - offset);
      started = true;
    }
    if (started && end <= next) {
      range.setEnd(text, end - offset);
      return range;
    }
    offset = next;
  }
  return null;
}

function toolkitCommentButton(label, icon, action, {primary = false} = {}) {
  const button = Po("button", "", primary ? "primary" : "toolkit-icon-only");
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.prepend(kv(icon));
  button.addEventListener("click", action);
  return button;
}

function toolkitOpenComments(area = document.body.dataset.activeWorkspace, selection = toolkitCommentCapture(area, document.activeElement)) {
  if (!selection || selection.scope.area !== area) return false;
  toolkitCommentSelection = selection;
  return toolkitCommentCreateInline?.(selection) ?? false;
}

function toolkitCommentMenuItems(items) {
  const current = toolkitCommentMenuContext;
  if (!current || current.used) return items;
  current.used = true;
  if (items.some(item => item?.label === "Kommentieren")) return items;
  return [...items, ...(items.length && items.at(-1) ? [null] : []), current.item];
}

function toolkitInstallComments() {
  if (typeof BroadcastChannel === "function") {
    toolkitCommentChannel = new BroadcastChannel("kulinna.toolkit.comments" + toolkitDocumentUiScope());
    toolkitCommentChannel.onmessage = event => document.dispatchEvent(new CustomEvent("kulinna:comments", {detail: event.data}));
  }
  toolkitInstallInlineComments();
  toolkitInstallCommentHistory();
  function updateSelection(event) {
    if (!(event.target instanceof Element) || event.target.closest(".toolkit-context-menu, .toolkit-comment-inline")) return;
    const area = document.body.dataset.activeWorkspace;
    const target = event.target;
    const capture = toolkitCommentCapture(area, target);
    if (capture || ["text", "writer"].includes(area) && target.closest(`#${area}-workspace`)) {
      toolkitCommentSelection = capture;
    }
  }
  document.addEventListener("focusin", event => {
    if (event.target.matches?.(".toolkit-home-file-row button, [data-invoice-field], [data-toolkit-comment-invoice-column], #refs-form [name], #refs-notes-text")) updateSelection(event);
  });
  document.addEventListener("pointerdown", event => {
    const field = event.target;
    if (event.button !== 2 || event.shiftKey || field !== document.activeElement ||
      !(field instanceof HTMLTextAreaElement) || !field.matches(toolkitPresentTextSelector)) return;
    const snapshot = toolkitSnapshotPresentSelection(field);
    toolkitPresentPointerSelections.set(field, snapshot);
    if (snapshot.start !== snapshot.end) event.preventDefault();
  }, true);
  document.addEventListener("pointerup", event => { if (event.button === 0) updateSelection(event); });
  document.addEventListener("keyup", event => {
    if (event.shiftKey || ["Tab", "Enter", " "].includes(event.key) ||
        (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") updateSelection(event);
  });
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.repeat || !event.altKey || !(event.ctrlKey || event.metaKey) ||
      event.shiftKey || event.getModifierState("AltGraph") || event.key.toLowerCase() !== "m" ||
      document.querySelector("dialog:modal") || !(event.target instanceof Element)) return;
    const area = document.body.dataset.activeWorkspace;
    const selection = toolkitCommentCapture(area, event.target);
    if (selection && toolkitOpenComments(area, selection)) event.preventDefault();
  });
  document.addEventListener("contextmenu", event => {
    if (event.shiftKey && event.button === 2 || document.querySelector("dialog:modal") || !(event.target instanceof Element)) return;
    const area = document.body.dataset.activeWorkspace;
    if (area === "pdf") return;
    const selection = toolkitCommentCapture(area, event.target, event);
    if (!selection) return;
    const {scope, anchor} = selection;
    const open = () => {
      const active = toolkitCommentScope(area, event.target);
      if (scope.key === active?.key) toolkitOpenComments(area, selection);
    };
    const field = event.target.closest(toolkitPresentTextSelector);
    const presentSelection = selection.nativeSelection ?? (field ? {...toolkitSnapshotPresentSelection(field),
      keyboard: event.clientX === 0 && event.clientY === 0} : null);
    const current = {used: false, presentSelection, item: {label: "Kommentieren", icon: "message-square-plus", action: open}};
    toolkitCommentMenuContext = current;
    event.preventDefault();
    // Give each app first chance to provide its usual editing context menu.
    setTimeout(() => {
      if (toolkitCommentMenuContext !== current) return;
      toolkitCommentMenuContext = null;
      if (current.used || scope.key !== toolkitCommentScope(area, event.target)?.key) return;
      const focus = event.target.closest("button, textarea, input, [tabindex]") ?? document.activeElement;
      const rect = focus?.getBoundingClientRect();
      const copyText = presentSelection ? presentSelection.field.value.slice(presentSelection.start, presentSelection.end)
        : toolkitSpeechSelection(event.target)?.text || anchor.quote;
      const copy = copyText && {label: "Kopieren", icon: "copy", action: async () => {
        try { await navigator.clipboard.writeText(copyText); }
        catch { document.execCommand("copy"); }
      }};
      sd({x: event.clientX || rect?.left || 0, y: event.clientY || rect?.bottom || 0, anchor: focus,
        items: [copy, current.item].filter(Boolean), presentSelection});
    }, 0);
  }, true);
}

queueMicrotask(() => queueMicrotask(toolkitInstallComments));
