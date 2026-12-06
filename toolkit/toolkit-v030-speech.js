const toolkitSpeechMaxCharacters = 60000;
const toolkitSpeechBlockNodes = new Set(["doc", "blockquote", "bulletList", "orderedList", "listItem", "table"]);

function toolkitSpeechPlain(value) {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

function toolkitSpeechJoin(items, separator = "\n") {
  return items.map(toolkitSpeechPlain).filter(Boolean).join(separator);
}

function toolkitSpeechFrom(value, bookmark) {
  const text = bookmark?.firstText ?? value;
  return typeof text === "string" || typeof text === "number" ? String(text).slice(bookmark?.offset ?? 0) : "";
}

function toolkitSpeechWriterText(node) {
  if (!node) return "";
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return "\n";
  if (node.type === "footnote") return node.attrs?.text ? ` (Fußnote: ${node.attrs.text}) ` : "";
  if (node.type === "citation") return node.attrs?.fallback?.title ? ` (${node.attrs.fallback.title}) ` : "";
  if (node.type === "image" || node.type === "htmlItem") return toolkitSpeechPlain(node.attrs?.alt || node.attrs?.title);
  const parts = (node.content ?? []).map(toolkitSpeechWriterText);
  if (node.type === "tableRow") return toolkitSpeechJoin(parts, "; ");
  if (toolkitSpeechBlockNodes.has(node.type)) return toolkitSpeechJoin(parts);
  return parts.join("");
}

function toolkitSpeechSlideText({deck}, bookmark) {
  const first = bookmark?.slideIndex ?? 0;
  return toolkitSpeechJoin((deck?.slides ?? []).slice(first).map((slide, index) => {
    const position = index === 0 ? bookmark : null;
    const objects = [...(slide.objects ?? [])].sort((a, b) => (a.y ?? 0) - (b.y ?? 0) || (a.x ?? 0) - (b.x ?? 0));
    const start = position?.notes ? objects.length : Math.max(0, objects.findIndex(object => object.id === position?.objectId));
    const parts = objects.slice(start).map((object, objectIndex) => {
      const location = objectIndex === 0 && position?.objectId === object.id ? position : null;
      if (object.type === "table") {
        return toolkitSpeechJoin((object.rows ?? []).slice(location?.row ?? 0).map((row, rowIndex) => {
          const cellStart = rowIndex === 0 ? location?.column ?? 0 : 0;
          return toolkitSpeechJoin((Array.isArray(row) ? row : []).slice(cellStart).map((cell, cellIndex) =>
            toolkitSpeechFrom(cell?.text ?? cell, rowIndex === 0 && cellIndex === 0 ? location : null)), "; ");
        }));
      }
      const text = object.type === "citation" ? object.reference?.fallback?.title : object.text || object.generatedCaption || object.alt;
      return toolkitSpeechFrom(text, location);
    });
    const notes = toolkitSpeechFrom(slide.notes, position?.notes ? position : null);
    if (notes.trim()) parts.push(position?.notes ? notes : `Notizen: ${notes}`);
    const text = toolkitSpeechJoin(parts);
    return text && !position ? `Folie ${first + index + 1}. ${text}` : text;
  }), "\n\n");
}

function toolkitSpeechLayerText(layers = [], bookmark) {
  const start = Math.max(0, layers.findIndex(layer => layer.id === bookmark?.layerId));
  return toolkitSpeechJoin(layers.slice(start).filter(layer => !layer.hidden && layer.visible !== false).map(layer => {
    const text = layer.type === "text" || layer.kind === "text" ? layer.text : layer.alt || layer.htmlItem?.description;
    return toolkitSpeechFrom(text, layer.id === bookmark?.layerId ? bookmark : null);
  }));
}

function toolkitSpeechDesignText({document: design}, bookmark) {
  return toolkitSpeechJoin([toolkitSpeechLayerText(design?.layers, bookmark), ...(design?.otherArtboards ?? []).map(board => (
    toolkitSpeechLayerText(board.layers)
  ))]);
}

async function toolkitSpeechDataText(file, signal, bookmark) {
  const sheet = await zV(file);
  signal.throwIfAborted();
  const calculate = eb(sheet.cells, {formulaCache: sheet.formulaCache});
  const keys = [...new Set([...sheet.cells.keys(), ...(sheet.media?.keys() ?? [])])].sort((a, b) => a - b);
  const rows = new Map();
  for (const key of keys) {
    const row = Math.floor(key / 80);
    const column = key % 80;
    if (row < (bookmark?.row ?? 0) || row === bookmark?.row && column < bookmark.column) continue;
    const media = sheet.media?.get(key);
    const source = _a(calculate(row, column)) || media?.alt || media?.text;
    const text = toolkitSpeechFrom(source, row === bookmark?.row && column === bookmark.column ? bookmark : null);
    if (!toolkitSpeechPlain(text)) continue;
    if (!rows.has(row)) rows.set(row, []);
    rows.get(row).push(text);
  }
  return toolkitSpeechJoin([bookmark ? "" : sheet.chart?.title, ...[...rows.entries()].map(([row, cells]) => (
    row === bookmark?.row ? toolkitSpeechJoin(cells, "; ") : `Zeile ${row + 1}: ${toolkitSpeechJoin(cells, "; ")}`
  ))]);
}

async function toolkitSpeechPdfText(file, signal, bookmark, limit) {
  const {project, openedReader: reader} = await o7(file, signal);
  const cancel = () => reader.close();
  signal.addEventListener("abort", cancel, {once: true});
  try {
    const pages = [];
    let characters = 0;
    const first = bookmark?.pageIndex ?? 0;
    for (const [index, page] of project.pages.slice(first).entries()) {
      signal.throwIfAborted();
      const pageNumber = page.source + 1;
      const position = index === 0 ? bookmark : null;
      const original = position?.markId ? "" : await reader.toolkitSpeechPageText(pageNumber, position);
      const markStart = position?.markId ? Math.max(0, page.marks.findIndex(mark => mark.id === position.markId)) : 0;
      const notes = new Set(page.marks.slice(markStart).filter(mark => mark.kind === "text" || mark.kind === "note")
        .map(mark => toolkitSpeechPlain(toolkitSpeechFrom(mark.text, mark.id === position?.markId ? position : null)))
        .filter(Boolean));
      if (!page.nativeNotesLoaded && !project.importedComments) {
        const {annotations} = await reader.pageInfo(pageNumber, true);
        for (const note of annotations) {
          const text = toolkitSpeechPlain(note.contentsObj?.str);
          if (text) notes.add(text);
        }
      }
      const text = toolkitSpeechJoin([original, ...notes]);
      if (!text) continue;
      const content = position ? text : `Seite ${first + index + 1}. ${text}`;
      characters += content.length + 2;
      if (characters > limit) throw toolkitSpeechLengthError();
      pages.push(content);
    }
    return pages.join("\n\n");
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.close();
  }
}

function toolkitSpeechInvoiceText({form}, bookmark) {
  if (!form) return "";
  const fields = ["issuerName", "issuerAddress", "taxNumber", "iban", "recipientName", "recipientAddress", "service", "performanceDate"];
  const parts = fields.filter(field => field === bookmark?.field || !["taxNumber", "iban"].includes(field))
    .map(field => [field, form[field]]);
  const lineFields = ["description", "quantity", "unit", "price"];
  for (const [index, item] of (form.items ?? []).entries()) {
    if (item.description?.trim() || item.price?.trim()) {
      for (const field of lineFields) parts.push([`line:${index}:${field}`, item[field]]);
    }
  }
  parts.push(["due", form.due], ["reductionTerms", form.reductionTerms]);
  const key = bookmark?.line != null ? `line:${bookmark.line}:${lineFields[bookmark.column] ?? "description"}` : bookmark?.field;
  const start = Math.max(0, parts.findIndex(([field]) => field === key));
  return toolkitSpeechJoin(parts.slice(start).map(([field, text]) => toolkitSpeechFrom(text, field === key ? bookmark : null)));
}

function toolkitSpeechReferenceText(reference, bookmark) {
  if (!reference) return "";
  const form = document.getElementById("refs-form");
  const metadata = reference.csl ?? {};
  const authors = (metadata.author ?? []).map(author => author.literal || toolkitSpeechJoin([author.given, author.family], " "));
  const parts = [
    ["title", form?.elements.namedItem("title")?.value ?? metadata.title],
    ["authors", form?.elements.namedItem("authors")?.value ?? toolkitSpeechJoin(authors, ", ")],
    ["container-title", form?.elements.namedItem("container-title")?.value ?? metadata["container-title"]],
    ["abstract", form?.elements.namedItem("abstract")?.value ?? metadata.abstract], ["notes", document.getElementById("refs-notes-text")?.value ?? reference.notes],
    ...(reference.annotations ?? []).map(note => ["annotation", toolkitSpeechJoin([note.quote, note.text])]),
  ];
  const start = Math.max(0, parts.findIndex(([field]) => field === bookmark?.field));
  return toolkitSpeechJoin(parts.slice(start).map(([, text], index) =>
    toolkitSpeechFrom(text, index === 0 && parts[start][0] === bookmark?.field ? bookmark : null)));
}

function toolkitSpeechLengthError() {
  return new Error("Der MP3-Export unterstützt bis zu 60.000 Zeichen je Datei. Teile den Text in kleinere Dokumente.");
}

async function toolkitSpeechContent(scope, signal, bookmark, limit) {
  const {area, app, record, reference} = scope;
  if (typeof bookmark?.literal === "string") return bookmark.literal;
  if (area === "references") return toolkitSpeechReferenceText(reference, bookmark);
  const specialized = await app.speechFile?.(record.id);
  const file = specialized ?? await app.documentFile?.(record.id);
  signal.throwIfAborted();
  if (!(file instanceof Blob)) return "";
  if (file.type === "application/pdf" || area === "pdf" || /\.pdf$/iu.test(file.name ?? "")) {
    return toolkitSpeechPdfText(file, signal, bookmark, limit);
  }
  if (area === "text") return (await oh(file)).text;
  if (area === "data") return toolkitSpeechDataText(file, signal, bookmark);
  const data = JSON.parse(await file.text());
  signal.throwIfAborted();
  switch (area) {
    case "writer": return toolkitSpeechWriterText(data.content);
    case "slides": return toolkitSpeechSlideText(data, bookmark);
    case "design": return toolkitSpeechDesignText(data, bookmark);
    case "motion": return toolkitSpeechLayerText(data.project?.layers, bookmark);
    case "invoice": return toolkitSpeechInvoiceText(data, bookmark);
    default: return "";
  }
}

function toolkitSpeechScope() {
  const area = document.body.dataset.activeWorkspace;
  if (Q0?.area || area === "home") return null;
  if (area === "references") {
    const reference = Ah();
    return {area, reference, title: document.getElementById("refs-form")?.elements.namedItem("title")?.value || reference?.csl?.title || "Quelle", key: `references:${reference?.id ?? ""}`};
  }
  const app = Ls[area];
  const record = app?.documents().find(item => item.active);
  return record ? {area, app, record, title: record.title, key: `${area}:${record.id}`} : null;
}

function toolkitSpeechSynthesize(text, language, signal, onProgress = () => {}, mode = "mp3") {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([toolkitSpeechWorkerSource], {type: "text/javascript"}));
    let worker;
    const finish = (error, data) => {
      signal.removeEventListener("abort", cancel);
      worker?.terminate();
      URL.revokeObjectURL(url);
      if (error) reject(error);
      else resolve(data);
    };
    const cancel = () => finish(signal.reason ?? new DOMException("Aborted", "AbortError"));
    if (signal.aborted) return cancel();
    try {
      worker = new Worker(url, {type: "module", name: "kulinna-speech"});
      worker.onerror = () => finish(new Error("Die lokale Audioerstellung konnte nicht gestartet werden."));
      worker.onmessage = ({data}) => {
        if (typeof data.progress === "number") onProgress(data.progress);
        else if (data[mode] instanceof ArrayBuffer) finish(null, data[mode]);
        else finish(new Error(data.error || "Die lokale Audioerstellung ist fehlgeschlagen."));
      };
      signal.addEventListener("abort", cancel, {once: true});
      worker.postMessage({text, language, mode, assets: toolkitSpeechAssets});
    } catch {
      finish(new Error("Dieser Browser unterstützt die lokale Audioerstellung nicht."));
    }
  });
}
