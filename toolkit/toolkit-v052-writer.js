const toolkitWriterPagePartNames = {header:"Kopfzeile", footer:"Fußzeile"};
const toolkitWriterPagePartTargets = ".writer-page-header, .writer-page-footer";
let toolkitWriterPagePartEditor;

function toolkitWriterIsEditingPagePart(current) {
  return toolkitWriterPagePartEditor?.current === current;
}

function toolkitWriterFinishPagePart(refocus = false) {
  const prior = toolkitWriterPagePartEditor;
  if (!prior) return;
  toolkitWriterPagePartEditor = undefined;
  const {current, element, display} = prior;
  element.textContent = display;
  delete element.dataset.toolkitWriterPagePartEditing;
  element.style.removeProperty("--writer-live-part-height");
  toolkitWriterSheetPaint.delete(current.sheets);
  if (De === current && !aa.hidden) {
    aA();
    if (refocus) current.editor.view.focus();
  }
}

function toolkitWriterEditPagePart(part, clicked) {
  const current = De;
  if (!current?.editor.view.editable || aa.hidden || !toolkitWriterPagePartNames[part]) return;
  if (toolkitWriterPagePartEditor?.element === clicked && clicked) return;

  const pageIndex = clicked && [...current.sheets.children].indexOf(clicked.parentElement);
  if (toolkitWriterPagePartEditor) toolkitWriterFinishPagePart();
  const candidates = [...current.sheets.querySelectorAll(".writer-page-" + part)];
  const viewport = fC.getBoundingClientRect();
  const element = candidates[pageIndex] ?? candidates.find(item => {
    const rect = item.getBoundingClientRect();
    return rect.bottom > viewport.top && rect.top < viewport.bottom;
  }) ?? candidates[0];
  if (!element) return;

  const editor = document.createElement("textarea");
  editor.className = "toolkit-writer-page-part-input";
  editor.setAttribute("aria-label", toolkitWriterPagePartNames[part]);
  editor.title = "{PAGE} · Seitenzahl, {NUMPAGES} · Anzahl der Seiten";
  editor.maxLength = 280;
  editor.spellcheck = true;
  editor.value = current.settings[part];
  const display = element.textContent;
  element.style.setProperty("--writer-live-part-height", getComputedStyle(element).blockSize);
  element.dataset.toolkitWriterPagePartEditing = "";
  element.replaceChildren(editor);
  toolkitWriterPagePartEditor = {current, element, part, editor, display};

  function resize() {
    editor.style.blockSize = "0px";
    const original = parseFloat(getComputedStyle(element).blockSize);
    editor.style.blockSize = Math.max(original || 0, editor.scrollHeight) + "px";
  }
  editor.addEventListener("input", () => {
    if (current.settings[part] !== editor.value) {
      current.settings = Gp({...current.settings, [part]:editor.value});
      _B(current);
      av?.changed(current);
    }
    resize();
  });
  editor.addEventListener("keydown", event => {
    if (event.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      toolkitWriterFinishPagePart(true);
    }
  });
  editor.addEventListener("blur", () => {
    if (toolkitWriterPagePartEditor?.editor === editor) toolkitWriterFinishPagePart();
  });
  resize();
  editor.focus({preventScroll:true});
  editor.setSelectionRange(editor.value.length, editor.value.length);
}

function toolkitInstallWriterPageParts() {
  fC.addEventListener("dblclick", event => {
    if (!De?.editor.view.editable || !(event.target instanceof Element) ||
        event.target.closest("textarea, button, input, a, .writer-positioned")) return;
    if (event.target.closest(toolkitWriterPagePartTargets)) return;
    const page = toolkitWriterSheetAt(De, event.clientY);
    if (!page || event.clientX < page.rect.left || event.clientX > page.rect.right) return;
    const scale = page.rect.height / page.sheet.offsetHeight || 1;
    const paper = getComputedStyle(De.paper);
    const top = page.rect.top + (parseFloat(paper.paddingTop) || 0) * scale;
    const bottom = page.rect.bottom - (parseFloat(paper.paddingBottom) || 0) * scale;
    const part = event.clientY < top ? "header" : event.clientY > bottom ? "footer" : null;
    if (!part) return;
    event.preventDefault();
    event.stopPropagation();
    toolkitWriterEditPagePart(part, page.sheet.querySelector(".writer-page-" + part));
  }, {capture:true});
  const tools = aa.querySelector(".writer-tools");
  const alignmentButton = event => {
    const command = event.target.closest("button[data-cmd]")?.dataset.cmd;
    return ["left","center","right"].includes(command) ? command : null;
  };
  tools.addEventListener("pointerdown", event => {
    if (toolkitWriterPagePartEditor && alignmentButton(event)) event.preventDefault();
  }, {capture:true});
  tools.addEventListener("click", event => {
    const active = toolkitWriterPagePartEditor, alignment = alignmentButton(event);
    if (!active || active.current !== De || !alignment) return;
    const {current, part, element} = active;
    const key = part + "Alignment";
    if (current.settings[key] !== alignment) {
      current.settings = Gp({...current.settings, [key]:alignment});
      element.style.textAlign = alignment;
      _B(current);
      av?.changed(current);
    }
    event.preventDefault();
    event.stopPropagation();
  }, {capture:true});
  document.addEventListener("kulinna:workspace-changed", () => {
    if (toolkitWriterPagePartEditor && (aa.hidden || De !== toolkitWriterPagePartEditor.current)) {
      toolkitWriterFinishPagePart();
    }
  });
}

const toolkitWriterParagraphPreviewControlChoices = ["bullets", "numbering", "indent", "outdent"];

function toolkitWriterParagraphSample(control, command) {
  const editor = De?.editor;
  if (!editor || control.disabled) return;
  if (command === "bullets" || command === "numbering") {
    const type = command === "bullets" ? "bulletList" : "orderedList";
    const remove = editor.isActive(type);
    const mode = remove ? "remove" : command === "bullets" ? "bullet" : "number";
    toolkitWriterPreviewStyle(control, {}, {mode});
    return;
  }
  const direction = command === "indent" ? 1 : -1;
  const list = editor.isActive("listItem");
  const nativeIndent = list && editor.can()[direction > 0 ? "sinkListItem" : "liftListItem"]("listItem");
  toolkitWriterPreviewStyle(control, {}, {mode:command, direction, nativeIndent});
}

function toolkitWriterParagraphDecoration(options, doc, node, position, order) {
  const attrs = {"data-toolkit-writer-inline-preview":"", "data-writer-paragraph-sample":options.mode};
  if (options.mode === "bullet") attrs["data-writer-preview-label"] = "•";
  else if (options.mode === "number") attrs["data-writer-preview-label"] = order + ".";
  if (options.direction) {
    if (!options.nativeIndent) {
      const current = node.attrs.indent || 0;
      if (current + options.direction < 0 || current + options.direction > 12) return null;
    }
    attrs.style = "--writer-preview-indent-nudge:" + (options.nativeIndent ? "1.5em" : "1.25em");
  }
  if (options.mode === "remove") {
    const parent = doc.resolve(position).parent;
    if (parent.type.name !== "listItem") return null;
  }
  return attrs;
}

let toolkitWriterFindHighlightId = 0;
function toolkitWatchWriterSearchContrast(view) {
  const viewId = ++toolkitWriterFindHighlightId;
  const highlights = new Set();
  const names = new Map();
  const style = document.createElement("style");
  let frame;
  let searchGeneration = 0;
  const forcedColors = matchMedia("(forced-colors: active)");
  let idle;
  const context = (globalThis.requestIdleCallback ?? (callback => setTimeout(() => callback({timeRemaining:() => 0}), 0))).bind(globalThis);
  document.head.append(style);

  function cancelFrame() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    if (idle !== undefined) (globalThis.cancelIdleCallback ?? clearTimeout)(idle);
    frame = idle = undefined;
    searchGeneration++;
  }

  function clearSearchInk() {
    for (const name of highlights) CSS.highlights?.delete(name);
    highlights.clear();
    names.clear();
    style.textContent = "";
  }

  function refresh() {
    frame = undefined;
    clearSearchInk();
    if (forcedColors.matches || typeof toolkitFindContrastResolver !== "function" || !CSS.highlights || aa.hidden || zB.hidden ||
        view !== De?.editor.view || !Ok.getState(view.state)?.matches.length) return;
    const hits = view.dom.querySelectorAll(".writer-search-hit, .writer-search-current");
    const replacementFor = toolkitFindContrastResolver(".writer-search-hit, .writer-search-current");
    const generation = searchGeneration;
    let index = 0;
    function process(deadline) {
      idle = undefined;
      if (generation !== searchGeneration || aa.hidden || zB.hidden || view !== De?.editor.view) return;
      const minimum = index + 10;
      do {
        const match = hits[index++];
        const text = document.createTreeWalker(match, NodeFilter.SHOW_TEXT);
        while (text.nextNode()) {
          const node = text.currentNode;
          if (!node.length) continue;
          const color = replacementFor(node.parentElement);
          if (!color) continue;
          let name = names.get(color);
          if (!name) {
            name = "toolkit-writer-find-" + viewId + "-" + color.slice(1);
            names.set(color, name);
            highlights.add(name);
            CSS.highlights.set(name, new Highlight());
            style.append(document.createTextNode("::highlight(" + name + "){color:" + color + "}"));
          }
          const range = new Range();
          range.selectNodeContents(node);
          CSS.highlights.get(name).add(range);
        }
      } while (index < hits.length && (index < minimum || deadline?.timeRemaining() > 2));
      if (index < hits.length) idle = context(process, {timeout:140});
    }
    if (hits.length) idle = context(process, {timeout:100});
  }

  function queue() {
    if (view !== De?.editor.view && !highlights.size && idle === undefined) return;
    cancelFrame();
    frame = requestAnimationFrame(refresh);
  }

  document.addEventListener("kulinna:theme", queue);
  document.addEventListener("kulinna:workspace-changed", queue);
  forcedColors.addEventListener("change", queue);
  return {
    update(current, previous) {
      const state = Ok.getState(current.state);
      if (state !== Ok.getState(previous)) queue();
    },
    destroy() {
      cancelFrame();
      clearSearchInk();
      document.removeEventListener("kulinna:theme", queue);
      document.removeEventListener("kulinna:workspace-changed", queue);
      forcedColors.removeEventListener("change", queue);
      style.remove();
    },
  };
}
