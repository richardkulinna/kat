let toolkitExportInFlight = false;
let toolkitPrintInFlight = false;

async function toolkitExportDocument({title, formats, defaultFormat, fields = [], fileId}) {
  if (toolkitExportInFlight) return null;
  toolkitExportInFlight = true;
  try {
    const formatOptions = Object.entries(formats).map(([format, spec]) => ({
      value: format, label: spec.label + " (." + format + ")",
    }));
    const choice = await Kt("Exportieren", [
      {name: "title", label: "Dateiname", value: title, required: true, maxLength: 180,
        prepare(input) {
          const dialog = input.closest("dialog");
          dialog.classList.add("toolkit-export-dialog");
          dialog.querySelector("[type=submit]").dataset.uiIcon = "download";
          dialog.querySelector("[data-toolkit-form-cancel]").dataset.uiIcon = "x";
        }},
      {name: "format", label: "Format", value: defaultFormat ?? formatOptions[0].value, options: formatOptions},
      ...fields,
    ], "Exportieren");
    if (!choice || !Object.hasOwn(formats, choice.format)) return null;
    const spec = formats[choice.format];
    const content = await spec.write(choice);
    const blob = content instanceof Blob ? content : new Blob([content], {type: spec.type});
    const suffix = "." + choice.format;
    const downloadTitle = choice.title.trim();
    const filename = P8(downloadTitle.toLowerCase().endsWith(suffix.toLowerCase())
      ? downloadTitle.slice(0, -suffix.length) : downloadTitle, choice.format);
    const result = await xhe(blob, filename, eh ? "file" : "browser", fileId);
    if (result) vhe("„" + result.filename + (eh ? "“ exportiert." : "“ an Downloads übergeben."));
    return result && {...result, format: choice.format, options: choice};
  } catch (error) {
    vhe("Export fehlgeschlagen. " + error.message);
    return null;
  } finally {
    toolkitExportInFlight = false;
  }
}

async function toolkitEncodeMotionVideo(project) {
  pY = true;
  const button = Ye("export-video");
  button.disabled = true;
  ni("Video wird vorbereitet.");
  let last = -1;
  const progress = fraction => {
    const percent = Math.floor(fraction * 10) * 10;
    if (percent !== last) ni("Video wird gerendert · " + percent + " %");
    last = percent;
  };
  try {
    const video = await alt(project, progress);
    if (video) return video;
    const type = Rlt();
    if (!type) throw new Error("Der Browser stellt keinen passenden WebM-Encoder bereit.");
    return await frn(project, type, progress);
  } finally {
    pY = false;
    button.disabled = false;
  }
}

async function toolkitExportReferences() {
  const all = fa();
  if (!all.length) return;
  const selected = _n(vi);
  const scope = {all, visible: kye(), selected: selected ? [selected] : [], batch: Oye()};
  const previous = vr("refs.export-format", "kref");
  const formats = Object.fromEntries(Object.entries({
    bib: "BibTeX", ris: "RIS", json: "CSL-JSON", kref: "Kulinna-Bibliothek mit Anhängen und Notizen",
  }).map(([format, label]) => [format, {label, type: format === "json" || format === "kref" ? "application/json" : "text/plain;charset=utf-8",
    write: options => hEe(format, scope[options.scope]),
  }]));
  const result = await toolkitExportDocument({title: "Kulinna-Quellen", formats,
    defaultFormat: Object.hasOwn(formats, previous) ? previous : "kref",
    fields: [{name: "scope", label: "Umfang", options: [
      {value: "all", label: "Alle Quellen"},
      ...(scope.visible.length ? [{value: "visible", label: "Angezeigte Quellen (" + scope.visible.length + ")"}] : []),
      ...(selected ? [{value: "selected", label: "Geöffnete Quelle"}] : []),
      ...(scope.batch.length ? [{value: "batch", label: "Ausgewählte Quellen (" + scope.batch.length + ")"}] : []),
    ]}],
  });
  if (result) {
    Cr("refs.export-format", result.format);
    const count = scope[result.options.scope].length;
    Pr(count + (count === 1 ? " Quelle exportiert." : " Quellen exportiert."));
  }
}

function toolkitPrintContent(nodes, pageStyle, cleanup) {
  const paper = document.getElementById("print-document");
  const style = document.createElement("style");
  style.textContent = pageStyle;
  paper.replaceChildren(style, ...nodes);
  if (cleanup) window.addEventListener("afterprint", cleanup, {once: true});
  window.print();
}

function toolkitPrintText(title, text, monospaced = false) {
  const heading = document.createElement("h1");
  heading.textContent = title;
  const body = document.createElement("pre");
  body.className = "toolkit-print-text";
  body.style.fontFamily = monospaced ? "ui-monospace, monospace" : "system-ui, sans-serif";
  body.textContent = text;
  toolkitPrintContent([heading, body], `@page {size:A4; margin:18mm}
    .toolkit-print-text {color:#0F1728; font-size:10pt; line-height:1.55; white-space:pre-wrap; overflow-wrap:anywhere; tab-size:4;}
    #print-document h1 {color:#0F1728; font-family:system-ui,sans-serif; font-size:18pt;}`);
}

async function toolkitPrintPdf(blob) {
  const reader = new Tc();
  const images = [];
  const urls = [];
  const release = () => urls.forEach(url => URL.revokeObjectURL(url));
  let rules = ".toolkit-print-page{display:block;width:100%;margin:0;break-inside:avoid}.toolkit-print-page + .toolkit-print-page{break-before:page}";
  try {
    const count = await reader.open(blob);
    if (!count) throw new Error("Das PDF enthält keine druckbaren Seiten.");
    // Keep multipage jobs within a reasonable total pixel budget.
    const budget = Math.max(130000, Math.min(3000000, 48000000 / count));
    for (let page = 1; page <= count; page++) {
      const {dimensions} = await reader.pageInfo(page);
      const [width, height] = dimensions.rotation % 180
        ? [dimensions.height, dimensions.width] : [dimensions.width, dimensions.height];
      if (!(width > 0 && height > 0 && Number.isFinite(width) && Number.isFinite(height))) {
        throw new Error("Seite " + page + " hat ein ungültiges Papierformat.");
      }
      const scale = Math.min(1800 / width, 2400 / height, Math.sqrt(budget / width / height));
      const canvas = await reader.renderRegion(page, {x: 0, y: 0, w: 1, h: 1}, Math.max(1, Math.floor(width * scale)));
      const url = URL.createObjectURL(await Ilt(canvas));
      urls.push(url);
      canvas.width = canvas.height = 0;
      const image = new Image();
      image.className = "toolkit-print-page";
      image.alt = "Seite " + page;
      image.style.page = "toolkit-page-" + page;
      rules += "@page toolkit-page-" + page + "{size:" + width + "pt " + height + "pt;margin:0}";
      image.src = url;
      images.push(image);
    }
    await Promise.all(images.map(image => image.decode()));
    toolkitPrintContent(images, rules, release);
  } catch (error) {
    release();
    throw error;
  } finally {
    reader.close();
  }
}

async function toolkitRunPrint(print) {
  if (toolkitPrintInFlight) return;
  toolkitPrintInFlight = true;
  try { await print(); }
  catch (error) { vhe("Drucken fehlgeschlagen. " + error.message); }
  finally { toolkitPrintInFlight = false; }
}

function toolkitPrintCode() {
  if (nt) toolkitPrintText(yK(nt), zn.state.doc.toString(), true);
}

async function toolkitPrintMotion() {
  if (!Ue) return;
  const project = structuredClone(qt());
  const time = Ue.time;
  const canvas = document.createElement("canvas");
  await Wm(project);
  vp(canvas, project, time);
  const image = new Image();
  image.alt = project.title;
  const url = URL.createObjectURL(await Ilt(canvas));
  try {
    image.src = url;
    await image.decode();
    image.style.cssText = "display:block;width:100%;max-height:180mm;object-fit:contain;";
    toolkitPrintContent([image], "@page {size:A4 " + (canvas.width >= canvas.height ? "landscape" : "portrait") + "; margin:10mm;}", () => URL.revokeObjectURL(url));
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

async function toolkitPrintPdfProject() {
  if (!Be) return;
  const entry = {...Be, project: NY(Be.project)};
  const pdf = await H3(entry);
  await toolkitPrintPdf(new Blob([IY(pdf)], {type: "application/pdf"}));
}

function toolkitPrintReferences() {
  const sources = Oye();
  const visible = kye();
  const chosen = sources.length ? sources : visible;
  if (!chosen.length) return;
  const items = chosen.map(({id, csl, credit}) => ({sourceId: id, fallback: csl, credit, locator: ""}));
  toolkitPrintText("Literaturverzeichnis", sx(items, [], Ne("refs-preview-style").value).bibliography());
}

function toolkitInitExportPrint() {
  const independentPrintActions = {
    "motion-print": toolkitPrintMotion,
    "pdf-print": toolkitPrintPdfProject,
    "refs-print": toolkitPrintReferences,
    "text-print": toolkitPrintCode,
  };
  for (const [id, print] of Object.entries(independentPrintActions)) {
    const button = document.getElementById(id);
    button?.addEventListener("click", () => toolkitRunPrint(print));
  }
  for (const [id, sourceId] of [["text-print", "save-document"], ["refs-print", "refs-export"]]) {
    const button = document.getElementById(id);
    const source = document.getElementById(sourceId);
    if (!button || !source) continue;
    const update = () => { button.disabled = source.disabled; };
    new MutationObserver(update).observe(source, {attributes: true, attributeFilter: ["disabled"]});
    update();
  }
}
