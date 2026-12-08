const toolkitSearchByteLimit = 32 * 1024 * 1024;
const toolkitSearchTextLimit = 400000;

function toolkitSearchCollector() {
  const sections = [];
  let length = 0;
  let limited = false;
  return {
    add(text, location) {
      if (typeof text !== "string" || !text.trim()) return;
      if (sections.length >= 80000 || length + text.length > toolkitSearchTextLimit) limited = true;
      const available = toolkitSearchTextLimit - length;
      if (available <= 0 || sections.length >= 80000) return;
      const value = text.slice(0, available);
      sections.push({text: value, location});
      length += value.length;
    },
    limit() { limited = true; },
    result() { return {sections, length, limited}; },
  };
}

function toolkitSearchPlain(text, add, path) {
  let rest = text.slice(0, toolkitSearchTextLimit + 1);
  let line = 0;
  while (rest && line < 80000) {
    const end = rest.indexOf("\n");
    add(rest.slice(0, end < 0 ? rest.length : end).replace(/\r$/u, ""), {kind: "line", number: ++line, path});
    if (end < 0) break;
    rest = rest.slice(end + 1);
  }
}

function toolkitSearchWriter(content, add) {
  let index = 0;
  const blockTypes = new Set(["paragraph", "heading", "codeBlock", "caption"]);
  function visit(node, parent, depth) {
    if (!node || depth > 64) return;
    const children = Array.isArray(node.content) ? node.content : [];
    if (blockTypes.has(node.type)) {
      const text = children.map(child => child.type === "text" ? child.text : " ").join("");
      add(text, {kind:"writer", index: index++});
      return;
    }
    if (node.type === "text" && node.text && parent !== "doc") add(node.text);
    for (const child of children) visit(child, node.type, depth + 1);
  }
  visit(content, undefined, 0);
}

function toolkitSearchSlides(deck, add) {
  if (!Array.isArray(deck?.slides)) return;
  deck.slides.forEach((slide, index) => {
    const location = {kind: "slide", number: index + 1};
    add(slide.title, location);
    if (!Array.isArray(slide.objects)) return;
    for (const item of slide.objects) {
      add(item.text, location);
      add(item.alt, location);
      if (Array.isArray(item.rows)) {
        for (const row of item.rows) if (Array.isArray(row)) for (const cell of row) add(cell, location);
      }
    }
  });
}

function toolkitSearchData(sheet, add, sheetName) {
  if (!Array.isArray(sheet?.cells) && !(sheet?.cells instanceof Map)) return;
  for (const [key, value] of sheet.cells) {
    const address = typeof key === "number" ? Ma(Math.floor(key / 80), key % 80) : key;
    const raw = typeof value === "number" || typeof value === "boolean" ? String(value) : value;
    if (typeof address === "string" && zh(address)) add(raw, {kind: "cell", address, sheet: sheetName});
  }
}

function toolkitSearchDocumentFields(data, add) {
  const fields = ["title", "name", "text", "notes", "description", "alt", "reference", "recipientName", "senderName", "recipientAddress", "senderAddress", "number", "subject", "URL", "DOI"];
  const children = ["content", "document", "layers", "objects", "otherArtboards", "form", "items", "source", "sources", "csl", "item", "author"];
  function visit(value, depth) {
    if (!value || typeof value !== "object" || depth > 12) return;
    if (Array.isArray(value)) {
      for (const item of value.slice(0, 10000)) visit(item, depth + 1);
      return;
    }
    for (const field of fields) add(value[field]);
    if (typeof value.family === "string" || typeof value.literal === "string") add(value.literal ?? `${value.given ?? ""} ${value.family ?? ""}`);
    for (const field of children) visit(value[field], depth + 1);
  }
  visit(data, 0);
}

async function toolkitSearchPdf(file, metadata, collector, signal) {
  const reader = new Tc();
  const close = () => reader.close();
  signal.addEventListener("abort", close, {once: true});
  try {
    const count = await reader.open(file);
    signal.throwIfAborted();
    let containsText = false;
    const pages = Array.isArray(metadata?.pages) ? metadata.pages : Array.from({length: Math.min(count, 240)}, (_, source) => ({source}));
    if ((metadata?.pages?.length ?? count) > 240) collector.limit();
    for (let index = 0; index < Math.min(pages.length, 240); index++) {
      signal.throwIfAborted();
      const page = pages[index];
      const location = {kind:"page", number: index + 1};
      if (Number.isInteger(page.source) && page.source >= 0 && page.source < count) {
        const text = await reader.toolkitSpeechPageText(page.source + 1);
        containsText ||= Boolean(text);
        collector.add(text, location);
      }
      if (Array.isArray(page.marks)) for (const mark of page.marks) collector.add(mark.text, location);
    }
    if (count && !containsText) collector.limit();
  } finally {
    signal.removeEventListener("abort", close);
    close();
  }
}

async function toolkitSearchOffice(file, extension, collector, signal) {
  const word = /^(?:docx|docm|dotx|dotm)$/u.test(extension);
  const deck = extension === "pptx";
  const book = extension === "xlsx";
  const path = word ? /^word\/document\.xml$/u : deck
    ? /^ppt\/(?:presentation\.xml|_rels\/presentation\.xml\.rels|slides\/slide\d+\.xml)$/u : book
    ? /^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/u : /^content\.xml$/u;
  let size = 0;
  const bytes = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  const entries = Lm(bytes, {filter: ({name, originalSize}) => {
    if (!path.test(name)) return false;
    size += originalSize;
    if (originalSize > 8 * 1024 * 1024 || size > 16 * 1024 * 1024) { collector.limit(); return false; }
    return true;
  }});
  const xml = name => entries[name] && new DOMParser().parseFromString(Bd(entries[name]), "application/xml");
  const nodes = (root, name) => root ? [...root.getElementsByTagNameNS("*", name)] : [];
  if (word || extension === "odt") {
    const content = xml(word ? "word/document.xml" : "content.xml");
    if (!content) { collector.limit(); return; }
    const paragraphs = word ? nodes(content,"p") : toolkitPreviewLocalNames(content, ["h", "p"]);
    paragraphs.forEach((node, index) => collector.add(word ? nodes(node, "t").map(item => item.textContent).join("") : node.textContent,
      {kind:"writer", index}));
    return;
  }
  if (extension === "odp") {
    nodes(xml("content.xml"), "page").forEach((page, index) => {
      for (const text of toolkitPreviewLocalNames(page, ["h", "p"])) collector.add(text.textContent, {kind:"slide", number:index + 1});
    });
    return;
  }
  const base = deck ? "ppt/presentation.xml" : "xl/workbook.xml";
  const rels = deck ? "ppt/_rels/presentation.xml.rels" : "xl/_rels/workbook.xml.rels";
  const relations = OFe(xml(rels), base);
  const sheets = nodes(xml(base), deck ? "sldId" : "sheet");
  const strings = book ? nodes(xml("xl/sharedStrings.xml"), "si").map(node => nodes(node, "t").map(value => value.textContent).join("")) : [];
  sheets.forEach((sheet, index) => {
    const contents = xml(relations.get(eEt(sheet)));
    if (deck) {
      for (const block of nodes(contents,"p")) collector.add(nodes(block,"t").map(node => node.textContent).join(""), {kind:"slide",number:index + 1});
      return;
    }
    for (const cell of nodes(contents, "c")) {
      const raw = nodes(cell,"v")[0]?.textContent;
      const text = cell.getAttribute("t") === "s" ? strings[Number(raw)] : raw ?? nodes(cell,"t").map(node => node.textContent).join("");
      const address = cell.getAttribute("r");
      if (zh(address)) collector.add(text, {kind:"cell", address, sheet:sheet.getAttribute("name"), sheetIndex:index});
    }
  });
}

async function toolkitSearchFile(record, blob, collector, signal) {
  if (!(blob instanceof Blob) || !blob.size) return;
  if (blob.size > toolkitSearchByteLimit) { collector.limit(); return; }
  const filename = record.archived ? record.filename : blob.name || record.filename;
  const file = blob instanceof File && blob.name === filename ? blob : new File([blob], filename, {type:blob.type});
  const extension = toolkitPreviewExtension(filename);
  if (/^(?:pdf|kpdf|kulinnapdf)$/u.test(extension) || file.type === "application/pdf") {
    const pdf = extension === "pdf" || file.type === "application/pdf" ? {file} : await Uqe(file, signal);
    await toolkitSearchPdf(pdf.file, pdf.metadata, collector, signal);
  } else if (/^(?:docx|docm|dotx|dotm|odt|pptx|odp|xlsx)$/u.test(extension)) {
    await toolkitSearchOffice(file, extension, collector, signal);
  } else if (/^(?:kcode|kulinnacode)$/u.test(extension)) {
    for (const entry of (await IV(file)).files) {
      signal.throwIfAborted();
      const {text} = await oh(entry.file);
      toolkitSearchPlain(text, collector.add, entry.path);
      if (text.length > toolkitSearchTextLimit) collector.limit();
    }
  } else if (/^(?:kdata|kulinnadata|csv)$/u.test(extension)) {
    toolkitSearchData(await zV(file), collector.add);
  } else if (record.workspace === "writer" || /^(?:kwrite|kulinna)$/u.test(extension)) {
    toolkitSearchWriter((await SG(file)).content, collector.add);
  } else if (record.workspace === "slides" || /^(?:kpres|kpresent|kulinnapresent)$/u.test(extension)) {
    const raw = JSON.parse(await file.text());
    toolkitSearchSlides(raw.deck ?? raw, collector.add);
  } else if (/^(?:kdesign|kulinnadesign|kmotion|kulinnamotion|krech|kref|kstd)$/u.test(extension)) {
    toolkitSearchDocumentFields(JSON.parse(await file.text()), collector.add);
  } else if (toolkitTextPreview.test(extension) || file.type.startsWith("text/")) {
    const {text} = await oh(file);
    toolkitSearchPlain(text, collector.add);
    if (text.length > toolkitSearchTextLimit) collector.limit();
  } else collector.limit();
}

async function toolkitSearchExtract(entry, signal) {
  const {record, archived, workspace} = entry;
  const collector = toolkitSearchCollector();
  try {
    if (archived || record.nativeWindow) {
      const blob = archived ? record.blob : await toolkitReadRemoteDocumentPreview(record, signal);
      if (!blob) collector.limit();
      else await toolkitSearchFile(entry, blob, collector, signal);
    } else {
      const snapshot = await toolkitDocumentVersionCapture(workspace, record.id);
      signal.throwIfAborted();
      const data = snapshot?.data;
      if (data instanceof Blob) await toolkitSearchFile(entry, data, collector, signal);
      else if (workspace === "text" && typeof data?.text === "string") {
        toolkitSearchPlain(data.text, collector.add, data.path);
        if (data.text.length > toolkitSearchTextLimit) collector.limit();
      } else if (workspace === "data" && typeof data?.source === "string") {
        const source = JSON.parse(data.source);
        if (data.pending) {
          const {row, column, raw} = data.pending;
          const cells = new Map(source.cells);
          cells.set(Ma(row, column), raw);
          source.cells = [...cells];
        }
        toolkitSearchData(source, collector.add);
      } else if (workspace === "pdf" && data?.file instanceof Blob) {
        await toolkitSearchPdf(data.file, data.project, collector, signal);
      } else if (data) toolkitSearchDocumentFields(data, collector.add);
      else await toolkitSearchFile(entry, await toolkitOpenDocumentPreviewFile(record), collector, signal);
    }
  } catch {
    signal.throwIfAborted();
    collector.limit();
  }
  signal.throwIfAborted();
  return collector.result();
}
