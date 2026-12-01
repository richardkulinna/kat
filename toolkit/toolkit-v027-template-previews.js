function toolkitPreviewElement(tag, className, copy) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (copy) element.textContent = copy;
  return element;
}

function toolkitPreviewImage(source) {
  const image = new Image();
  image.alt = "";
  image.decoding = "async";
  image.src = source;
  return image;
}

const toolkitPreviewReducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const toolkitPreviewImageCache = new WeakMap();

function toolkitTemplateImage(area, record) {
  if (!record.preview) return Promise.resolve(PV[area + "/" + record.id] ?? null);
  if (!toolkitPreviewImageCache.has(record)) {
    const preview = Promise.resolve().then(() => record.preview(null)).catch(error => {
      toolkitPreviewImageCache.delete(record);
      throw error;
    });
    toolkitPreviewImageCache.set(record, preview);
  }
  return toolkitPreviewImageCache.get(record);
}

function toolkitCycleTemplateFrames(mount, frames, signal, interval = 2150) {
  const stack = toolkitPreviewElement("div", "toolkit-preview-stack");
  frames.forEach((frame, index) => {
    frame.classList.add("toolkit-preview-frame");
    frame.dataset.previewCurrent = String(index === 0);
    stack.append(frame);
  });
  mount.append(stack);
  if (frames.length < 2) return;
  let index = 0;
  let timer;
  function schedule() {
    clearInterval(timer);
    if (signal.aborted || document.hidden || toolkitPreviewReducedMotion.matches || document.documentElement.dataset.motion === "reduce") return;
    timer = setInterval(() => {
      frames[index].dataset.previewCurrent = "false";
      index = (index + 1) % frames.length;
      frames[index].dataset.previewCurrent = "true";
    }, interval);
  }
  for (const [target, event] of [[document, "visibilitychange"], [toolkitPreviewReducedMotion, "change"], [document, "kulinna:theme"]]) {
    target.addEventListener(event, schedule, {signal});
  }
  signal.addEventListener("abort", () => clearInterval(timer), {once: true});
  schedule();
}

function toolkitScrollTemplatePreview(frame, sheet, signal) {
  sheet.classList.add("toolkit-preview-sheet");
  frame.classList.add("toolkit-preview-scroll");
  frame.append(sheet);
  function measure() {
    const travel = Math.max(0, sheet.scrollHeight - frame.clientHeight);
    sheet.style.setProperty("--preview-travel", travel + "px");
    sheet.style.setProperty("--preview-duration", Math.max(6, Math.min(20, 6 + travel * .05)) + "s");
    sheet.dataset.previewScrollable = String(travel > 3);
  }
  const resize = new ResizeObserver(measure);
  resize.observe(frame);
  resize.observe(sheet);
  signal.addEventListener("abort", () => resize.disconnect(), {once: true});
  measure();
}

function toolkitInvoicePreview(fileData) {
  const form = fileData.form;
  let total;
  try { total = toolkitInvoiceTotals(form); } catch {}
  const sections = total ? toolkitInvoiceSections(form, {}, total) : [];
  const paper = toolkitPreviewElement("div", "toolkit-invoice-template-paper");
  paper.append(toolkitPreviewElement("h4", "", "Rechnung"), toolkitPreviewElement("p", "toolkit-invoice-template-state", "Entwurf"));
  const summary = toolkitPreviewElement("div", "toolkit-invoice-template-summary");
  function addSection(parent, label, entries) {
    const section = toolkitPreviewElement("section");
    section.append(toolkitPreviewElement("h5", "", label));
    for (const entry of entries.filter(Boolean)) section.append(toolkitPreviewElement("p", "", entry));
    parent.append(section);
  }
  addSection(summary, "Aussteller", [form.issuerName || "—", form.issuerAddress]);
  addSection(summary, "Rechnungsempfänger", [form.recipientName || "—", form.recipientAddress]);
  paper.append(summary);
  addSection(paper, "Rechnungsdaten", ["Nummer: —", "Leistungszeitraum: " + (form.service || "—"), "Zahlbar bis: —"]);
  addSection(paper, "Leistungen", sections.find(([label]) => label === "Leistungen")?.slice(1) ?? ["—"]);
  addSection(paper, "Rechnungsbetrag", sections.find(([label]) => label === "Rechnungsbetrag")?.slice(1) ?? ["Gesamt: —"]);
  const payment = sections.find(([label]) => label === "Überweisung");
  if (payment) addSection(paper, payment[0], payment.slice(1));
  return paper;
}

function toolkitLatexTemplateOutput(source) {
  const paper = toolkitPreviewElement("div", "toolkit-tex-template-paper");
  const clean = text => text.replace(/\\[a-zA-Z]+(?:\[[^\]]*\])?/gu, "").replace(/[{}]/gu, "").trim();
  const title = source.match(/\\title\{(.+)\}/u)?.[1];
  if (title) paper.append(toolkitPreviewElement("h4", "", clean(title)));
  const author = source.match(/\\author\{([^}]+)\}/u)?.[1];
  if (author) paper.append(toolkitPreviewElement("p", "", clean(author)));
  const abstract = source.match(/\\begin\{abstract\}([\s\S]*?)\\end\{abstract\}/u)?.[1];
  if (abstract) paper.append(toolkitPreviewElement("h5", "", "Kurzfassung"), toolkitPreviewElement("p", "", clean(abstract)));
  for (const section of source.matchAll(/\\(?:section|Abschnitt)\{([^}]+)\}\s*([^\\]*)/gu)) {
    paper.append(toolkitPreviewElement("h5", "", clean(section[1])), toolkitPreviewElement("p", "", clean(section[2])));
  }
  return paper;
}

async function toolkitMountTemplatePreview(mount, area, record, signal) {
  mount.dataset.previewWorkspace = area;
  mount.dataset.previewId = record.id;
  mount.dataset.previewVisibility = String(document.hidden);
  document.addEventListener("visibilitychange", () => { mount.dataset.previewVisibility = String(document.hidden); }, {signal});
  if (area === "motion") {
    const project = record.project ? record.project(null) : aH(await (await record.create(null)).text());
    signal.throwIfAborted();
    const canvas = toolkitPreviewElement("canvas", "toolkit-preview-motion");
    const player = Vje(canvas, project, signal, 540, (time, playing) => {
      if (!playing && time >= project.duration && !document.hidden && !player.media.matches &&
          document.documentElement.dataset.motion !== "reduce" && !signal.aborted) {
        queueMicrotask(() => { if (!signal.aborted && !document.hidden) player.play(true); });
      }
    });
    mount.append(canvas);
    await player.loaded;
    signal.throwIfAborted();
    function playback() {
      if (document.hidden || player.media.matches || document.documentElement.dataset.motion === "reduce") {
        player.pause();
        player.seek(project.duration / 2);
      } else {
        player.play();
      }
    }
    player.media.addEventListener("change", playback, {signal});
    document.addEventListener("visibilitychange", playback, {signal});
    document.addEventListener("kulinna:theme", playback, {signal});
    playback();
    return;
  }
  if (area === "slides") {
    let deck;
    if (record.custom) {
      const file = await record.create(null);
      const archived = /\.pptx$/iu.test(file.name) ? (await cV(file)).deck : JSON.parse(await file.text());
      deck = Sb(archived?.deck ?? archived);
    } else deck = nje(record.id, null);
    signal.throwIfAborted();
    const frames = Array.from({length: Math.min(deck?.slides.length ?? 0, record.custom ? 12 : Infinity)}, (_, index) => {
      const slide = toolkitPreviewElement("div", "toolkit-preview-slide");
      wqe(deck, slide, index);
      return slide;
    });
    toolkitCycleTemplateFrames(mount, frames, signal);
    return;
  }

  if (record.custom && ["writer", "text", "design", "pdf"].includes(area)) {
    const file = await record.create(null);
    signal.throwIfAborted();
    const sheet = toolkitPreviewElement("div", area === "writer" ? "toolkit-writer-template-paper" : "");
    toolkitScrollTemplatePreview(mount, sheet, signal);
    await HGt({workspace: area, blob: file, filename: file.name}, sheet, signal);
    return;
  }

  if (area === "writer" || area === "invoice") {
    const file = await record.create(null);
    const data = await file.text().then(JSON.parse);
    signal.throwIfAborted();
    const sheet = area === "invoice" ? toolkitInvoicePreview(data) : toolkitPreviewElement("div", "toolkit-writer-template-paper");
    if (area === "writer") {
      if (data.content) sheet.append(fet(data.content));
      toolkitScrollTemplatePreview(mount, sheet, signal);
    } else {
      const entireInvoice = toolkitPreviewElement("div");
      const detail = toolkitPreviewElement("div");
      const detailSheet = toolkitPreviewElement("div", "toolkit-invoice-template-paper");
      const isCustomer = Boolean(data.form.recipientName);
      detailSheet.append(toolkitPreviewElement("h4", "", isCustomer ? "Rechnungsempfänger" : "Leistungen und Gesamtbetrag"));
      const correspondingSections = isCustomer ? [sheet.querySelector(".toolkit-invoice-template-summary section:last-child")] :
        [...sheet.querySelectorAll(":scope > section")].filter(section => ["Leistungen", "Rechnungsbetrag"].includes(section.querySelector("h5")?.textContent));
      for (const section of correspondingSections) if (section) detailSheet.append(section.cloneNode(true));
      toolkitCycleTemplateFrames(mount, [entireInvoice, detail], signal, 6200);
      toolkitScrollTemplatePreview(entireInvoice, sheet, signal);
      toolkitScrollTemplatePreview(detail, detailSheet, signal);
    }
    return;
  }

  if (area === "data") {
    const file = await record.create(null);
    const image = await toolkitTemplateImage(area, record);
    const chart = toolkitPreviewElement("div", "toolkit-preview-art toolkit-preview-chart");
    if (image) chart.append(toolkitPreviewImage(image));
    const grid = toolkitPreviewElement("div", "toolkit-preview-grid");
    await zGt(file, grid);
    signal.throwIfAborted();
    const table = toolkitPreviewElement("div");
    toolkitCycleTemplateFrames(mount, image ? [chart, table] : [table], signal);
    toolkitScrollTemplatePreview(table, grid, signal);
    return;
  }

  if (area === "text") {
    const file = await record.create(null);
    const source = await file.text();
    signal.throwIfAborted();
    const code = toolkitPreviewElement("div", "toolkit-preview-code");
    const output = toolkitPreviewElement("div", "toolkit-preview-output");
    toolkitCycleTemplateFrames(mount, [code, output], signal);
    toolkitScrollTemplatePreview(code, toolkitPreviewElement("pre", "", source.slice(0, 10000)), signal);
    const mode = /\.html?$/iu.test(file.name) ? "html" : /\.md$/iu.test(file.name) ? "markdown" : /\.tex$/iu.test(file.name) ? "latex" : "";
    if (mode === "latex") {
      toolkitScrollTemplatePreview(output, toolkitLatexTemplateOutput(source), signal);
      return;
    }
    if (!mode) {
      output.append(toolkitPreviewElement("pre", "", source.slice(0, 2000)));
      return;
    }
    const frame = toolkitPreviewElement("iframe");
    frame.title = "Ausgabe der Vorlage";
    frame.setAttribute("sandbox", "");
    frame.tabIndex = -1;
    const csp = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:">';
    const {markup} = V_(source, mode, () => "");
    frame.srcdoc = csp + "<style>html{scrollbar-width:none}body{overflow-wrap:anywhere;zoom:.52}</style>" + markup;
    output.append(frame);
    return;
  }

  const image = await toolkitTemplateImage(area, record);
  signal.throwIfAborted();
  if (image) toolkitScrollTemplatePreview(mount, toolkitPreviewImage(image), signal);
}

function toolkitGalleryPreview(button, area, record, signal) {
  const source = PV[area + "/" + record.id];
  const media = toolkitPreviewElement("div", "toolkit-preview-media");
  media.setAttribute("aria-hidden", "true");
  if (source) {
    const poster = toolkitPreviewImage(source);
    poster.loading = "lazy";
    media.append(poster);
  }
  if (area === "references") {
    if (source) button.append(media);
    return () => {};
  }
  button.append(media);
  let hover = false;
  let focus = false;
  let run;
  function stop() {
    run?.abort();
    run = undefined;
    media.querySelector(".toolkit-preview-active")?.remove();
  }
  function update() {
    if (!hover && !focus || signal.aborted) { stop(); return; }
    if (run) return;
    run = new AbortController();
    const {signal: previewSignal} = run;
    const layer = toolkitPreviewElement("div", "toolkit-preview-active");
    media.append(layer);
    toolkitMountTemplatePreview(layer, area, record, previewSignal).then(() => {
      if (!previewSignal.aborted) layer.dataset.previewReady = "true";
    }).catch(() => { if (!previewSignal.aborted) stop(); });
  }
  button.addEventListener("pointerenter", event => { hover = event.pointerType !== "touch"; update(); }, {signal});
  button.addEventListener("pointerleave", () => { hover = false; update(); }, {signal});
  button.addEventListener("focus", () => { focus = button.matches(":focus-visible"); update(); }, {signal});
  button.addEventListener("blur", () => { focus = false; update(); }, {signal});
  signal.addEventListener("abort", stop, {once: true});
  return stop;
}
