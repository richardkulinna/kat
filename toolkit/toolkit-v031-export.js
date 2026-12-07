let toolkitExportInFlight = false;
let toolkitPrintInFlight = false;

function toolkitExportPreferenceKey(workspace) {
  return `export.preferences.${workspace}`;
}

function toolkitExportPreference(workspace) {
  const saved = vr(toolkitExportPreferenceKey(workspace), {});
  return saved && typeof saved === "object" ? saved : {};
}

const toolkitExportHistoryKey = () => "kulinna.toolkit.export-history.v1" + toolkitIsolationChannel();

function toolkitExportHistory() {
  try {
    const records = JSON.parse(localStorage.getItem(toolkitExportHistoryKey()));
    if (Array.isArray(records)) return records.filter(item => item && typeof item.filename === "string" && Number.isFinite(item.at));
  } catch {}
  return [];
}

function toolkitRecordExport(workspace, result, format) {
  if (!result?.filename) return;
  const record = {workspace, filename: String(result.filename).slice(0, 260), format, at: Date.now()};
  if (typeof result.id === "string" && /^[a-f0-9-]{36}$/iu.test(result.id)) record.fileId = result.id;
  try { localStorage.setItem(toolkitExportHistoryKey(), JSON.stringify([record, ...toolkitExportHistory()].slice(0, 60))); } catch {}
  document.dispatchEvent(new Event("kulinna:export-history"));
}

function toolkitInstallExportHistory() {
  const trigger = document.getElementById("toolkit-export-history");
  const pane = document.getElementById("toolkit-export-history-pane");
  if (!trigger || !pane) return;
  const list = pane.querySelector("ul");
  const empty = pane.querySelector("p");
  const search = document.getElementById("home-filter");
  const appFilter = document.getElementById("home-format");
  const formatter = new Intl.DateTimeFormat("de-DE", {dateStyle: "medium", timeStyle: "short"});
  function render() {
    if (trigger.getAttribute("aria-selected") !== "true") return;
    const records = toolkitExportHistory();
    const query = search?.value.trim().toLocaleLowerCase("de") ?? "";
    const app = appFilter?.value;
    const matches = records.filter(entry => (!app || entry.workspace === app) &&
      entry.filename.toLocaleLowerCase("de").includes(query));
    empty.hidden = matches.length > 0;
    empty.textContent = records.length ? "Keine Exporte für diese Suche." : "Noch keine Dateien exportiert.";
    list.replaceChildren(...matches.map(entry => {
      const row = Po("li", "", "home-document toolkit-documents-export-row");
      const info = Po("span");
      info.append(Po("strong", entry.filename), Po("small", [$k[entry.workspace]?.name || "Toolkit", formatter.format(entry.at)].join(" · ")));
      row.append(info);
      if (eh && entry.fileId) {
        const reveal = Po("button", "", "toolkit-icon-only");
        reveal.type = "button";
        reveal.title = "Im Explorer anzeigen";
        reveal.setAttribute("aria-label", `„${entry.filename}“ im Explorer anzeigen`);
        reveal.append(kv("folder-open"));
        reveal.onclick = () => khe(entry.fileId).catch(error => vhe(error.message));
        row.append(reveal);
      }
      return row;
    }));
  }
  new MutationObserver(render).observe(trigger, {attributes: true, attributeFilter: ["aria-selected"]});
  search?.addEventListener("input", render);
  appFilter?.addEventListener("change", render);
  document.addEventListener("kulinna:export-history", render);
  window.addEventListener("storage", event => { if (event.key === toolkitExportHistoryKey()) render(); });
}

async function toolkitExportDocument({workspace = document.body.dataset.activeWorkspace, title, formats, defaultFormat, fields = [], fileId}) {
  if (toolkitExportInFlight) return null;
  toolkitExportInFlight = true;
  try {
    const formatOptions = Object.entries(formats).map(([format, spec]) => ({
      value: format, label: spec.label + " (." + format + ")",
    }));
    const saved = toolkitExportPreference(workspace);
    const preferred = [saved.format, defaultFormat, formatOptions[0]?.value].find(format => Object.hasOwn(formats, format));
    const choices = fields.map(field => {
      const last = saved.options?.[field.name];
      return field.options?.some(option => option.value === last) ? {...field, value: last} : field;
    });
    const choice = await Kt("Exportieren", [
      {name: "title", label: "Dateiname", value: title, required: true, maxLength: 180,
        prepare(input) {
          const dialog = input.closest("dialog");
          dialog.classList.add("toolkit-export-dialog");
          dialog.querySelector("[type=submit]").dataset.uiIcon = "download";
          dialog.querySelector("[data-toolkit-form-cancel]").dataset.uiIcon = "x";
        }},
      {name: "format", label: "Format", value: preferred, options: formatOptions},
      ...choices,
    ], "Exportieren");
    if (!choice || !Object.hasOwn(formats, choice.format)) return null;
    const spec = formats[choice.format];
    const content = await spec.write(choice);
    const blob = content instanceof Blob ? content : new Blob([content], {type: spec.type});
    const suffix = "." + choice.format;
    const downloadTitle = choice.title.trim();
    const filename = P8(downloadTitle.toLowerCase().endsWith(suffix.toLowerCase())
      ? downloadTitle.slice(0, -suffix.length) : downloadTitle, choice.format);
    const previousDestination = typeof saved.fileId === "string" && /^[a-f0-9-]{36}$/iu.test(saved.fileId) ? saved.fileId : undefined;
    const result = await xhe(blob, filename, eh ? "file" : "browser", previousDestination || fileId);
    if (result) {
      const options = Object.fromEntries(choices.filter(field => field.options?.some(option => option.value === choice[field.name]))
        .map(field => [field.name, choice[field.name]]));
      try { Cr(toolkitExportPreferenceKey(workspace), {format: choice.format, options, fileId: result.id}); } catch {}
      toolkitRecordExport(workspace, result, choice.format);
      vhe("„" + result.filename + (eh ? "“ exportiert." : "“ an Downloads übergeben."));
    }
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
  const result = await toolkitExportDocument({workspace: "references", title: "Kulinna-Quellen", formats,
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
  toolkitInstallExportHistory();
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
