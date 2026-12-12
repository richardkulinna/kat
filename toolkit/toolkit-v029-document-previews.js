const toolkitDocumentMedia = {
  svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  gif: "image/gif", webp: "image/webp", avif: "image/avif", bmp: "image/bmp",
  webm: "video/webm", mp4: "video/mp4",
};
const toolkitTextPreview = /^(?:txt|md|markdown|log|ini|tex|latex|json|xml|html?|css|js|jsx|ts|tsx|py|sql|ya?ml|bib(?:tex)?|ris|url|webloc)$/u;
const toolkitOfficePreview = /^(?:odt|odp|xlsx|docm|dotx|dotm)$/u;
const toolkitMarkdownFormat = /^(?:\.?md|\.?markdown|text\/markdown)(?:;.*)?$/iu;
const toolkitPreviewLimit = 32 * 1024 * 1024;
const toolkitDocumentPeekDwell = {pointer:175, keyboard:105};
const toolkitDocumentPeekCache = new Map();
const toolkitDocumentPeekIdentities = new WeakMap();
let toolkitDocumentPeekIdentity = 0;
let toolkitDocumentPeekCacheBytes = 0;

function toolkitDocumentPeekToken(value) {
  if (!value || typeof value !== "object") return value;
  if (!toolkitDocumentPeekIdentities.has(value)) toolkitDocumentPeekIdentities.set(value, ++toolkitDocumentPeekIdentity);
  return "object:" + toolkitDocumentPeekIdentities.get(value);
}

function toolkitDocumentPeekSource(record, filename) {
  const app = Ls[record.workspace];
  const localId = !record.nativeWindow && !record.snapshotId &&
    (record.documentKey ? record.id : record.documentId);
  let local = localId && app?.documents().find(item => item.id === localId);
  const remote = record.nativeWindow ? record : localId && !local && !record.documentKey
    ? Cwt().find(item => item.workspace === record.workspace && item.id === localId) : null;
  let key, revision;
  if (local && local.revision !== undefined && !local.pending) {
    key = ["live", record.workspace, local.id, local.filename || local.title || filename];
    revision = toolkitDocumentPeekToken(local.revision);
  } else if (!remote && !local) {
    if (record.blob instanceof Blob) {
      key = ["file", record.workspace, toolkitDocumentPeekToken(record.blob), filename];
      revision = record.blob.size;
    } else if (record.snapshotId && Number.isFinite(record.updated)) {
      key = ["snapshot", record.workspace, record.snapshotId, filename];
      revision = record.updated;
    }
  }
  if (local) local = {...local, workspace:record.workspace};
  return {local, remote, key:key && JSON.stringify([...key, ma()]), revision};
}

function toolkitCloneDocumentPeek(content) {
  const clone = content.cloneNode(true);
  const canvases = clone.querySelectorAll("canvas");
  for (const [index, original] of [...content.querySelectorAll("canvas")].entries()) {
    if (original.width && original.height) canvases[index].getContext("2d")?.drawImage(original, 0, 0);
  }
  return clone;
}

function toolkitSaveDocumentPeek(source, content) {
  if (!source.key || content.querySelector("video, iframe, object, embed")) return;
  const {key, revision} = source;
  const nodes = content.querySelectorAll("*").length;
  if (nodes > 600 || content.textContent.length > 32_000) return;
  const bytes = 4096 + nodes * 384 + content.textContent.length * 2 +
    (typeof revision === "string" ? revision.length * 2 : 0) +
    [...content.querySelectorAll("canvas")].reduce((total, canvas) => total + canvas.width * canvas.height * 4, 0) +
    [...content.querySelectorAll("img")].reduce((total, image) => total + image.src.length * 2 + image.naturalWidth * image.naturalHeight * 4, 0);
  const limit = 16 * 1024 * 1024;
  if (bytes > limit / 2) return;
  const old = toolkitDocumentPeekCache.get(key);
  if (old) toolkitDocumentPeekCacheBytes -= old.bytes;
  toolkitDocumentPeekCache.delete(key);
  toolkitDocumentPeekCache.set(key, {revision, bytes, node:toolkitCloneDocumentPeek(content)});
  toolkitDocumentPeekCacheBytes += bytes;
  while (toolkitDocumentPeekCache.size > 12 || toolkitDocumentPeekCacheBytes > limit) {
    const [first, entry] = toolkitDocumentPeekCache.entries().next().value;
    toolkitDocumentPeekCache.delete(first);
    toolkitDocumentPeekCacheBytes -= entry.bytes;
  }
}


function toolkitPreviewExtension(name) {
  return String(name ?? "").split(".").at(-1).toLowerCase();
}

function toolkitRecordedDocumentFilename(record) {
  const pathName = typeof record.path === "string" ? record.path.split(/[/\\]/u).at(-1) : null;
  const filename = record.filename || record.blob?.name || pathName;
  const name = filename || record.title;
  if (!name || filename && toolkitDocumentNameParts(filename).extension) return filename;
  const titleFormat = toolkitFileFormat(name);
  if (toolkitDocumentNameParts(name).extension &&
      (record.workspace === "text" || titleFormat?.workspace === record.workspace)) return name;
  const format = toolkitFileFormat(record.format);
  if (format && format.workspace === record.workspace) return name + "." + format.extension;
  if (record.workspace === "text" && (toolkitMarkdownFormat.test(record.format ?? "") ||
    toolkitMarkdownFormat.test(record.blob?.type ?? "") ||
    record.mode === "markdown" && record.named !== true)) return name + ".md";
  if (record.workspace === "pdf" && record.blob?.type === "application/pdf") return name + ".pdf";
  return filename;
}

function toolkitDocumentNameParts(filename) {
  const name = String(filename ?? "").split(/[/\\]/u).at(-1);
  const suffix = /\.[^./\\]+$/u.exec(name);
  return suffix && suffix.index > 0
    ? {name: name.slice(0, suffix.index), extension: suffix[0]}
    : {name, extension: ""};
}

function toolkitPreviewLocalNames(xml, names) {
  return [...xml.getElementsByTagName("*")].filter(element => names.includes(element.localName));
}

async function toolkitDocumentMediaFrame(file, type, signal) {
  const url = URL.createObjectURL(new Blob([file], {type}));
  try {
    let source;
    if (type.startsWith("image/")) {
      source = new Image();
      source.src = url;
      await source.decode();
    } else {
      source = document.createElement("video");
      source.muted = true;
      source.preload = "auto";
      await new Promise((resolve, reject) => {
        source.addEventListener("loadeddata", resolve, {once: true});
        source.addEventListener("error", reject, {once: true});
        signal.addEventListener("abort", reject, {once: true});
        source.src = url;
      });
    }
    signal.throwIfAborted();
    const width = source.naturalWidth || source.videoWidth;
    const height = source.naturalHeight || source.videoHeight;
    if (!width || !height) return null;
    const scale = Math.min(1, 960 / Math.max(width, height));
    const canvas = Po("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function toolkitOfficeSnapshot(file, extension, panel, signal) {
  if (["docm", "dotx", "dotm"].includes(extension)) {
    const docx = file.name.replace(/\.[^.]+$/u, ".docx");
    await HGt({workspace:"writer", filename:docx, blob:file}, panel, signal);
    return true;
  }
  const names = new Set(["Thumbnails/thumbnail.png", "docProps/thumbnail.png", "content.xml",
    "xl/sharedStrings.xml", "xl/worksheets/sheet1.xml"]);
  const bytes = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  const entries = Lm(bytes, {
    filter: ({name, originalSize}) => names.has(name) && originalSize <= 4 * 1024 * 1024,
  });
  const image = entries["Thumbnails/thumbnail.png"] || entries["docProps/thumbnail.png"];
  if (image) {
    const frame = await toolkitDocumentMediaFrame(image, "image/png", signal);
    if (frame) panel.append(frame);
    return Boolean(frame);
  }
  const xml = entry => new DOMParser().parseFromString(Bd(entry), "application/xml");
  if (extension === "xlsx" && entries["xl/worksheets/sheet1.xml"]) {
    const strings = entries["xl/sharedStrings.xml"]
      ? toolkitPreviewLocalNames(xml(entries["xl/sharedStrings.xml"]), ["si"]).map(value => value.textContent) : [];
    const table = Po("table");
    for (const row of toolkitPreviewLocalNames(xml(entries["xl/worksheets/sheet1.xml"]), ["row"]).slice(0, 10)) {
      const rowNode = table.insertRow();
      for (const cell of toolkitPreviewLocalNames(row, ["c"]).slice(0, 8)) {
        const value = toolkitPreviewLocalNames(cell, ["v", "is"])[0]?.textContent ?? "";
        rowNode.insertCell().textContent = cell.getAttribute("t") === "s" ? strings[Number(value)] ?? "" : value;
      }
    }
    if (!table.rows.length) return false;
    panel.append(table);
    return true;
  }
  if (!entries["content.xml"]) return false;
  const document = xml(entries["content.xml"]);
  const face = extension === "odp" ? toolkitPreviewLocalNames(document, ["page"])[0] : document;
  if (!face) return false;
  for (const element of toolkitPreviewLocalNames(face, ["h", "p"]).slice(0, 16)) {
    if (element.textContent.trim()) panel.append(Po(element.localName === "h" ? "h3" : "p", element.textContent.slice(0, 700)));
  }
  return panel.childElementCount > 0;
}

async function toolkitRenderDocumentPreview(record, panel, signal, compact = false) {
  signal.throwIfAborted();
  const extension = toolkitPreviewExtension(record.filename);
  const type = toolkitDocumentMedia[extension];
  const format = toolkitFileFormat(record.filename);
  const workspace = record.workspace === "external" || extension === "pdf"
    ? format?.workspace : record.workspace || format?.workspace;
  const file = new File([record.blob], record.filename, {type: record.blob.type});
  if (!file.size || file.size > toolkitPreviewLimit && (compact || workspace !== "pdf")) return false;
  if (type) {
    const frame = await toolkitDocumentMediaFrame(file, type, signal);
    if (frame) panel.append(frame);
    return Boolean(frame);
  }
  if (toolkitOfficePreview.test(extension)) return toolkitOfficeSnapshot(file, extension, panel, signal);
  if (toolkitTextPreview.test(extension)) {
    const text = await file.slice(0, compact ? 2400 : 32000).text();
    signal.throwIfAborted();
    if (!text.trim()) return false;
    panel.append(Po("pre", text));
    return true;
  }
  if (extension === "zip") {
    const files = [];
    const bytes = new Uint8Array(await file.arrayBuffer());
    signal.throwIfAborted();
    Lm(bytes, {filter: ({name}) => {
      if (!name.endsWith("/") && files.length < 16) files.push(name);
      return false;
    }});
    const list = Po("ul");
    for (const name of files) list.append(Po("li", name));
    if (!list.childElementCount) return false;
    panel.append(list);
    return true;
  }
  if (["krech", "krech-archive", "kinv-archive", "kstd", "kulinnastandard", "kdoc"].includes(extension)) {
    const text = await file.text();
    signal.throwIfAborted();
    const data = JSON.parse(text);
    if (!data || typeof data !== "object") return false;
    const document = Po("article");
    const title = data.form?.recipientName ?? data.title ?? data.name ?? record.title;
    document.append(Po("h3", typeof title === "string" ? title : record.title));
    for (const item of (data.records ?? data.documents ?? data.profiles ?? data.form?.items ?? []).slice(0, 10)) {
      const name = item?.title ?? item?.name ?? item?.form?.recipientName ?? item?.description;
      if (typeof name === "string" && name) document.append(Po("p", name.slice(0, 300)));
    }
    panel.append(document);
    return true;
  }
  if (workspace === "motion" && compact) {
    const text = await file.text();
    signal.throwIfAborted();
    const project = aH(text);
    const frame = Po("canvas");
    const player = Vje(frame, project, signal, 220);
    await player.loaded;
    signal.throwIfAborted();
    player.seek(project.duration / 2);
    panel.append(frame);
    return true;
  }
  if (["pdf", "data", "text", "design", "slides", "motion", "writer", "references"].includes(workspace)
      && !["doc","dot","ppt","xls"].includes(extension)) {
    panel.dataset.area = workspace;
    await HGt({...record, workspace}, panel, signal);
    signal.throwIfAborted();
    return Boolean(panel.textContent.trim() || panel.querySelector("canvas,svg,img,table,.slide-surface"));
  }
  return false;
}

function toolkitDocumentPreviewSurface(filename, oldGlyph, full = false) {
  const frame = Po(full ? "div" : "span", "", "toolkit-document-visual");
  if (full) frame.classList.add("toolkit-document-visual-full");
  else frame.setAttribute("aria-hidden", "true");
  const content = Po(full ? "div" : "span", "", full
    ? "saved-preview-content toolkit-document-preview"
    : "toolkit-document-preview");
  if (!full) content.inert = true;
  const badge = toolkitFileBadge(filename) || oldGlyph || kv("file");
  badge.classList.add("toolkit-document-badge");
  frame.append(content, badge);
  return {frame, content};
}

const toolkitDocumentRowNames = new WeakMap();
let toolkitActiveDocumentPeek;
let toolkitDocumentPeekChannel;
const toolkitDocumentPeekRequests = new Map();
const toolkitRemoteDocumentPeekBuilds = new Map();

function toolkitPreviewJsonFile(source, extension) {
  return new File([source], "Vorschau." + extension, {type: "application/json"});
}

async function toolkitSessionPreviewFile(record, data) {
  if (data instanceof Blob) return data;
  if (record.workspace === "text" && typeof data?.text === "string") {
    const filename = toolkitHomeName({...record, ...data, filename: data.name || record.filename});
    return new File([data.text], filename, {type: "text/plain"});
  }
  if (record.workspace === "pdf" && data?.file instanceof Blob) {
    if (!data.project) return data.file;
    return new File([await Xqe(data.project, data.file)], "Vorschau.kpdf", {type: "application/vnd.kulinna.pdf+zip"});
  }
  if (record.workspace === "data" && typeof data?.source === "string") {
    if (!data.pending) return toolkitPreviewJsonFile(data.source, "kdata");
    const sheet = JSON.parse(data.source);
    const {row, column, raw} = data.pending;
    const address = Ma(row, column);
    const cells = new Map(sheet.cells);
    if (raw) cells.set(address, raw);
    else cells.delete(address);
    sheet.cells = [...cells];
    return toolkitPreviewJsonFile(JSON.stringify(sheet), "kdata");
  }
  return null;
}

function toolkitOpenDocumentPreviewFile(record) {
  const app = Ls[record.workspace];
  if (record.workspace === "invoice") return app.speechFile(record.id);
  if (record.workspace === "writer") {
    const entry = Ui.find(({documentId}) => documentId === record.id);
    return entry ? toolkitPreviewJsonFile(JSON.stringify(HQ(entry)), "kwrite") : null;
  }
  if (record.workspace === "motion") {
    const entry = ls.get(record.id);
    return entry ? toolkitPreviewJsonFile(VT(entry.project), "kmotion") : null;
  }
  if (record.workspace === "data" || record.workspace === "design") {
    return toolkitSessionPreviewFile(record, app.sessionData(record.id));
  }
  return app?.documentFile?.(record.id);
}

function toolkitRemoteDocumentPreviewChannel() {
  if (toolkitDocumentPeekChannel || !globalThis.BroadcastChannel) return toolkitDocumentPeekChannel;
  try {
    toolkitDocumentPeekChannel = new BroadcastChannel("kulinna.document-preview." + location.pathname + toolkitDocumentUiScope());
    toolkitDocumentPeekChannel.onmessage = async ({data}) => {
      if (!data || data.target !== nb || typeof data.request !== "string") return;
      if (data.type === "preview") {
        toolkitDocumentPeekRequests.get(data.request)?.(data.blob);
        return;
      }
      if (typeof data.sender !== "string") return;
      if (data.type === "cancel") {
        const active = toolkitRemoteDocumentPeekBuilds.get(data.request);
        if (active?.sender === data.sender) active.canceled = true;
        return;
      }
      if (data.type !== "request") return;
      const record = ure(Ls).find(item => item.documentKey === data.documentKey);
      if (!record) return;
      const active = {sender:data.sender, canceled:false};
      toolkitRemoteDocumentPeekBuilds.set(data.request, active);
      let blob;
      try { blob = await toolkitOpenDocumentPreviewFile(record); }
      catch { /* The receiving window will show the unavailable state. */ }
      finally { toolkitRemoteDocumentPeekBuilds.delete(data.request); }
      if (!active.canceled) toolkitDocumentPeekChannel.postMessage({
        type:"preview", target:data.sender, request:data.request,
        blob:blob instanceof Blob && blob.size <= toolkitPreviewLimit ? blob : null,
      });
    };
  } catch { return null; }
  return toolkitDocumentPeekChannel;
}

function toolkitReadRemoteDocumentPreview(record, signal) {
  const channel = toolkitRemoteDocumentPreviewChannel();
  if (!channel || !record.owner || !record.documentKey) return null;
  return new Promise(resolve => {
    const request = $e();
    const timeout = setTimeout(() => cancel(), 3000);
    function finish(blob) {
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
      toolkitDocumentPeekRequests.delete(request);
      resolve(blob instanceof Blob ? blob : null);
    }
    const cancel = () => {
      if (toolkitDocumentPeekRequests.has(request)) {
        try { channel.postMessage({type:"cancel", target:record.owner, sender:nb, request}); } catch {}
      }
      finish(null);
    };
    if (signal.aborted) { cancel(); return; }
    signal.addEventListener("abort", cancel, {once:true});
    toolkitDocumentPeekRequests.set(request, finish);
    try { channel.postMessage({type:"request", target:record.owner, sender:nb, request, documentKey:record.documentKey}); }
    catch { finish(null); }
  });
}

function toolkitStopDocumentPeek(anchor) {
  const preview = toolkitActiveDocumentPeek;
  if (!preview || anchor && anchor !== preview.anchor) return;
  toolkitActiveDocumentPeek = undefined;
  clearTimeout(preview.timer);
  preview.controller.abort();
  preview.panel?.remove();
}

function toolkitPositionDocumentPeek() {
  const preview = toolkitActiveDocumentPeek;
  if (!preview?.panel) return;
  const {anchor, panel} = preview;
  const scale = toolkitInterfaceScale();
  const viewportWidth = innerWidth / scale;
  const viewportHeight = innerHeight / scale;
  const bounds = toolkitInterfaceRect(anchor);
  if (!anchor.isConnected || bounds.right <= bounds.left || bounds.bottom < 0 || bounds.top > viewportHeight) {
    toolkitStopDocumentPeek();
    return;
  }
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  const gap = 9;
  const fitsRight = bounds.right + gap + width <= viewportWidth - gap;
  const fitsLeft = bounds.left - gap >= width + gap;
  const upright = preview.tab || !fitsRight && !fitsLeft;
  const x = upright ? bounds.left : fitsRight ? bounds.right + gap : bounds.left - width - gap;
  const y = !upright ? bounds.top
    : bounds.bottom + height + 2 * gap <= viewportHeight ? bounds.bottom + gap : bounds.top - height - gap;
  const left = Math.max(gap, Math.min(x, viewportWidth - width - gap)) + "px";
  const top = Math.max(gap, Math.min(y, viewportHeight - height - gap)) + "px";
  if (panel.style.left !== left) panel.style.left = left;
  if (panel.style.top !== top) panel.style.top = top;
}

function toolkitRenderOpenDocumentModelPeek(record, panel, signal) {
  if (record.workspace === "writer") {
    const doc = Ui.find(({documentId}) => documentId === record.id)?.editor.state.doc;
    if (!doc) return undefined;
    // The preview needs the beginning of the document. Read the editor model directly
    // so hovering never serializes and parses every page and picture of an open file.
    let nodes = 320;
    let characters = 16_000;
    function slice(node) {
      if (nodes <= 0 || characters <= 0) return null;
      nodes--;
      if (node.isText) {
        const text = node.text.slice(0, characters);
        characters -= text.length;
        return {...node.toJSON(), text};
      }
      const children = [];
      for (let index = 0; index < node.childCount && nodes > 0 && characters > 0; index++) {
        const child = slice(node.child(index));
        if (child) children.push(child);
      }
      return {type:node.type.name, attrs:node.attrs, content:children};
    }
    const model = slice(doc);
    signal.throwIfAborted();
    if (model) panel.append(fet(model));
    panel.dataset.area = "writer";
    return Boolean(panel.textContent.trim() || panel.querySelector("img,table"));
  }
  if (record.workspace === "slides") {
    const deck = Pc.get(record.id)?.deck;
    if (!deck?.slides.length) return undefined;
    const slide = Po("div");
    const count = wqe(deck, slide, 0, true);
    signal.throwIfAborted();
    panel.append(slide,Po("p", "Folie 1 von " + count));
    panel.dataset.area = "slides";
    return true;
  }
  return undefined;
}

async function toolkitFillDocumentPeek(record, filename, content, signal, readBlob, source = toolkitDocumentPeekSource(record, filename)) {
  signal.throwIfAborted();
  const saved = toolkitDocumentPeekCache.get(source.key);
  if (saved && Object.is(source.revision, saved.revision)) {
    toolkitDocumentPeekCache.delete(source.key);
    toolkitDocumentPeekCache.set(source.key, saved);
    const prior = toolkitCloneDocumentPeek(saved.node);
    if (prior.dataset.area) content.dataset.area = prior.dataset.area;
    content.append(...prior.childNodes);
    return true;
  }
  if (source.local) {
    const available = toolkitRenderOpenDocumentModelPeek(source.local, content, signal);
    if (available !== undefined) {
      if (available) toolkitSaveDocumentPeek(source, content);
      return available;
    }
  }
  const current = source.remote ? await toolkitReadRemoteDocumentPreview(source.remote, signal)
    : source.local ? await toolkitOpenDocumentPreviewFile(source.local) : null;
  signal.throwIfAborted();
  const blob = current ?? record.blob ?? await readBlob?.();
  signal.throwIfAborted();
  if (!(blob instanceof Blob)) return false;
  const available = await toolkitRenderDocumentPreview({...record,
    filename: blob.name || (blob.type === "application/pdf" ? "Vorschau.pdf" : filename), blob
  }, content, signal, true);
  signal.throwIfAborted();
  if (available && (!source.local || current)) toolkitSaveDocumentPeek(source, content);
  return available;
}

function toolkitAnimateDocumentPeek(content, signal, {scrollable = false} = {}) {
  const viewport = content.parentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const appMotion = document.documentElement;
  const pixelsPerSecond = 28;
  const delay = 140;
  let animation, frame, distance;
  let manuallyScrolling = false;
  function paint() {
    frame = undefined;
    if (signal.aborted) return;
    const style = getComputedStyle(viewport);
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const travel = Math.max(0, content.offsetHeight - (viewport.clientHeight - padding));
    const reduced = motion.matches || appMotion.dataset.motion === "reduce";
    if (scrollable) viewport.toggleAttribute("data-peek-user-scroll", manuallyScrolling || reduced);
    const scroll = travel > 2 && !manuallyScrolling && !reduced;
    if (scroll && travel === distance && animation) return;
    const previous = animation?.effect.getComputedTiming();
    const position = (previous?.progress ?? 0) * (distance ?? 0);
    animation?.cancel();
    animation = undefined;
    content.toggleAttribute("data-peek-moving", scroll);
    if (!scroll) return;
    distance = travel;
    const duration = travel / pixelsPerSecond * 1000;
    animation = content.animate([
      {transform:"translate3d(0, 0, 0)"},
      {transform:`translate3d(0, ${-travel}px, 0)`},
    ], {duration, delay, iterations:Infinity, direction:"alternate", easing:"linear"});
    if (previous?.progress != null) {
      const current = Math.min(1, position / travel);
      animation.currentTime = delay + duration * (previous.currentIteration % 2 ? 2 - current : current);
    }
  }
  function queue() {
    if (frame === undefined) frame = requestAnimationFrame(paint);
  }
  if (scrollable) {
    const scrollManually = () => {
      if (manuallyScrolling) return;
      const previous = animation?.effect.getComputedTiming();
      const position = (previous?.progress ?? 0) * (distance ?? 0);
      manuallyScrolling = true;
      animation?.cancel();
      animation = undefined;
      content.removeAttribute("data-peek-moving");
      viewport.setAttribute("data-peek-user-scroll", "");
      if (previous?.progress != null) viewport.scrollTop = position;
    };
    viewport.addEventListener("wheel", scrollManually, {passive:true, signal});
    viewport.addEventListener("focus", scrollManually, {signal});
    viewport.addEventListener("pointerdown", event => {
      if (event.pointerType !== "mouse") scrollManually();
    }, {passive:true, signal});
  }
  const resize = new ResizeObserver(queue);
  resize.observe(content);
  resize.observe(viewport);
  const preference = new MutationObserver(queue);
  preference.observe(appMotion, {attributes:true, attributeFilter:["data-motion"]});
  motion.addEventListener("change", queue, {signal});
  signal.addEventListener("abort", () => {
    resize.disconnect();
    preference.disconnect();
    if (frame !== undefined) cancelAnimationFrame(frame);
    animation?.cancel();
    content.removeAttribute("data-peek-moving");
    if (scrollable) viewport.removeAttribute("data-peek-user-scroll");
  }, {once:true});
  queue();
}

function toolkitShowDocumentPeek(anchor, record, readBlob, delay, tab = false) {
  if (record.exists === false || toolkitActiveDocumentPeek?.anchor === anchor) return;
  toolkitStopDocumentPeek();
  const controller = new AbortController();
  const preview = {anchor, controller, tab};
  toolkitActiveDocumentPeek = preview;
  preview.timer = setTimeout(async () => {
    if (!anchor.isConnected || !anchor.getClientRects().length) { toolkitStopDocumentPeek(anchor); return; }
    const panel = Po("div", "", "toolkit-document-peek");
    preview.panel = panel;
    panel.popover = "manual";
    panel.setAttribute("aria-hidden", "true");
    panel.inert = true;
    const filename = toolkitDocumentRowNames.get(anchor)?.filename ?? toolkitHomeName(record, true);
    const heading = Po("strong", filename);
    const viewport = Po("div", "", "toolkit-document-peek-content");
    const content = Po("div", "", "toolkit-document-peek-scroll");
    const status = Po("p", "Vorschau wird geladen …", "toolkit-document-peek-status");
    panel.append(heading, viewport, status);
    document.body.append(panel);
    panel.showPopover();
    toolkitPositionDocumentPeek();
    const resize = new ResizeObserver(toolkitPositionDocumentPeek);
    resize.observe(panel);
    const container = anchor.closest("#global-document-tabs, #overview-list, #home-workspace");
    const removal = container && new MutationObserver(() => {
      if (!anchor.isConnected) toolkitStopDocumentPeek(anchor);
    });
    removal?.observe(container, {subtree:true, childList:true});
    controller.signal.addEventListener("abort", () => {
      resize.disconnect();
      removal?.disconnect();
    }, {once:true});
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]);
    try {
      const available = await toolkitFillDocumentPeek(record, filename, content, signal, readBlob);
      signal.throwIfAborted();
      status.textContent = available ? "" : "Keine Vorschau verfügbar.";
      status.hidden = Boolean(available);
      if (available) {
        viewport.append(content);
        toolkitAnimateDocumentPeek(content, controller.signal);
      }
    } catch {
      if (!controller.signal.aborted) status.textContent = "Die Vorschau konnte nicht geladen werden.";
    }
  }, delay);
}

function toolkitBindOpenDocumentPeek(button, getRecord) {
  let hover = false;
  const show = delay => toolkitShowDocumentPeek(button, getRecord(), null, delay, true);
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch" || va("toolkit-open-documents-panel").matches(":popover-open")) return;
    hover = true;
    show(toolkitDocumentPeekDwell.pointer);
  });
  button.addEventListener("pointerleave", () => {
    hover = false;
    if (!button.matches(":focus-visible")) toolkitStopDocumentPeek(button);
  });
  button.addEventListener("focus", () => { if (button.matches(":focus-visible")) show(toolkitDocumentPeekDwell.keyboard); });
  button.addEventListener("blur", () => { if (!hover) toolkitStopDocumentPeek(button); });
  for (const event of ["click", "contextmenu", "dragstart"]) {
    button.addEventListener(event, () => toolkitStopDocumentPeek(button), true);
  }
}

function installToolkitDocumentRowPreviews() {
  toolkitRemoteDocumentPreviewChannel();
  let frame;
  function queuePosition() {
    if (!toolkitActiveDocumentPeek?.panel || frame !== undefined) return;
    frame = requestAnimationFrame(() => { frame = undefined; toolkitPositionDocumentPeek(); });
  }
  window.addEventListener("resize", queuePosition);
  document.addEventListener("scroll", queuePosition, {capture:true, passive:true});
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !toolkitActiveDocumentPeek) return;
    const visible = Boolean(toolkitActiveDocumentPeek.panel);
    toolkitStopDocumentPeek();
    if (!visible) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  for (const event of ["kulinna:workspace-changed", "kulinna:overview", "kulinna:account-change"]) {
    document.addEventListener(event, () => toolkitStopDocumentPeek());
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) toolkitStopDocumentPeek(); });
  document.addEventListener("kulinna:account-change", () => {
    toolkitDocumentPeekCache.clear();
    toolkitDocumentPeekCacheBytes = 0;
  });
}

function toolkitUpdateRowFilename(main, filename) {
  const row = toolkitDocumentRowNames.get(main);
  if (!row || row.filename === filename) return;
  row.filename = filename;
  const {name, extension} = toolkitDocumentNameParts(filename);
  if (row.name) {
    toolkitSetDocumentNameMotion(row.name, name);
    row.name.dataset.filename = filename;
    row.name.title = filename;
  }
  row.extension.textContent = extension || "–";
  row.extension.title = extension;
  if (main.matches("button") && row.name) main.setAttribute("aria-label", filename);
  if (main.closest("#home-workspace")) toolkitHomeFitNames();
}

function toolkitCompactDocumentVisual(main, record, filename, original, readBlob) {
  const logo = Po("span", "", "toolkit-file-app-icon");
  const workspace = record.workspace === "external" ? toolkitFileFormat(filename)?.workspace : record.workspace;
  logo.innerHTML = toolkitTabLogo(workspace || "home", "file");
  logo.setAttribute("aria-hidden", "true");
  if (original) original.replaceWith(logo);
  else main.prepend(logo);
  const name = main.querySelector(".toolkit-home-filename,.toolkit-work-file-name,[data-toolkit-file-name],strong");
  const extension = Po("span", "", "toolkit-file-extension");
  extension.setAttribute("aria-hidden", "true");
  if (name) name.after(extension);
  else logo.after(extension);
  main.classList.add("toolkit-file-row-content");
  toolkitDocumentRowNames.set(main, {name, extension});
  toolkitBindDocumentNameMotion(main, name);
  toolkitUpdateRowFilename(main, filename);
  if (!main.matches("button")) main.tabIndex = 0;
  toolkitBindDocumentPeek(main, record, readBlob);
}

function toolkitBindDocumentPeek(main, record, readBlob) {
  let hover = false;
  main.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch") return;
    hover = true;
    toolkitShowDocumentPeek(main, record, readBlob, toolkitDocumentPeekDwell.pointer);
  });
  main.addEventListener("pointerleave", () => {
    hover = false;
    if (!main.matches(":focus-visible")) toolkitStopDocumentPeek(main);
  });
  main.addEventListener("focus", () => {
    if (main.matches(":focus-visible")) toolkitShowDocumentPeek(main, record, readBlob, toolkitDocumentPeekDwell.keyboard);
  });
  main.addEventListener("blur", () => { if (!hover) toolkitStopDocumentPeek(main); });
  main.addEventListener("click", () => toolkitStopDocumentPeek(main), true);
  main.addEventListener("contextmenu", () => toolkitStopDocumentPeek(main));
}

function toolkitHomeDocumentVisual(main, record, archive) {
  toolkitCompactDocumentVisual(main, record, toolkitHomeName(record, archive), main.querySelector(".home-doc-icon"),
    () => toolkitOpenDocumentPreviewFile(record));
}

function toolkitStyleTrashFilename(caption) {
  const {name, extension, filename} = toolkitDocumentRowNames.get(caption);
  if (!name) return;
  const label = Po("span", "", "toolkit-trash-file-name");
  name.before(label);
  label.append(name, extension);
  extension.hidden = !toolkitDocumentNameParts(filename).extension;
  extension.removeAttribute("aria-hidden");
  caption.classList.add("toolkit-trash-file-label");
}

async function toolkitOverviewSnapshotFile(record, snapshot) {
  const {data} = await (snapshot ?? Br("decks", record.snapshotId)) ?? {};
  return toolkitSessionPreviewFile(record, data);
}

function toolkitOverviewDocumentVisual(row, record) {
  const main = row.firstElementChild;
  const snapshot = record.snapshotId && ["text", "pdf"].includes(record.workspace)
    ? Br("decks", record.snapshotId).catch(() => undefined)
    : null;
  toolkitCompactDocumentVisual(main, record, toolkitHomeName(record), main.querySelector(":scope > svg"),
    () => record.snapshotId ? toolkitOverviewSnapshotFile(record, snapshot) : toolkitOpenDocumentPreviewFile(record));
  snapshot?.then(entry => {
    if (!main.isConnected || !entry?.data) return;
    const data = entry.data;
    const source = data instanceof Blob ? {...record, blob: data}
      : {...record, ...data, filename: data.sourceFilename || data.name || record.filename, blob: data.file};
    const filename = toolkitRecordedDocumentFilename(source);
    if (filename) toolkitUpdateRowFilename(main, filename);
  });
}
