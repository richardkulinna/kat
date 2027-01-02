const toolkitWriterPreviewKey = new Nr("toolkit-writer-format-preview");
const toolkitWriterScrollState = new WeakMap();
const toolkitCodeScrollState = new WeakMap();
const toolkitWriterDragExclusions = "a, button, input, textarea, select, [contenteditable]:not(.writer-document, .writer-page-spacer), .column-resize-handle";
const toolkitWriterTextTarget = ".writer-document :is(p,h1,h2,h3,h4,h5,h6,pre,td,th,li)";
const toolkitWriterCursorKeys = new Set(["Enter", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"]);
const toolkitWriterHeadingNames = /^(?:abstract|aufbau|ausblick|bibliografie|discussion|diskussion|einf(?:ü|ue)hrung|einleitung|ergebnisse|fassung|fazit|grundlagen|hintergrund|inhalt|literatur|methoden|methodik|motivation|quellen|schluss(?:folgerung)?|überblick|zusammenfassung|background|conclusions?|findings|introduction|methodology|methods|overview|references|results|summary)$/iu;
let toolkitWriterViewport;
let toolkitCodeViewport;
let toolkitWriterCaretFrame;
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
  toolkitWriterCaretFrame = undefined;
}

function toolkitWriterQueueViewport(current) {
  toolkitWriterCancelCaretMove();
  const saved = toolkitWriterScrollState.get(current) ?? {left: current.scrollLeft, top: current.scrollTop};
  toolkitWriterViewport = {current, ...saved};
  if (!aa.hidden) fC.scrollTo({left: saved.left, top: saved.top, behavior: "instant"});
}

function toolkitWriterAfterLayout(current) {
  toolkitWriterPaintGroupFrame(current);
  toolkitWriterFinishZoom(current);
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
    const topMargin = Math.min(7 * scale, height / 12);
    const lowerBoundary = bottom - height / 12;
    if (point.top >= top + topMargin && point.bottom <= lowerBoundary) return;
    const target = point.top < top + topMargin ? top + height / 3 : bottom - height / 3;
    const start = fC.scrollTop;
    const final = Math.min(fC.scrollHeight - fC.clientHeight, Math.max(0, start + (point.top - target) / scale));
    if (Math.abs(final - start) < 1) return;
    // Keep an off-screen caret reachable immediately, even during long keyboard repeats.
    const behavior = point.top < top || point.bottom > bottom ? "instant" : toolkitSmoothScrollBehavior();
    fC.scrollTo({top: final, behavior});
  }
  return true;
}

function toolkitWriterSelectionChanged(current) {
  toolkitWriterQueueGroupFrame();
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
            if (toolkitWriterInputKey(current, view, event)) return true;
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
          const sources = toolkitWriterCleanRemovedSources(transactions, previous, next);
          if (sources) return sources;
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

function toolkitWriterInputKey(current, view, event) {
  if (event.defaultPrevented || view.composing || event.isComposing || !view.editable) return false;
  const {ctrlKey, metaKey, altKey, shiftKey, key} = event;
  if ((ctrlKey || metaKey) && !altKey && !shiftKey) {
    const action = {b:"toggleBold", i:"toggleItalic", u:"toggleUnderline"}[key.toLowerCase()];
    if (action) {
      event.preventDefault();
      return current.editor.commands[action]();
    }
  }
  if (key === "Escape") {
    // Let keyboard users leave the editor via Tab after Escape.
    current.toolkitLeaveWithTab = true;
    return false;
  }
  const leave = current.toolkitLeaveWithTab;
  current.toolkitLeaveWithTab = false;
  if (key === "Tab" && !leave && !ctrlKey && !metaKey && !altKey && !shiftKey && !Iu(view.state)) {
    event.preventDefault();
    view.dispatch(view.state.tr.insertText("\t").scrollIntoView());
    return true;
  }
  const {$head, empty} = view.state.selection;
  if (key === "Enter" && !shiftKey && !ctrlKey && !metaKey && !altKey && empty &&
      $head.parent.type.name === "heading" && $head.parentOffset === $head.parent.content.size &&
      $head.parent.content.size && toolkitWriterFormatRule(current.settings, String($head.parent.attrs.level))?.next === "same") {
    const split = current.editor.chain().splitBlock().setHeading({level:$head.parent.attrs.level}).run();
    if (split) event.preventDefault();
    return split;
  }
  return false;
}

function toolkitWriterPaintColorIcon(input, icon) {
  if (input.id !== "writer-color" && input.id !== "writer-highlight") {
    icon.style.backgroundColor = input.value;
    return;
  }
  if (icon.textContent !== "A") icon.textContent = "A";
  if (input.id === "writer-color") icon.style.color = input.value;
  else {
    icon.style.backgroundColor = input.value;
    icon.style.color = Xn(input.value, "#ffffff") > Xn(input.value, "#0f1728") ? "#fff" : "#0f1728";
  }
}

function toolkitWriterFormatLabel(editor, settings) {
  const select = ft("writer-block");
  const control = ft("toolkit-writer-format");
  if (!control) return;
  const format = select.selectedOptions[0]?.textContent || "Standard";
  if (control.firstElementChild.textContent !== format) control.firstElementChild.textContent = format;
  toolkitWriterSetAttribute(control, "aria-label", `Absatzformat: ${format}`);
  const disabled = !editor.view.editable;
  if (control.disabled !== disabled) control.disabled = disabled;
  toolkitWriterSetAttribute(ft("toolkit-writer-autoheadings"), "aria-pressed", String(settings.autoHeadings));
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
  if (value) toolkitWriterClearInlinePreview();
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
      const declarations = ["font-family", "font-size", "font-weight", "font-style", "line-height", "letter-spacing", "color", "margin-block-start", "margin-block-end", "text-indent"];
      inline = declarations.map(name => `${name}:${style.getPropertyValue(name)}`).join(";");
      session.styles.set(value, inline);
    }
    const blocks = [];
    document.nodesBetween(from, to, (node, position, parent) => {
      if (!node.isTextblock || !["paragraph", "heading"].includes(node.type.name)) return;
      blocks.push({position, end:position + node.nodeSize, inQuote:parent.type.name === "blockquote"});
      return false;
    });
    if (blocks.length) {
      decorations = Vr.create(document, blocks.map(({position, end, inQuote}, index) => {
        const attrs = {style:inline, "data-toolkit-writer-format-preview":value};
        if (value === "quote" && !inQuote) {
          const first = blocks[index - 1]?.end !== position;
          const last = blocks[index + 1]?.position !== end;
          attrs["data-toolkit-writer-quote-preview"] = first ? last ? "single" : "first" : last ? "last" : "middle";
          if (!first) attrs.style += ";margin-block-start:0";
          if (!last) attrs.style += ";margin-block-end:0";
        }
        return Na.node(position, end, attrs);
      }));
    }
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
      sample.append(toolkitWriterStyleSample(current.settings, option.value, option.textContent));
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

function toolkitWriterSheetAt(current, y) {
  const sheets = current.sheets.children;
  if (!sheets.length) return null;
  const first = sheets[0].getBoundingClientRect();
  const step = sheets.length > 1 ? sheets[1].getBoundingClientRect().top - first.top : first.height;
  const index = Math.max(0, Math.min(sheets.length - 1, Math.floor((y - first.top) / (step || 1))));
  const rect = sheets[index].getBoundingClientRect();
  return y >= rect.top && y <= rect.bottom ? {sheet:sheets[index], rect} : null;
}

function toolkitWriterBlankPoint(view, event) {
  const {doc} = view.state;
  const {clientX, clientY} = event;
  const page = toolkitWriterSheetAt(De, clientY);
  if (!page) return null;
  const head = toolkitWriterEditorPoint(view, clientX, clientY);
  const hit = doc.resolve(head);
  const onPage = line => line.top < page.rect.bottom && line.bottom > page.rect.top;
  const positions = [view.coordsAtPos(head, 1), view.coordsAtPos(head, -1)];
  if (hit.parent.inlineContent && positions.some(line => onPage(line) && line.top <= clientY && line.bottom >= clientY)) return head;

  let preceding = null;
  let following = null;
  const scale = view.dom.getBoundingClientRect().width / view.dom.offsetWidth || 1;
  // Only measure rendered text blocks intersecting the clicked page. The blank
  // area at the top of a page must never resolve to the previous sheet.
  for (const element of view.dom.querySelectorAll(toolkitWriterTextTarget)) {
    if (element.closest('[contenteditable="false"]')) continue;
    const bounds = element.getBoundingClientRect();
    if (bounds.top >= page.rect.bottom || bounds.bottom <= page.rect.top) continue;
    if (element.matches("li, td, th") && element.querySelector(toolkitWriterTextTarget)) continue;
    const range = document.createRange();
    range.selectNodeContents(element);
    const maxLineHeight = 2 * (parseFloat(getComputedStyle(element).lineHeight) || 24) * scale;
    const lines = [...range.getClientRects()].filter(line => line.height && line.height <= maxLineHeight && onPage(line));
    if (!lines.length && !element.textContent.trim()) lines.push(bounds);
    for (const line of lines) {
      const center = (line.top + line.bottom) / 2;
      if (line.top <= clientY && (!preceding || center > preceding.center)) preceding = {line, center};
      if (line.top > clientY && (!following || center < following.center)) following = {line, center};
    }
  }
  const next = preceding ?? following;
  if (!next) return null;
  const {line, center} = next;
  const x = preceding && clientY > line.bottom ? line.right - 1 : Math.max(line.left + 1, Math.min(line.right - 1, clientX));
  const destination = toolkitWriterEditorPoint(view, x, center);
  return [view.coordsAtPos(destination, 1), view.coordsAtPos(destination, -1)].some(onPage) ? destination : null;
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
  toolkitWriterInstallWrap();
  toolkitWriterInstallFormatHover();
  fC.addEventListener("contextmenu", event => {
    if (De) toolkitWriterSourceInteraction(De, De.editor.view, event);
  }, {capture:true});
  fC.addEventListener("pointerdown", event => {
    if (!De || !event.target.closest?.("p[data-writer-source][data-writer-group]")) return;
    if (toolkitWriterSourceInteraction(De, De.editor.view,event)) event.stopPropagation();
  }, {capture:true});
  window.addEventListener("dblclick", event => {
    if (!De || !fC.contains(event.target) || !event.target.closest?.("p[data-writer-source][data-writer-group]")) return;
    if (toolkitWriterSourceInteraction(De, De.editor.view, event)) event.stopPropagation();
  }, {capture:true});
  toolkitInstallSelectionContrast();
  toolkitInstallPlainTextTabs();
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
    const textBlock = event.target.closest(toolkitWriterTextTarget);
    const blank = !textBlock || !view.dom.contains(textBlock);
    const position = blank ? toolkitWriterBlankPoint(view, event) : toolkitWriterEditorPoint(view, event.clientX, event.clientY);
    if (position === null) return;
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
  let touchStart;
  fC.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch") touchStart = {x:event.clientX, y:event.clientY};
  }, {passive:true});
  fC.addEventListener("pointerup", event => {
    if (event.pointerType !== "touch" || !touchStart) return;
    const moved = Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y);
    touchStart = undefined;
    if (moved > 8 || !De || !(event.target instanceof Element) ||
        event.target.closest(toolkitWriterDragExclusions) ||
        event.target.closest(".writer-page-header, .writer-page-footer, " + toolkitWriterTextTarget)) return;
    const {view} = De.editor;
    if (!view.editable || view.composing) return;
    toolkitWriterCancelCaretMove();
    const head = toolkitWriterBlankPoint(view, event);
    if (head === null) return;
    view.dispatch(view.state.tr.setSelection(jt.create(view.state.doc, head)).setMeta("pointer", true));
    view.focus();
  });
  fC.addEventListener("pointercancel", () => { touchStart = undefined; }, {passive:true});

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

function toolkitInstallSelectionContrast() {
  const highContrast = matchMedia("(forced-colors: active)");
  const surface = document.createElement("canvas");
  surface.width = surface.height = 1;
  const colors = surface.getContext("2d", {willReadFrequently:true});
  if (!colors) return;
  const parsed = new Map();
  const inkRules = document.createElement("style");
  document.head.append(inkRules);
  const appliedHighlights = new Set();
  let lastField;
  let frame;

  function parse(value) {
    if (!value) return [0, 0, 0, 0];
    if (parsed.has(value)) return parsed.get(value);
    if (parsed.size > 200) parsed.clear();
    colors.clearRect(0, 0, 1, 1);
    colors.fillStyle = "transparent";
    colors.fillStyle = value;
    colors.fillRect(0, 0, 1, 1);
    const data = colors.getImageData(0, 0, 1, 1).data;
    const rgba = [data[0], data[1], data[2], data[3] / 255];
    parsed.set(value, rgba);
    return rgba;
  }

  function blend(top, under) {
    const alpha = top[3] + under[3] * (1 - top[3]);
    if (!alpha) return [0, 0, 0, 0];
    return top.slice(0, 3).map((value, index) =>
      (value * top[3] + under[index] * under[3] * (1 - top[3])) / alpha).concat(alpha);
  }

  function hex(color) {
    return "#" + color.slice(0, 3).map(value => Math.round(value).toString(16).padStart(2, "0")).join("");
  }

  function refresh() {
    frame = undefined;
    if (lastField) {
      delete lastField.dataset.toolkitSelectionContrast;
      lastField.style.removeProperty("--toolkit-selection-field-ink");
    }
    lastField = undefined;
    for (const name of appliedHighlights) CSS.highlights?.delete(name);
    appliedHighlights.clear();
    if (highContrast.matches) return;
    const computed = new WeakMap();
    const backgrounds = new WeakMap();
    const corrections = new WeakMap();
    const styleFor = element => {
      if (!computed.has(element)) computed.set(element, getComputedStyle(element));
      return computed.get(element);
    };
    function background(element) {
      if (!element) return [255, 255, 255, 1];
      if (backgrounds.has(element)) return backgrounds.get(element);
      const style = styleFor(element);
      const printedPaper = element.matches(".writer-paper") && style.getPropertyValue("--document-paper").trim();
      const displayed = parse(style.backgroundColor);
      const fill = displayed[3] || !printedPaper ? displayed : parse(printedPaper);
      const opaque = fill[3] === 1 ? fill : blend(fill, background(element.parentElement));
      backgrounds.set(element, opaque);
      return opaque;
    }
    function choose(element) {
      if (corrections.has(element)) return corrections.get(element);
      const style = styleFor(element);
      const accent = parse(style.getPropertyValue("--toolkit-selection-accent").trim());
      const paint = background(element);
      const selected = hex(blend([accent[0], accent[1], accent[2], .25], paint));
      const ink = blend(parse(style.color), paint);
      const foreground = hex(ink);
      // Compare with the local composite, including cell or inline highlighting.
      const output = Xn(foreground, selected) >= 4.5 ? undefined :
        Xn("#0f1728", selected) >= Xn("#ffffff", selected) ? "#0f1728" : "#ffffff";
      corrections.set(element, output);
      return output;
    }

    const field = document.activeElement;
    if ((field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) &&
        field.selectionStart != null && field.selectionStart < field.selectionEnd) {
      const replacement = choose(field);
      if (replacement) {
        field.dataset.toolkitSelectionContrast = "";
        field.style.setProperty("--toolkit-selection-field-ink", replacement);
        lastField = field;
      }
      return;
    }
    if (typeof Highlight !== "function" || !CSS.highlights) return;
    const selection = document.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return;
    const groups = new Map();
    for (let index = 0; index < selection.rangeCount; index++) {
      const selected = selection.getRangeAt(index);
      const parent = selected.commonAncestorContainer;
      const add = text => {
        if (!text.length || !text.parentElement) return;
        const replacement = choose(text.parentElement);
        if (!replacement) return;
        const range = document.createRange();
        range.setStart(text, text === selected.startContainer ? selected.startOffset : 0);
        range.setEnd(text, text === selected.endContainer ? selected.endOffset : text.length);
        if (!range.collapsed) {
          if (!groups.has(replacement)) groups.set(replacement, []);
          groups.get(replacement).push(range);
        }
      };
      if (parent.nodeType === Node.TEXT_NODE) add(parent);
      else {
        const tree = document.createTreeWalker(parent, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            if (!selected.intersectsNode(node)) return NodeFilter.FILTER_REJECT;
            return node.nodeType === Node.TEXT_NODE ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
          }
        });
        // Keep a full-document selection responsive while preserving all normal edits.
        for (let index = 0; index < 1500 && tree.nextNode(); index++) add(tree.currentNode);
      }
    }
    const rules = [];
    for (const [color, ranges] of groups) {
      const name = "toolkit-selection-" + color.slice(1);
      appliedHighlights.add(name);
      CSS.highlights.set(name, new Highlight(...ranges));
      rules.push(`::highlight(${name}){color:${color}}`);
    }
    const css = rules.sort().join("\n");
    if (inkRules.textContent !== css) inkRules.textContent = css;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(refresh);
  }

  function updateContrast() {
    document.documentElement.dataset.selectionContrast = highContrast.matches ? "system" : "toolkit";
    schedule();
  }

  highContrast.addEventListener("change", updateContrast);
  updateContrast();
  for (const event of ["selectionchange", "select", "focusin", "kulinna:workspace-changed"]) document.addEventListener(event, schedule);
}

function toolkitInstallPlainTextTabs() {
  const areas = "#writer-tex-code, .slide-inline-edit, #editor textarea, #design-workspace textarea[data-design-text], #motion-workspace textarea[data-motion-text]";
  let escapeTarget;
  document.addEventListener("keydown", event => {
    const field = event.target;
    if (!(field instanceof HTMLTextAreaElement) || !field.matches(areas) || field.readOnly || field.disabled || event.isComposing) return;
    if (event.key === "Escape") {
      escapeTarget = field;
      return;
    }
    const leave = escapeTarget === field;
    escapeTarget = undefined;
    if (event.key !== "Tab" || event.defaultPrevented || leave || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    // Native insertion participates in each editor's existing undo and input handlers.
    if (!document.execCommand("insertText", false, "\t")) {
      field.setRangeText("\t", field.selectionStart, field.selectionEnd, "end");
      field.dispatchEvent(new InputEvent("input", {bubbles:true, inputType:"insertText", data:"\t"}));
    }
  });
}
