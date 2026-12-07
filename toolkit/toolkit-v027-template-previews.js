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
const toolkitTemplatePreviewCache = new WeakMap();
const toolkitTemplatePosterJobs = new WeakMap();
const toolkitReadyTemplatePosters = new Set();
let toolkitTemplatePosterScheduled = false;

function toolkitScheduleTemplatePoster() {
  if (toolkitTemplatePosterScheduled || !toolkitReadyTemplatePosters.size) return;
  toolkitTemplatePosterScheduled = true;
  requestAnimationFrame(() => {
    const renderNext = async () => {
      try {
        const poster = toolkitReadyTemplatePosters.values().next().value;
        if (poster) {
          toolkitReadyTemplatePosters.delete(poster);
          toolkitTemplatePosterObserver.unobserve(poster);
          const render = toolkitTemplatePosterJobs.get(poster);
          toolkitTemplatePosterJobs.delete(poster);
          await render?.();
        }
      } finally {
        toolkitTemplatePosterScheduled = false;
        toolkitScheduleTemplatePoster();
      }
    };
    if (typeof requestIdleCallback === "function") requestIdleCallback(renderNext, {timeout: 220});
    else setTimeout(renderNext, 0);
  });
}

const toolkitTemplatePosterObserver = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (isIntersecting && toolkitTemplatePosterJobs.has(target)) toolkitReadyTemplatePosters.add(target);
    else toolkitReadyTemplatePosters.delete(target);
  }
  toolkitScheduleTemplatePoster();
});
const toolkitTemplateScrollSpeed = 1.15;

function toolkitTemplateAsset(record, key, build) {
  if (record.custom) return Promise.resolve().then(build);
  if (!toolkitTemplatePreviewCache.has(record)) toolkitTemplatePreviewCache.set(record, new Map());
  const assets = toolkitTemplatePreviewCache.get(record);
  if (!assets.has(key)) {
    const promise = Promise.resolve().then(build).catch(error => {
      assets.delete(key);
      throw error;
    });
    assets.set(key, promise);
  }
  return assets.get(key);
}

function toolkitSetTemplateWorkspace(node, area) {
  if (area) node.dataset.previewWorkspace = area;
  else delete node.dataset.previewWorkspace;
}

function toolkitDataTemplateStandard(profile) {
  return Xr(profile) ?? Xr({name: "Data", basis: "neutral", colors: ["#04dea6", "#0c7ffb", "#00705a", "#a7f2dd", "#7d67fc", "#e5f7f1", "#0f1728", "#f8fafb"],
    bodyFont: "Inter", headingFont: "Inter", subtitleFont: "Inter", bodySize: 10});
}

function toolkitWriterTemplatePresentation(options, profile) {
  const selected = Xr(profile);
  const saved = Xr(options.standard);
  if (!selected && (saved || options.useDocumentStyle || options.profile && options.profile !== "standard")) {
    return {...options, standard: saved};
  }
  const standard = selected ?? N4("kulinna");
  return {...options, standard, useDocumentStyle: false,
    ...standard.writerMargins && {margins: standard.writerMargins}};
}

const toolkitNativeWriterTemplate = /\.(?:kwrite|kulinna)$/iu;

async function toolkitWriterTemplateFile(file) {
  if (!toolkitNativeWriterTemplate.test(file.name)) return file;
  const document = JSON.parse((await oh(file)).text);
  if (document?.format !== "kulinna-writer" || document.version !== 1) return file;
  const options = document.presentation ?? {};
  const presentation = toolkitWriterTemplatePresentation(options);
  if (options.standard || !presentation.standard) return file;
  return new File([JSON.stringify({...document, presentation})], file.name,
    {type: file.type || "application/json", lastModified: file.lastModified});
}

async function toolkitWriterTemplatePage(file) {
  const {content, settings: saved} = await SG(file);
  const settings = toolkitNativeWriterTemplate.test(file.name) ? toolkitWriterTemplatePresentation(saved) : saved;
  const [width, height] = wf(settings);
  const {top, right, bottom, left} = h1(settings);
  const unit = mm => mm * 100 / width + "cqi";
  const sheet = toolkitPreviewElement("div", "toolkit-writer-template-paper");
  sheet.style.padding = [top, right, bottom, left].map(unit).join(" ");
  for (const [property, value] of Object.entries(z7(settings))) sheet.style.setProperty(property, value);
  sheet.style.setProperty("--writer-preview-point", unit(25.4 / 72));
  sheet.style.setProperty("--writer-preview-size", unit(ig(settings).size * 25.4 / 72));
  if (typeof content === "string") {
    const template = document.createElement("template");
    template.innerHTML = content;
    for (const link of template.content.querySelectorAll("a[href]")) link.removeAttribute("href");
    sheet.append(template.content);
  } else {
    const pages = [[]];
    for (const node of content.content ?? []) {
      if (node.type === "pageBreak") pages.push([]);
      else pages.at(-1).push(node);
    }
    if (pages.length > 1) {
      const sheets = toolkitPreviewElement("div", "toolkit-preview-writer-pages");
      for (const page of pages) {
        const paper = sheet.cloneNode();
        paper.style.minBlockSize = unit(height);
        paper.append(fet({...content, content: page}, true));
        sheets.append(paper);
      }
      return sheets;
    }
    sheet.append(fet(content, true));
  }
  return sheet;
}

async function toolkitWriterTemplateContent(record, profile = null) {
  if (profile) return toolkitWriterTemplatePage(await record.create(profile));
  const page = await toolkitTemplateAsset(record, "writer-page", async () =>
    toolkitWriterTemplatePage(await record.create(null)));
  return page.cloneNode(true);
}

async function toolkitTemplateDataGrid(record) {
  const grid = await toolkitTemplateAsset(record, "data-grid", async () => {
    const node = toolkitPreviewElement("div", "toolkit-preview-grid");
    await zGt(await record.create(null), node, true);
    return node;
  });
  return grid.cloneNode(true);
}

function toolkitWriterPreviewMark(mark) {
  if (mark.type === "highlight") {
    const node = toolkitPreviewElement("mark");
    node.style.backgroundColor = Au(mark.attrs?.color) || "#fff1c1";
    return node;
  }
  if (mark.type === "link") return toolkitPreviewElement("span", "toolkit-preview-writer-link");
  if (["subscript", "superscript", "code"].includes(mark.type)) {
    return toolkitPreviewElement({subscript: "sub", superscript: "sup", code: "code"}[mark.type]);
  }
  if (mark.type !== "textStyle") return null;
  const node = toolkitPreviewElement("span");
  const ink = Au(mark.attrs?.color);
  const family = a5(mark.attrs?.fontFamily);
  const size = s5(mark.attrs?.fontSize);
  if (ink) node.style.color = ink;
  if (family) node.style.fontFamily = JSON.stringify(family);
  if (size) node.style.fontSize = `calc(var(--writer-preview-point) * ${parseFloat(size)})`;
  return node;
}

function toolkitTemplateImage(area, record) {
  if (area === "pdf") return toolkitPdfTemplateCover(record, null, 0).then(page => page.source);
  if (!record.preview) return Promise.resolve(["slides", "design", "motion", "invoice"].includes(area)
    ? null : PV[area + "/" + record.id] ?? null);
  return toolkitTemplateAsset(record, "cover-image", () => record.preview(null));
}

function toolkitCycleTemplateFrames(mount, frames, signal, interval = 2150) {
  const stack = toolkitPreviewElement("div", "toolkit-preview-stack");
  const slots = frames.map((entry, index) => {
    const frame = typeof entry === "function" ? toolkitPreviewElement("div") : entry;
    frame.classList.add("toolkit-preview-frame");
    frame.dataset.previewCurrent = String(index === 0);
    stack.append(frame);
    return frame;
  });
  const draw = index => {
    if (typeof frames[index] === "function" && !slots[index].firstChild) frames[index](slots[index]);
  };
  draw(0);
  mount.append(stack);
  if (frames.length < 2) return;
  let index = 0;
  let timer;
  function schedule() {
    clearInterval(timer);
    if (signal.aborted || document.hidden || toolkitPreviewReducedMotion.matches || document.documentElement.dataset.motion === "reduce") return;
    timer = setInterval(() => {
      slots[index].dataset.previewCurrent = "false";
      index = (index + 1) % frames.length;
      draw(index);
      slots[index].dataset.previewCurrent = "true";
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
    const duration = Math.max(6, Math.min(20, 6 + travel * .05)) / toolkitTemplateScrollSpeed;
    sheet.style.setProperty("--preview-duration", duration + "s");
    sheet.style.setProperty("--preview-start-offset", -.09 * duration + "s");
    sheet.dataset.previewScrollable = String(travel > 3);
  }
  const resize = new ResizeObserver(measure);
  resize.observe(frame);
  resize.observe(sheet);
  signal.addEventListener("abort", () => resize.disconnect(), {once: true});
  measure();
}

function toolkitInvoiceTemplateFormWithLayout(kind) {
  const form = toolkitInvoiceTemplateForm(kind);
  const layout = toolkitInvoiceDefaultEditorialLayout({accent: "#ffcf46", density: kind === "customer" ? "compact" : "normal"});
  const rule = {id: "template-header-rule", type: "rule", x: 38, y: 87, width: 519, height: 3, color: "#ffcf46"};
  form.invoiceLayout = toolkitInvoiceLayout({...layout, editorial: {...layout.editorial, decorations: [rule]}});
  return form;
}

function toolkitInvoiceTemplateSample(kind) {
  const form = toolkitInvoiceTemplateFormWithLayout(kind);
  return {
    ...form, issuerName: "Atelier Westkai GmbH", issuerAddress: "Hafenweg 12\n39104 Magdeburg",
    taxNumber: "DE123456789", recipientName: form.recipientName || "Kulturforum Lindenau",
    recipientAddress: form.recipientAddress || "Marktstraße 7\n04177 Leipzig",
    service: "2.–15. Dezember 2026", due: toolkitInvoiceDueAfter(14),
    items: kind === "customer" ? [{description: "Satz und Korrektur", quantity: "4", unit: "Std.", price: "70,00", rate: "19"}] : form.items,
  };
}

async function toolkitInvoiceTemplateDocumentImage(form, signal) {
  signal?.throwIfAborted();
  const {title, sections} = toolkitInvoicePreviewInput(form);
  const pdf = await toolkitInvoicePdf(title, sections, {watermarked: false});
  signal?.throwIfAborted();
  const reader = new Tc();
  const onAbort = () => reader.close();
  signal?.addEventListener("abort", onAbort, {once: true});
  try {
    await reader.open(pdf);
    signal?.throwIfAborted();
    const canvas = await reader.renderRegion(1, {x: 0, y: 0, w: 1, h: 1}, 720);
    const image = canvas.toDataURL("image/png");
    canvas.width = canvas.height = 0;
    return image;
  } finally {
    signal?.removeEventListener("abort", onAbort);
    reader.close();
  }
}

async function toolkitCleanTemplatePdf(blob) {
  const pdf = await $o.load(await blob.arrayBuffer(), {updateMetadata: false});
  const removed = pdf.getPages().map(page => ATt(page).length).some(Boolean);
  return removed ? new Blob([await pdf.save()], {type: "application/pdf"}) : blob;
}

async function toolkitTemplateSourceList(record) {
  const list = await toolkitTemplateAsset(record, "sources-list", () => toolkitBuildTemplateSourceList(record));
  return list.cloneNode(true);
}

async function toolkitBuildTemplateSourceList(record) {
  const file = await record.create(null);
  const entries = JSON.parse(await file.text());
  const list = toolkitPreviewElement("ul", "toolkit-preview-sources");
  for (const entry of entries) {
    const row = toolkitPreviewElement("li");
    row.append(toolkitPreviewElement("strong", "", entry.title));
    const author = entry.author?.map(person => person.literal || person.family).filter(Boolean).join(", ");
    if (author) row.append(toolkitPreviewElement("span", "", author));
    list.append(row);
  }
  return list;
}

function toolkitTemplateDeck(record) {
  return toolkitTemplateAsset(record, "slides-deck", () => nje(record.id, null));
}

async function toolkitPdfTemplateCover(record, profile, index) {
  async function render() {
    const file = profile ? await record.create(profile)
      : await toolkitTemplateAsset(record, "pdf-file", () => record.create(null));
    const reader = new Tc();
    try {
      const count = await reader.open(file);
      const canvas = await reader.renderRegion(index + 1, {x: 0, y: 0, w: 1, h: 1}, 680);
      const source = canvas.toDataURL("image/png");
      canvas.width = canvas.height = 0;
      return {source, count};
    } finally { reader.close(); }
  }
  if (profile) return render();
  return toolkitTemplateAsset(record, "pdf-page-" + index, render);
}

function toolkitMountTemplatePoster(mount, area, record, signal, lazy = true) {
  toolkitSetTemplateWorkspace(mount, area);
  const dynamic = area !== "text";
  if (!dynamic) {
    const source = PV[area + "/" + record.id];
    if (source) {
      const poster = toolkitPreviewImage(source);
      if (lazy) poster.loading = "lazy";
      mount.append(poster);
    }
    return;
  }
  if (record.custom || signal.aborted) return;
  const poster = toolkitPreviewElement("div", "toolkit-preview-poster");
  mount.append(poster);
  async function render() {
    if (signal.aborted) return;
    try {
      if (area === "slides") {
        const slide = await toolkitTemplateAsset(record, "slides-cover-deck", () => {
          const template = Sz.find(template => template.id === record.id);
          return template ? Cz({...template, slides: [template.slides[0]]}, null) : null;
        });
        if (signal.aborted) return;
        poster.classList.add("toolkit-preview-slide");
        wqe(slide, poster, 0, false);
      } else if (area === "writer") {
        const sheet = await toolkitWriterTemplateContent(record);
        if (!signal.aborted) poster.append(sheet);
      } else if (area === "data") {
        const grid = await toolkitTemplateDataGrid(record);
        if (!signal.aborted) poster.append(grid);
      } else if (area === "references") {
        const list = await toolkitTemplateSourceList(record);
        if (!signal.aborted) poster.append(list);
      } else {
        const source = await toolkitTemplateImage(area, record);
        if (source && !signal.aborted) poster.append(toolkitPreviewImage(source));
      }
    } catch { /* The template can still be opened when its thumbnail cannot render. */ }
  }
  if (lazy) {
    toolkitTemplatePosterJobs.set(poster, render);
    toolkitTemplatePosterObserver.observe(poster);
    signal.addEventListener("abort", () => {
      toolkitTemplatePosterObserver.unobserve(poster);
      toolkitTemplatePosterJobs.delete(poster);
      toolkitReadyTemplatePosters.delete(poster);
    }, {once: true});
  } else void render();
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
  toolkitSetTemplateWorkspace(mount, area);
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
    } else deck = await toolkitTemplateDeck(record);
    signal.throwIfAborted();
    const frames = Array.from({length: Math.min(deck?.slides.length ?? 0, record.custom ? 12 : Infinity)}, (_, index) => frame => {
      frame.classList.add("toolkit-preview-slide");
      wqe(deck, frame, index, false);
    });
    toolkitCycleTemplateFrames(mount, frames, signal);
    return;
  }

  if (record.custom && ["text", "design", "pdf"].includes(area)) {
    const file = await record.create(null);
    signal.throwIfAborted();
    const sheet = toolkitPreviewElement("div");
    toolkitScrollTemplatePreview(mount, sheet, signal);
    await HGt({workspace: area, blob: file, filename: file.name}, sheet, signal, true);
    return;
  }

  if (area === "invoice") {
    const source = record.custom ? await toolkitInvoiceTemplateDocumentImage(JSON.parse(await (await record.create(null)).text()).form, signal)
      : await toolkitTemplateImage(area, record);
    signal.throwIfAborted();
    if (source) {
      const paper = toolkitPreviewElement("div", "toolkit-invoice-template-paper");
      paper.append(toolkitPreviewImage(source));
      toolkitScrollTemplatePreview(mount, paper, signal);
    }
    return;
  }

  if (area === "writer") {
    const sheet = await toolkitWriterTemplateContent(record);
    signal.throwIfAborted();
    toolkitScrollTemplatePreview(mount, sheet, signal);
    return;
  }

  if (area === "data") {
    const [image, grid] = await Promise.all([toolkitTemplateImage(area, record), toolkitTemplateDataGrid(record)]);
    const chart = toolkitPreviewElement("div", "toolkit-preview-art toolkit-preview-chart");
    if (image) chart.append(toolkitPreviewImage(image));
    signal.throwIfAborted();
    const table = toolkitPreviewElement("div");
    toolkitCycleTemplateFrames(mount, image ? [chart, table] : [table], signal);
    toolkitScrollTemplatePreview(table, grid, signal);
    return;
  }

  if (area === "pdf") {
    const {source, count} = await toolkitPdfTemplateCover(record, null, 0);
    signal.throwIfAborted();
    const pages = toolkitPreviewElement("div", "toolkit-preview-pdf-pages");
    pages.append(toolkitPreviewImage(source));
    toolkitScrollTemplatePreview(mount, pages, signal);
    async function appendPages() {
      for (let index = 1; index < count && !signal.aborted; index++) {
        const page = await toolkitPdfTemplateCover(record, null, index);
        if (!signal.aborted) pages.append(toolkitPreviewImage(page.source));
      }
    }
    if (count > 1) void appendPages().catch(() => {});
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
  toolkitSetTemplateWorkspace(button, area);
  const media = toolkitPreviewElement("div", "toolkit-preview-media");
  media.setAttribute("aria-hidden", "true");
  button.append(media);
  toolkitMountTemplatePoster(media, area, record, signal);
  if (area === "references") return () => {};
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
