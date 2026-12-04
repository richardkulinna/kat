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
  if (record.workspace !== "text") return filename;

  const name = filename || record.title;
  if (name && /\.[^./\\]+$/u.test(name)) return name;
  if (name && (toolkitMarkdownFormat.test(record.format ?? "") ||
    toolkitMarkdownFormat.test(record.blob?.type ?? "") ||
    record.mode === "markdown" && record.named !== true)) return name + ".md";
  return filename;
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
  const workspace = record.workspace === "external" ? format?.workspace : record.workspace || format?.workspace;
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

function toolkitSetDocumentBadge(frame, filename) {
  const current = frame?.querySelector(".toolkit-document-badge");
  const format = toolkitFileFormat(filename);
  if (!current || !format || current.dataset.fileExtension === format.extension) return;
  const badge = toolkitFileBadge(filename);
  badge.classList.add("toolkit-document-badge");
  current.replaceWith(badge);
}

let toolkitDocumentPreviewObserver;
let toolkitDocumentPreviewCleanup;
const toolkitDocumentPreviewJobs = new Map();
const toolkitDocumentPreviewQueue = [];
let toolkitDocumentPreviewRunning = 0;

function toolkitDocumentPreviewPump() {
  while (toolkitDocumentPreviewRunning < 2 && toolkitDocumentPreviewQueue.length) {
    const frame = toolkitDocumentPreviewQueue.shift();
    const job = toolkitDocumentPreviewJobs.get(frame);
    if (!job || !frame.isConnected || job.controller.signal.aborted) {
      toolkitDocumentPreviewJobs.delete(frame);
      continue;
    }
    toolkitDocumentPreviewRunning++;
    job.render().catch(() => job.content.replaceChildren()).finally(() => {
      toolkitDocumentPreviewRunning--;
      toolkitDocumentPreviewJobs.delete(frame);
      toolkitDocumentPreviewPump();
    });
  }
}

function toolkitQueueDocumentPreview(frame, content, render) {
  toolkitDocumentPreviewObserver ??= new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      toolkitDocumentPreviewObserver.unobserve(entry.target);
      toolkitDocumentPreviewQueue.push(entry.target);
    }
    toolkitDocumentPreviewPump();
  });
  if (!toolkitDocumentPreviewCleanup) {
    toolkitDocumentPreviewCleanup = new MutationObserver(() => {
      for (const [node, job] of toolkitDocumentPreviewJobs) if (!node.isConnected) {
        toolkitDocumentPreviewObserver.unobserve(node);
        job.controller.abort();
        toolkitDocumentPreviewJobs.delete(node);
      }
    });
    for (const id of ["home-workspace", "app-overview", "invoice-dashboard"]) {
      toolkitDocumentPreviewCleanup.observe(document.getElementById(id), {childList:true, subtree:true});
    }
  }
  const controller = new AbortController();
  toolkitDocumentPreviewJobs.set(frame, {controller, content, render: async () => {
    await render(AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]));
  }});
  toolkitDocumentPreviewObserver.observe(frame);
}

function toolkitCompactDocumentVisual(main, record, filename, original, readBlob) {
  const {frame, content} = toolkitDocumentPreviewSurface(filename, original?.cloneNode(true));
  original?.replaceWith(frame);
  if (!original) main.prepend(frame);
  // A different native window can supply its file type, but its unsaved bytes stay in that window.
  if ((record.nativeWindow && !record.blob) || record.exists === false) return frame;
  toolkitQueueDocumentPreview(frame, content, async signal => {
    const blob = record.blob ?? await readBlob?.();
    signal.throwIfAborted();
    if (!(blob instanceof Blob) || !frame.isConnected) return;
    const filenameForPreview = toolkitRecordedDocumentFilename({...record, blob}) || filename;
    toolkitSetDocumentBadge(frame, filenameForPreview);
    if (await toolkitRenderDocumentPreview({...record, filename:filenameForPreview, blob}, content, signal, true)) {
      frame.dataset.preview = "ready";
    }
  });
  return frame;
}

function toolkitHomeDocumentVisual(main, record, archive) {
  toolkitCompactDocumentVisual(main, record, toolkitHomeName(record, archive), main.querySelector(".home-doc-icon"),
    () => Ls[record.workspace]?.documentFile?.(record.id));
}

async function toolkitOverviewSnapshotFile(record, snapshot) {
  const {data} = await (snapshot ?? Br("decks", record.snapshotId)) ?? {};
  if (data instanceof Blob) return data;
  if (record.workspace === "text" && typeof data?.text === "string") {
    const filename = toolkitHomeName({...record, ...data, filename: data.name || record.filename});
    return new File([data.text], filename, {type: "text/plain"});
  }
  if (record.workspace === "pdf" && data?.file instanceof Blob) return data.file;
  return null;
}

function toolkitOverviewDocumentVisual(row, record) {
  const main = row.firstElementChild;
  const snapshot = record.snapshotId && record.workspace === "text"
    ? Br("decks", record.snapshotId).catch(() => undefined)
    : null;
  const frame = toolkitCompactDocumentVisual(main, record, toolkitHomeName(record), main.querySelector(":scope > svg"),
    () => record.snapshotId ? toolkitOverviewSnapshotFile(record, snapshot) : Ls[record.workspace]?.documentFile?.(record.id));
  snapshot?.then(entry => {
    if (!frame.isConnected || !entry?.data) return;
    const data = entry.data;
    const source = data instanceof Blob ? {...record, blob: data} : {...record, ...data, filename: data.name || record.filename};
    toolkitSetDocumentBadge(frame, toolkitRecordedDocumentFilename(source));
  });
}
