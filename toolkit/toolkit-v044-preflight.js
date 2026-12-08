const toolkitExportChecks = new Map();

function toolkitRegisterExportPreflight(workspace, check) {
  toolkitExportChecks.set(workspace, check);
}

function toolkitExportIssue(code, title, detail, location, jump, severity = "advisory") {
  return {code, severity, title, detail, location, jump};
}

async function toolkitExportPreflight({workspace = document.body.dataset.activeWorkspace, documentId, format, options = {}} = {}) {
  const check = toolkitExportChecks.get(workspace);
  if (!check) return {status: "unavailable", issues: []};
  try {
    const issues = await check({documentId, format, options});
    if (issues == null) return {status: "unavailable", issues: []};
    const status = issues.some(issue => issue.severity === "blocker") ? "blocked" : issues.length ? "advisory" : "clear";
    return {status, issues};
  } catch {
    return {status: "unavailable", issues: []};
  }
}

function toolkitPreflightFocus(target) {
  if (!(target instanceof HTMLElement) || !target.isConnected) return false;
  for (let details = target.closest("details"); details; details = details.parentElement?.closest("details")) details.open = true;
  if (!target.matches("button, [tabindex], input, select, textarea, a[href], [contenteditable=true]")) target.tabIndex = -1;
  target.scrollIntoView({block: "center", inline: "nearest"});
  target.focus({preventScroll: true});
  return true;
}

function toolkitPreflightShort(text, maximum = 52) {
  const value = String(text ?? "").trim().replace(/\s+/gu, " ");
  return value.length > maximum ? value.slice(0, maximum - 1) + "…" : value;
}

function toolkitWriterPreflight({documentId, format}) {
  const current = De;
  if (!current?.editor || current.editor.isDestroyed || documentId && documentId !== current.documentId || format === "txt") return null;
  const {editor} = current;
  const {doc} = editor.state;
  const targets = new Set();
  const links = [];
  const pictures = [];
  let heading = 0;
  editor.view.dom.querySelectorAll("[id], a[name]").forEach(node => {
    if (node.id) targets.add(node.id);
    if (node.matches("a[name]")) targets.add(node.getAttribute("name"));
  });
  doc.descendants((node, at) => {
    if (node.type.name === "heading" && node.textContent.trim()) targets.add("kulinna-heading-" + ++heading);
    if (node.type.name === "image") pictures.push({node, at});
    if (node.isText) for (const mark of node.marks) {
      const href = mark.attrs.href;
      if (mark.type.name !== "link" || typeof href !== "string" || !href.startsWith("#") || href.length < 2) continue;
      const previous = links.at(-1);
      if (previous?.href === href && previous.end === at) {
        previous.end += node.nodeSize;
        previous.text += node.text;
      } else links.push({href, at, end: at + node.nodeSize, text: node.text});
    }
  });
  const result = [];
  const jump = (at, image = false) => () => {
    if (De !== current || editor.isDestroyed || editor.state.doc !== doc) return false;
    const selected = image ? editor.commands.setNodeSelection(at) : editor.commands.setTextSelection(at);
    if (!selected) return false;
    editor.view.focus();
    editor.view.dispatch(editor.state.tr.scrollIntoView());
    return true;
  };
  for (const {node, at} of pictures) {
    const {src, placeholder, alt} = node.attrs;
    const root = editor.view.nodeDOM(at);
    const image = root instanceof HTMLImageElement ? root : root?.querySelector?.("img");
    const location = toolkitPreflightShort(alt) || "Bild im Dokument";
    if (placeholder) {
      result.push(toolkitExportIssue("writer-placeholder", "Bildrahmen leer", "Füge ein Bild ein, wenn der Rahmen im Export gefüllt sein soll.", location, jump(at, true)));
    } else if (typeof src !== "string" || !src.trim() || image?.getAttribute("src") && image.complete && !image.naturalWidth) {
      result.push(toolkitExportIssue("writer-image", "Bild nicht verfügbar", "Setze das Bild an dieser Stelle neu ein.", location, jump(at, true)));
    }
  }
  for (const {href, at, text} of links) {
    let destination = href.slice(1);
    try { destination = decodeURIComponent(destination); } catch {}
    if (!targets.has(destination)) result.push(toolkitExportIssue("writer-link", "Internes Linkziel fehlt",
      "Prüfe das Ziel „" + toolkitPreflightShort(href, 95) + "“ und aktualisiere den Link.", toolkitPreflightShort(text) || "Link im Dokument", jump(at)));
  }
  return result;
}

function toolkitPresentPreflight({documentId, format}) {
  if (!ze || !rh || documentId && documentId !== zi) return null;
  const id = zi;
  const deck = ze;
  const [width, height] = Xh[deck.aspect];
  const scratch = document.createElement("div");
  scratch.className = "slide-surface toolkit-export-slide-measure";
  scratch.setAttribute("aria-hidden", "true");
  scratch.inert = true;
  scratch.style.width = width + "px";
  scratch.style.height = height + "px";
  const result = [];
  if (!deck.slides.length) return [toolkitExportIssue("present-no-slides", "Keine Folie vorhanden",
    "Erstelle eine Folie, bevor du exportierst.", "Präsentation", undefined, "blocker")];
  const select = (slideId, objectId) => () => {
    if (zi !== id) return false;
    const index = ze.slides.findIndex(slide => slide.id === slideId);
    if (index < 0 || !ze.slides[index].objects.some(item => item.id === objectId)) return false;
    document.querySelectorAll("#slides-thumbnails .slide-thumb")[index]?.click();
    $O(objectId);
    return toolkitPreflightFocus(document.getElementById("slides-stage"));
  };
  document.body.append(scratch);
  try {
    for (const [index, slide] of deck.slides.entries()) {
      // Graphic text fits itself. Plain text uses the same fixed-size frame as Present.
      const objects = slide.objects.filter(object => object.type === "text" && object.text.trim() && object.opacity !== 0);
      if (!objects.length) continue;
      ih(scratch, {...slide, objects, footer: null, motion: {...slide.motion, shader: "none"}}, null, false, false, deck.aspect, undefined, deck, false);
      for (const object of objects) {
        const content = scratch.querySelector(`[data-id="${CSS.escape(object.id)}"] > .slide-content`);
        if (!content?.clientHeight || !content.clientWidth ||
            content.scrollHeight <= content.clientHeight + 1 && content.scrollWidth <= content.clientWidth + 1) continue;
        result.push(toolkitExportIssue("present-text-overflow", "Text passt nicht in den Rahmen",
          "Vergrößere den Textrahmen oder passe Text und Schriftgröße an.",
          "Folie " + (index + 1) + " · " + (toolkitPreflightShort(object.name || object.text) || "Textrahmen"),
          select(slide.id, object.id)));
      }
    }
  } finally { scratch.remove(); }
  if (format === "pptx" && deck.slides.some(slide => slide.objects.some(object => object.entrance.preset !== "none"))) {
    result.push(toolkitExportIssue("present-pptx-entrance", "Objektanimationen fehlen in PowerPoint",
      "Wähle das Present-Format, wenn die Objektanimationen erhalten bleiben sollen.", "PowerPoint-Export"));
  }
  return result;
}

const toolkitExportFormulaMarkers = new Set(["#BEZUG!", "#BLATT!", "#DIV/0!", "#FEHLER!", "#LIMIT!", "#NAME?", "#NV", "#WERT!", "#ZAHL!", "#ZIRKEL!"]);

function toolkitDataPreflight({documentId, format}) {
  if (!ve || documentId && documentId !== ve.id || !["xlsx", "csv"].includes(format)) return null;
  const sheet = ve;
  const calculate = Hc(sheet);
  const result = [];
  for (const [key, raw] of sheet.cells) {
    if (!raw.startsWith("=")) continue;
    const row = Math.floor(key / 80);
    const column = key % 80;
    const value = calculate(row, column);
    if (!toolkitExportFormulaMarkers.has(value)) continue;
    const address = Ma(row, column);
    result.push(toolkitExportIssue("data-formula-value", "Formelwert prüfen",
      "Die Zelle zeigt „" + value + "“. Prüfe die Formel, falls der Wert unbeabsichtigt ist.", address, () => {
        if (ve !== sheet) return false;
        L1(row, column);
        return toolkitPreflightFocus(document.getElementById("data-scroll"));
      }));
  }
  return result;
}

toolkitRegisterExportPreflight("writer", toolkitWriterPreflight);
toolkitRegisterExportPreflight("slides", toolkitPresentPreflight);
toolkitRegisterExportPreflight("data", toolkitDataPreflight);

function toolkitExportReport(request) {
  let inputs;
  let result;
  return function check(options) {
    const key = JSON.stringify(Object.fromEntries(Object.entries(options).filter(([field]) => field !== "title")));
    if (key !== inputs || !result) {
      inputs = key;
      result = toolkitExportPreflight({...request, format: options.format, options});
    }
    return result;
  };
}

function toolkitMountExportCheck(dialog, check, workspace) {
  if (!toolkitExportChecks.has(workspace)) return;
  const form = dialog.querySelector("form");
  const submit = form.querySelector('button[type="submit"]');
  const controls = form.querySelector(".dialog-actions");
  const section = Po("details", "", "toolkit-export-check");
  section.open = true;
  const heading = Po("summary");
  heading.append(kv("clipboard-check"), Po("span", "Export-Check"));
  const status = Po("p", "", "toolkit-export-check-status");
  status.setAttribute("role", "status");
  const results = Po("ul", "", "toolkit-export-check-results");
  section.append(heading, status, results);
  controls.before(section);
  let generation = 0;

  async function render() {
    const revision = ++generation;
    section.dataset.checkState = "checking";
    submit.disabled = true;
    status.textContent = "Datei wird geprüft …";
    results.replaceChildren();
    const report = await check(Object.fromEntries(new FormData(form)));
    if (revision !== generation || !section.isConnected) return;
    section.dataset.checkState = report.status;
    submit.disabled = report.status === "blocked";
    status.textContent = {
      clear: "Keine Auffälligkeiten in den geprüften Bereichen.",
      advisory: workspace === "invoice" ? "Der Entwurf bleibt exportierbar. Fehlende Angaben sind im Export rot markiert."
        : "Hinweise für diesen Export",
      blocked: "Behebe die folgenden Probleme, um zu exportieren.",
      unavailable: "Für diese Auswahl ist keine automatische Prüfung verfügbar.",
    }[report.status];
    results.replaceChildren(...report.issues.map(issue => {
      const row = Po("li");
      row.dataset.severity = issue.severity;
      const info = Po("div");
      info.append(Po("strong", issue.title));
      if (issue.location) info.append(Po("small", issue.location));
      if (issue.detail) info.append(Po("p", issue.detail));
      row.append(kv(issue.severity === "blocker" ? "circle-alert" : "triangle-alert"), info);
      if (issue.jump) {
        const jump = Po("button", "", "toolkit-icon-only");
        jump.type = "button";
        jump.title = "Zur Fundstelle";
        jump.setAttribute("aria-label", "Zur Fundstelle · " + (issue.location || issue.title));
        jump.append(kv("arrow-up-right"));
        jump.addEventListener("click", () => {
          dialog.close();
          requestAnimationFrame(() => {
            try { if (issue.jump()) return; } catch {}
            vhe("Die Fundstelle ist nicht mehr verfügbar.");
          });
        });
        row.append(jump);
      }
      return row;
    }));
    results.hidden = !results.childElementCount;
  }
  const changed = event => { if (event.target.name !== "title") void render(); };
  form.addEventListener("change", changed);
  void render();
  return () => { generation++; form.removeEventListener("change", changed); };
}
