const toolkitDocumentMedia = {
  svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  gif: "image/gif", webp: "image/webp", avif: "image/avif", bmp: "image/bmp",
  webm: "video/webm", mp4: "video/mp4",
};
const toolkitTextPreview = /^(?:txt|md|markdown|log|ini|tex|latex|json|xml|html?|css|js|jsx|ts|tsx|py|sql|ya?ml|bib(?:tex)?|ris|url|webloc)$/u;
const toolkitOfficePreview = /^(?:odt|odp|xlsx|docm|dotx|dotm)$/u;
const toolkitMarkdownFormat = /^(?:\.?md|\.?markdown|text\/markdown)(?:;.*)?$/iu;
const toolkitPreviewLimit = 32 * 1024 * 1024;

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
  const entries = Lm(new Uint8Array(await file.arrayBuffer()), {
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
    if (!text.trim()) return false;
    panel.append(Po("pre", text));
    return true;
  }
  if (extension === "zip") {
    const files = [];
    Lm(new Uint8Array(await file.arrayBuffer()), {filter: ({name}) => {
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
    const data = JSON.parse(await file.text());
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
    const project = aH(await file.text());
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
      if (data.type !== "request" || typeof data.sender !== "string") return;
      const record = ure(Ls).find(item => item.documentKey === data.documentKey);
      if (!record) return;
      try {
        const blob = await toolkitOpenDocumentPreviewFile(record);
        toolkitDocumentPeekChannel.postMessage({type: "preview", target: data.sender, request: data.request,
          blob: blob instanceof Blob && blob.size <= toolkitPreviewLimit ? blob : null});
      } catch {
        toolkitDocumentPeekChannel.postMessage({type: "preview", target: data.sender, request: data.request, blob: null});
      }
    };
  } catch { return null; }
  return toolkitDocumentPeekChannel;
}

function toolkitReadRemoteDocumentPreview(record, signal) {
  const channel = toolkitRemoteDocumentPreviewChannel();
  if (!channel || !record.owner || !record.documentKey) return null;
  return new Promise(resolve => {
    const request = $e();
    const timeout = setTimeout(() => finish(null), 3000);
    function finish(blob) {
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
      toolkitDocumentPeekRequests.delete(request);
      resolve(blob instanceof Blob ? blob : null);
    }
    const cancel = () => finish(null);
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
  panel.style.left = Math.max(gap, Math.min(x, viewportWidth - width - gap)) + "px";
  panel.style.top = Math.max(gap, Math.min(y, viewportHeight - height - gap)) + "px";
}

async function toolkitFillDocumentPeek(record, filename, content, signal, readBlob) {
  const live = record.documentKey ? record : record.documentId && !record.snapshotId && sp(Ls).find(item =>
    item.workspace === record.workspace && item.id === record.documentId);
  const remote = live?.nativeWindow ? live : record.nativeWindow ? record : null;
  const current = remote ? await toolkitReadRemoteDocumentPreview(remote, signal)
    : live ? await toolkitOpenDocumentPreviewFile(live) : null;
  const blob = current ?? record.blob ?? await readBlob?.();
  signal.throwIfAborted();
  return blob instanceof Blob && await toolkitRenderDocumentPreview({...record,
    filename: blob.name || (blob.type === "application/pdf" ? "Vorschau.pdf" : filename), blob
  }, content, signal, true);
}

function toolkitAnimateDocumentPeek(content, signal) {
  const viewport = content.parentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const appMotion = document.documentElement;
  const pixelsPerSecond = 28;
  let animation, frame, distance;
  function paint() {
    frame = undefined;
    if (signal.aborted) return;
    const style = getComputedStyle(viewport);
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const travel = Math.max(0, content.offsetHeight - (viewport.clientHeight - padding));
    const scroll = travel > 2 && !motion.matches && appMotion.dataset.motion !== "reduce";
    if (scroll && travel === distance && animation) return;
    animation?.cancel();
    animation = undefined;
    content.toggleAttribute("data-peek-moving", scroll);
    if (!scroll) return;
    distance = travel;
    animation = content.animate([
      {transform:"translate3d(0, 0, 0)"},
      {transform:`translate3d(0, ${-travel}px, 0)`},
    ], {duration:travel / pixelsPerSecond * 1000, delay:480, iterations:Infinity,
      direction:"alternate", easing:"linear"});
  }
  function queue() {
    if (frame === undefined) frame = requestAnimationFrame(paint);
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
    const removal = new MutationObserver(() => { if (!anchor.isConnected) toolkitStopDocumentPeek(anchor); });
    removal.observe(document.body, {subtree:true, childList:true});
    controller.signal.addEventListener("abort", () => {
      resize.disconnect();
      removal.disconnect();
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
    show(230);
  });
  button.addEventListener("pointerleave", () => {
    hover = false;
    if (!button.matches(":focus-visible")) toolkitStopDocumentPeek(button);
  });
  button.addEventListener("focus", () => { if (button.matches(":focus-visible")) show(150); });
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
    toolkitStopDocumentPeek();
    event.preventDefault();
    event.stopPropagation();
  }, true);
  for (const event of ["kulinna:workspace-changed", "kulinna:overview"]) {
    document.addEventListener(event, () => toolkitStopDocumentPeek());
  }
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
  let hover = false;
  main.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch") return;
    hover = true;
    toolkitShowDocumentPeek(main, record, readBlob, 220);
  });
  main.addEventListener("pointerleave", () => {
    hover = false;
    if (!main.matches(":focus-visible")) toolkitStopDocumentPeek(main);
  });
  main.addEventListener("focus", () => {
    if (main.matches(":focus-visible")) toolkitShowDocumentPeek(main, record, readBlob, 120);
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
