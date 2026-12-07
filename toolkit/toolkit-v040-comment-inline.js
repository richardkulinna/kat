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

function toolkitCommentColorPicker(value, change) {
  const field = Po("select", "", "toolkit-comment-color");
  field.setAttribute("aria-label", "Markierungsfarbe");
  field.title = "Markierungsfarbe";
  for (const [key, title] of [["auto", "App-Standard"], ...Object.entries(toolkitCommentColors)]) {
    const option = Po("option", title);
    option.value = key;
    field.append(option);
  }
  field.value = toolkitCommentColorChoice(value);
  if (change) field.addEventListener("change", () => change(toolkitCommentColorChoice(field.value)));
  return field;
}

function toolkitCommentChange(scope, id, patch) {
  return toolkitCommentUpdate(scope, comments => comments.flatMap(comment => {
    if (comment.id !== id) return [comment];
    return patch ? [{...comment, ...patch, modified: Date.now()}] : [];
  }));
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
      {element: workspace.querySelector(".textLayer"), rangeIn: "textContent"};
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

function toolkitInstallInlineComments() {
  const portal = Po("div", "", "toolkit-comment-inline");
  const paint = Po("div");
  paint.setAttribute("aria-hidden", "true");
  const markers = Po("div", "", "toolkit-comment-markers");
  markers.setAttribute("aria-label", "Kommentare an sichtbaren Stellen");
  markers.setAttribute("role", "region");
  const card = Po("section", "", "toolkit-comment-card");
  card.id = "toolkit-inline-comment";
  card.hidden = true;
  portal.append(paint, markers, card);
  document.body.append(portal);
  const cache = new Map(), buttons = new Map(), textCache = new WeakMap();
  const canHighlight = Boolean(globalThis.CSS?.highlights && typeof Highlight === "function");
  let frame = 0, hideTimer = 0, observerTarget, entries = [], current, editing = false, restoringFocus = false;
  let lastPointer;

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  const observer = new MutationObserver(schedule);
  function load(key) {
    if (!cache.has(key) && cache.size >= 160) cache.delete(cache.keys().next().value);
    const entry = {comments: cache.get(key)?.comments ?? []};
    cache.set(key, entry);
    void Br("decks", key).then(result => {
      if (cache.get(key) !== entry) return;
      entry.comments = Array.isArray(result) ? result.filter(item => item && !item.resolved && item.anchor && item.id) : [];
      schedule();
    }).catch(() => {});
  }

  function stored(scope) {
    if (!cache.has(scope.key)) load(scope.key);
    return cache.get(scope.key)?.comments ?? [];
  }

  function place(node, box, {width, height} = {}) {
    const scale = toolkitInterfaceScale();
    node.style.left = box.left / scale + "px";
    node.style.top = box.top / scale + "px";
    if (width != null) node.style.width = width / scale + "px";
    if (height != null) node.style.height = height / scale + "px";
  }

  function placeCard(entry) {
    const anchor = buttons.get(entry.id)?.getBoundingClientRect() ?? entry.rects.at(-1);
    const bounds = card.getBoundingClientRect();
    const left = Math.max(8, Math.min(innerWidth - bounds.width - 8, anchor.right + 6));
    const top = anchor.bottom + bounds.height + 8 < innerHeight ? anchor.bottom + 5 :
      Math.max(8, anchor.top - bounds.height - 5);
    place(card, {left, top});
  }

  function hide({focus = false} = {}) {
    stopHiding();
    const former = buttons.get(current?.id);
    former?.setAttribute("aria-expanded", "false");
    former?.removeAttribute("aria-describedby");
    card.hidden = true;
    card.replaceChildren();
    current = null;
    editing = false;
    if (focus && former?.isConnected) {
      restoringFocus = true;
      try { former.focus({preventScroll: true}); }
      finally { restoringFocus = false; }
    }
  }

  function stopHiding() {
    clearTimeout(hideTimer);
    hideTimer = 0;
  }

  function preview(entry) {
    stopHiding();
    if (!entry || editing) return;
    if (current === entry) return;
    if (current?.id !== entry.id) hide();
    current = entry;
    card.setAttribute("role", "tooltip");
    card.removeAttribute("aria-label");
    card.style.setProperty("--comment-marker", `var(--comment-${entry.color})`);
    card.replaceChildren(Po("p", entry.comment.text));
    card.hidden = false;
    buttons.get(entry.id)?.setAttribute("aria-describedby", card.id);
    placeCard(entry);
  }

  function edit(entry) {
    stopHiding();
    if (editing && current?.id === entry.id) { hide({focus: true}); return; }
    hide();
    current = entry;
    editing = true;
    buttons.get(entry.id)?.setAttribute("aria-expanded", "true");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", "Kommentar bearbeiten");
    card.style.setProperty("--comment-marker", `var(--comment-${entry.color})`);
    const caption = Po("strong", entry.comment.anchor.label);
    const field = Po("textarea");
    field.dataset.toolkitSpellText = "";
    field.setAttribute("aria-label", "Kommentar bearbeiten");
    field.value = entry.comment.text;
    field.rows = 3;
    field.maxLength = 2000;
    const select = toolkitCommentColorPicker(entry.comment.color, color => {
      card.style.setProperty("--comment-marker", `var(--comment-${toolkitCommentColor(entry.scope, color)})`);
    });
    const status = Po("p", "", "toolkit-comment-status");
    status.setAttribute("role", "status");
    const footer = Po("div", "", "toolkit-comment-actions");
    const save = toolkitCommentButton("Änderungen speichern", "check", async () => {
      const text = field.value.trim();
      if (!text || save.disabled) return;
      save.disabled = true;
      status.textContent = "";
      try {
        await toolkitCommentChange(entry.scope, entry.comment.id, {text, color: toolkitCommentColorChoice(select.value)});
        if (current?.id === entry.id) hide({focus: true});
      } catch {
        status.textContent = "Kommentar konnte nicht gespeichert werden.";
        save.disabled = false;
      }
    }, {primary: true});
    field.addEventListener("input", () => { save.disabled = !field.value.trim(); });
    footer.append(select, save, toolkitCommentButton("Bearbeitung abbrechen", "x", () => hide({focus: true})));
    card.replaceChildren(caption, field, footer, status);
    card.hidden = false;
    placeCard(entry);
    field.focus({preventScroll: true});
  }

  function render() {
    frame = 0;
    const area = document.body.dataset.activeWorkspace;
    const workspace = document.getElementById(area + "-workspace");
    if (observerTarget !== workspace) {
      observer.disconnect();
      if (workspace) observer.observe(workspace, {subtree: true, childList: true, characterData: true,
        attributes: true, attributeFilter: ["hidden", "aria-selected", "aria-current"]});
      observerTarget = workspace;
    }
    entries = [];
    const scope = toolkitCommentScope(area);
    const context = {mirrors: new Map()};
    if (workspace && !document.querySelector("dialog:modal,#toolkit-preferences:not([hidden])")) {
      const add = (scope, rows) => {
        const comments = stored(scope);
        if ((area === "text" || area === "writer") && comments.some(comment => comment.anchor.kind === "text")) {
          const doc = area === "text" ? zn.state.doc : De?.editor?.state.doc;
          if (doc && !textCache.has(doc)) textCache.set(doc, area === "text" ? doc.toString() : toolkitCommentWriterText(doc));
          context.text = textCache.get(doc) ?? "";
        }
        for (const comment of comments) {
          if (rows && comment.anchor.kind !== "file") continue;
          const row = rows?.find(candidate => candidate.scope.rowId === comment.anchor.rowId)?.row ?? rows?.[0]?.row;
          try {
            const entry = toolkitCommentInlineProjection(scope, comment, workspace, context, portal, row);
            if (entry) entries.push(entry);
          } catch { /* a replaced editor view or an unavailable anchor has no visible marker */ }
        }
      };
      if (area === "home") {
        const byRecord = new Map();
        for (const row of workspace.querySelectorAll(".toolkit-home-file-row")) {
          if (toolkitCommentVisibleBox(row)) {
            const record = toolkitCommentScope(area, row);
            if (!record) continue;
            if (!byRecord.has(record.key)) byRecord.set(record.key, []);
            byRecord.get(record.key).push({scope: record, row});
          }
        }
        for (const rows of byRecord.values()) add(rows[0].scope, rows);
      } else if (scope) add(scope);
    }
    for (const mirror of context.mirrors.values()) mirror.remove();
    const liveIds = new Set(entries.map(entry => entry.id));
    for (const [id, button] of buttons) if (!liveIds.has(id)) { button.remove(); buttons.delete(id); }
    const colors = new Map();
    const bubbleSlots = new Map();
    const newPaint = document.createDocumentFragment();
    for (const entry of entries) {
      if (canHighlight && entry.ranges.length) {
        if (!colors.has(entry.color)) colors.set(entry.color, []);
        colors.get(entry.color).push(...entry.ranges);
      } else for (const rect of entry.rects) {
        const box = Po("i", "", entry.object ? "toolkit-comment-object" : "toolkit-comment-range");
        box.style.setProperty("--comment-marker", `var(--comment-${entry.color})`);
        place(box, rect, {width: rect.right - rect.left, height: rect.bottom - rect.top});
        newPaint.append(box);
      }
      let button = buttons.get(entry.id);
      if (!button) {
        const find = () => entries.find(candidate => candidate.id === entry.id);
        button = toolkitCommentButton("Kommentar bearbeiten", "message-square", () => {
          const candidate = find();
          if (candidate) edit(candidate);
        });
        button.classList.add("toolkit-comment-bubble");
        button.setAttribute("aria-controls", card.id);
        button.setAttribute("aria-expanded", "false");
        button.setAttribute("aria-haspopup", "dialog");
        button.addEventListener("focus", () => { if (!restoringFocus) preview(find()); });
        markers.append(button);
        buttons.set(entry.id, button);
      }
      button.setAttribute("aria-label", "Kommentar bearbeiten: " + entry.comment.anchor.label);
      button.style.setProperty("--comment-marker", `var(--comment-${entry.color})`);
      const anchor = entry.rects.at(-1), size = 25 * toolkitInterfaceScale();
      const bucket = Math.round(anchor.right / size) + ":" + Math.round(anchor.top / size);
      const slot = bubbleSlots.get(bucket) ?? 0;
      bubbleSlots.set(bucket, slot + 1);
      const spread = slot * (size + 3);
      const right = anchor.right + 3 + spread;
      const left = right + size < innerWidth ? right : anchor.left - size - 3 - spread;
      place(button, {left: Math.max(1, Math.min(innerWidth - size - 5, left)),
        top: Math.max(1, Math.min(innerHeight - size - 5, anchor.top - (size - (anchor.bottom - anchor.top)) / 2))});
    }
    paint.replaceChildren(newPaint);
    if (canHighlight) for (const color of Object.keys(toolkitCommentColors)) {
      const name = "toolkit-comment-live-" + color;
      if (colors.has(color)) CSS.highlights.set(name, new Highlight(...colors.get(color)));
      else CSS.highlights.delete(name);
    }
    if (current) {
      const next = entries.find(entry => entry.id === current.id);
      if (next) {
        if (!editing && next.comment !== current.comment) preview(next);
        else { current = next; placeCard(current); }
      } else if (!editing || area !== current.scope.area || area !== "home" && scope?.key !== current.scope.key) hide();
    }
    if (!current && lastPointer) showHovered(lastPointer);
  }

  function showHovered({clientX, clientY, target, pointerType}) {
    if (pointerType === "touch" || editing || card.contains(target)) return;
    const entry = entries.find(candidate => buttons.get(candidate.id)?.contains(target) ||
      candidate.rects.some(box => clientX >= box.left && clientX <= box.right && clientY >= box.top && clientY <= box.bottom));
    if (entry) preview(entry);
    else if (current && !hideTimer) hideTimer = setTimeout(hide, 180);
  }

  document.addEventListener("pointermove", event => {
    lastPointer = {clientX: event.clientX, clientY: event.clientY, target: event.target, pointerType: event.pointerType};
    showHovered(lastPointer);
  }, {passive: true});
  card.addEventListener("pointerenter", stopHiding);
  card.addEventListener("pointerleave", () => { if (!editing) hideTimer = setTimeout(hide, 180); });
  document.addEventListener("focusout", event => {
    if (!editing && buttons.get(current?.id) === event.target && !card.contains(event.relatedTarget)) hide();
  });
  document.addEventListener("keydown", event => {
    if (!current || event.key !== "Escape") return;
    if (editing || markers.contains(event.target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    lastPointer = null;
    hide({focus: editing});
  }, true);
  document.addEventListener("kulinna:comments", event => { if (typeof event.detail === "string") load(event.detail); });
  for (const event of ["kulinna:documents", "kulinna:workspace-changed", "kulinna:reference-view",
    "kulinna:source-saved", "kulinna:archive-changed", "kulinna:zoom", "kulinna:theme", "input", "scroll"]) {
    document.addEventListener(event, schedule, {capture: true, passive: true});
  }
  window.addEventListener("resize", schedule, {passive: true});
  schedule();
}
