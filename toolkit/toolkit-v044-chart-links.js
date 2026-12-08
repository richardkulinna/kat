const toolkitChartControls = new WeakMap();
const toolkitLegacyChartId = "legacy";

function toolkitChartId(chart) {
  return xE(chart?.id) || toolkitLegacyChartId;
}

function toolkitChartLink(sheet) {
  return {id: sheet.linkId, kind: "chart", chartId: toolkitChartId(sheet.chart)};
}

function toolkitChartRegistrySnapshot(sheet, calculate) {
  if (!sheet.chart) return null;
  return {id: toolkitChartId(sheet.chart), ...AE(sheet.chart, calculate, sheet.standard)};
}

function toolkitLatestLinkedChart(link) {
  if (!V4.has(link.id)) {
    XF(link.id);
    return {state: "loading"};
  }
  const source = V4.get(link.id);
  if (!source) return {state: "missing"};
  if (!("chartSnapshot" in source)) {
    const stored = Mwt(link.id, true);
    source.chartSnapshot = stored && toolkitChartRegistrySnapshot(stored.sheet, stored.calculate);
  }
  const chart = source.chartSnapshot;
  if (!chart || (link.chartId || toolkitLegacyChartId) !== chart.id) return {state: "removed"};
  if (chart.error) return {state: "invalid", error: chart.error};
  return {state: "available", chart};
}

function toolkitLinkedChartStatus(target) {
  const latest = toolkitLatestLinkedChart(target.link);
  if (latest.state !== "available") return latest;
  return {...latest, state: latest.chart.src === target.src ? "current" : "newer"};
}

const toolkitLinkedChartLabels = {
  loading: "Data-Quelle wird geladen",
  missing: "Data-Quelle nicht verfügbar",
  removed: "Das Diagramm ist in der Data-Quelle nicht mehr vorhanden",
  invalid: "Das Diagramm kann in Data derzeit nicht dargestellt werden",
  current: "Mit Data verknüpft",
  newer: "Neuer Diagrammstand in Data verfügbar",
};

function toolkitLinkedChartButton(label, icon, className = "") {
  const button = Po("button", "", className);
  button.type = "button";
  button.append(kv(icon), document.createTextNode(label));
  return button;
}

function toolkitUpdateChartControl(button) {
  if (!button.isConnected) return;
  const target = toolkitChartControls.get(button)?.read();
  const link = qm(target?.link);
  button.hidden = link?.kind !== "chart";
  if (button.hidden) return;
  const {state} = toolkitLinkedChartStatus({...target, link});
  const label = `${toolkitLinkedChartLabels[state]} · Diagrammverknüpfung öffnen`;
  if (button.dataset.chartState !== state) {
    button.dataset.chartState = state;
    button.title = label;
    button.setAttribute("aria-label", label);
    button.replaceChildren(kv(state === "newer" ? "refresh-cw" : "link"));
  }
}

function toolkitCreateChartControl(read, apply) {
  const button = toolkitLinkedChartButton("", "link", "data-link-source toolkit-linked-chart-control");
  button.dataset.toolkitLinkedChart = "";
  button.setAttribute("aria-haspopup", "dialog");
  toolkitChartControls.set(button, {read, apply});
  button.addEventListener("click", event => {
    event.stopPropagation();
    const target = read();
    if (target) toolkitPreviewLinkedChart(button, target, read, apply);
  });
  queueMicrotask(() => toolkitUpdateChartControl(button));
  return button;
}

function toolkitPreviewLinkedChart(anchor, target, read, apply) {
  if (document.getElementById("toolkit-linked-chart-dialog")) return;
  const dialog = Po("dialog", "", "toolkit-dialog toolkit-linked-chart-dialog");
  dialog.id = "toolkit-linked-chart-dialog";
  const title = Po("h2", "Diagrammverknüpfung");
  title.id = "toolkit-linked-chart-title";
  dialog.setAttribute("aria-labelledby", title.id);
  const status = Po("p", toolkitLinkedChartLabels.loading, "toolkit-linked-chart-status");
  status.setAttribute("role", "status");
  const preview = Po("div", "", "toolkit-linked-chart-previews");
  function figure(text, image) {
    const item = Po("figure");
    const raster = new Image();
    raster.alt = image.alt || "Diagramm";
    raster.src = image.src;
    item.append(raster, Po("figcaption", text));
    return item;
  }
  const current = figure("Im Dokument", target);
  preview.append(current);
  const controls = Po("div", "", "dialog-actions");
  const source = toolkitLinkedChartButton("Quelle in Data öffnen", "external-link");
  source.disabled = true;
  const cancel = toolkitLinkedChartButton("Schließen", "x");
  cancel.addEventListener("click", () => dialog.close());
  const accept = toolkitLinkedChartButton("Diagramm aktualisieren", "refresh-cw", "primary");
  accept.hidden = true;
  controls.append(source, cancel, accept);
  dialog.append(title, status, preview, controls);
  document.body.append(dialog);
  dialog.showModal();
  cancel.focus();

  const {link} = target;
  let displayed;
  let busy = false;
  let replacement;
  function update() {
    const latest = toolkitLinkedChartStatus(target);
    const newer = latest.state === "newer";
    status.textContent = latest.error || toolkitLinkedChartLabels[latest.state];
    source.disabled = latest.state === "loading" || latest.state === "missing";
    accept.hidden = !newer || !!target.locked;
    accept.disabled = busy;
    if (latest.chart?.src !== displayed?.src) {
      preview.replaceChildren(current);
      if (newer) preview.append(figure("Neuester Stand in Data", latest.chart));
    }
    displayed = latest.chart;
  }
  function onSourceChange(event) { if (event.detail === link.id) update(); }
  Q4.addEventListener("change", onSourceChange);
  dialog.addEventListener("close", () => {
    Q4.removeEventListener("change", onSourceChange);
    dialog.remove();
    (anchor.isConnected ? anchor : replacement)?.focus({preventScroll: true});
  }, {once: true});
  source.addEventListener("click", () => {
    dialog.close();
    A2(link.id, link.chartId || toolkitLegacyChartId);
  });
  accept.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    accept.disabled = true;
    const approved = displayed;
    try {
      await XF(link.id, true);
      if (!dialog.open) return;
      const latest = toolkitLatestLinkedChart(link).chart;
      if (!latest || latest.src !== approved?.src) {
        status.textContent = "Data hat sich erneut geändert. Prüfe den neuen Stand.";
        return;
      }
      const live = read();
      if (!live || live.locked || live.src !== target.src || live.link.id !== link.id || live.link.chartId !== link.chartId) {
        accept.hidden = true;
        status.textContent = "Das eingefügte Diagramm hat sich geändert. Öffne die Vorschau erneut.";
        return;
      }
      const applied = apply(latest);
      if (applied === false) return;
      if (applied instanceof HTMLElement) replacement = applied;
      dialog.close();
    } finally {
      busy = false;
      accept.disabled = false;
    }
  });
  update();
  XF(link.id, true);
}

function toolkitMountLinkedChartControls() {
  Q4.addEventListener("change", ({detail}) => {
    for (const button of document.querySelectorAll("[data-toolkit-linked-chart]")) {
      if (toolkitChartControls.get(button)?.read()?.link.id === detail) toolkitUpdateChartControl(button);
    }
  });
  window.addEventListener("focus", () => {
    const visible = [...document.querySelectorAll("[data-toolkit-linked-chart]")].filter(button => !button.closest("[hidden]"));
    const links = new Set(visible.map(button => toolkitChartControls.get(button)?.read()?.link.id).filter(Boolean));
    for (const id of links) XF(id, true);
  });
}

function toolkitPresentLinkedChart(object) {
  const read = () => yt().objects.includes(object) && object.dataLink?.kind === "chart" ?
    {link: object.dataLink, src: object.src, alt: object.alt, locked: object.locked} : null;
  return toolkitCreateChartControl(read, ({src, alt, id}) => {
    if (!read()) return false;
    en(() => Object.assign(object, {src, alt, dataLink: {...object.dataLink, chartId: id}}));
    return Xt.querySelector(`.slide-object[data-id="${object.id}"] [data-toolkit-linked-chart]`);
  });
}

function toolkitWriterLinkedChart(editor, getPos) {
  function read() {
    if (editor.isDestroyed) return null;
    const pos = getPos();
    const node = pos == null ? null : editor.state.doc.nodeAt(pos);
    return node?.type.name === "image" && qm(node.attrs.dataLink)?.kind === "chart" ?
      {link: qm(node.attrs.dataLink), src: node.attrs.src, alt: node.attrs.alt} : null;
  }
  return toolkitCreateChartControl(read, ({src, alt, id}) => {
    if (!read()) return false;
    const {state, view} = editor;
    const pos = getPos();
    const node = state.doc.nodeAt(pos);
    const transaction = jo(state.tr).setNodeMarkup(pos, undefined,
      {...node.attrs, src, alt, dataLink: {...node.attrs.dataLink, chartId: id}});
    view.dispatch(transaction.setSelection(Nt.create(transaction.doc, pos)));
    return true;
  });
}
