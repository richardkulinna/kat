const toolkitCommentColors = {
  yellow: "Gelb", mint: "Mint", cyan: "Türkis", rose: "Rosa", lime: "Limette",
  blue: "Blau", violet: "Violett", coral: "Koralle",
};
const toolkitCommentDefaultColors = {
  home: "mint", writer: "yellow", slides: "cyan", data: "rose", design: "lime",
  motion: "blue", pdf: "cyan", text: "yellow", references: "lime", invoice: "blue",
};

function toolkitCommentColorChoice(value) {
  return typeof value === "string" && Object.hasOwn(toolkitCommentColors, value) ? value : "auto";
}

function toolkitCommentColor(scope, value) {
  const choice = toolkitCommentColorChoice(value);
  const area = scope?.workspace ?? scope?.area;
  return choice !== "auto" ? choice : Object.hasOwn(toolkitCommentDefaultColors, area) ? toolkitCommentDefaultColors[area] : "yellow";
}

function toolkitCommentMarker(scope, comment) {
  return comment.resolved ? "var(--toolkit-comment-done-green)" : `var(--comment-${toolkitCommentColor(scope, comment.color)})`;
}

function toolkitCommentColorPicker(scope, initial, change) {
  const component = Po("div", "", "toolkit-comment-palette");
  const button = toolkitCommentButton("Markierungsfarbe", "palette", () => menu.hidden ? open() : close(true));
  button.classList.add("toolkit-comment-color-dot");
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-expanded", "false");
  const menu = Po("div", "", "toolkit-comment-color-menu");
  menu.hidden = true;
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Markierungsfarbe");
  component.append(button, menu);
  let value = toolkitCommentColorChoice(initial);
  const items = [];
  function setColor(color) {
    value = toolkitCommentColorChoice(color);
    button.style.setProperty("--comment-dot", `var(--comment-${toolkitCommentColor(scope, value)})`);
    for (const [key, option] of items) option.setAttribute("aria-checked", String(value === key));
  }
  function open() {
    menu.hidden = false;
    const box = button.getBoundingClientRect();
    const below = innerHeight - box.bottom;
    const opensBelow = box.top < 240 && below > box.top;
    menu.dataset.below = String(opensBelow);
    const room = opensBelow ? below : box.top;
    menu.style.maxHeight = Math.max(50, Math.min(272, (room - 12) / toolkitInterfaceScale())) + "px";
    button.setAttribute("aria-expanded", "true");
    (items.find(([key]) => key === value) ?? items[0])[1].focus({preventScroll: true});
  }
  function close(focus = false) {
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (focus) button.focus({preventScroll: true});
  }
  for (const [key, label] of [["auto", "App-Standard"], ...Object.entries(toolkitCommentColors)]) {
    const option = Po("button");
    option.type = "button";
    option.tabIndex = -1;
    option.setAttribute("role", "menuitemradio");
    const swatch = Po("span", "", "toolkit-comment-swatch");
    swatch.style.setProperty("--comment-dot", `var(--comment-${toolkitCommentColor(scope, key)})`);
    option.append(swatch, Po("span", label));
    option.addEventListener("click", () => {
      setColor(key);
      change(key);
      close(true);
    });
    items.push([key, option]);
    menu.append(option);
  }
  menu.addEventListener("keydown", event => {
    const position = items.findIndex(([, option]) => event.target === option);
    let next;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
      return;
    }
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      next = (position + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    } else return;
    event.preventDefault();
    event.stopPropagation();
    items[next][1].focus({preventScroll: true});
  });
  button.addEventListener("keydown", event => {
    if (event.key === "ArrowDown" && menu.hidden) {
      event.preventDefault();
      open();
    }
  });
  component.addEventListener("focusout", event => { if (!component.contains(event.relatedTarget)) close(); });
  setColor(initial);
  return component;
}

function toolkitCommentChange(scope, comment, patch, {creating = false, focus} = {}) {
  if (!creating && patch && toolkitCommentSameContents(comment, {...comment, ...patch})) return Promise.resolve();
  const action = {scope, commentId: comment.id, anchor: patch?.anchor ?? comment.anchor, focus};
  const write = toolkitCommentUpdate(scope, comments => {
    const index = comments.findIndex(item => item.id === comment.id);
    if (creating ? index >= 0 : index < 0) return comments;
    action.index = creating ? comments.length : index;
    action.before = creating ? null : comments[index];
    action.after = patch ? {...toolkitCommentActiveRecord(action.before), ...patch, id: comment.id, modified: Date.now()} : null;
    return toolkitCommentApplySnapshot(comments, action.index, action.commentId, action.after);
  });
  action.committed = write.then(() => action.before !== undefined, () => false);
  toolkitCommentRecordHistory(action);
  return write;
}

function toolkitCommentBoxIntersection(a, b) {
  const left = Math.max(a.left, b.left), right = Math.min(a.right, b.right);
  const top = Math.max(a.top, b.top), bottom = Math.min(a.bottom, b.bottom);
  return right - left > 1 && bottom - top > 1 ? {left, top, right, bottom} : null;
}

function toolkitCommentVisibleBox(target) {
  if (!target?.getClientRects().length || target.closest("[hidden],[inert]")) return null;
  let clip = {left: 0, top: 0, right: innerWidth, bottom: innerHeight};
  for (let parent = target.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    const style = getComputedStyle(parent);
    const x = /auto|scroll|hidden|clip/u.test(style.overflowX);
    const y = /auto|scroll|hidden|clip/u.test(style.overflowY);
    if (!x && !y) continue;
    const rect = parent.getBoundingClientRect();
    clip = toolkitCommentBoxIntersection(clip, {
      left: x ? rect.left : clip.left, right: x ? rect.right : clip.right,
      top: y ? rect.top : clip.top, bottom: y ? rect.bottom : clip.bottom,
    });
    if (!clip) return null;
  }
  return toolkitCommentBoxIntersection(clip, target.getBoundingClientRect());
}

function toolkitCommentProjectedRange(view, from, to) {
  if (from >= to) return null;
  const start = view.domAtPos(from);
  const end = view.domAtPos(to);
  const range = document.createRange();
  range.setStart(start.node, start.offset);
  range.setEnd(end.node, end.offset);
  return range.collapsed ? null : range;
}

function toolkitCommentNativeBoxes(field, from, to, mirrors, portal) {
  if (!mirrors.has(field)) {
    const mirror = Po("div", "", "toolkit-comment-mirror");
    const style = getComputedStyle(field);
    for (const property of ["font", "letterSpacing", "lineHeight", "padding", "whiteSpace", "overflowWrap", "wordBreak",
      "tabSize", "textAlign", "textIndent", "textTransform", "direction", "writingMode"]) mirror.style[property] = style[property];
    mirror.style.width = field.clientWidth + "px";
    mirror.textContent = field.value + "\u200b";
    portal.append(mirror);
    mirrors.set(field, mirror);
  }
  const mirror = mirrors.get(field);
  const range = toolkitCommentDomRange(mirror, from, to);
  const origin = mirror.getBoundingClientRect();
  const fieldBox = field.getBoundingClientRect();
  const zoom = fieldBox.width / (field.offsetWidth || fieldBox.width);
  const scale = toolkitInterfaceScale();
  const left = fieldBox.left + (field.clientLeft - field.scrollLeft) * zoom;
  const top = fieldBox.top + (field.clientTop - field.scrollTop) * zoom;
  return Array.from(range?.getClientRects() ?? [], box => ({
    left: left + (box.left - origin.left) * zoom / scale, right: left + (box.right - origin.left) * zoom / scale,
    top: top + (box.top - origin.top) * zoom / scale, bottom: top + (box.bottom - origin.top) * zoom / scale,
  }));
}

function toolkitCommentInlineTarget(scope, anchor, workspace, context) {
  const find = (name, value, root = workspace) => root?.querySelector(`[${name}="${CSS.escape(String(value))}"]`);
  if (anchor.kind === "text" && scope.area === "text") {
    const offset = toolkitCommentMatchText(context.text, anchor);
    if (offset < 0) return null;
    const ranges = zn.visibleRanges.map(({from, to}) => toolkitCommentProjectedRange(zn,
      Math.max(from, offset), Math.min(to, offset + anchor.quote.length))).filter(Boolean);
    return {element: zn.scrollDOM, ranges};
  }
  if (anchor.kind === "text" && scope.area === "writer") {
    const {view, state} = De.editor;
    const offset = toolkitCommentMatchText(context.text, anchor);
    if (offset < 0) return null;
    const range = toolkitCommentProjectedRange(view, toolkitCommentWriterPosition(state.doc, offset),
      toolkitCommentWriterPosition(state.doc, offset + anchor.quote.length));
    return {element: view.dom, ranges: range ? [range] : []};
  }
  if (anchor.kind === "latex") return {element: workspace.querySelector("#writer-tex-source"), rangeIn: "value"};
  if (anchor.kind === "slide" || anchor.kind === "slide-text") {
    if (yt()?.id !== anchor.slideId) return null;
    if (anchor.notes) return {element: workspace.querySelector("#slides-notes"), rangeIn: "value"};
    const object = find("data-id", anchor.objectId, workspace.querySelector("#slides-stage"));
    if (!object || anchor.kind === "slide") return {element: object};
    const cell = Number.isInteger(anchor.row) && Number.isInteger(anchor.column);
    const target = cell ? N3(anchor.objectId, anchor) : object;
    const field = target?.querySelector(".slide-inline-edit,.slide-table-cell-edit");
    if (field) return {element: field, rangeIn: "value"};
    const text = cell ? target : target?.querySelector(".slide-content");
    const bullets = !cell && text?.querySelectorAll(":scope > ul > li");
    return {element: text, rangeIn: "textContent", lines: bullets?.length ? [...bullets] : null};
  }
  if (anchor.kind === "artboard") {
    return Re?.document.artboardId === anchor.artboardId ?
      {element: find("data-layer", anchor.layerId) ?? find("data-layer-id", anchor.layerId)} : null;
  }
  if (anchor.kind === "motion") return {element: find("data-layer", anchor.layerId)};
  if (anchor.kind === "cell") {
    const cell = workspace.querySelector(`.data-grid-cell[data-row="${Number(anchor.row)}"][data-column="${Number(anchor.column)}"]`);
    return {element: find("data-media-cell", Number(anchor.row) * 80 + Number(anchor.column)) ?? cell};
  }
  if (anchor.kind === "chart") return {element: workspace.querySelector("#data-chart-panel")};
  if (anchor.kind === "pdf-mark" || anchor.kind === "pdf-text") {
    if (!Be || Be.page !== toolkitCommentPdfPage(anchor)) return null;
    return anchor.kind === "pdf-mark" ? {element: find("data-mark-id", anchor.markId)} :
      {element: Dr?.parentElement?.querySelector(".textLayer"), rangeIn: "textContent"};
  }
  if (anchor.kind === "reference-note") return {element: find("data-toolkit-comment-reference-note", anchor.noteId)};
  if (anchor.kind === "reference-field") {
    const input = anchor.field === "notes" ? workspace.querySelector("#refs-notes-text") :
      workspace.querySelector("#refs-form")?.elements.namedItem(anchor.field);
    return {element: input instanceof HTMLElement ? input : null};
  }
  if (anchor.kind === "invoice-field") return {element: find("data-invoice-field", anchor.field)};
  if (anchor.kind === "invoice-issued") return {element: find("data-toolkit-comment-invoice-issued", anchor.field)};
  if (anchor.kind === "invoice-line") {
    const rows = [...workspace.querySelectorAll(".toolkit-invoice-line")];
    const row = toolkitCommentInvoiceRow(rows, anchor);
    return {element: row ? find("data-toolkit-comment-invoice-column", anchor.field, row) : null};
  }
  return null;
}

function toolkitCommentInlineProjection(scope, comment, workspace, context, portal, row) {
  const target = row ? {element: row.querySelector("button") ?? row} :
    toolkitCommentInlineTarget(scope, comment.anchor, workspace, context);
  if (!target?.element) return null;
  const {element, rangeIn, lines} = target;
  const clip = toolkitCommentVisibleBox(element);
  if (!clip) return null;
  let {ranges = []} = target;
  let boxes;
  if (rangeIn) {
    const text = lines ? lines.map(line => line.textContent).join("\n") : element[rangeIn];
    const start = typeof text === "string" ? toolkitCommentMatchText(text, comment.anchor) : -1;
    if (start < 0) return null;
    const end = start + comment.anchor.quote.length;
    if (rangeIn === "value") boxes = toolkitCommentNativeBoxes(element, start, end, context.mirrors, portal);
    else if (lines) {
      let offset = 0;
      for (const line of lines) {
        const from = Math.max(0, start - offset);
        const to = Math.min(line.textContent.length, end - offset);
        const range = from < to && toolkitCommentDomRange(line, from, to);
        if (range) ranges.push(range);
        offset += line.textContent.length + 1;
      }
    }
    else {
      const range = toolkitCommentDomRange(element, start, end);
      if (range) ranges = [range];
    }
  }
  if (!boxes) {
    if (target.ranges || rangeIn) boxes = ranges.flatMap(range => Array.from(range.getClientRects()));
    else boxes = [clip];
  }
  const rects = boxes.map(box => toolkitCommentBoxIntersection(box, clip)).filter(Boolean);
  return rects.length ? {scope, comment, rects, ranges, object: !target.ranges && !rangeIn,
    color: toolkitCommentColor(scope, comment.color), id: scope.key + "/" + comment.id} : null;
}

function toolkitCommentAnchorRemoved(anchor, context, workspace) {
  const missingQuote = text => typeof text === "string" && typeof anchor.quote === "string" ?
    !text.includes(anchor.quote) : undefined;
  switch (anchor.kind) {
    case "text":
      return missingQuote(context.text);
    case "latex": {
      const field = workspace.querySelector("#writer-tex-source");
      if (field?.getClientRects().length) return missingQuote(field.value);
      break;
    }
    case "slide":
    case "slide-text": {
      if (!ze) break;
      const slide = ze.slides.find(item => item.id === anchor.slideId);
      if (!slide) return true;
      if (anchor.kind === "slide") return !slide.objects.some(object => object.id === anchor.objectId);
      const object = slide.objects.find(item => item.id === anchor.objectId);
      const text = anchor.notes ? slide.notes : Number.isInteger(anchor.row) ? object?.rows?.[anchor.row]?.[anchor.column] : object?.text;
      const editing = slide.id === yt()?.id && workspace.querySelector(".slide-inline-edit,.slide-table-cell-edit,#slides-notes:focus");
      if (!editing) return typeof text !== "string" || missingQuote(text);
      break;
    }
    case "artboard":
      if (Re) return !Ax(Re.document).some(board => board.artboardId === anchor.artboardId &&
        board.layers.some(layer => layer.id === anchor.layerId));
      break;
    case "motion":
      if (Ue) return !qt().layers.some(layer => layer.id === anchor.layerId);
      break;
    case "chart":
      if (ve) return !ve.chart;
      break;
    case "pdf-mark":
    case "pdf-text": {
      if (!Be) break;
      const page = toolkitCommentPdfPage(anchor);
      if (!Number.isInteger(page)) break;
      if (page < 0 || page >= Be.project.pages.length) return true;
      if (anchor.kind === "pdf-mark") {
        return !Be.project.pages[page].marks.some(mark => mark.id === anchor.markId);
      }
      return false;
    }
    case "reference-note": {
      const notes = Ah()?.annotations;
      if (notes) return !notes.some(note => note.id === anchor.noteId);
      break;
    }
    case "invoice-line": {
      const rows = [...workspace.querySelectorAll(".toolkit-invoice-line")];
      if (rows.length && !document.activeElement?.closest(".toolkit-invoice-line")) {
        return !rows.some(row => row.querySelector('[data-toolkit-comment-invoice-column="description"]')?.value.trim() === anchor.description);
      }
      break;
    }
  }
}

function toolkitCommentSetAnchorRemoved(comment, removed) {
  if (removed) return {...comment, anchorRemoved:true};
  const {anchorRemoved, ...restored} = comment;
  return restored;
}

function toolkitCommentActiveRecord(comment) {
  return comment?.anchorRemoved ? toolkitCommentSetAnchorRemoved(comment, false) : comment;
}

// Partition each interval at its endpoints so an overlap is painted once.
function toolkitCommentColorSpans(events, compare) {
  events.sort((left, right) => compare(left.point, right.point));
  const spans = [], active = new Map();
  let last;
  for (const {point, color, change} of events) {
    if (active.size && compare(last, point) < 0) {
      spans.push({from: last, to: point, colors: [...active.keys()].sort()});
    }
    const count = (active.get(color) ?? 0) + change;
    if (count) active.set(color, count);
    else active.delete(color);
    last = point;
  }
  return spans;
}

function toolkitCommentMixedRanges(entries) {
  const events = [];
  for (const {color, ranges, comment} of entries) {
    if (comment.resolved) continue;
    for (const range of ranges) {
      const start = range.cloneRange(), end = range.cloneRange();
      start.collapse(true);
      end.collapse(false);
      events.push({point: start, color, change: 1}, {point: end, color, change: -1});
    }
  }
  const result = new Map();
  for (const {from, to, colors} of toolkitCommentColorSpans(events, (left, right) =>
    left.compareBoundaryPoints(Range.START_TO_START, right))) {
    const key = colors.join("-");
    const range = from.cloneRange();
    range.setEnd(to.startContainer, to.startOffset);
    if (!result.has(key)) result.set(key, []);
    result.get(key).push(range);
  }
  return result;
}

function toolkitCommentMixedBoxes(entries) {
  const lines = new Map();
  for (const {color, rects, scope} of entries) for (const rect of rects) {
    const key = [scope.key, Math.round(rect.top * 4), Math.round(rect.bottom * 4)].join(":");
    if (!lines.has(key)) lines.set(key, {top: rect.top, bottom: rect.bottom, events: []});
    lines.get(key).events.push({point: rect.left, color, change: 1}, {point: rect.right, color, change: -1});
  }
  return [...lines.values()].flatMap(({top, bottom, events}) => toolkitCommentColorSpans(events, (left, right) => left - right)
    .map(({from:left, to:right, colors}) => ({left, right, top, bottom, colors})));
}

function toolkitCommentMixColor(colors) {
  return colors.map(color => `var(--comment-${color})`).reduce((mix, next, index) =>
    `color-mix(in srgb,${mix} ${100 * index / (index + 1)}%,${next})`);
}

function toolkitInstallInlineComments() {
  const portal = Po("div", "", "toolkit-comment-inline");
  const paint = Po("div");
  paint.setAttribute("aria-hidden", "true");
  const mixStyle = Po("style");
  const markers = Po("div", "", "toolkit-comment-markers");
  markers.setAttribute("aria-label", "Kommentare an sichtbaren Stellen");
  markers.setAttribute("role", "region");
  const previews = Po("section", "", "toolkit-comment-previews");
  previews.id = "toolkit-inline-previews";
  previews.setAttribute("aria-label", "Kommentare an dieser Stelle");
  previews.hidden = true;
  const card = Po("section", "", "toolkit-comment-card toolkit-comment-editing");
  card.id = "toolkit-inline-comment";
  card.setAttribute("role", "dialog");
  card.hidden = true;
  portal.append(mixStyle, paint, markers, previews, card);
  document.body.append(portal);
  const cache = new Map(), buttons = new Map(), textCache = new WeakMap(), syncingAnchors = new Set();
  const canHighlight = Boolean(globalThis.CSS?.highlights && typeof Highlight === "function");
  let frame = 0, hideTimer = 0, observerTarget, entries = [], reading, editor, restored = false, pointer;
  let hoverFrame;
  let previousHighlights = new Set();

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  const observer = new MutationObserver(schedule);
  function load(key) {
    if (!cache.has(key) && cache.size >= 160) cache.delete(cache.keys().next().value);
    const previous = cache.get(key);
    const entry = {comments: previous?.comments ?? [], anchorStates: previous?.anchorStates ?? new Map()};
    cache.set(key, entry);
    void Br("decks", key).then(result => {
      if (cache.get(key) !== entry) return;
      entry.comments = Array.isArray(result) ? result.filter(item => item && item.anchor && item.id) : [];
      schedule();
    }).catch(() => {});
  }

  function stored(scope) {
    if (!cache.has(scope.key)) load(scope.key);
    return cache.get(scope.key)?.comments ?? [];
  }

  function contextFor(scope, comments, context) {
    if ((scope.area === "text" || scope.area === "writer") && comments.some(comment => comment.anchor.kind === "text")) {
      const doc = scope.area === "text" ? zn.state.doc : De?.editor?.state.doc;
      if (doc && !textCache.has(doc)) textCache.set(doc, scope.area === "text" ? doc.toString() : toolkitCommentWriterText(doc));
      context.text = textCache.get(doc);
    }
    return context;
  }

  function syncRemovedAnchors(scope, changes) {
    if (!changes.size || syncingAnchors.has(scope.key)) return;
    syncingAnchors.add(scope.key);
    // Keep retired notes available to the owning editor's native undo/redo.
    // This derived flag is not a separate user action in its history.
    void toolkitCommentUpdate(scope, comments => comments.map(comment => {
      const state = changes.get(comment.id);
      return state && state.anchor === JSON.stringify(comment.anchor) ?
        toolkitCommentSetAnchorRemoved(comment, state.removed) : comment;
    })).then(() => {
      syncingAnchors.delete(scope.key);
      schedule();
    }, () => syncingAnchors.delete(scope.key));
  }

  function place(node, box, {width, height} = {}) {
    const scale = toolkitInterfaceScale();
    node.style.left = box.left / scale + "px";
    node.style.top = box.top / scale + "px";
    if (width != null) node.style.width = width / scale + "px";
    if (height != null) node.style.height = height / scale + "px";
  }

  function placeCard(node, anchor) {
    if (!anchor) return;
    const bounds = node.getBoundingClientRect();
    const left = Math.max(8, Math.min(innerWidth - bounds.width - 8, anchor.right + 6));
    const top = anchor.bottom + bounds.height + 8 < innerHeight ? anchor.bottom + 5 :
      Math.max(8, anchor.top - bounds.height - 5);
    place(node, {left, top});
  }

  function fallbackBox(workspace, trigger) {
    const target = toolkitCommentVisibleBox(trigger) ?? toolkitCommentVisibleBox(workspace);
    if (!target) return {left:16, right:32, top:24, bottom:40};
    return {left:target.left + 10, right:target.left + 26, top:target.top + 10, bottom:target.top + 26};
  }

  function anchorBox(entry) {
    return buttons.get(entry.id)?.getBoundingClientRect() ?? entry.rects.at(-1);
  }

  function stopHiding() {
    clearTimeout(hideTimer);
    hideTimer = 0;
  }

  function setBubbleState(entry, expanded) {
    buttons.get(entry.id)?.setAttribute("aria-expanded", String(expanded));
  }

  function closeReader() {
    stopHiding();
    reading?.entries.forEach(entry => setBubbleState(entry, false));
    previews.hidden = true;
    previews.replaceChildren();
    reading = null;
  }

  function startHide() {
    if (!editor && reading && !reading.pinned && !hideTimer) hideTimer = setTimeout(closeReader, 180);
  }

  function near(entry) {
    return [entry, ...entries.filter(other => other !== entry && other.scope.key === entry.scope.key &&
      other.rects.some(box => entry.rects.some(rect => toolkitCommentBoxIntersection(box, rect))))];
  }

  function showReader(matches, anchor, {pinned = false} = {}) {
    stopHiding();
    if (editor || !matches.length) return;
    const same = reading && matches.length === reading.entries.length &&
      matches.every((entry, index) => entry.comment === reading.entries[index].comment);
    if (!same) {
      closeReader();
      const items = matches.map(entry => {
        const panel = Po("article", "", "toolkit-comment-card toolkit-comment-preview");
        panel.style.setProperty("--comment-marker", toolkitCommentMarker(entry.scope, entry.comment));
        panel.dataset.resolved = String(!!entry.comment.resolved);
        const body = Po("p", entry.comment.text);
        body.title = "Doppelklicken zum Bearbeiten";
        body.addEventListener("dblclick", () => startEdit(entry, buttons.get(entry.id)));
        if (entry.comment.resolved) panel.append(Po("small", "Erledigt"));
        panel.append(body, toolkitCommentButton("Kommentar bearbeiten", "pencil", () => startEdit(entry, buttons.get(entry.id))));
        return panel;
      });
      previews.replaceChildren(...items);
    }
    reading = {entries: matches, pinned: pinned || !!reading?.pinned};
    previews.hidden = false;
    matches.forEach(entry => setBubbleState(entry, true));
    placeCard(previews, anchor);
  }

  function closeEditor({focus = false, discard = false} = {}) {
    if (!editor) return;
    const {entry, trigger, draftKey} = editor;
    if (discard) toolkitCommentDrafts.delete(draftKey);
    setBubbleState(entry, false);
    card.hidden = true;
    card.replaceChildren();
    editor = null;
    if (focus && trigger?.isConnected && trigger.getClientRects().length) {
      restored = true;
      try { trigger.focus({preventScroll: true}); }
      finally { restored = false; }
    }
  }

  function startEdit(entry, trigger, creating = false) {
    if (editor) return false;
    closeReader();
    const draftKey = entry.id;
    const draft = toolkitCommentDrafts.get(draftKey);
    const session = {entry, trigger, creating, draftKey, anchor: draft?.anchor ?? entry.comment.anchor,
      color: toolkitCommentColorChoice(draft?.color ?? entry.comment.color), resolved: draft?.resolved ?? !!entry.comment.resolved};
    editor = session;
    setBubbleState(entry, true);
    card.setAttribute("aria-label", creating ? "Kommentar schreiben" : "Kommentar bearbeiten");
    function paintCard() {
      card.style.setProperty("--comment-marker", toolkitCommentMarker(entry.scope, session));
    }
    paintCard();
    const caption = Po("strong", session.anchor.label);
    const field = Po("textarea");
    field.dataset.toolkitSpellText = "";
    field.setAttribute("aria-label", creating ? "Kommentar schreiben" : "Kommentar bearbeiten");
    field.placeholder = "Kommentar schreiben";
    field.value = draft?.text ?? entry.comment.text;
    field.rows = 2;
    field.maxLength = 2000;
    field.enterKeyHint = "done";
    field.setAttribute("aria-description", "Enter speichert. Umschalt+Enter fügt einen Zeilenumbruch ein.");
    const status = Po("p", "", "toolkit-comment-status");
    status.setAttribute("role", "status");
    const actions = Po("div", "", "toolkit-comment-actions");
    const remember = () => toolkitCommentDrafts.set(draftKey, {text: field.value, color: session.color,
      anchor: session.anchor, resolved: session.resolved});
    async function save({focus = false, explicit = false} = {}) {
      if (editor !== session || session.deleting) return;
      if (session.cancelConfirmation) {
        if (!focus) closeEditor();
        return;
      }
      if (session.saving) {
        if (!focus) session.returnFocus = false;
        return;
      }
      const text = field.value.trim();
      if (!text) {
        if (explicit && !creating) confirmRemoval("Leeren Kommentar löschen?", accept);
        else closeEditor({focus, discard:true});
        return;
      }
      session.saving = true;
      session.returnFocus = focus;
      status.textContent = "";
      try {
        const next = {text, color: session.color, anchor: session.anchor, resolved: session.resolved};
        if (creating) {
          const time = Date.now();
          await toolkitCommentChange(entry.scope, {...entry.comment, id:$e()}, {...next, created:time},
            {creating:true, focus:trigger});
        } else await toolkitCommentChange(entry.scope, entry.comment, {...next, fromClipboard:false}, {focus:trigger});
        toolkitCommentDrafts.delete(draftKey);
        if (editor === session) closeEditor({focus:session.returnFocus});
      } catch {
        if (editor === session) {
          status.textContent = "Kommentar konnte nicht gespeichert werden.";
          session.saving = false;
        } else document.dispatchEvent(new CustomEvent("kulinna:status", {detail:"Kommentar konnte nicht gespeichert werden."}));
      }
    }
    session.save = save;
    const cancel = toolkitCommentButton("Bearbeitung abbrechen", "x", () => closeEditor({focus:true, discard:true}));
    const palette = toolkitCommentColorPicker(entry.scope, session.color, value => {
      session.color = value;
      paintCard();
      remember();
    });
    const accept = toolkitCommentButton("Kommentar speichern", "check", () => void save({focus:true, explicit:true}), {primary:true});
    const mainActions = [palette, cancel, accept];
    if (!creating) {
      const remove = toolkitCommentButton("Kommentar löschen", "trash-2", () => confirmRemoval("Kommentar löschen?", remove));
      mainActions.splice(1, 0, remove);
    }
    function confirmRemoval(question, returnFocus) {
      function dismiss() {
        session.cancelConfirmation = null;
        actions.replaceChildren(...mainActions);
        returnFocus.focus({preventScroll:true});
      }
      session.cancelConfirmation = dismiss;
      const no = toolkitCommentButton("Löschen abbrechen", "x", dismiss);
      const yes = toolkitCommentButton("Löschen bestätigen", "trash-2", async () => {
        if (editor !== session || session.saving || session.deleting) return;
        session.deleting = true;
        yes.disabled = true;
        try {
          await toolkitCommentChange(entry.scope, entry.comment, null, {focus:trigger});
          if (editor === session) {
            const old = buttons.get(entry.id);
            const fallback = old?.nextElementSibling ?? old?.previousElementSibling ??
              document.getElementById("toolkit-advanced-" + entry.scope.area + "-open");
            closeEditor({discard:true});
            fallback?.focus({preventScroll:true});
          }
        } catch {
          status.textContent = "Kommentar konnte nicht gelöscht werden.";
          session.deleting = false;
          yes.disabled = false;
        }
      }, {primary:true});
      actions.replaceChildren(Po("span", question), yes, no);
      no.focus({preventScroll:true});
    }
    actions.append(...mainActions);
    field.addEventListener("input", remember);
    field.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229 && !event.defaultPrevented) {
        event.preventDefault();
        event.stopPropagation();
        void save({focus:true, explicit:true});
      }
    });
    card.replaceChildren(caption, field, actions, status);
    card.hidden = false;
    placeCard(card, anchorBox(entry));
    field.focus({preventScroll:true});
    return true;
  }

  toolkitCommentCreateInline = ({scope, anchor, target}) => {
    if (editor || document.querySelector("dialog:modal")) return false;
    const workspace = document.getElementById(scope.area + "-workspace");
    const comment = {anchor, text: "", id: "draft"};
    const context = contextFor(scope, [comment], {mirrors: new Map()});
    const row = scope.area === "home" ? target?.closest(".toolkit-home-file-row") : null;
    let entry;
    try { if (workspace) entry = toolkitCommentInlineProjection(scope, comment, workspace, context, portal, row); }
    catch { /* an editor can redraw while its context menu is being dismissed */ }
    finally { for (const mirror of context.mirrors.values()) mirror.remove(); }
    const trigger = target?.closest("button, textarea, input, [tabindex]") ?? document.activeElement;
    entry ??= {scope, comment, id: scope.key + "/draft", color: toolkitCommentColor(scope), rects: [fallbackBox(workspace, trigger)]};
    return startEdit(entry, trigger, true);
  };

  function render() {
    frame = 0;
    const area = document.body.dataset.activeWorkspace;
    const workspace = document.getElementById(area + "-workspace");
    if (observerTarget !== workspace) {
      observer.disconnect();
      if (workspace) observer.observe(workspace, {subtree:true, childList:true, characterData:true,
        attributes:true, attributeFilter:["hidden", "aria-selected", "aria-current", "open"]});
      observerTarget = workspace;
    }
    entries = [];
    const scope = toolkitCommentScope(area);
    const context = {mirrors:new Map()};
    if (workspace && !document.querySelector("dialog:modal,#toolkit-preferences:not([hidden])")) {
      const add = (scope, rows) => {
        const comments = stored(scope);
        const changes = new Map();
        const anchorStates = cache.get(scope.key)?.anchorStates;
        const canSync = !rows && !syncingAnchors.has(scope.key);
        contextFor(scope, comments, context);
        for (const comment of comments) {
          if (typeof comment.text !== "string" || !comment.text.trim()) continue;
          if (rows && comment.anchor.kind !== "file") continue;
          const row = rows?.find(candidate => candidate.scope.rowId === comment.anchor.rowId)?.row ?? rows?.[0]?.row;
          try {
            const entry = toolkitCommentInlineProjection(scope, comment, workspace, context, portal, row);
            if (entry) entries.push(entry);
            if (canSync) {
              const removed = entry ? false : toolkitCommentAnchorRemoved(comment.anchor, context, workspace);
              if (removed !== undefined && (removed || comment.anchorRemoved || anchorStates?.has(comment.id))) {
                const anchor = JSON.stringify(comment.anchor);
                const previous = anchorStates?.get(comment.id);
                if (previous?.removed !== removed || previous.anchor !== anchor) {
                  const state = {removed, anchor};
                  anchorStates?.set(comment.id, state);
                  if (removed !== Boolean(comment.anchorRemoved)) changes.set(comment.id, state);
                }
              }
            }
          } catch { /* a replaced editor view or an unavailable anchor has no visible marker */ }
        }
        syncRemovedAnchors(scope, changes);
      };
      if (area === "home") {
        const byRecord = new Map();
        for (const row of workspace.querySelectorAll(".toolkit-home-file-row")) {
          if (!toolkitCommentVisibleBox(row)) continue;
          const record = toolkitCommentScope(area, row);
          if (!record) continue;
          if (!byRecord.has(record.key)) byRecord.set(record.key, []);
          byRecord.get(record.key).push({scope:record, row});
        }
        for (const rows of byRecord.values()) add(rows[0].scope, rows);
      } else if (scope) add(scope);
    }
    for (const mirror of context.mirrors.values()) mirror.remove();
    const liveIds = new Set(entries.map(entry => entry.id));
    for (const [id, button] of buttons) if (!liveIds.has(id)) { button.remove(); buttons.delete(id); }
    const bubbleSlots = new Map();
    const newPaint = document.createDocumentFragment();
    const fallbackText = [];
    function paintBox(rect, className, ink) {
      const box = Po("i", "", className);
      box.style.setProperty("--comment-marker", ink);
      place(box, rect, {width:rect.right - rect.left, height:rect.bottom - rect.top});
      newPaint.append(box);
    }
    for (const entry of entries) {
      if (entry.comment.resolved) {
        const type = entry.object ? "toolkit-comment-resolved-object" : "toolkit-comment-resolved-text";
        for (const rect of entry.rects) paintBox(rect, "toolkit-comment-resolved " + type, "var(--toolkit-comment-done-green)");
      } else if (!canHighlight || !entry.ranges.length) {
        if (entry.object) {
          for (const rect of entry.rects) paintBox(rect, "toolkit-comment-object", `var(--comment-${entry.color})`);
        } else fallbackText.push(entry);
      }
      let button = buttons.get(entry.id);
      if (!button) {
        const find = () => entries.find(candidate => candidate.id === entry.id);
        button = toolkitCommentButton("Kommentar anzeigen", "message-square", event => {
          const selected = find();
          if (!selected || editor) return;
          if (event.detail === 0) startEdit(selected, button);
          else if (reading?.pinned && reading.entries[0]?.id === selected.id) closeReader();
          else showReader(near(selected), anchorBox(selected), {pinned:true});
        });
        button.classList.add("toolkit-comment-bubble");
        button.setAttribute("aria-controls", previews.id);
        button.setAttribute("aria-expanded", "false");
        button.addEventListener("focus", () => {
          const selected = find();
          if (!restored && selected) showReader(near(selected), anchorBox(selected));
        });
        button.addEventListener("dblclick", event => {
          event.preventDefault();
          const selected = find();
          if (selected) startEdit(selected, button);
        });
        button.addEventListener("contextmenu", event => {
          const selected = find();
          if (!selected || editor) return;
          event.preventDefault();
          event.stopPropagation();
          const box = button.getBoundingClientRect();
          const selection = toolkitCommentSelection;
          const edit = changes => toolkitCommentChange(selected.scope, selected.comment, {...changes, fromClipboard:false}, {focus:button});
          sd({x:event.clientX || box.left, y:event.clientY || box.bottom, anchor:button, restoreFocus:button, items:[
            {label:"Kommentar bearbeiten", icon:"pencil", action:() => startEdit(selected, button)},
            {label:selected.comment.resolved ? "Wieder öffnen" : "Als erledigt markieren", icon:"archive",
              action:() => edit({resolved:!selected.comment.resolved})},
            {label:"Auswahl als neue Verankerung verwenden", icon:"map-pin-plus", disabled:selection?.scope.key !== selected.scope.key,
              action:() => edit({anchor:selection.anchor})},
          ]});
        });
        markers.append(button);
        buttons.set(entry.id, button);
      }
      button.dataset.resolved = String(!!entry.comment.resolved);
      const label = entry.comment.resolved ? "Erledigter Kommentar: " : "Kommentar anzeigen: ";
      button.setAttribute("aria-label", label + entry.comment.anchor.label);
      button.style.setProperty("--comment-marker", entry.comment.resolved ? "var(--toolkit-comment-done-bubble)" : `var(--comment-${entry.color})`);
      const anchor = entry.rects.at(-1), size = 25 * toolkitInterfaceScale();
      const bucket = Math.round(anchor.right / size) + ":" + Math.round(anchor.top / size);
      const slot = bubbleSlots.get(bucket) ?? 0;
      bubbleSlots.set(bucket, slot + 1);
      const spread = slot * (size + 3);
      const right = anchor.right + 3 + spread;
      const left = right + size < innerWidth ? right : anchor.left - size - 3 - spread;
      place(button, {left:Math.max(1, Math.min(innerWidth - size - 5, left)),
        top:Math.max(1, Math.min(innerHeight - size - 5, anchor.top - (size - (anchor.bottom - anchor.top)) / 2))});
    }
    for (const box of toolkitCommentMixedBoxes(fallbackText)) paintBox(box, "toolkit-comment-range", toolkitCommentMixColor(box.colors));
    paint.replaceChildren(newPaint);
    if (canHighlight && (entries.length || previousHighlights.size)) {
      const colors = toolkitCommentMixedRanges(entries);
      let styles = "";
      for (const [key, ranges] of colors) {
        CSS.highlights.set("toolkit-comment-live-" + key, new Highlight(...ranges));
        if (key.includes("-")) {
          styles += `::highlight(toolkit-comment-live-${key}){background-color:color-mix(in srgb,${toolkitCommentMixColor(key.split("-"))} var(--comment-wash),transparent)}\n`;
        }
      }
      for (const key of previousHighlights) if (!colors.has(key)) CSS.highlights.delete("toolkit-comment-live-" + key);
      previousHighlights = new Set(colors.keys());
      if (mixStyle.textContent !== styles) mixStyle.textContent = styles;
    }
    if (editor) {
      const current = editor.entry;
      if (area !== current.scope.area || area !== "home" && scope?.key !== current.scope.key) closeEditor();
      else {
        const next = entries.find(entry => entry.id === current.id);
        placeCard(card, anchorBox(next ?? current));
      }
    } else if (reading) {
      const next = reading.entries.map(old => entries.find(entry => entry.id === old.id)).filter(Boolean);
      if (!next.length) closeReader();
      // Geometry updates can arrive while a reader is closing. Only real
      // pointer or focus activity should cancel its pending dismissal.
      else if (!hideTimer) showReader(next, anchorBox(next[0]), {pinned:reading.pinned});
    } else if (pointer) showHovered(pointer);
  }

  function showHovered({clientX, clientY, target, pointerType}) {
    if (pointerType === "touch" || editor || reading?.pinned || previews.contains(target)) return;
    const hit = entries.find(entry => buttons.get(entry.id)?.contains(target));
    if (hit) { showReader(near(hit), anchorBox(hit)); return; }
    const at = entry => entry.rects.find(box => clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom);
    const matches = entries.filter(entry => at(entry));
    if (matches.length) showReader(matches, at(matches[0]));
    else startHide();
  }

  document.addEventListener("pointermove", event => {
    if (event.pointerType === "mouse" && portal.classList.contains("toolkit-comment-touch")) portal.classList.remove("toolkit-comment-touch");
    pointer = {clientX:event.clientX, clientY:event.clientY, target:event.target, pointerType:event.pointerType};
    if (!entries.length || event.pointerType === "touch" || editor || reading?.pinned || hoverFrame !== undefined) return;
    hoverFrame = requestAnimationFrame(() => {
      hoverFrame = undefined;
      if (pointer) showHovered(pointer);
    });
  }, {passive:true});
  previews.addEventListener("pointerenter", stopHiding);
  previews.addEventListener("pointerleave", startHide);
  document.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch") portal.classList.add("toolkit-comment-touch");
    else if (event.pointerType === "mouse") portal.classList.remove("toolkit-comment-touch");
    if (editor && !card.contains(event.target)) void editor.save();
    if (reading?.pinned && !portal.contains(event.target)) closeReader();
  }, true);
  document.addEventListener("focusout", event => {
    if (editor && card.contains(event.target) && !card.contains(event.relatedTarget)) {
      const session = editor;
      queueMicrotask(() => { if (editor === session && !card.contains(document.activeElement)) void session.save(); });
    }
    if (reading && portal.contains(event.target) && !portal.contains(event.relatedTarget) && !reading.pinned) startHide();
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !reading && !editor || event.target.closest?.(".toolkit-comment-color-menu")) return;
    if (editor || markers.contains(event.target) || previews.contains(event.target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    pointer = null;
    if (editor?.cancelConfirmation && !editor.deleting) editor.cancelConfirmation();
    else if (editor && !editor.saving && !editor.deleting) closeEditor({focus:true, discard:true});
    else closeReader();
  }, true);
  document.addEventListener("kulinna:comments", event => { if (typeof event.detail === "string") load(event.detail); });
  for (const event of ["kulinna:documents", "kulinna:workspace-changed", "kulinna:reference-view",
    "kulinna:source-saved", "kulinna:archive-changed", "kulinna:zoom", "kulinna:theme", "close", "input", "scroll"]) {
    document.addEventListener(event, schedule, {capture:true, passive:true});
  }
  window.addEventListener("resize", schedule, {passive:true});
  schedule();
}
