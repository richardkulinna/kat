const toolkitWriterPreviewKey = new Nr("toolkit-writer-format-preview");
const toolkitWriterScrollState = new WeakMap();
const toolkitCodeScrollState = new WeakMap();
const toolkitWriterDragExclusions = "a, button, input, textarea, select, [contenteditable]:not(.writer-document, .writer-page-spacer), .column-resize-handle";
const toolkitWriterCursorKeys = new Set(["Enter", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"]);
const toolkitWriterHeadingNames = /^(?:abstract|aufbau|ausblick|bibliografie|discussion|diskussion|einf(?:ü|ue)hrung|einleitung|ergebnisse|fassung|fazit|grundlagen|hintergrund|inhalt|literatur|methoden|methodik|motivation|quellen|schluss(?:folgerung)?|überblick|zusammenfassung|background|conclusions?|findings|introduction|methodology|methods|overview|references|results|summary)$/iu;
let toolkitWriterViewport;
let toolkitCodeViewport;
let toolkitWriterCaretFrame;
let toolkitWriterCaretMotion;
let toolkitWriterDrag;
let toolkitCloseWriterFormats;

function toolkitRememberEditorScroll(scroller, current, store) {
  if (!current || !scroller.getClientRects().length) return;
  store.set(current, {top: scroller.scrollTop, left: scroller.scrollLeft});
}

function toolkitWriterRememberViewport(current) {
  if (toolkitWriterViewport?.current !== current) toolkitRememberEditorScroll(fC, current, toolkitWriterScrollState);
}

function toolkitCodeRememberViewport(current) {
  if (!current || toolkitCodeViewport?.current === current || !zn.dom.getClientRects().length) return;
  toolkitCodeScrollState.set(current, zn.scrollSnapshot());
}

function toolkitWriterCancelCaretMove() {
  if (toolkitWriterCaretFrame) cancelAnimationFrame(toolkitWriterCaretFrame);
  if (toolkitWriterCaretMotion) cancelAnimationFrame(toolkitWriterCaretMotion.frame);
  toolkitWriterCaretFrame = toolkitWriterCaretMotion = undefined;
}

function toolkitWriterQueueViewport(current) {
  toolkitWriterCancelCaretMove();
  const saved = toolkitWriterScrollState.get(current) ?? {left: current.scrollLeft, top: current.scrollTop};
  toolkitWriterViewport = {current, ...saved};
  if (!aa.hidden) fC.scrollTo({left: saved.left, top: saved.top, behavior: "instant"});
}

function toolkitWriterAfterLayout(current) {
  if (toolkitWriterViewport?.current !== current || aa.hidden || !current.paper.getClientRects().length) return;
  const {left, top} = toolkitWriterViewport;
  fC.scrollTo({left, top, behavior: "instant"});
  toolkitWriterViewport = undefined;
  toolkitWriterRememberViewport(current);
}

function toolkitCodeQueueViewport(current) {
  const snapshot = toolkitCodeScrollState.get(current) ?? Dt.scrollIntoView(0, {y: "start", yMargin: 0, x: "start", xMargin: 0});
  toolkitCodeViewport = {current, snapshot};
  toolkitCodeRestoreViewport();
}

function toolkitCodeRestoreViewport() {
  const pending = toolkitCodeViewport;
  if (!pending || nt !== pending.current || !zn.dom.getClientRects().length) return;
  toolkitCodeViewport = undefined;
  zn.dispatch({effects: pending.snapshot});
}

function toolkitWriterFollowCaret(current) {
  const view = current.editor.view;
  if (!view.hasFocus() || !view.editable || view.composing || current !== De || aa.hidden ||
      toolkitWriterViewport?.current === current || toolkitWriterDrag) return true;
  if (toolkitWriterCaretFrame) return true;
  // Pagination installs its spacer decorations on the next frame after the edit.
  toolkitWriterCaretFrame = requestAnimationFrame(() => {
    toolkitWriterCaretFrame = requestAnimationFrame(reveal);
  });
  function reveal() {
    toolkitWriterCaretFrame = undefined;
    if (current !== De || aa.hidden || !view.hasFocus() || view.composing || toolkitWriterDrag) return;
    const {head} = view.state.selection;
    const point = view.coordsAtPos(head);
    const viewport = fC.getBoundingClientRect();
    const scale = viewport.height / fC.offsetHeight || 1;
    const top = viewport.top + fC.clientTop * scale;
    const height = fC.clientHeight * scale;
    const bottom = top + height;
    const margin = Math.min(7 * scale, height / 8);
    if (point.top >= top + margin && point.bottom <= bottom - margin) return;
    const target = point.top < top + margin ? top + height / 3 : bottom - height / 3;
    const start = fC.scrollTop;
    const final = Math.min(fC.scrollHeight - fC.clientHeight, Math.max(0, start + (point.top - target) / scale));
    if (Math.abs(final - start) < 1) return;
    if (toolkitWriterCaretMotion) cancelAnimationFrame(toolkitWriterCaretMotion.frame);
    const motion = document.documentElement.dataset.motion;
    if (motion === "reduce" || motion !== "full" && matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fC.scrollTop = final;
      toolkitWriterCaretMotion = undefined;
      return;
    }
    const timestamp = performance.now();
    const frame = now => {
      if (current !== De || aa.hidden || toolkitWriterDrag) { toolkitWriterCaretMotion = undefined; return; }
      const progress = Math.min(1, (now - timestamp) / 200);
      const eased = progress ** 2 * (3 - 2 * progress);
      fC.scrollTop = start + (final - start) * eased;
      toolkitWriterCaretMotion = progress < 1 ? {frame: requestAnimationFrame(frame)} : undefined;
    };
    toolkitWriterCaretMotion = {frame: requestAnimationFrame(frame)};
  }
  return true;
}

function toolkitWriterSelectionChanged(current) {
  // Toolbar focus and mouse drags must never reposition the paper. Keyboard selection is handled in the plugin.
  if (current.toolkitFollowingCaret) toolkitWriterFollowCaret(current);
}

function toolkitWriterHeadingCandidate(state) {
  const {$head, empty} = state.selection;
  if (!empty || $head.depth !== 1 || $head.parent.type.name !== "paragraph" ||
      $head.parentOffset !== $head.parent.content.size || $head.parent.attrs.paragraphStyle || $head.parent.attrs.captionFor) return;
  const line = $head.parent.textContent.trim();
  if (!$head.parent.childCount || line.length < 3 || line.length > 85 || /[.!?;…]$/u.test(line)) return;
  const numbered = /^(\d+(?:\.\d+){1,5})\s+[\p{Lu}][\p{L}\p{N}\s,()–-]+$/u.exec(line);
  const uppercase = line.length <= 64 && /^[\p{Lu}][\p{Lu}\p{N}\s&–-]+$/u.test(line) && /\s/u.test(line);
  const named = toolkitWriterHeadingNames.test(line);
  if (!numbered && !uppercase && !named) return;
  const level = numbered ? numbered[1].split(".").length : 1;
  return {document: state.doc, position: $head.before(), line, level};
}

function toolkitWriterInputExtension(current) {
  return ir.create({
    name: "toolkitWriterInput",
    priority: 780,
    addProseMirrorPlugins() {
      let candidate;
      return [new Rn({
        key: toolkitWriterPreviewKey,
        state: {
          init: () => Vr.empty,
          apply(transaction, decorations) {
            return transaction.getMeta(toolkitWriterPreviewKey) ?? (transaction.docChanged ? Vr.empty : decorations);
          }
        },
        props: {
          decorations: state => toolkitWriterPreviewKey.getState(state),
          handleScrollToSelection: () => toolkitWriterFollowCaret(current),
          handleDOMEvents: {keydown(view, event) {
            if (toolkitWriterCursorKeys.has(event.key) && !event.altKey && !view.composing) {
              current.toolkitFollowingCaret = true;
              queueMicrotask(() => {
                current.toolkitFollowingCaret = false;
                toolkitWriterFollowCaret(current);
              });
            }
            if (event.key === "Enter" && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey &&
                !view.composing && current.settings.autoHeadings && view.editable) {
              candidate = toolkitWriterHeadingCandidate(view.state);
              queueMicrotask(() => { candidate = undefined; });
            }
            return false;
          }}
        },
        appendTransaction(transactions, previous, next) {
          if (!candidate || previous.doc !== candidate.document || next.doc === previous.doc) return null;
          const {position, line, level} = candidate;
          candidate = undefined;
          const block = next.doc.nodeAt(position);
          if (block?.type.name !== "paragraph" || block.textContent.trim() !== line ||
              next.selection.head <= position + block.nodeSize || next.selection.$head.parent.type.name !== "paragraph") return null;
          return next.tr.setNodeMarkup(position, next.schema.nodes.heading, {...block.attrs, level});
        }
      })];
    }
  });
}

function toolkitWriterFormatLabel(editor, settings) {
  const select = ft("writer-block");
  const control = ft("toolkit-writer-format");
  if (!control) return;
  const format = select.selectedOptions[0]?.textContent || "Standard";
  control.firstElementChild.textContent = format;
  control.setAttribute("aria-label", `Absatzformat: ${format}`);
  control.disabled = !editor.view.editable;
  ft("toolkit-writer-autoheadings").setAttribute("aria-pressed", String(settings.autoHeadings));
}

function toolkitWriterStyleSample(settings, value, label) {
  const style = settings.paragraphStyles.find(item => item.id === value);
  const tag = /^[1-6]$/u.test(value) ? `h${value}` : value === "quote" ? "blockquote" : "p";
  const sample = Po(tag, label);
  if (style) {
    if (style.before !== null) sample.style.marginBlockStart = `${style.before}pt`;
    if (style.after !== null) sample.style.marginBlockEnd = `${style.after}pt`;
    if (style.line !== null) sample.style.lineHeight = style.line;
    if (style.firstLine !== null) sample.style.textIndent = `${style.firstLine}mm`;
  }
  return sample;
}

function toolkitWriterFormatPreview(session, value) {
  const {current, probe, document, from, to} = session;
  const {view} = current.editor;
  if (current !== De || current.editor.isDestroyed || view.state.doc !== document || !view.editable) return;
  if (session.preview === value) return;
  session.preview = value;
  let decorations = Vr.empty;
  if (value) {
    let inline = session.styles.get(value);
    if (inline === undefined) {
      const sample = toolkitWriterStyleSample(current.settings, value, "Vorschau");
      probe.replaceChildren(sample);
      const style = getComputedStyle(sample);
      const declarations = ["font-family", "font-size", "font-weight", "line-height", "letter-spacing", "color", "margin-block-start", "margin-block-end", "text-indent"];
      inline = declarations.map(name => `${name}:${style.getPropertyValue(name)}`).join(";");
      session.styles.set(value, inline);
    }
    const nodes = [];
    document.nodesBetween(from, to, (node, position) => {
      if (!node.isTextblock || !["paragraph", "heading"].includes(node.type.name)) return;
      nodes.push(Na.node(position, position + node.nodeSize, {style: inline, "data-toolkit-writer-format-preview": value}));
      return false;
    });
    if (nodes.length) decorations = Vr.create(document, nodes);
  }
  const tr = view.state.tr.setMeta(toolkitWriterPreviewKey, decorations).setMeta("addToHistory", false).setMeta("preventUpdate", true);
  view.dispatch(tr);
}

function toolkitInstallWriterFormats() {
  const control = ft("toolkit-writer-format");
  const select = ft("writer-block");
  const menu = Po("div", "", "toolkit-context-menu");
  menu.id = "toolkit-writer-formats";
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Absatzformat");
  menu.setAttribute("popover", "auto");
  const probe = Po("div", "", "writer-print-content");
  probe.id = "toolkit-writer-format-probe";
  probe.setAttribute("aria-hidden", "true");
  document.body.append(menu, probe);
  let session;
  let items = [];
  function clear() {
    if (session) toolkitWriterFormatPreview(session, "");
    session = undefined;
    control.setAttribute("aria-expanded", "false");
    control.lastElementChild.replaceChildren(kv("chevron-down"));
  }
  toolkitCloseWriterFormats = (refocus = false) => {
    if (!session) return;
    if (menu.matches(":popover-open")) menu.hidePopover();
    clear();
    if (refocus && control.getClientRects().length) control.focus({preventScroll: true});
  };
  function position() {
    const scale = toolkitInterfaceScale();
    const bounds = control.getBoundingClientRect();
    const width = document.documentElement.clientWidth / scale;
    const height = document.documentElement.clientHeight / scale;
    const roomBelow = height - bounds.bottom / scale - 12;
    const roomAbove = bounds.top / scale - 12;
    const below = roomBelow >= Math.min(menu.offsetHeight, roomAbove);
    menu.style.maxBlockSize = `${Math.max(80, below ? roomBelow : roomAbove)}px`;
    menu.style.left = `${Math.max(8, Math.min(bounds.left / scale, width - menu.offsetWidth - 8))}px`;
    menu.style.top = `${below ? bounds.bottom / scale + 4 : Math.max(8, bounds.top / scale - menu.offsetHeight - 4)}px`;
  }
  function open(event) {
    if (!De || control.disabled) return;
    if (session) return toolkitCloseWriterFormats(true);
    const current = De;
    const {doc, selection} = current.editor.state;
    session = {current, probe, document: doc, from: selection.from, to: selection.to, preview:"", styles:new Map()};
    for (const [name, value] of Object.entries(z7(current.settings))) {
      probe.style.setProperty(name, value);
      menu.style.setProperty(name, value);
    }
    items = [...select.options].filter(option => !option.disabled && !option.closest("optgroup[hidden]")).map(option => {
      const item = Po("button");
      item.type = "button";
      item.tabIndex = -1;
      item.dataset.format = option.value;
      item.dataset.toolkitNoIcon = "";
      item.setAttribute("role", "menuitem");
      item.setAttribute("aria-label", option.textContent);
      if (option.selected) item.setAttribute("aria-current", "true");
      const sample = Po("span", "", "toolkit-format-sample writer-print-content");
      sample.setAttribute("aria-hidden", "true");
      const preview = toolkitWriterStyleSample(current.settings, option.value, option.textContent);
      sample.append(preview);
      item.append(sample);
      item.addEventListener("pointerenter", () => { if (session) toolkitWriterFormatPreview(session, option.value); });
      item.addEventListener("focus", () => { if (session) toolkitWriterFormatPreview(session, option.value); });
      item.addEventListener("click", () => {
        toolkitCloseWriterFormats();
        if (current !== De || current.editor.state.doc !== doc) return;
        select.value = option.value;
        select.dispatchEvent(new Event("change", {bubbles: true}));
      });
      return item;
    });
    menu.replaceChildren(...items);
    menu.style.removeProperty("max-block-size");
    menu.showPopover();
    position();
    control.setAttribute("aria-expanded", "true");
    control.lastElementChild.replaceChildren(kv("x"));
    if (event.detail === 0) (items.find(item => item.dataset.format === select.value) ?? items[0])?.focus({preventScroll: true});
  }
  control.addEventListener("click", open);
  menu.addEventListener("pointerleave", () => { if (session) toolkitWriterFormatPreview(session, ""); });
  menu.addEventListener("toggle", () => { if (!menu.matches(":popover-open")) clear(); });
  menu.addEventListener("keydown", event => {
    const current = items.indexOf(document.activeElement);
    const next = {ArrowDown: (current + 1) % items.length, ArrowUp: (current + items.length - 1) % items.length, Home: 0, End: items.length - 1}[event.key];
    if (next !== undefined) {
      event.preventDefault();
      items[next]?.focus();
    } else if (event.key === "Escape" || event.key === "Tab") {
      if (event.key === "Escape") event.preventDefault();
      toolkitCloseWriterFormats(true);
    }
  });
  window.addEventListener("resize", () => toolkitCloseWriterFormats());
  document.addEventListener("kulinna:documents", () => { if (session?.current !== De) toolkitCloseWriterFormats(); });
  document.addEventListener("kulinna:workspace-changed", () => { if (aa.hidden) toolkitCloseWriterFormats(); });
  ft("toolkit-writer-autoheadings").addEventListener("click", () => {
    if (De) Ek({autoHeadings: !De.settings.autoHeadings});
  });
}

function toolkitWriterEditorPoint(view, left, top) {
  const paper = view.dom.getBoundingClientRect();
  const x = Math.max(paper.left + 2, Math.min(paper.right - 2, left));
  const y = Math.max(paper.top + 2, Math.min(paper.bottom - 2, top));
  const hit = view.posAtCoords({left: x, top: y});
  if (!hit) return y <= paper.top + 2 ? tn.atStart(view.state.doc).head : tn.atEnd(view.state.doc).head;
  const resolved = view.state.doc.resolve(hit.pos);
  return resolved.parent.inlineContent ? resolved.pos : tn.near(resolved, -1).head;
}

function toolkitWriterBlankPoint(view, event) {
  const head = toolkitWriterEditorPoint(view, event.clientX, event.clientY);
  const position = view.state.doc.resolve(head);
  const target = view.coordsAtPos(head);
  if (target.top <= event.clientY + 2 || position.depth === 0) return head;
  // In a page gap or the space ahead of a block, place the caret on the previous text line.
  const before = position.before();
  const previous = tn.findFrom(view.state.doc.resolve(before), -1, true);
  return previous?.head ?? head;
}

function toolkitEndWriterDrag() {
  if (toolkitWriterDrag?.frame) cancelAnimationFrame(toolkitWriterDrag.frame);
  toolkitWriterDrag = undefined;
}

function toolkitWriterDragSelection(gesture) {
  if (toolkitWriterDrag !== gesture || De !== gesture.current || aa.hidden || gesture.view.isDestroyed) return toolkitEndWriterDrag();
  const viewport = fC.getBoundingClientRect();
  const scale = viewport.height / fC.offsetHeight || 1;
  const edge = 8 * scale;
  const above = gesture.y < viewport.top + edge;
  const below = gesture.y > viewport.bottom - edge;
  const limit = above ? viewport.top + edge : viewport.bottom - edge;
  const distance = Math.min(32, Math.max(3, Math.abs(gesture.y - limit) / (3 * scale)));
  if (above || below) fC.scrollTop += above ? -distance : distance;
  const top = Math.max(viewport.top + edge, Math.min(viewport.bottom - edge, gesture.y));
  const head = toolkitWriterEditorPoint(gesture.view, gesture.x, top);
  const {state} = gesture.view;
  if (state.selection.anchor !== gesture.anchor || state.selection.head !== head) {
    const selection = jt.between(state.doc.resolve(gesture.anchor), state.doc.resolve(head));
    gesture.view.dispatch(state.tr.setSelection(selection).setMeta("pointer", true));
  }
  gesture.frame = above || below ? requestAnimationFrame(() => toolkitWriterDragSelection(gesture)) : undefined;
}

function installToolkitWriterInput() {
  toolkitInstallWriterFormats();
  fC.addEventListener("scroll", () => { if (!aa.hidden) toolkitWriterRememberViewport(De); }, {passive: true});
  fC.addEventListener("wheel", toolkitWriterCancelCaretMove, {passive: true});
  document.addEventListener("kulinna:workspace-changed", () => {
    toolkitEndWriterDrag();
    toolkitWriterCancelCaretMove();
    if (!aa.hidden && De) aA();
    toolkitCodeRestoreViewport();
  });
  fC.addEventListener("pointerdown", event => {
    toolkitEndWriterDrag();
    if (event.button !== 0 || event.pointerType !== "mouse" || event.detail > 1 || !De || !(event.target instanceof Element) ||
        event.target.closest(toolkitWriterDragExclusions) || event.target.closest(".writer-ribbon, #writer-ruler, .writer-page-header, .writer-page-footer")) return;
    const {view} = De.editor;
    if (!view.editable || view.composing) return;
    toolkitWriterCancelCaretMove();
    const textBlock = event.target.closest(".writer-document :is(p,h1,h2,h3,h4,h5,h6,pre,td,th,li)");
    const blank = !textBlock || !view.dom.contains(textBlock);
    const position = blank ? toolkitWriterBlankPoint(view, event) : toolkitWriterEditorPoint(view, event.clientX, event.clientY);
    const anchor = event.shiftKey ? view.state.selection.anchor : position;
    toolkitWriterDrag = {current: De, view, anchor, doc: view.state.doc, x: event.clientX, y: event.clientY, id: event.pointerId,
      startX: event.clientX, startY: event.clientY, cell: event.target.closest("td, th"), custom: blank};
    if (!blank) return;
    event.preventDefault();
    const selection = jt.between(view.state.doc.resolve(anchor), view.state.doc.resolve(position));
    view.dispatch(view.state.tr.setSelection(selection).setMeta("pointer", true));
    view.focus();
  }, {capture: true});
  document.addEventListener("pointermove", event => {
    const gesture = toolkitWriterDrag;
    if (!gesture || event.pointerId !== gesture.id) return;
    if (!(event.buttons & 1) || gesture.doc !== gesture.view.state.doc) return toolkitEndWriterDrag();
    const {left, right, top, bottom} = gesture.view.dom.getBoundingClientRect();
    const outsideText = event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
    const viewport = fC.getBoundingClientRect();
    const outsideViewport = event.clientY < viewport.top + 8 || event.clientY > viewport.bottom - 8;
    const targetCell = event.target instanceof Element ? event.target.closest("td, th") : null;
    const crossingTable = targetCell !== gesture.cell && Boolean(targetCell || gesture.cell);
    if (!gesture.custom && (outsideText || outsideViewport || crossingTable) &&
        (Math.abs(event.clientX - gesture.startX) > 4 || Math.abs(event.clientY - gesture.startY) > 4)) gesture.custom = true;
    if (!gesture.custom) return;
    event.preventDefault();
    gesture.x = event.clientX;
    gesture.y = event.clientY;
    if (gesture.frame) cancelAnimationFrame(gesture.frame);
    gesture.frame = requestAnimationFrame(() => toolkitWriterDragSelection(gesture));
  }, {capture: true});
  document.addEventListener("pointerup", event => {
    if (event.pointerId === toolkitWriterDrag?.id) {
      if (toolkitWriterDrag.custom && toolkitWriterDrag.frame) {
        cancelAnimationFrame(toolkitWriterDrag.frame);
        toolkitWriterDragSelection(toolkitWriterDrag);
      }
      toolkitEndWriterDrag();
    }
  }, {capture: true});
  document.addEventListener("pointercancel", toolkitEndWriterDrag, {capture: true});
  window.addEventListener("blur", toolkitEndWriterDrag);

  zn.scrollDOM.addEventListener("pointerdown", event => {
    if (!nt || event.button !== 0 || event.pointerType !== "mouse" || !(event.target instanceof Element) ||
        event.target.closest(".cm-line, .cm-gutters, .cm-panel, button, input")) return;
    const frame = zn.scrollDOM.getBoundingClientRect();
    if (event.clientX > frame.left + zn.scrollDOM.clientWidth || event.clientY > frame.top + zn.scrollDOM.clientHeight) return;
    const block = zn.lineBlockAtHeight(event.clientY - zn.documentTop);
    const content = zn.contentDOM.getBoundingClientRect();
    const hit = zn.posAtCoords({x: Math.max(content.left + 1, Math.min(content.right - 1, event.clientX)), y: event.clientY});
    const head = hit ?? block.to;
    event.preventDefault();
    const anchor = event.shiftKey ? zn.state.selection.main.anchor : head;
    zn.dispatch({selection: {anchor, head}, userEvent: "select.pointer"});
    zn.focus();
  }, {capture: true});
}
