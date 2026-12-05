function toolkitSpeechSelection(target) {
  if ((target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) &&
      typeof target.selectionStart === "number" && target.selectionStart !== target.selectionEnd) {
    return {text: target.value.slice(target.selectionStart, target.selectionEnd), element: target};
  }
  const selection = document.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  if (!range.intersectsNode(target)) return null;
  const start = range.startContainer;
  return {text: selection.toString(), element: start.nodeType === Node.ELEMENT_NODE ? start : start.parentElement};
}

function toolkitSpeechCodeBookmark(event) {
  if (!zn.dom.contains(event.target) || !nt) return null;
  const {main} = zn.state.selection;
  if (main.empty) return null;
  const doc = zn.state.doc;
  const offset = toolkitSpeechSourceOffset(doc.toString(), main.from);
  return {offset, copy: doc.sliceString(main.from, main.to), focus: zn.contentDOM};
}

function toolkitSpeechSourceOffset(text, position) {
  // Blank lines and Markdown headings delimit the visible source block.
  const heading = /^\s{0,3}#{1,6}(?:\s|$)/u;
  let offset = position ? text.lastIndexOf("\n", position - 1) + 1 : 0;
  if (heading.test(text.slice(offset, text.indexOf("\n", offset) < 0 ? text.length : text.indexOf("\n", offset)))) return offset;
  while (offset > 0) {
    const prior = offset > 1 ? text.lastIndexOf("\n", offset - 2) + 1 : 0;
    const line = text.slice(prior, offset - 1);
    if (!line.trim() || heading.test(line)) break;
    offset = prior;
  }
  return offset;
}

function toolkitSpeechWriterBookmark(event) {
  const source = event.target.closest("#writer-tex-source");
  if (source instanceof HTMLTextAreaElement && source.selectionStart !== source.selectionEnd) {
    const offset = toolkitSpeechSourceOffset(source.value, source.selectionStart);
    return {literal: source.value.slice(offset), copy: source.value.slice(source.selectionStart, source.selectionEnd), focus: source};
  }
  const editor = De?.editor;
  if (!editor || !editor.view.dom.contains(event.target)) return null;
  const selection = editor.state.selection;
  if (selection.empty) return null;
  const position = selection.$from;
  let depth = position.depth;
  while (depth > 1 && ["tableHeader", "tableCell"].includes(position.node(depth - 1).type.name)) depth--;
  if (depth > 1 && position.node(depth - 1).type.name === "tableRow") depth--;
  const path = Array.from({length: Math.max(depth, 1)}, (_, index) => position.index(index));
  return {path, copy: editor.state.doc.textBetween(selection.from, selection.to, "\n"), focus: editor.view.dom};
}

function toolkitSpeechPdfBookmark(selection) {
  const layer = selection?.element?.closest(".textLayer");
  if (!layer || !Be) return null;
  const span = selection.element.closest("span");
  const text = span?.textContent.trim() || selection.text.trim().split(/\n/u)[0];
  let occurrence = 0;
  for (const previous of layer.querySelectorAll("span")) {
    if (previous === span) break;
    if (!previous.children.length && previous.textContent.trim() === text) occurrence++;
  }
  return {pageIndex: Be.page, quote: text, occurrence, copy: selection.text, focus: document.activeElement};
}

function toolkitSpeechSourceBookmark(event, scope) {
  if (!(event.target instanceof Element) || !event.target.closest(`#${scope.area}-workspace`)) return null;
  const target = event.target;
  if (scope.area === "text") return toolkitSpeechCodeBookmark(event);
  if (scope.area === "writer") return toolkitSpeechWriterBookmark(event);
  const selection = toolkitSpeechSelection(target);
  const copy = selection?.text;
  if (scope.area === "pdf") return toolkitSpeechPdfBookmark(selection);
  if (scope.area === "slides") {
    const object = target.closest(".slide-object[data-id]");
    const notes = target.closest("#slides-notes");
    if (!notes && !object) return null;
    const layer = yt()?.objects.find(item => item.id === object?.dataset.id);
    if (!copy && (!layer || !(layer.text?.trim() || layer.alt?.trim() || layer.rows?.length))) return null;
    return {slideIndex: Jr, objectId: layer?.id, notes: Boolean(notes), copy, focus: target};
  }
  if (scope.area === "data") {
    const cell = target.closest(".data-grid-cell[data-row], [data-media-cell]");
    const row = cell?.dataset.row != null ? Number(cell.dataset.row) : cell?.dataset.mediaCell != null
      ? Math.floor(Number(cell.dataset.mediaCell) / 80) : target.matches("#expression, #data-expression, .data-cell-editor") && copy ? ve?.selected.row : null;
    return Number.isInteger(row) ? {row, copy: copy || cell?.textContent, focus: target} : null;
  }
  if (scope.area === "design") {
    const id = target.closest("[data-layer]")?.dataset.layer;
    const layer = id ? Re?.document.layers.find(item => item.id === id) : copy ? q0().at(-1) : null;
    return layer?.text?.trim() ? {layerId: layer.id, copy: copy || layer.text, focus: target} : null;
  }
  if (scope.area === "motion") {
    const id = target.closest("[data-layer]")?.dataset.layer;
    const layer = Ue && (id ? qt().layers.find(item => item.id === id) : target.closest("#motion-canvas")
      ? QT(qt(), Ue.time, wA(event)) : copy ? sa() : null);
    return layer?.text?.trim() ? {layerId: layer.id, copy: copy || layer.text, focus: target} : null;
  }
  if (scope.area === "references" && scope.reference && copy) {
    const field = selection.element.id === "refs-notes-text" ? "notes" : selection.element.name;
    if (selection.element.closest("#refs-form, #refs-notes-form")) return {field, copy, focus: target};
  }
  if (scope.area === "invoice" && target.closest("#invoice-editor") && copy) {
    const field = target.dataset.invoiceField;
    const row = target.closest(".toolkit-invoice-line");
    const line = row ? Array.from(row.parentElement.children).indexOf(row) : null;
    const quote = selection.element.closest("p, dd, li, td")?.textContent.trim() || copy.trim();
    return {field, line, quote, pageIndex: 0, copy, focus: target};
  }
  return null;
}

function toolkitSpeechMenuItems(items) {
  const current = toolkitSpeechMenuContext;
  if (!current || current.used) return items;
  current.used = true;
  return [...items, ...(items.length && items.at(-1) ? [null] : []), current.item];
}

function toolkitInstallSpeechContextMenu() {
  document.addEventListener("contextmenu", event => {
    if (event.shiftKey || document.querySelector("dialog:modal")) return;
    const scope = toolkitSpeechScope();
    const bookmark = scope && toolkitSpeechSourceBookmark(event, scope);
    if (!bookmark) return;
    const anchor = bookmark.focus?.tabIndex >= 0 ? bookmark.focus : document.activeElement;
    const current = {
      used: false,
      item: {label: "Ab diesem Abschnitt vorlesen", icon: "volume-2", action: () => {
        if (toolkitSpeechScope()?.key === scope.key) toolkitOpenAdvanced(scope.area, {startSpeech: true, bookmark, focus: anchor});
      }},
    };
    toolkitSpeechMenuContext = current;
    event.preventDefault();
    queueMicrotask(() => {
      if (toolkitSpeechMenuContext === current) toolkitSpeechMenuContext = null;
      if (current.used || toolkitSpeechScope()?.key !== scope.key) return;
      const copy = bookmark.copy && {label: "Kopieren", icon: "copy", action: async () => {
        try { await navigator.clipboard.writeText(bookmark.copy); }
        catch { document.execCommand("copy"); }
      }};
      sd({x: event.clientX, y: event.clientY, anchor, items: [copy, current.item].filter(Boolean)});
    });
  }, true);
}

function toolkitSpeechWriterFrom(node, path) {
  if (!node?.content || !path?.length) return node;
  const [offset, ...remaining] = path;
  const content = node.content.slice(offset);
  if (content[0] && remaining.length) content[0] = toolkitSpeechWriterFrom(content[0], remaining);
  return {...node, content};
}

function toolkitSpeechPdfFrom(text, bookmark) {
  if (!bookmark?.quote) return text;
  const quote = bookmark.quote.trim().replace(/\s+/gu, " ");
  let occurrence = bookmark.occurrence ?? 0;
  const lines = text.split(/\r?\n/u);
  for (const [index, line] of lines.entries()) {
    if (line.trim().replace(/\s+/gu, " ").includes(quote) && occurrence-- <= 0) {
      return lines.slice(index).join("\n");
    }
  }
  return text;
}
