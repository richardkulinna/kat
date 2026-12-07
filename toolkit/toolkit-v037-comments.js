const toolkitCommentAreas = ["home", "writer", "slides", "data", "design", "motion", "pdf", "text", "references", "invoice"];
const toolkitCommentRows = new WeakMap();
const toolkitCommentDrafts = new Map();
let toolkitCommentMenuContext;
let toolkitCommentChannel;
let toolkitCommentSelection;
let toolkitCommentFocus;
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
  return {scope, anchor, nativeSelection};
}

function toolkitCommentAnchor(scope, target, event) {
  const {area} = scope;
  const inWorkspace = target?.closest(`#${area}-workspace`);
  if (event && !inWorkspace) return null;
  if (area === "home") return {kind: "file", label: scope.title, rowId: scope.rowId};
  if (area === "text" && (!event || zn.contentDOM.contains(target))) {
    const {main} = zn.state.selection;
    return toolkitCommentTextTarget(zn.state.doc.toString(), main.from, main.to);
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

async function toolkitCommentPdfLayer(workspace, page) {
  for (let frame = 0; frame < 60 && Be?.page === page; frame++) {
    const layer = workspace.querySelector(".textLayer");
    if (layer?.textContent.trim()) return layer;
    await new Promise(resolve => requestAnimationFrame(resolve));
  }
  return null;
}

function toolkitCommentHighlight(target) {
  if (!target) return false;
  target.scrollIntoView({block: "nearest", inline: "nearest"});
  const supportsFocus = target.matches("button, input, textarea, select, [tabindex]");
  if (supportsFocus) target.focus({preventScroll: true});
  target.classList.remove("toolkit-comment-target");
  requestAnimationFrame(() => {
    target.classList.add("toolkit-comment-target");
    setTimeout(() => target.classList.remove("toolkit-comment-target"), 1800);
  });
  return true;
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

async function toolkitCommentJump(scope, anchor) {
  const workspace = document.getElementById(`${scope.area}-workspace`);
  const find = (attribute, value, root = workspace) => root?.querySelector(`[${attribute}="${CSS.escape(String(value))}"]`);
  if (anchor.kind === "text" && scope.area === "text") {
    const start = toolkitCommentMatchText(zn.state.doc.toString(), anchor);
    if (start < 0) return false;
    zn.dispatch({selection: {anchor: start, head: start + anchor.quote.length}, scrollIntoView: true});
    zn.focus();
    return true;
  }
  if (anchor.kind === "text" && scope.area === "writer") {
    const editor = De?.editor;
    if (!editor) return false;
    const doc = editor.state.doc;
    const start = toolkitCommentMatchText(toolkitCommentWriterText(doc), anchor);
    if (start < 0) return false;
    const from = toolkitCommentWriterPosition(doc, start);
    const to = toolkitCommentWriterPosition(doc, start + anchor.quote.length);
    return editor.chain().setTextSelection({from, to}).scrollIntoView().focus().run();
  }
  if (anchor.kind === "latex") {
    const textarea = document.getElementById("writer-tex-source");
    const offset = textarea && toolkitCommentMatchText(textarea.value, anchor);
    if (offset >= 0 && textarea) {
      toolkitCommentHighlight(textarea);
      textarea.setSelectionRange(offset, offset + anchor.quote.length);
      return textarea === document.activeElement;
    }
    return false;
  }
  if (anchor.kind === "slide-text") {
    const index = ze?.slides.findIndex(slide => slide.id === anchor.slideId) ?? -1;
    if (index < 0) return false;
    const slide = ze.slides[index];
    const object = slide.objects.find(item => item.id === anchor.objectId);
    const inCell = Number.isInteger(anchor.row) && Number.isInteger(anchor.column);
    const content = anchor.notes ? slide.notes : inCell ? object?.rows?.[anchor.row]?.[anchor.column] : object?.text;
    if (typeof content !== "string") return false;
    const offset = toolkitCommentMatchText(content, anchor);
    if (offset < 0) return false;
    if (Jr !== index) Cy(index);
    let field;
    if (anchor.notes) {
      wD(true);
      field = je("slides-notes");
    } else {
      if (!object || object.locked || object.dataLink) return false;
      if (La !== object.id || na.size) {
        na.clear();
        La = object.id;
        u0();
      }
      const node = find("data-id", object.id, document.getElementById("slides-stage"));
      if (!node) return false;
      if (inCell) {
        const cell = N3(object.id, anchor);
        if (!cell) return false;
        zfe(object, cell);
        field = cell.querySelector(".slide-table-cell-edit");
      } else {
        Dfe(node, object);
        field = node.querySelector(".slide-inline-edit");
      }
    }
    if (!field) return false;
    toolkitCommentHighlight(field);
    field.setSelectionRange(offset, offset + anchor.quote.length);
    return true;
  }
  if (anchor.kind === "slide") {
    const index = ze?.slides.findIndex(slide => slide.id === anchor.slideId) ?? -1;
    if (index < 0 || !ze.slides[index].objects.some(item => item.id === anchor.objectId)) return false;
    if (Jr !== index) Cy(index);
    na.clear();
    La = anchor.objectId;
    u0();
    return toolkitCommentHighlight(find("data-id", anchor.objectId, document.getElementById("slides-stage")));
  }
  if (anchor.kind === "artboard") {
    if (!Re) return false;
    if (!Ax(Re.document).find(board => board.artboardId === anchor.artboardId)?.layers.some(layer => layer.id === anchor.layerId)) return false;
    wnn(anchor.artboardId);
    F1(anchor.layerId);
    return toolkitCommentHighlight(find("data-layer", anchor.layerId) ?? find("data-layer-id", anchor.layerId));
  }
  if (anchor.kind === "motion") {
    const layer = Ue && qt().layers.find(item => item.id === anchor.layerId);
    if (!layer) return false;
    Qk(layer);
    return toolkitCommentHighlight(find("data-layer", anchor.layerId));
  }
  if (anchor.kind === "cell") {
    if (!ve) return false;
    L1(anchor.row, anchor.column);
    Me("scroll").focus({preventScroll: true});
    return toolkitCommentHighlight(workspace.querySelector(".data-current-cell"));
  }
  if (anchor.kind === "chart") {
    if (!ve?.chart) return false;
    ve.chartOpen = true;
    Qye();
    return toolkitCommentHighlight(document.getElementById("data-chart-panel"));
  }
  if (anchor.kind === "pdf-mark" || anchor.kind === "pdf-text") {
    const page = toolkitCommentPdfPage(anchor);
    if (!Number.isInteger(page) || page < 0 || page >= z1()) return false;
    if (Be.page !== page) gv(page);
    if (anchor.kind === "pdf-mark") {
      for (let frame = 0; frame < 60 && Be?.page === page; frame++) {
        const mark = find("data-mark-id", anchor.markId);
        if (mark) {
          EY(anchor.markId, false);
          return toolkitCommentHighlight(mark);
        }
        await new Promise(resolve => requestAnimationFrame(resolve));
      }
      return false;
    }
    const layer = await toolkitCommentPdfLayer(workspace, page);
    const offset = layer ? toolkitCommentMatchText(layer.textContent, anchor) : -1;
    const range = offset >= 0 && toolkitCommentDomRange(layer, offset, offset + anchor.quote.length);
    if (!range) return false;
    document.getSelection()?.removeAllRanges();
    document.getSelection()?.addRange(range);
    const start = range.startContainer.parentElement;
    start?.scrollIntoView({block: "nearest"});
    return true;
  }
  if (anchor.kind === "reference-note") {
    const reference = Ah();
    if (!reference?.annotations.some(note => note.id === anchor.noteId)) return false;
    Ik("notes");
    return toolkitCommentHighlight(find("data-toolkit-comment-reference-note", anchor.noteId));
  }
  if (anchor.kind === "reference-field") {
    if (anchor.field === "notes") Ik("notes");
    else Ik("details");
    const input = anchor.field === "notes" ? document.getElementById("refs-notes-text")
      : document.getElementById("refs-form")?.elements.namedItem(anchor.field);
    return toolkitCommentHighlight(input instanceof HTMLElement ? input : null);
  }
  if (anchor.kind === "invoice-field" || anchor.kind === "invoice-line" || anchor.kind === "invoice-issued") {
    let input;
    if (anchor.kind === "invoice-field") input = find("data-invoice-field", anchor.field);
    else if (anchor.kind === "invoice-issued") input = find("data-toolkit-comment-invoice-issued", anchor.field);
    else {
      const rows = [...workspace.querySelectorAll(".toolkit-invoice-line")];
      const row = toolkitCommentInvoiceRow(rows, anchor);
      if (row) input = find("data-toolkit-comment-invoice-column", anchor.field, row);
    }
    for (let details = input?.closest("details"); details; details = details.parentElement.closest("details")) details.open = true;
    return toolkitCommentHighlight(input?.closest("[hidden]") ? null : input);
  }
  if (anchor.kind === "file") {
    if (scope.area !== "home") {
      us("home", {focus: false});
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
    const rows = [...document.querySelectorAll("#home-workspace .toolkit-home-file-row")];
    const matching = rows.filter(row => {
      const record = toolkitCommentRows.get(row);
      return record?.id === scope.id && record.workspace === scope.workspace && !row.closest("[hidden]");
    });
    const row = matching.find(item => toolkitCommentRows.get(item)?.rowId === anchor.rowId) ?? matching[0];
    return toolkitCommentHighlight(row?.querySelector("button"));
  }
  return false;
}

function toolkitCommentButton(label, icon, action, {primary = false, text = false} = {}) {
  const button = Po("button", text ? label : "", primary ? "primary" : text ? "" : "toolkit-icon-only");
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.prepend(kv(icon));
  button.addEventListener("click", action);
  return button;
}

function toolkitMountComments(container, area) {
  const panel = Po("section", "", "toolkit-comments-panel");
  panel.dataset.commentArea = area;
  panel.setAttribute("aria-label", "Kommentare");
  const heading = Po("div", "", "toolkit-comments-heading");
  const title = Po("strong", "", "toolkit-comments-document");
  const capture = toolkitCommentButton("Auswahl kommentieren", "message-square-plus", () => {
    const selected = toolkitCommentSelection;
    const active = toolkitCommentScope(area);
    if (selected?.scope.key === active?.key) {
      anchor = selected.anchor;
      renderComposer();
      input.focus();
    }
  });
  capture.setAttribute("aria-keyshortcuts", "Control+Alt+M Meta+Alt+M");
  heading.append(title, capture);
  const target = Po("p", "", "toolkit-comment-anchor");
  const composer = Po("form", "", "toolkit-comment-compose");
  const input = Po("textarea");
  input.placeholder = "Kommentar schreiben";
  input.setAttribute("aria-label", "Kommentar schreiben");
  input.maxLength = 2000;
  input.rows = 2;
  const create = toolkitCommentButton("Kommentar speichern", "send", () => composer.requestSubmit(), {primary: true});
  const newColor = toolkitCommentColorPicker("auto", () => storeDraft());
  const status = Po("p", "", "toolkit-comment-status");
  status.setAttribute("role", "status");
  const list = Po("ul", "", "toolkit-comments-list");
  const composeActions = Po("div", "", "toolkit-comment-actions");
  composeActions.append(newColor, create);
  composer.append(input, composeActions);
  panel.append(heading, target, composer, status, list);
  container.append(panel);
  let scope;
  let anchor;
  let generation = 0;
  let editing;
  const listeners = new AbortController();

  function renderComposer() {
    title.textContent = scope?.title || "";
    capture.disabled = !scope || toolkitCommentSelection?.scope.key !== scope.key;
    composer.hidden = !anchor;
    const draft = scope && toolkitCommentDrafts.get(scope.key);
    input.value = draft?.text ?? "";
    newColor.value = toolkitCommentColorChoice(draft?.color);
    create.disabled = !input.value.trim();
    target.textContent = anchor?.label || (scope ? "Markiere eine Stelle und wähle im Kontextmenü „Kommentieren“." : "Öffne ein Dokument, um seine Kommentare zu sehen.");
  }

  function storeDraft() {
    if (!scope) return;
    if (input.value || newColor.value !== "auto") toolkitCommentDrafts.set(scope.key, {text: input.value, anchor, color: newColor.value});
    else toolkitCommentDrafts.delete(scope.key);
    create.disabled = !input.value.trim();
  }
  input.addEventListener("input", storeDraft);
  composer.addEventListener("submit", async event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!scope || toolkitCommentScope(area)?.key !== scope.key || !anchor || !text || create.disabled) return;
    const current = scope;
    const bookmark = anchor;
    const color = toolkitCommentColorChoice(newColor.value);
    create.disabled = true;
    try {
      const time = Date.now();
      await toolkitCommentUpdate(current, comments => [...comments,
        {id: $e(), text, color, anchor: bookmark, created: time, modified: time, resolved: false}]);
      toolkitCommentDrafts.delete(current.key);
      if (scope?.key === current.key) {
        anchor = null;
        status.textContent = "Kommentar gespeichert.";
        renderComposer();
        capture.focus();
      }
    } catch (error) {
      if (scope?.key === current.key) status.textContent = error.message || "Kommentar konnte nicht gespeichert werden.";
    } finally { create.disabled = !input.value.trim(); }
  });

  function renderItem(current, comment) {
    const item = Po("li", "", "toolkit-comment-item");
    item.dataset.commentId = comment.id;
    item.dataset.resolved = String(comment.resolved);
    item.style.setProperty("--comment-marker", `var(--comment-${toolkitCommentColor(current, comment.color)})`);
    const meta = Po("div", "", "toolkit-comment-meta");
    const jump = toolkitCommentButton(comment.anchor.label, "map-pin", async () => {
      if (toolkitCommentScope(area)?.key !== current.key) return;
      try {
        status.textContent = await toolkitCommentJump(current, comment.anchor) ? "" : "Die verankerte Stelle ist nicht mehr verfügbar.";
      } catch { status.textContent = "Die verankerte Stelle ist nicht mehr verfügbar."; }
    }, {text: true});
    jump.classList.add("toolkit-comment-jump");
    const stamp = Po("time", new Intl.DateTimeFormat("de-DE", {dateStyle: "short", timeStyle: "short"}).format(comment.modified));
    stamp.dateTime = new Date(comment.modified).toISOString();
    meta.append(jump, stamp);
    if (comment.resolved) meta.append(Po("span", "Erledigt", "toolkit-comment-state"));
    const actions = Po("div", "", "toolkit-comment-actions");
    const body = Po("p", comment.text, "toolkit-comment-text");
    function change(next, message, focusClass) {
      if (toolkitCommentScope(area)?.key !== current.key) return Promise.resolve();
      return toolkitCommentChange(current, comment.id, next).then(async () => {
        if (scope?.key !== current.key) return;
        await refresh();
        status.textContent = message;
        const updated = list.querySelector(`[data-comment-id="${CSS.escape(comment.id)}"]`);
        (updated?.querySelector(focusClass) ?? list.querySelector("button") ?? capture).focus({preventScroll: true});
      }).catch(error => { status.textContent = error.message || "Kommentar konnte nicht gespeichert werden."; });
    }
    const edit = toolkitCommentButton("Kommentar bearbeiten", "pencil", () => {
      editing = comment.id;
      const field = Po("textarea");
      field.setAttribute("aria-label", "Kommentar bearbeiten");
      field.rows = 3;
      field.maxLength = 2000;
      field.value = comment.text;
      const save = toolkitCommentButton("Änderungen speichern", "check", async () => {
        const text = field.value.trim();
        if (!text || save.disabled) return;
        save.disabled = true;
        editing = null;
        await change({text}, "Kommentar aktualisiert.", ".toolkit-comment-edit");
      }, {primary: true});
      const cancel = toolkitCommentButton("Bearbeitung abbrechen", "x", async () => {
        editing = null;
        await refresh();
        list.querySelector(`[data-comment-id="${CSS.escape(comment.id)}"] .toolkit-comment-edit`)?.focus();
      });
      field.addEventListener("input", () => { save.disabled = !field.value.trim(); });
      body.replaceWith(field);
      actions.replaceChildren(save, cancel);
      field.focus();
    });
    edit.classList.add("toolkit-comment-edit");
    const resolve = toolkitCommentButton(comment.resolved ? "Wieder öffnen" : "Als erledigt markieren", comment.resolved ? "rotate-ccw" : "check", () => {
      void change({resolved: !comment.resolved}, comment.resolved ? "Kommentar wieder geöffnet." : "Kommentar erledigt.", ".toolkit-comment-resolve");
    });
    resolve.classList.add("toolkit-comment-resolve");
    const color = toolkitCommentColorPicker(comment.color, color => {
      void change({color}, "Markierungsfarbe gespeichert.", ".toolkit-comment-color");
    });
    const retarget = toolkitCommentButton("Auswahl als neue Verankerung verwenden", "map-pin-plus", () => {
      const selection = toolkitCommentSelection;
      if (selection?.scope.key === current.key) void change({anchor: selection.anchor}, "Kommentar neu verankert.", ".toolkit-comment-retarget");
    });
    retarget.classList.add("toolkit-comment-retarget");
    retarget.disabled = toolkitCommentSelection?.scope.key !== current.key;
    const remove = toolkitCommentButton("Kommentar löschen", "trash-2", () => {
      editing = comment.id;
      const confirmation = Po("span", "Kommentar löschen?", "toolkit-comment-confirmation");
      const yes = toolkitCommentButton("Löschen bestätigen", "trash-2", () => {
        editing = null;
        void change(null, "Kommentar gelöscht.", ".toolkit-comment-jump");
      }, {primary: true});
      const no = toolkitCommentButton("Löschen abbrechen", "x", () => {
        editing = null;
        actions.replaceChildren(color, edit, retarget, resolve, remove);
        remove.focus();
      });
      actions.replaceChildren(confirmation, yes, no);
      no.focus();
    });
    actions.append(color, edit, retarget, resolve, remove);
    item.append(meta, body, actions);
    return item;
  }

  async function refresh({focus = false} = {}) {
    const next = toolkitCommentScope(area);
    if (!next || next.key !== scope?.key) {
      scope = next;
      anchor = scope && toolkitCommentDrafts.get(scope.key)?.anchor;
      editing = null;
      list.replaceChildren();
      status.textContent = "";
    }
    if (scope && toolkitCommentFocus?.key === scope.key) {
      anchor = toolkitCommentFocus.anchor;
      toolkitCommentFocus = null;
      focus = true;
    }
    const cycle = ++generation;
    renderComposer();
    if (focus) requestAnimationFrame(() => {
      if (panel.isConnected && !panel.closest("[hidden]")) (anchor ? input : capture).focus({preventScroll: true});
    });
    if (!scope || editing) return;
    try {
      const current = scope;
      const stored = await Br("decks", scope.key);
      if (cycle !== generation || !panel.isConnected) return;
      const comments = Array.isArray(stored) ? stored : [];
      comments.sort((left, right) => Number(left.resolved) - Number(right.resolved) || right.created - left.created);
      list.replaceChildren(...comments.map(comment => renderItem(current, comment)));
      if (!comments.length) list.append(Po("li", "Noch keine Kommentare.", "toolkit-comment-empty"));
    } catch { if (cycle === generation) status.textContent = "Kommentare konnten nicht geladen werden."; }
  }

  const options = {signal: listeners.signal};
  const detached = () => {
    if (panel.isConnected) return false;
    listeners.abort();
    return true;
  };
  document.addEventListener("kulinna:comments", event => {
    if (!detached() && event.detail === scope?.key) void refresh();
  }, options);
  for (const type of ["kulinna:documents", "kulinna:reference-view", "kulinna:source-saved", "kulinna:workspace-changed", "kulinna:archive-changed"]) {
    document.addEventListener(type, () => { if (!detached() && toolkitCommentScope(area)?.key !== scope?.key) void refresh(); }, options);
  }
  panel.addEventListener("kulinna:comments:focus", () => { void refresh({focus: true}); }, options);
  panel.addEventListener("kulinna:comments:selection", () => {
    if (toolkitCommentScope(area)?.key !== scope?.key) { void refresh(); return; }
    capture.disabled = !scope || toolkitCommentSelection?.scope.key !== scope.key;
    for (const retarget of list.querySelectorAll(".toolkit-comment-retarget")) retarget.disabled = capture.disabled;
  }, options);
  void refresh();
}

function toolkitOpenComments(area = document.body.dataset.activeWorkspace, selection = toolkitCommentCapture(area, document.activeElement)) {
  if (selection) {
    toolkitCommentSelection = selection;
    toolkitCommentFocus = {key: selection.scope.key, anchor: selection.anchor};
  }
  const existing = document.querySelector(`.toolkit-comments-panel[data-comment-area="${CSS.escape(area)}"]`);
  const ok = toolkitOpenAdvanced(area, {panel: "comments", focus: document.activeElement});
  if (ok && existing?.isConnected && !existing.closest("[hidden]")) existing.dispatchEvent(new Event("kulinna:comments:focus"));
  if (!ok) toolkitCommentFocus = null;
  return ok;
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
  for (const area of toolkitCommentAreas) registerToolkitAdvancedPanel(area, {key: "comments", title: "Kommentare",
    mount: container => toolkitMountComments(container, area)});
  toolkitInstallInlineComments();
  function updateSelection(event) {
    if (!(event.target instanceof Element) || event.target.closest(".toolkit-comments-panel, .toolkit-context-menu, .toolkit-comment-inline")) return;
    const area = document.body.dataset.activeWorkspace;
    const target = event.target;
    const capture = toolkitCommentCapture(area, target);
    if (capture || ["text", "writer"].includes(area) && target.closest(`#${area}-workspace`)) {
      toolkitCommentSelection = capture;
      document.querySelector(`.toolkit-comments-panel[data-comment-area="${CSS.escape(area)}"]`)
        ?.dispatchEvent(new Event("kulinna:comments:selection"));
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
