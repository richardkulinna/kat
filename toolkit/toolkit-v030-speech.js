const toolkitSpeechMaxCharacters = 60000;
const toolkitSpeechBlockNodes = new Set(["doc", "blockquote", "bulletList", "orderedList", "listItem", "table"]);

function toolkitSpeechPlain(value) {
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

function toolkitSpeechJoin(items, separator = "\n") {
  return items.map(toolkitSpeechPlain).filter(Boolean).join(separator);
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

function toolkitSpeechSlideText({deck}) {
  return toolkitSpeechJoin((deck?.slides ?? []).map((slide, index) => {
    const objects = [...(slide.objects ?? [])].sort((a, b) => (a.y ?? 0) - (b.y ?? 0) || (a.x ?? 0) - (b.x ?? 0));
    const parts = objects.map(object => {
      if (object.type === "table") {
        return toolkitSpeechJoin((object.rows ?? []).map(row => toolkitSpeechJoin(
          (Array.isArray(row) ? row : []).map(cell => cell?.text ?? cell), "; ")));
      }
      if (object.type === "citation") return object.reference?.fallback?.title;
      return object.text || object.generatedCaption || object.alt;
    });
    if (slide.notes?.trim()) parts.push(`Notizen: ${slide.notes}`);
    const text = toolkitSpeechJoin(parts);
    return text ? `Folie ${index + 1}. ${text}` : "";
  }), "\n\n");
}

function toolkitSpeechLayerText(layers) {
  return toolkitSpeechJoin((layers ?? []).filter(layer => !layer.hidden).map(layer => (
    layer.type === "text" || layer.kind === "text" ? layer.text : layer.alt || layer.htmlItem?.description
  )));
}

function toolkitSpeechDesignText({document: design}) {
  return toolkitSpeechJoin([toolkitSpeechLayerText(design?.layers), ...(design?.otherArtboards ?? []).map(board => (
    toolkitSpeechLayerText(board.layers)
  ))]);
}

async function toolkitSpeechDataText(file, signal) {
  const sheet = await zV(file);
  signal.throwIfAborted();
  const calculate = eb(sheet.cells, {formulaCache: sheet.formulaCache});
  const keys = [...new Set([...sheet.cells.keys(), ...(sheet.media?.keys() ?? [])])].sort((a, b) => a - b);
  const rows = new Map();
  for (const key of keys) {
    const row = Math.floor(key / 80);
    const media = sheet.media?.get(key);
    const text = _a(calculate(row, key % 80)) || media?.alt || media?.text;
    if (!toolkitSpeechPlain(text)) continue;
    if (!rows.has(row)) rows.set(row, []);
    rows.get(row).push(text);
  }
  return toolkitSpeechJoin([sheet.chart?.title, ...[...rows.entries()].map(([row, cells]) => (
    `Zeile ${row + 1}: ${toolkitSpeechJoin(cells, "; ")}`
  ))]);
}

async function toolkitSpeechPdfText(file, signal) {
  const {project, openedReader: reader} = await o7(file, signal);
  const cancel = () => reader.close();
  signal.addEventListener("abort", cancel, {once: true});
  try {
    const pages = [];
    let characters = 0;
    for (const [index, page] of project.pages.entries()) {
      signal.throwIfAborted();
      const pageNumber = page.source + 1;
      const original = await reader.toolkitSpeechPageText(pageNumber);
      const notes = new Set(page.marks.filter(mark => mark.kind === "text" || mark.kind === "note").map(mark => (
        toolkitSpeechPlain(mark.text)
      )).filter(Boolean));
      if (!page.nativeNotesLoaded && !project.importedComments) {
        const {annotations} = await reader.pageInfo(pageNumber, true);
        for (const note of annotations) {
          const text = toolkitSpeechPlain(note.contentsObj?.str);
          if (text) notes.add(text);
        }
      }
      const text = toolkitSpeechJoin([original, ...notes]);
      if (!text) continue;
      const content = `Seite ${index + 1}. ${text}`;
      characters += content.length + 2;
      if (characters > toolkitSpeechMaxCharacters) throw toolkitSpeechLengthError();
      pages.push(content);
    }
    return pages.join("\n\n");
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.close();
  }
}

function toolkitSpeechInvoiceText({form}) {
  if (!form) return "";
  const rows = (form.items ?? []).filter(item => item.description?.trim() || item.price?.trim()).map(item => (
    toolkitSpeechJoin([item.description, item.quantity, item.unit, item.price], "; ")
  ));
  return toolkitSpeechJoin([form.issuerName, form.issuerAddress, form.recipientName, form.recipientAddress,
    form.service, ...rows, form.due]);
}

function toolkitSpeechReferenceText(reference) {
  if (!reference) return "";
  const form = document.getElementById("refs-form");
  const metadata = reference.csl ?? {};
  const authors = (metadata.author ?? []).map(author => author.literal || toolkitSpeechJoin([author.given, author.family], " "));
  return toolkitSpeechJoin([form?.elements.namedItem("title")?.value || metadata.title,
    toolkitSpeechJoin(authors, ", "), metadata["container-title"], metadata.abstract,
    document.getElementById("refs-notes-text")?.value || reference.notes,
    ...(reference.annotations ?? []).map(note => toolkitSpeechJoin([note.quote, note.text]))]);
}

function toolkitSpeechLengthError() {
  return new Error("Die Sprachausgabe unterstützt bis zu 60.000 Zeichen je Lauf. Teile den Text in kleinere Dokumente.");
}

async function toolkitSpeechContent(scope, signal) {
  const {area, app, record, reference} = scope;
  if (area === "references") return toolkitSpeechReferenceText(reference);
  const specialized = await app.speechFile?.(record.id);
  const file = specialized ?? await app.documentFile?.(record.id);
  signal.throwIfAborted();
  if (!(file instanceof Blob)) return "";
  if (file.type === "application/pdf" || area === "pdf" || /\.pdf$/iu.test(file.name ?? "")) {
    return toolkitSpeechPdfText(file, signal);
  }
  if (area === "text") return (await oh(file)).text;
  if (area === "data") return toolkitSpeechDataText(file, signal);
  const data = JSON.parse(await file.text());
  signal.throwIfAborted();
  switch (area) {
    case "writer": return toolkitSpeechWriterText(data.content);
    case "slides": return toolkitSpeechSlideText(data);
    case "design": return toolkitSpeechDesignText(data);
    case "motion": return toolkitSpeechLayerText(data.project?.layers);
    case "invoice": return toolkitSpeechInvoiceText(data);
    default: return "";
  }
}

function toolkitSpeechScope() {
  const area = document.body.dataset.activeWorkspace;
  if (Q0?.area || area === "home") return null;
  if (area === "references") {
    const reference = Ah();
    return {area, reference, title: reference?.csl?.title || "Quelle", key: `references:${reference?.id ?? ""}`};
  }
  const app = Ls[area];
  const record = app?.documents().find(item => item.active);
  return record ? {area, app, record, title: record.title, key: `${area}:${record.id}`} : null;
}

function installToolkitSpeech() {
  const launcher = va("toolkit-speech-open");
  const dialog = va("toolkit-speech-dialog");
  const play = va("toolkit-speech-play");
  const stop = va("toolkit-speech-stop");
  const download = va("toolkit-speech-download");
  const voice = va("toolkit-speech-language");
  const audio = va("toolkit-speech-audio");
  const status = va("toolkit-speech-status");
  let scope = null;
  let job = null;
  let audioUrl = null;
  let clip = null;

  function updateButtons() {
    play.disabled = download.disabled = Boolean(job);
    const canStopAudio = audioUrl && !audio.ended && (!audio.paused || audio.currentTime > 0);
    stop.disabled = !job && !canStopAudio;
    va("toolkit-speech-actions").setAttribute("aria-busy", String(Boolean(job)));
  }

  function setStatus(message, error = false) {
    status.textContent = message;
    status.dataset.error = error ? "true" : "false";
  }

  function stopWork() {
    job?.controller.abort();
    job = null;
    audio.pause();
    if (audioUrl) {
      audio.removeAttribute("src");
      audio.load();
      URL.revokeObjectURL(audioUrl);
      audioUrl = null;
    }
    audio.hidden = true;
    updateButtons();
  }

  function refresh() {
    const next = toolkitSpeechScope();
    launcher.hidden = !next;
    if (dialog.open && next?.key !== scope?.key) dialog.close();
  }

  async function run(action) {
    if (job || !scope) return;
    const language = voice.value;
    const request = {scope, controller: new AbortController()};
    job = request;
    updateButtons();
    setStatus("Text wird gelesen …");
    try {
      const signal = request.controller.signal;
      const content = (await toolkitSpeechContent(request.scope, signal)).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/gu, " ").trim();
      signal.throwIfAborted();
      if (!content) throw new Error(scope.area === "pdf" ? "Dieses PDF enthält keinen vorlesbaren Text. Gescannte Seiten brauchen zuerst eine Texterkennung." :
        scope.area === "references" && !scope.reference ? "Wähle zuerst eine Quelle aus." : "Dieses Dokument enthält keinen vorlesbaren Text.");
      if (content.length > toolkitSpeechMaxCharacters) throw toolkitSpeechLengthError();
      if (clip?.content !== content || clip.language !== language) {
        setStatus("Audio wird lokal erstellt …");
        const mp3 = await toolkitSpeechSynthesize(content, language, signal, progress => {
          if (job === request) setStatus(`Audio wird lokal erstellt … ${Math.round(progress * 100)} %`);
        });
        clip = {content, language, blob: new Blob([mp3], {type: "audio/mpeg"})};
      }
      signal.throwIfAborted();
      if (action === "download") {
        const filename = ri(clip.blob, scope.title, "mp3", "audio/mpeg");
        setStatus(`MP3 „${filename}“ an Downloads übergeben.`);
      } else {
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        audioUrl = URL.createObjectURL(clip.blob);
        audio.src = audioUrl;
        audio.hidden = false;
        try {
          await audio.play();
          if (!signal.aborted) setStatus("Wiedergabe läuft.");
        } catch {
          if (!signal.aborted) {
            if (audio.error) setStatus("Der Browser kann das MP3 nicht abspielen. Der Download ist verfügbar.", true);
            else setStatus("Audio ist bereit. Starte die Wiedergabe am Player.");
          }
        }
      }
    } catch (error) {
      if (!request.controller.signal.aborted) setStatus(error.message || "Die Sprachausgabe ist gerade nicht verfügbar.", true);
    } finally {
      if (job === request) job = null;
      updateButtons();
    }
  }

  launcher.addEventListener("click", () => {
    scope = toolkitSpeechScope();
    if (!scope) return;
    va("toolkit-speech-document").textContent = scope.title;
    setStatus("");
    dialog.showModal();
    launcher.setAttribute("aria-expanded", "true");
    play.focus();
  });
  va("toolkit-speech-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    stopWork();
    clip = null;
    scope = null;
    launcher.setAttribute("aria-expanded", "false");
    if (!launcher.hidden) launcher.focus({preventScroll: true});
  });
  play.addEventListener("click", () => void run("play"));
  download.addEventListener("click", () => void run("download"));
  stop.addEventListener("click", () => {
    const busy = Boolean(job);
    stopWork();
    setStatus(busy ? "Audioerstellung abgebrochen." : "Wiedergabe gestoppt.");
  });
  voice.addEventListener("change", () => {
    stopWork();
    clip = null;
    setStatus("");
  });
  for (const event of ["play", "pause", "ended"]) audio.addEventListener(event, updateButtons);
  audio.addEventListener("pause", () => {
    if (!job && audioUrl && audio.currentTime > 0 && !audio.ended) setStatus("Wiedergabe pausiert.");
  });
  audio.addEventListener("ended", () => setStatus("Wiedergabe beendet."));
  for (const event of ["kulinna:workspace-changed", "kulinna:documents", "kulinna:overview"]) {
    document.addEventListener(event, () => queueMicrotask(refresh));
  }
  window.addEventListener("pagehide", stopWork);
  refresh();
}

function toolkitSpeechSynthesize(text, language, signal, onProgress) {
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
        else if (data.mp3 instanceof ArrayBuffer) finish(null, data.mp3);
        else finish(new Error(data.error || "Die lokale Audioerstellung ist fehlgeschlagen."));
      };
      signal.addEventListener("abort", cancel, {once: true});
      worker.postMessage({text, language, assets: toolkitSpeechAssets});
    } catch {
      finish(new Error("Dieser Browser unterstützt die lokale Audioerstellung nicht."));
    }
  });
}
