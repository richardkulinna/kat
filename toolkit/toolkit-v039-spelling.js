const toolkitSpellFields = [
  "#file-name", "#guided-name", "#guided-source-title",
  "#writer-title", "#writer-dialog textarea", ".object-text-editor",
  ".slide-inline-edit", ".slide-table-cell-edit", "#slides-title", "#slides-notes",
  "#slides-comment-input", "#slides-present-caption-text", "#slides-footer-form input[name=text]",
  "#data-expression", "#data-editor", "#data-chart-title",
  "#design-title", ".design-inline-text", "#motion-title", "#motion-layer-name",
  "#pdf-title", ".pdf-inline-text", "#pdf-mark-text",
  "#text-document-title",
  "#refs-form input[name=title]", "#refs-form input[name=container-title]", "#refs-notes-text",
  "[data-invoice-field=service]", "[data-invoice-field=notes]", "[data-invoice-field=reductionTerms]",
  "[data-invoice-field=taxReason]", "[data-toolkit-comment-invoice-column=description]",
  ".toolkit-invoice-line label:first-of-type input",
  ".toolkit-comments-panel textarea",
].join(",");
const toolkitSpellProseEditor = ".ProseMirror[contenteditable=true]";
const toolkitSpellIgnore = "code,pre,script,style,[contenteditable=false],[aria-hidden=true]";
const toolkitSpellBlocks = "p,li,h1,h2,h3,h4,h5,h6,td,th,div";
const toolkitSpellHighlight = "toolkit-spell";
const toolkitSpellRuleHighlight = "toolkit-spell-rule";
const toolkitSpellMarkdownExcluded = /^(?:InlineCode|FencedCode|CodeBlock|HTMLBlock|HTMLTag|CommentBlock|URL|LinkTitle|LinkLabel|Autolink|Image|Frontmatter)$/u;
const toolkitSpellLocales = new Set(["de-DE", "en-US"]);
const toolkitSpellBuiltinWords = new Set(["Kulinna", "Toolkit", "Markdown", "LaTeX", "WebView"]);
let toolkitSpellOptions = {enabled: false, language: "document", duplicates: true};
let toolkitSpellWorker;
const toolkitSpellWorkerLanguages = new Set();
const toolkitSpellSuggestionRequests = new Map();
let toolkitSpellSuggestionSequence = 0;
let toolkitSpellMarks;
let toolkitSpellPending;
let toolkitSpellSequence = 0;
let toolkitSpellTimer = 0;
let toolkitSpellLayer;
let toolkitSpellLayerContent;
let toolkitSpellFocusedField;
let toolkitSpellInstalling = false;

function toolkitSpellConfigure(enabled, language, duplicates = true) {
  const previous = toolkitSpellOptions.language;
  toolkitSpellOptions = {enabled: enabled === true, language: toolkitSpellLocales.has(language) ? language : "document", duplicates: duplicates !== false};
  if (previous !== toolkitSpellOptions.language) {
    ++toolkitSpellSequence;
    toolkitSpellClear();
  }
  if (!toolkitSpellInstalling) toolkitSpellInstall();
  toolkitSpellRestoreNativeWriter();
  if (!toolkitSpellOptions.enabled) {
    ++toolkitSpellSequence;
    clearTimeout(toolkitSpellTimer);
    toolkitSpellWorkerError();
  } else toolkitSpellSchedule();
}

function toolkitSpellSchedule() {
  if (!toolkitSpellOptions.enabled) return;
  clearTimeout(toolkitSpellTimer);
  toolkitSpellTimer = setTimeout(toolkitSpellRefresh, 240);
}

function toolkitSpellWriterNative(pref) {
  toolkitSpellSchedule();
  return toolkitSpellOptions.enabled && pref.spellcheck !== false &&
    toolkitSpellOptions.language === "document" && Boolean(pref.language) && !toolkitSpellLocales.has(pref.language);
}

function toolkitSpellRestoreNativeWriter() {
  const box = document.getElementById("writer-spellcheck");
  const language = document.getElementById("writer-language");
  if (!box || !language) return;
  for (const root of document.querySelectorAll("#writer-workspace " + toolkitSpellProseEditor)) {
    root.spellcheck = toolkitSpellWriterNative({spellcheck: box.checked, language: language.value});
  }
}

function toolkitSpellLanguageHint(area) {
  const preferred = area === "writer" ? document.getElementById("writer-language")?.value : navigator.language;
  return preferred?.toLowerCase().startsWith("en") ? "en-US" : "de-DE";
}

function toolkitSpellField(target) {
  if (!(target instanceof HTMLElement) || !target.matches("input[type=text],input:not([type]),textarea") ||
    target.readOnly || target.disabled || target.closest("[hidden]") || target.getAttribute("inputmode") === "decimal" ||
    target.getAttribute("inputmode") === "numeric") return null;
  if (!target.matches(toolkitSpellFields) && !target.matches("[data-toolkit-spell-text]")) return null;
  if (target.matches("#data-editor,#data-expression") && /^\s*=/u.test(target.value)) return null;
  return target;
}

function toolkitSpellMarkFormField(field, name, label) {
  // Shared text dialogs also contain fonts, code, paths, identifiers and numbers.
  if (!field.matches("textarea,input[type=text]")) return;
  const natural = /^[Tt]ext$|^(?:body|content|description|notes|comment|caption|quote|subject)$/u;
  if (natural.test(name) && /^(?:Text(?:stelle)?|Notiz|Beschreibung|Kommentar|Bildunterschrift|Betreff|Inhalt)$/u.test(label)) {
    field.dataset.toolkitSpellText = "";
  }
}

function toolkitSpellScan(text, full = false) {
  if (!text || (!full && text.length > 20000)) return [];
  const tokens = /(?:[a-z][a-z0-9+.-]*:\/\/|www\.)[^\s<>]+|[\w.+-]+@[\w.-]+\.[a-z]+|(?:\d|_|[\p{L}])+[._\d][\p{L}\d_.]+|(?:\p{L}\p{M}*)+(?:['’](?:\p{L}\p{M}*)+)?/gu;
  return Array.from(text.matchAll(tokens)).flatMap(match => {
    const word = match[0];
    if (word.length < 2 || word.length > 48 || !/^(?:\p{L}\p{M}*)+(?:['’](?:\p{L}\p{M}*)+)?$/u.test(word) ||
      /^\p{Lu}{2,8}$/u.test(word) || toolkitSpellBuiltinWords.has(word)) return [];
    return [{word, from: match.index, to: match.index + word.length}];
  });
}

function toolkitSpellViewport(element) {
  const bounds = element.getBoundingClientRect();
  return bounds.width > 0 && bounds.height > 0 && bounds.bottom >= -160 && bounds.top <= innerHeight + 160;
}

function toolkitSpellRuns(root, selectBlock, full = false) {
  const tree = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const runs = new Map();
  const visibility = new Map();
  let total = 0;
  let count = 0;
  for (let node = tree.nextNode(); node && (full || (total < 20000 && count++ < 12000)); node = tree.nextNode()) {
    const parent = node.parentElement;
    if (!node.data || !parent || parent.closest(toolkitSpellIgnore)) continue;
    const block = selectBlock(parent);
    if (!block) continue;
    if (!visibility.has(block)) visibility.set(block, full || toolkitSpellViewport(block));
    if (!visibility.get(block)) continue;
    const run = runs.get(block) ?? {block, text: "", nodes: []};
    run.nodes.push({node, source: node.data, from: run.text.length});
    run.text += node.data;
    runs.set(block, run);
    total += node.length;
  }
  return [...runs.values()];
}

function toolkitSpellProse(area) {
  const full = area === "writer" && toolkitSpellPanels.get(area)?.full?.();
  const roots = document.querySelectorAll("#" + area + "-workspace " + toolkitSpellProseEditor);
  const result = [];
  for (const root of roots) {
    if (!root.closest("[hidden]") && (full || toolkitSpellViewport(root))) {
      result.push(...toolkitSpellRuns(root, parent => parent.closest(toolkitSpellBlocks) ?? root, full));
    }
  }
  return result;
}

function toolkitSpellCodeRuns() {
  if (!nt || !["plain", "markdown"].includes(zs(nt))) return [];
  const markdown = zs(nt) === "markdown";
  const syntax = markdown ? Rr(zn.state) : null;
  const excluded = [];
  if (syntax) for (const visible of zn.visibleRanges) {
    syntax.iterate({from: visible.from, to: visible.to, enter(ref) {
      if (toolkitSpellMarkdownExcluded.test(ref.name)) {
        excluded.push([ref.from, ref.to]);
        return false;
      }
    }});
  }
  const lines = toolkitSpellRuns(zn.contentDOM, parent => parent.closest(".cm-line"));
  for (const line of lines) {
    const start = zn.posAtDOM(line.block);
    line.offset = start;
    line.filter = ({from, to}) => !excluded.some(([a, b]) => from + start < b && to + start > a);
  }
  return lines;
}

function toolkitSpellPoint(nodes, offset, end) {
  for (const part of nodes) {
    const limit = part.from + part.source.length;
    if (offset >= part.from && (offset < limit || end && offset === limit)) return [part.node, offset - part.from];
  }
  return null;
}

function toolkitSpellDrawRuns(runs) {
  if (typeof Highlight !== "function" || !CSS.highlights) return;
  const ranges = [];
  const rules = [];
  for (const run of runs) {
    if (run.nodes.some(part => !part.node.isConnected || part.node.data !== part.source)) continue;
    for (const token of run.tokens) {
      if (!(token.language || token.rule) || token.ignored) continue;
      const start = toolkitSpellPoint(run.nodes, token.from, false);
      const end = toolkitSpellPoint(run.nodes, token.to, true);
      if (!start || !end) continue;
      const range = document.createRange();
      range.setStart(...start);
      range.setEnd(...end);
      token.range = range;
      (token.rule ? rules : ranges).push(range);
    }
  }
  CSS.highlights.set(toolkitSpellHighlight, new Highlight(...ranges));
  CSS.highlights.set(toolkitSpellRuleHighlight, new Highlight(...rules));
}

function toolkitSpellClear() {
  toolkitSpellMarks = undefined;
  CSS.highlights?.delete(toolkitSpellHighlight);
  CSS.highlights?.delete(toolkitSpellRuleHighlight);
  toolkitSpellHideField();
  toolkitSpellUpdateReview();
}

function toolkitSpellHideField() {
  if (toolkitSpellLayer?.matches(":popover-open")) toolkitSpellLayer.hidePopover();
  toolkitSpellFocusedField = undefined;
}

function toolkitSpellPlaceField() {
  const field = toolkitSpellFocusedField;
  if (!field?.isConnected || field !== document.activeElement) { toolkitSpellHideField(); return false; }
  const style = getComputedStyle(field);
  const rect = field.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) { toolkitSpellHideField(); return false; }
  // The text mask sits in the top layer so it also works inside native dialogs.
  const transform = style.transform;
  const matrix = transform === "none" ? null : new DOMMatrixReadOnly(transform);
  const localScale = matrix ? Math.hypot(matrix.a, matrix.b) : 1;
  const transformedWidth = matrix ? Math.abs(matrix.a) * field.offsetWidth + Math.abs(matrix.c) * field.offsetHeight : field.offsetWidth;
  const zoom = transformedWidth ? rect.width / transformedWidth : 1;
  const dimensions = {width: field.clientWidth, height: field.clientHeight};
  const angle = matrix ? Math.atan2(matrix.b, matrix.a) : 0;
  const midpoint = {x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2};
  Object.assign(toolkitSpellLayer.style, {
    zoom: 1 / toolkitInterfaceScale(),
    left: midpoint.x + "px", top: midpoint.y + "px",
    width: dimensions.width + "px", height: dimensions.height + "px",
    transform: "translate(-50%, -50%) rotate(" + angle + "rad) scale(" + zoom * localScale + ")",
    borderRadius: style.borderRadius,
  });
  const input = field instanceof HTMLInputElement;
  const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
  for (const property of ["font", "letterSpacing", "wordSpacing", "textAlign", "textTransform", "textIndent", "direction",
    "fontKerning", "fontVariant", "lineHeight", "tabSize", "paddingInlineStart", "paddingInlineEnd"]) {
    toolkitSpellLayerContent.style[property] = style[property];
  }
  Object.assign(toolkitSpellLayerContent.style, {
    width: dimensions.width + "px",
    top: -field.scrollTop + "px",
    left: -field.scrollLeft + "px",
    whiteSpace: input || field.wrap === "off" ? "pre" : "pre-wrap",
    overflowWrap: input ? "normal" : "break-word",
    paddingTop: input ? Math.max(0, (dimensions.height - lineHeight) / 2) + "px" : style.paddingTop,
  });
  return true;
}

function toolkitSpellDrawField(source) {
  const {field, text, tokens} = source;
  if (!field || field !== toolkitSpellField(document.activeElement) || field.value !== text) { toolkitSpellHideField(); return; }
  const errors = tokens.filter(token => (token.language || token.rule) && !token.ignored);
  if (!errors.length || typeof HTMLElement.prototype.showPopover !== "function") { toolkitSpellHideField(); return; }
  if (!toolkitSpellLayer) {
    toolkitSpellLayer = document.createElement("div");
    toolkitSpellLayer.className = "toolkit-spell-overlay";
    toolkitSpellLayer.setAttribute("popover", "manual");
    toolkitSpellLayer.setAttribute("aria-hidden", "true");
    toolkitSpellLayerContent = document.createElement("div");
    toolkitSpellLayer.append(toolkitSpellLayerContent);
    document.body.append(toolkitSpellLayer);
  }
  toolkitSpellFocusedField = field;
  const contents = document.createDocumentFragment();
  let from = 0;
  for (const error of errors) {
    contents.append(text.slice(from, error.from));
    const mark = document.createElement("span");
    mark.textContent = text.slice(error.from, error.to);
    if (error.rule) mark.dataset.proofingRule = error.rule;
    error.box = mark;
    contents.append(mark);
    from = error.to;
  }
  contents.append(text.slice(from));
  toolkitSpellLayerContent.replaceChildren(contents);
  if (toolkitSpellPlaceField() && !toolkitSpellLayer.matches(":popover-open")) toolkitSpellLayer.showPopover();
}

function toolkitSpellWorkerError() {
  ++toolkitSpellSequence;
  toolkitSpellPending = undefined;
  toolkitSpellWorker?.terminate();
  toolkitSpellWorker = undefined;
  toolkitSpellWorkerLanguages.clear();
  for (const complete of toolkitSpellSuggestionRequests.values()) complete([]);
  toolkitSpellClear();
}

function toolkitSpellWorkerMessage({data}) {
  if (data.kind === "suggestions" || data.kind === "error" && toolkitSpellSuggestionRequests.has(data.id)) {
    toolkitSpellSuggestionRequests.get(data.id)?.(data.choices ?? []);
    return;
  }
  if (data.kind === "error") { toolkitSpellWorkerError(); return; }
  const current = toolkitSpellPending;
  if (data.kind !== "result" || !current || data.id !== current.id || current.id !== toolkitSpellSequence ||
    current.language !== data.language || current.area !== document.body.dataset.activeWorkspace || current.scope !== toolkitSpellScope(current.area)) return;
  const cache = {};
  data.errors.forEach((errors, group) => {
    const {source, tokens} = current.groups[group];
    for (const {index, language} of errors) tokens[index].language = language;
    if (toolkitSpellOptions.duplicates) for (const index of data.duplicates[group]) {
      const before = tokens[index - 1];
      const token = tokens[index];
      if (/^[ \u00a0\u202f]+$/u.test(source.text.slice(before.to, token.from))) {
        token.rule = "duplicate";
        token.replaceFrom = before.to;
      }
    }
    for (const token of tokens) if (token.language || token.rule) {
      token.ignored = toolkitSpellHiddenIssue(current, source, token, cache);
    }
  });
  toolkitSpellMarks = current;
  toolkitSpellDrawRuns(current.runs);
  if (current.field) toolkitSpellDrawField(current.field);
  else toolkitSpellHideField();
  toolkitSpellUpdateReview();
}

function toolkitSpellStartWorker(language) {
  try {
    if (!toolkitSpellWorker) {
      const url = URL.createObjectURL(new Blob([toolkitSpellWorkerSource], {type: "text/javascript"}));
      try { toolkitSpellWorker = new Worker(url, {name: "Kulinna Rechtschreibprüfung"}); }
      finally { URL.revokeObjectURL(url); }
      const worker = toolkitSpellWorker;
      worker.onmessage = event => { if (worker === toolkitSpellWorker) toolkitSpellWorkerMessage(event); };
      worker.onerror = () => { if (worker === toolkitSpellWorker) toolkitSpellWorkerError(); };
    }
    for (const locale of language === "document" ? toolkitSpellLocales : [language]) {
      if (toolkitSpellWorkerLanguages.has(locale)) continue;
      toolkitSpellWorker.postMessage({kind: "load", language: locale, ...toolkitSpellPack[locale]});
      toolkitSpellWorkerLanguages.add(locale);
    }
  } catch { toolkitSpellWorkerError(); }
  return toolkitSpellWorker;
}

function toolkitSpellRequestSuggestions(word, language, preferred) {
  const worker = toolkitSpellStartWorker(language);
  if (!worker) return Promise.resolve([]);
  return new Promise(resolve => {
    const id = `suggest-${++toolkitSpellSuggestionSequence}`;
    const complete = choices => {
      clearTimeout(timeout);
      toolkitSpellSuggestionRequests.delete(id);
      resolve(choices);
    };
    const timeout = setTimeout(() => complete([]), 6000);
    toolkitSpellSuggestionRequests.set(id, complete);
    try { worker.postMessage({kind: "suggest", id, language, preferred, word, custom: [...toolkitSpellPersonalWords]}); }
    catch { complete([]); }
  });
}

function toolkitSpellGroupTokens(source, groups) {
  let tokens = [];
  let end = 0;
  for (const token of source.tokens) {
    if (tokens.length && /[.!?…\n]/u.test(source.text.slice(end, token.from))) {
      groups.push({source, tokens});
      tokens = [];
    }
    tokens.push(token);
    end = token.to;
  }
  if (tokens.length) groups.push({source, tokens});
}

function toolkitSpellRefresh() {
  const id = ++toolkitSpellSequence;
  const area = document.body.dataset.activeWorkspace;
  const language = toolkitSpellOptions.language;
  const writerLanguage = area === "writer" && document.getElementById("writer-language")?.value;
  const active = toolkitSpellField(document.activeElement) ?? toolkitSpellReviewField(area);
  if (!toolkitSpellOptions.enabled) { toolkitSpellClear(); return; }
  const nativeWriter = language === "document" && writerLanguage && !toolkitSpellLocales.has(writerLanguage);
  const runs = area === "text" ? toolkitSpellCodeRuns() :
    area === "writer" && !nativeWriter && document.getElementById("writer-spellcheck")?.checked ? toolkitSpellProse(area) : [];
  const field = active ? {field: active, text: active.value, tokens: toolkitSpellScan(active.value)} : undefined;
  const groups = [];
  for (const run of runs) {
    run.tokens = toolkitSpellScan(run.text, area === "writer" && toolkitSpellPanels.get(area)?.full?.()).filter(run.filter ?? (() => true));
    toolkitSpellGroupTokens(run, groups);
  }
  if (field) toolkitSpellGroupTokens(field, groups);
  if (!groups.length) { toolkitSpellClear(); return; }
  const worker = toolkitSpellStartWorker(language);
  if (!worker) return;
  toolkitSpellPending = {id, area, language, scope: toolkitSpellScope(area), runs, field, groups};
  worker.postMessage({kind: "check", id, language, hint: toolkitSpellLanguageHint(area),
    groups: groups.map(({tokens}) => tokens.map(token => token.word))});
}

function toolkitSpellInstall() {
  toolkitSpellInstalling = true;
  toolkitInstallProofing();
  document.addEventListener("contextmenu", toolkitSpellContextMenu, true);
  document.addEventListener("focusin", event => {
    const field = toolkitSpellField(event.target);
    if (field) {
      field.spellcheck = false;
      const area = document.body.dataset.activeWorkspace;
      toolkitSpellRecentField = {field, area, scope: toolkitSpellScope(area)};
    }
    toolkitSpellSchedule();
  });
  document.addEventListener("focusout", () => { toolkitSpellHideField(); toolkitSpellSchedule(); });
  for (const name of ["input", "compositionend", "change", "kulinna:documents", "kulinna:overview"]) {
    document.addEventListener(name, event => {
      if (event.target instanceof Element && event.target.closest(".toolkit-spell-review")) return;
      if (!event.isComposing) toolkitSpellSchedule();
    });
  }
  document.addEventListener("kulinna:workspace-changed", () => {
    ++toolkitSpellSequence;
    toolkitSpellClear();
    toolkitSpellSchedule();
  });
  document.addEventListener("scroll", () => {
    if (!toolkitSpellOptions.enabled) return;
    if (toolkitSpellFocusedField) toolkitSpellPlaceField();
    if (document.body.dataset.activeWorkspace === "writer" && toolkitSpellPanels.get("writer")?.full?.()) return;
    if (["writer", "text"].includes(document.body.dataset.activeWorkspace)) toolkitSpellSchedule();
  }, {capture: true, passive: true});
  window.addEventListener("resize", () => {
    if (toolkitSpellFocusedField) toolkitSpellPlaceField();
    toolkitSpellSchedule();
  });
}
