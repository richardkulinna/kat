function toolkitSpeechSelection(target) {
  if ((target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) &&
      typeof target.selectionStart === "number" && target.selectionStart !== target.selectionEnd) {
    return {text: target.value.slice(target.selectionStart, target.selectionEnd), element: target,
      offset: target.selectionStart, inputValue: target.value};
  }
  const selection = document.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  if (!range.intersectsNode(target)) return null;
  const start = range.startContainer;
  return {text: selection.toString(), range, element: start.nodeType === Node.ELEMENT_NODE ? start : start.parentElement};
}

function toolkitSpeechSelectionOffset(container, selection) {
  if (!container || !selection) return 0;
  if (selection.element === container && Number.isInteger(selection.offset)) return selection.offset;
  const {range} = selection;
  if (!range || !container.contains(range.startContainer)) return 0;
  const prefix = range.cloneRange();
  prefix.selectNodeContents(container);
  prefix.setEnd(range.startContainer, range.startOffset);
  return prefix.toString().length;
}

function toolkitSpeechCodeBookmark(event) {
  if (!zn.contentDOM.contains(event.target) || !nt) return null;
  const {main} = zn.state.selection;
  if (main.empty) return null;
  const doc = zn.state.doc;
  return {literal: doc.sliceString(main.from), copy: doc.sliceString(main.from, main.to), focus: zn.contentDOM};
}

function toolkitSpeechWriterBookmark(event) {
  const source = event.target.closest("#writer-tex-source");
  if (source instanceof HTMLTextAreaElement && source.selectionStart !== source.selectionEnd) {
    return {literal: source.value.slice(source.selectionStart), copy: source.value.slice(source.selectionStart, source.selectionEnd), focus: source};
  }
  const editor = De?.editor;
  if (!editor || !editor.view.dom.contains(event.target)) return null;
  const {doc, selection} = editor.state;
  if (selection.empty) return null;
  return {
    literal: toolkitSpeechWriterText(doc.cut(selection.from).toJSON()),
    copy: doc.textBetween(selection.from, selection.to, "\n"),
    focus: editor.view.dom,
  };
}

function toolkitSpeechPdfBookmark(selection) {
  const layer = selection?.element?.closest(".textLayer");
  if (!layer || !Be) return null;
  const spans = [...layer.querySelectorAll("span[role=presentation]")]
    .filter(span => !span.children.length && span.textContent.trim());
  const span = selection.element.closest("span[role=presentation]");
  const index = spans.indexOf(span);
  const quote = span?.textContent;
  const offset = toolkitSpeechSelectionOffset(span, selection);
  const occurrence = index < 0 ? 0 : spans.slice(0, index).filter(previous => previous.textContent === quote).length;
  const tail = selection.range.cloneRange();
  tail.setEnd(layer, layer.childNodes.length);
  const visibleSuffix = index < 0 ? tail.toString() : [quote.slice(offset), ...spans.slice(index + 1).map(next => next.textContent)].join("\n");
  return {pageIndex: Be.page, quote, offset, occurrence, visibleSuffix,
    copy: selection.text, focus: document.activeElement};
}

function toolkitSpeechSourceBookmark(event, scope) {
  if (!(event.target instanceof Element) || !event.target.closest(`#${scope.area}-workspace`)) return null;
  const target = event.target;
  if (scope.area === "text") return toolkitSpeechCodeBookmark(event);
  if (scope.area === "writer") return toolkitSpeechWriterBookmark(event);
  const selection = toolkitSpeechSelection(target);
  const copy = selection?.text;
  const inputStart = {offset: selection?.offset, firstText: selection?.inputValue};
  if (scope.area === "pdf") {
    const markId = target.closest("[data-mark-id]")?.dataset.markId;
    if (markId && copy && target.matches(".pdf-inline-text")) {
      return {...inputStart, markId, pageIndex: Be.page, copy, focus: target};
    }
    return toolkitSpeechPdfBookmark(selection);
  }
  if (scope.area === "slides") {
    const object = target.closest(".slide-object[data-id]");
    const notes = target.closest("#slides-notes");
    const thumbnail = target.closest(".slide-thumb");
    if (thumbnail) return {slideIndex: [...thumbnail.parentElement.children].indexOf(thumbnail), focus: thumbnail};
    if (!notes && !object) return null;
    const layer = yt()?.objects.find(item => item.id === object?.dataset.id);
    if (!notes && !layer?.text?.trim() && !layer?.alt?.trim() && !layer?.rows?.length && !copy) return null;
    const cell = target.closest("[data-table-cell]");
    const content = cell ?? object?.querySelector(".slide-content");
    const bullet = selection?.element.closest("li");
    let offset = inputStart.offset ?? toolkitSpeechSelectionOffset(content, selection);
    if (bullet && layer?.bullets && !cell && content?.contains(bullet)) {
      const bullets = [...bullet.parentElement.children];
      offset = bullets.slice(0, bullets.indexOf(bullet)).reduce((length, item) => length + item.textContent.length + 1,
        toolkitSpeechSelectionOffset(bullet, selection));
    }
    return {...inputStart, offset, slideIndex: Jr, objectId: layer?.id, notes: Boolean(notes), copy, focus: target,
      row: cell ? Number(cell.dataset.row) : null, column: cell ? Number(cell.dataset.column) : null};
  }
  if (scope.area === "data") {
    const cell = target.closest(".data-grid-cell[data-row], [data-media-cell]");
    const media = cell?.dataset.mediaCell;
    const coordinates = cell?.dataset.row != null ? {row: Number(cell.dataset.row), column: Number(cell.dataset.column)}
      : media != null ? {row: Math.floor(Number(media) / 80), column: Number(media) % 80}
      : copy && target.matches("#data-expression, .data-cell-editor") ? ve?.selected : null;
    return coordinates ? {...coordinates, ...inputStart, offset: inputStart.offset ?? toolkitSpeechSelectionOffset(cell, selection),
      copy: copy || cell?.textContent, focus: target} : null;
  }
  if (scope.area === "design") {
    const element = target.closest("[data-layer], [data-layer-id]");
    const id = element?.dataset.layer ?? element?.dataset.layerId;
    const layer = tc?.field === target ? tc.layer
      : id ? Re?.document.layers.find(item => item.id === id) : copy ? q0().at(-1) : null;
    return layer && (layer.text?.trim() || copy) ? {...inputStart, layerId: layer.id,
      offset: inputStart.offset ?? toolkitSpeechSelectionOffset(element, selection), copy: copy || layer.text, focus: target} : null;
  }
  if (scope.area === "motion") {
    const element = target.closest("[data-layer]");
    const layer = Ue && (element ? qt().layers.find(item => item.id === element.dataset.layer) : target.closest("#motion-canvas")
      ? QT(qt(), Ue.time, wA(event)) : copy ? sa() : null);
    return layer && (layer.text?.trim() || copy) ? {...inputStart, layerId: layer.id,
      offset: inputStart.offset ?? toolkitSpeechSelectionOffset(element, selection), copy: copy || layer.text, focus: target} : null;
  }
  if (scope.area === "references" && scope.reference && copy) {
    const field = selection.element.id === "refs-notes-text" ? "notes" : selection.element.name;
    if (field && selection.element.closest("#refs-form, #refs-notes-form")) return {...inputStart, field, copy, focus: target};
  }
  if (scope.area === "invoice" && target.closest("#invoice-editor") && copy) {
    const field = target.dataset.invoiceField ?? target.name;
    const row = target.closest(".toolkit-invoice-line");
    const line = row ? Array.from(row.parentElement.children).indexOf(row) : null;
    const column = row ? [...row.querySelectorAll("input,select")].indexOf(target) : null;
    if (field || line != null) return {...inputStart, field, line, column, copy, focus: target};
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
      item: {label: "Ab hier vorlesen", icon: "volume-2", action: () => {
        if (toolkitSpeechScope()?.key === scope.key) void toolkitSpeechStart(scope, bookmark, anchor);
      }},
    };
    toolkitSpeechMenuContext = current;
    event.preventDefault();
    // Trusted contextmenu events may run microtasks between capture and app listeners.
    // Let the app add the action to its own menu before creating a fallback.
    setTimeout(() => {
      if (toolkitSpeechMenuContext !== current) return;
      toolkitSpeechMenuContext = null;
      if (current.used || toolkitSpeechScope()?.key !== scope.key) return;
      const copy = bookmark.copy && {label: "Kopieren", icon: "copy", action: async () => {
        try { await navigator.clipboard.writeText(bookmark.copy); }
        catch { document.execCommand("copy"); }
      }};
      sd({x: event.clientX, y: event.clientY, anchor, items: [copy, current.item].filter(Boolean)});
    }, 0);
  }, true);
}
