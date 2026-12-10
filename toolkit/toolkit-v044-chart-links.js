const toolkitChartControls = new WeakMap();
const toolkitLegacyChartId = "legacy";
const toolkitDataSourceBases = new WeakMap();
const toolkitDataSourceWrites = new WeakMap();

function toolkitChartId(chart) {
  return xE(chart?.id) || toolkitLegacyChartId;
}

function toolkitDataSources(sources, range) {
  if (!Array.isArray(sources)) return [];
  return sources.slice(0, 160).flatMap(source => {
    const {cell, reference} = source ?? {};
    const position = typeof cell === "string" && zh(cell);
    if (!position || position.row < range.top || position.row > range.bottom ||
        position.column < range.left || position.column > range.right) return [];
    const citation = pc(reference);
    return citation.sourceId || citation.fallback?.id ? [{cell: Ma(position.row, position.column), reference: citation}] : [];
  });
}

function toolkitDataProvenance(sheet, range, revision) {
  const sources = [...(sheet.references ?? [])].flatMap(([key, reference]) => {
    const row = Math.floor(key / 80), column = key % 80;
    if (row < range.top || row > range.bottom || column < range.left || column > range.right) return [];
    return [{cell: Ma(row, column), reference: {...reference, fallback: Ei(reference)}}];
  });
  return {range: fc(range), revision, sources: toolkitDataSources(sources, range), sourceCount: sources.length};
}

function toolkitDataLinkMetadata(link, fallbackRange) {
  const range = Hh(link.range || fallbackRange || "");
  const revision = xE(link.revision);
  if (!range) return {...link.live === true && {live: true}, ...revision && {revision}};
  const sources = toolkitDataSources(link.sources, range);
  const sourceCount = Number.isSafeInteger(link.sourceCount) ? Math.min(80000, link.sourceCount) : sources.length;
  return {...link.live === true && {live: true}, ...revision && {revision},
    range: fc(range), sources, sourceCount: Math.max(sources.length, sourceCount)};
}

function toolkitChartLink(sheet) {
  return {id: sheet.linkId, kind: "chart", chartId: toolkitChartId(sheet.chart), live: true,
    ...toolkitDataProvenance(sheet, Hh(sheet.chart.range), V4.get(sheet.linkId)?.revision)};
}

function toolkitChartRegistrySnapshot(sheet, calculate) {
  if (!sheet.chart) return null;
  return {id: toolkitChartId(sheet.chart), ...AE(sheet.chart, calculate, sheet.standard),
    ...toolkitDataProvenance(sheet, Hh(sheet.chart.range))};
}

async function toolkitWriteDataSource(sheet, data, chartSnapshot) {
  const database = await Kv();
  const key = m7e(sheet.linkId);
  const {record, changed} = await new Promise((resolve, reject) => {
    const transaction = database.transaction("decks", "readwrite");
    const store = transaction.objectStore("decks");
    const request = store.get(key);
    let result, conflict = false;
    transaction.onabort = () => reject(new Error(conflict ?
      "Die Data-Quelle wurde in einem anderen Fenster geändert. Deine Änderungen bleiben im Entwurf. Speichere sie als eigene Datei." :
      transaction.error?.message || "Die Data-Quelle konnte nicht gespeichert werden."));
    transaction.oncomplete = () => resolve(result);
    request.onsuccess = () => {
      const current = request.result;
      const expected = toolkitDataSourceBases.get(sheet);
      if (current?.data === data || (!current && data == null)) {
        result = {record: current ?? null, changed: false};
        return;
      }
      if (expected ? expected.revision !== current?.revision || (!expected.revision && expected.data !== current?.data) : current) {
        conflict = true;
        transaction.abort();
        return;
      }
      const record = data == null ? null : {documentId: sheet.id, data, revision: $e(),
        ...chartSnapshot !== undefined && {chartSnapshot}};
      if (record) store.put(record, key);
      else store.delete(key);
      result = {record, changed: true};
    };
  });
  toolkitDataSourceBases.set(sheet, record ?? {});
  if (changed || V4.get(sheet.linkId)?.revision !== record?.revision || !V4.has(sheet.linkId)) {
    V4.set(sheet.linkId, record);
    WF.delete(sheet.linkId);
    g7e(sheet.linkId);
  }
  if (changed) hre?.postMessage({id: sheet.linkId});
  return record;
}

function toolkitPublishDataSource(sheet, data, chartSnapshot) {
  const pending = toolkitDataSourceWrites.get(sheet) ?? Promise.resolve();
  const result = pending.catch(() => {}).then(() => toolkitWriteDataSource(sheet, data, chartSnapshot));
  toolkitDataSourceWrites.set(sheet, result);
  return result;
}

function toolkitPrepareDataSource(sheet) {
  const source = V4.get(sheet.linkId);
  if (!toolkitDataSourceBases.has(sheet) && source?.data === eL(sheet)) toolkitDataSourceBases.set(sheet, source);
}

function toolkitSelectLinkedDataRange(range) {
  const bounds = range && Hh(range);
  if (!bounds || !ve) return;
  ve.anchor = {row: bounds.top, column: bounds.left};
  L1(bounds.bottom, bounds.right, true);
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
  return {state: "available", chart: {...chart, revision: source.revision}};
}

function toolkitRefreshLinkedData(link) {
  if (link.kind === "table") return X8(link);
  if (!link.live) return null;
  const latest = toolkitLatestLinkedChart(link);
  return latest.state === "available" ? latest.chart : null;
}

function toolkitRefreshedDataLink(link, value) {
  return qm({...link, range: value.range || link.range, sources: value.sources ?? link.sources,
    sourceCount: value.sourceCount ?? link.sourceCount,
    revision: value.revision || link.revision});
}

function toolkitSameDataLink(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function toolkitLinkSources(element, link) {
  element.replaceChildren();
  if (link.range) element.append(Po("p", "Datenbereich " + link.range));
  if (!link.sources?.length) return;
  const list = Po("ul");
  for (const {cell, reference} of link.sources) {
    const name = Ei(reference)?.title || reference.sourceId || reference.fallback?.id;
    if (name) list.append(Po("li", cell + " · " + name));
  }
  element.append(Po("h3", "Quellen aus Data"), list);
  if (link.sourceCount > link.sources.length) {
    element.append(Po("p", "Weitere Quellen findest du im verknüpften Datenbereich."));
  }
}

function toolkitOpenLinkedTable(anchor, link) {
  const dialog = Po("dialog", "", "toolkit-dialog toolkit-linked-chart-dialog");
  const title = Po("h2", "Tabellenverknüpfung");
  title.id = "toolkit-linked-table-title";
  dialog.setAttribute("aria-labelledby", title.id);
  const status = Po("p");
  status.setAttribute("role", "status");
  const sources = Po("div", "", "toolkit-linked-data-sources");
  const open = toolkitLinkedChartButton("Quelle in Data öffnen", "external-link");
  const close = toolkitLinkedChartButton("Schließen", "x");
  const actions = Po("div", "", "dialog-actions");
  actions.append(open, close);
  function update() {
    const source = V4.get(link.id);
    const statusText = !V4.has(link.id) ? toolkitLinkedChartLabels.loading : !source ?
      "Data-Quelle fehlt. Der letzte gültige Tabellenstand bleibt erhalten." :
      "Live verknüpft · Werte in Data bearbeiten";
    status.textContent = statusText;
    open.disabled = !source;
    const current = source && X8(link);
    toolkitLinkSources(sources, current ? toolkitRefreshedDataLink(link, current) : link);
  }
  const onSource = ({detail}) => { if (detail === link.id) update(); };
  Q4.addEventListener("change", onSource);
  close.onclick = () => dialog.close();
  open.onclick = () => { dialog.close(); A2(link.id, undefined, link.range); };
  dialog.addEventListener("close", () => {
    Q4.removeEventListener("change", onSource);
    dialog.remove();
    if (anchor?.isConnected) anchor.focus({preventScroll: true});
  }, {once: true});
  dialog.append(title, status, sources, actions);
  document.body.append(dialog);
  dialog.showModal();
  update();
  XF(link.id, true);
}

function toolkitGuardLinkedWriterTables(transaction) {
  if (!transaction.docChanged || transaction.getMeta("linkedDataRefresh")) return true;
  return transaction.steps.every((step, index) => {
    const doc = transaction.docs[index];
    let blocked = false;
    const inLinkedTable = (from, to) => {
      doc.nodesBetween(Math.max(0, from - 1), Math.min(doc.content.size, to + 1), (node, position) => {
        if (node.type.name !== "table" || node.attrs.dataLink?.kind !== "table") return;
        const end = position + node.nodeSize;
        if (from < end && to > position && !(from <= position && to >= end)) blocked = true;
        return false;
      });
    };
    step.getMap().forEach(inLinkedTable);
    if (!blocked && Number.isInteger(step.from) && Number.isInteger(step.to)) inLinkedTable(step.from, step.to);
    if (blocked) document.dispatchEvent(new CustomEvent("kulinna:status", {detail:
      "Die Tabelle ist live verknüpft. Bearbeite die Werte in Data oder löse die Verknüpfung."}));
    return !blocked;
  });
}

function toolkitLinkedChartStatus(target) {
  const latest = toolkitLatestLinkedChart(target.link);
  if (latest.state !== "available") return latest;
  return {...latest, state: latest.chart.src === target.src ? "current" : "newer"};
}

const toolkitLinkedChartLabels = {
  loading: "Data-Quelle wird geladen",
  missing: "Data-Quelle fehlt. Der letzte gültige Stand bleibt erhalten.",
  removed: "Das Diagramm fehlt in Data. Der letzte gültige Stand bleibt erhalten.",
  invalid: "Das Diagramm kann in Data derzeit nicht dargestellt werden. Der letzte gültige Stand bleibt erhalten.",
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
  const sources = Po("div", "", "toolkit-linked-data-sources");
  function figure(text, image) {
    const item = Po("figure");
    const raster = new Image();
    raster.alt = image.alt || "Diagramm";
    raster.src = image.src;
    item.append(raster, Po("figcaption", text));
    return item;
  }
  let current = figure("Im Dokument", target);
  preview.append(current);
  const controls = Po("div", "", "dialog-actions");
  const source = toolkitLinkedChartButton("Quelle in Data öffnen", "external-link");
  source.disabled = true;
  const cancel = toolkitLinkedChartButton("Schließen", "x");
  cancel.addEventListener("click", () => dialog.close());
  const accept = toolkitLinkedChartButton("Diagramm aktualisieren", "refresh-cw", "primary");
  accept.hidden = true;
  controls.append(source, cancel, accept);
  dialog.append(title, status, preview, sources, controls);
  document.body.append(dialog);
  dialog.showModal();
  cancel.focus();

  const {link} = target;
  let displayed;
  let busy = false;
  let replacement;
  function update() {
    const liveTarget = read() ?? target;
    const latest = toolkitLinkedChartStatus(liveTarget);
    const newer = latest.state === "newer";
    status.textContent = latest.error ? toolkitLinkedChartLabels.invalid + " " + latest.error :
      liveTarget.link.live && latest.state === "current" ? "Live verknüpft · Diagramm in Data bearbeiten" :
      toolkitLinkedChartLabels[latest.state];
    source.disabled = latest.state === "loading" || latest.state === "missing";
    accept.hidden = !newer || !!target.locked || !!target.link.live;
    accept.disabled = busy;
    const refreshedPreview = liveTarget.link.live && liveTarget.src !== current.querySelector("img").getAttribute("src");
    if (refreshedPreview) current = figure("Im Dokument", liveTarget);
    if (refreshedPreview || latest.chart?.src !== displayed?.src) {
      preview.replaceChildren(current);
      if (newer) preview.append(figure("Neuester Stand in Data", latest.chart));
    }
    displayed = latest.chart;
    toolkitLinkSources(sources, liveTarget.link);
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
  return toolkitCreateChartControl(read, chart => {
    if (!read()) return false;
    en(() => Object.assign(object, {src: chart.src, alt: chart.alt, dataLink: toolkitRefreshedDataLink(object.dataLink, chart)}));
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
  return toolkitCreateChartControl(read, chart => {
    if (!read()) return false;
    const {state, view} = editor;
    const pos = getPos();
    const node = state.doc.nodeAt(pos);
    const transaction = jo(state.tr).setNodeMarkup(pos, undefined,
      {...node.attrs, src: chart.src, alt: chart.alt, dataLink: toolkitRefreshedDataLink(node.attrs.dataLink, chart)});
    view.dispatch(transaction.setSelection(Nt.create(transaction.doc, pos)));
    return true;
  });
}
