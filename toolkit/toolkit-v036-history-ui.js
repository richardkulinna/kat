function toolkitVersionPreferences(panel) {
  const autosave = toolkitDiscreteSetting(va("toolkit-auto-save"));
  const interval = va("toolkit-backup-interval");
  const retention = va("toolkit-backup-retention");
  const values = () => ({autosave: autosave.value === "on", interval: +interval.value, retention: +retention.value});
  let original;
  function read() {
    original = toolkitDocumentVersions.settings();
    autosave.set(original.autosave ? "on" : "off");
    interval.value = original.interval;
    retention.value = original.retention;
  }
  panel.addEventListener("kulinna:settings-open", read);
  return {
    changed: () => original && Object.entries(values()).some(([key, value]) => value !== original[key]),
    async save() {
      if (!this.changed()) return;
      await toolkitDocumentVersions.configure(values());
      read();
    },
  };
}

function toolkitVersionActiveDocument() {
  if (document.body.dataset.overview || !va("toolkit-preferences").hidden) return null;
  const workspace = document.body.dataset.activeWorkspace;
  const record = workspace === "references" ? Ah() : Ls[workspace]?.documents().find(item => item.active);
  if (!record?.id || !toolkitDocumentVersions.supports(workspace, record.id)) return null;
  return {workspace, id: record.id, title: record.title || record.csl?.title || "Dokument"};
}

async function toolkitSaveManualVersion() {
  const target = toolkitVersionActiveDocument();
  if (!target) return;
  try {
    const saved = await toolkitDocumentVersions.pin(target.workspace, target.id);
    e4(saved === true ? "Arbeitsstand im Versionsverlauf gesichert." : saved === false ?
      "Dieser Arbeitsstand steht bereits im Versionsverlauf." : "Der Arbeitsstand ist nicht mehr verfügbar.");
  } catch {
    e4("Der Arbeitsstand konnte nicht gesichert werden.");
  }
}

function toolkitVersionStructuredValue(value) {
  if (typeof value === "string" && value.length > 700) {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index++) hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
    return {length: value.length, checksum: hash >>> 0, start: value.slice(0, 100)};
  }
  if (Array.isArray(value)) return value.map(toolkitVersionStructuredValue);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, toolkitVersionStructuredValue(value[key])]));
}

function toolkitVersionContent(data, workspace) {
  const limit = 4000;
  if (workspace === "text" && typeof data !== "string") data = data.text ?? data.content ?? data.source ?? data;
  if (typeof data === "string") {
    const lines = data.split(/\r?\n/u, limit + 1);
    return {entries: lines.slice(0, limit).map(line => ({key: line, text: line.slice(0, 900) || "Leerzeile"})), limited: lines.length > limit};
  }
  if (!data || typeof data !== "object") return {entries: [], limited: false};
  const entries = [];
  let limited = false;
  const collections = {annotations: "Anmerkung", artboards: "Zeichenfläche", cells: "Zelle", items: "Position", layers: "Ebene", marks: "Markierung", objects: "Objekt", otherArtboards: "Zeichenfläche", pages: "Seite", rows: "Zeile", sheets: "Tabelle", slides: "Folie", sources: "Quelle"};
  const ignored = new Set(["id", "format", "version", "selection", "cursor", "updatedAt", "lastModified", "createdAt", "updated", "savedAt", "active", "scroll", "zoom"]);
  function add(value, text, position) {
    if (entries.length >= limit) { limited = true; return; }
    entries.push({key: JSON.stringify(toolkitVersionStructuredValue(value)), text: String(text).slice(0, 900), position});
  }
  function gather(node, label = "", depth = 0) {
    if (entries.length >= limit || depth > 16) { limited = true; return; }
    if (Array.isArray(node)) {
      for (const item of node) {
        if (label === "Zelle" && Array.isArray(item) && Number.isInteger(item[0])) {
          const row = Math.floor(item[0] / 80) + 1;
          const column = item[0] % 80 + 1;
          const coordinate = `Zeile ${row}, Spalte ${column}`;
          add([label, item[1]], `${coordinate} · ${typeof item[1] === "object" ? JSON.stringify(item[1]) : item[1]}`, coordinate);
        } else gather(item, label, depth + 1);
        if (limited) break;
      }
      return;
    }
    if (!node || typeof node !== "object") {
      if (node !== null && node !== "") {
        const binary = typeof node === "string" && node.length > 200 && (/^data:/u.test(node) || /^(?:pdf|file|raw|base64|data|bytes)$/iu.test(label) && /^[a-z\d+/]{100}/iu.test(node));
        add([label, node], binary ? `${label || "Anhang"} · Binärinhalt` : label ? `${label} · ${node}` : node);
      }
      return;
    }
    if (node.type === "doc" && Array.isArray(node.content)) {
      for (const block of node.content) {
        add(block, toolkitSpeechWriterText(block) || block.attrs?.title || block.type || "Absatz");
        if (limited) break;
      }
      return;
    }
    const fields = Object.entries(node).filter(([key, value]) => !ignored.has(key) && value !== undefined);
    const title = [node.title, node.name, node.text, node.description, node.label, node.alt].find(item => typeof item === "string" && item.trim());
    const position = typeof node.x === "number" && typeof node.y === "number" ? `${node.x},${node.y}` : undefined;
    // Keep ordered objects as units. Grouped children get their own entries so that moved slides and layers can be found.
    if ((label || node.type || node.kind) && fields.some(([key, value]) => !Object.hasOwn(collections, key) && typeof value !== "object")) {
      const own = fields.filter(([key]) => !Object.hasOwn(collections, key) && !(position && (key === "x" || key === "y")));
      const description = title || own.filter(([, value]) => ["number", "string", "boolean"].includes(typeof value))
        .slice(0, 5).map(([key, value]) => `${key} ${typeof value === "string" && value.length > 180 ? value.slice(0, 90) + " …" : value}`).join(" · ");
      add([label, Object.fromEntries(own)], [label, description].filter(Boolean).join(" · "), position);
      for (const [key, value] of fields) if (Object.hasOwn(collections, key)) gather(value, collections[key], depth + 1);
      return;
    }
    for (const [key, value] of fields) {
      const childLabel = collections[key] || (value && typeof value === "object" ? "" : key);
      gather(value, childLabel, depth + 1);
      if (limited) break;
    }
  }
  gather(data);
  return {entries, limited};
}

async function toolkitVersionPreview(file, workspace) {
  if (!file) return {entries: [], limited: false};
  if (file.size > 24 * 1024 * 1024) {
    return {entries: [], limited: true};
  }
  if (file.type === "application/pdf" || /\.pdf$/iu.test(file.name)) {
    const reader = new Tc();
    try {
      const pages = await reader.open(file);
      const entries = [];
      for (let page = 1; page <= Math.min(pages, 30); page++) {
        const text = await reader.toolkitSpeechPageText(page);
        if (text.trim()) entries.push({key: text, text: `Seite ${page} · ${text.slice(0, 900)}`});
      }
      return {entries, limited: pages > 30 || entries.length !== pages};
    } catch { return {entries: [], limited: true}; }
    finally { reader.close(); }
  }
  if (workspace === "text") {
    try {
      const {text} = await oh(file);
      if (!/\.(?:kcode|kulinnacode)$/iu.test(file.name)) return toolkitVersionContent(text, workspace);
      const project = JSON.parse(text);
      if (project?.type !== "kulinna-code" || !Array.isArray(project.files)) return toolkitVersionContent(text, workspace);
      const entries = [];
      let limited = false;
      for (const item of project.files) {
        const remaining = 4000 - entries.length;
        if (!remaining) { limited = true; break; }
        const path = String(item.path ?? "Datei").slice(0, 300);
        const decoded = await oh(new File([dTt(item.data)], path));
        const preview = toolkitVersionContent(decoded.text, workspace);
        limited ||= preview.limited || preview.entries.length > remaining;
        for (const line of preview.entries.slice(0, remaining)) entries.push({key: `${path}\0${line.key}`, text: `${path} · ${line.text}`});
      }
      return {entries, limited};
    } catch { return {entries: [], limited: true}; }
  }
  const source = await file.text();
  if (source.trimStart().startsWith("{") || source.trimStart().startsWith("[")) {
    try { return toolkitVersionContent(JSON.parse(source), workspace); } catch {}
  }
  return toolkitVersionContent(source, workspace);
}

function toolkitVersionChanges(current, target) {
  const lookup = new Map();
  current.forEach(({key}, index) => {
    if (!lookup.has(key)) lookup.set(key, {indices: [], used: 0});
    lookup.get(key).indices.push(index);
  });
  // Match equal blocks and keep the longest sequence that preserves the original order.
  const matched = new Set();
  const previous = [];
  const tails = [];
  const pairs = target.map(({key}, index) => {
    const positions = lookup.get(key);
    const original = positions?.indices[positions.used++];
    if (original === undefined) return null;
    matched.add(original);
    let left = 0;
    let right = tails.length;
    while (left < right) {
      const middle = (left + right) >> 1;
      if (tails[middle].original < original) left = middle + 1;
      else right = middle;
    }
    previous[index] = left ? tails[left - 1].index : -1;
    return tails[left] = {original, index};
  });
  const kept = new Set();
  for (let index = tails.at(-1)?.index ?? -1; index >= 0; index = previous[index]) kept.add(index);
  const changes = current.flatMap((entry, index) => matched.has(index) ? [] : [{type: "removed", text: entry.text}]);
  target.forEach((entry, index) => {
    const pair = pairs[index];
    if (!pair) changes.push({type: "added", text: entry.text});
    else if (!kept.has(index) || entry.position !== current[pair.original].position) changes.push({type: "moved", text: entry.text});
  });
  return changes;
}

let toolkitOpenDocumentHistory;

function toolkitDocumentHistoryItem(record, anchor) {
  if (record?.nativeWindow || !toolkitDocumentVersions.supports(record?.workspace, record?.id)) return null;
  return {icon: "history", label: "Versionsverlauf", action: () => toolkitOpenDocumentHistory?.(record, anchor)};
}

function toolkitVersionHistoryUi() {
  const dialog = va("toolkit-version-dialog");
  const status = va("toolkit-version-status");
  const select = va("toolkit-version-select");
  const restore = va("toolkit-version-restore");
  const comparison = va("toolkit-version-comparison");
  const changesList = va("toolkit-version-changes");
  const selectLabel = va("toolkit-version-select-label");
  const date = new Intl.DateTimeFormat("de-DE", {dateStyle: "medium", timeStyle: "medium"});
  const symbols = {removed: "−", added: "+", moved: "↔"};
  const meaning = {removed: "Entfällt", added: "Kehrt zurück", moved: "Verschoben"};
  let scope;
  let sequence = 0;
  let current;
  let restoring = false;
  let returnFocus;
  const close = () => { if (!restoring) dialog.close(); };
  async function compare() {
    if (!scope || !select.value) return;
    const request = ++sequence;
    comparison.hidden = true;
    restore.disabled = true;
    status.textContent = "Sicherung wird verglichen …";
    try {
      const file = await toolkitDocumentVersions.read(scope.workspace, scope.id, select.value);
      if (!file) throw new Error("Die Sicherung ist nicht mehr verfügbar.");
      const target = await toolkitVersionPreview(file, scope.workspace);
      if (request !== sequence || !dialog.open) return;
      const changes = toolkitVersionChanges(current.entries, target.entries);
      const counts = {removed: 0, added: 0, moved: 0};
      for (const change of changes) counts[change.type]++;
      for (const [type, count] of Object.entries(counts)) comparison.querySelector(`[data-count="${type}"]`).textContent = count;
      changesList.replaceChildren(...changes.slice(0, 600).map(({type, text}) => {
        const row = Po("li");
        row.dataset.versionChange = type;
        const symbol = Po("span", symbols[type]);
        symbol.setAttribute("role", "img");
        symbol.setAttribute("aria-label", meaning[type]);
        row.append(symbol, Po("span", text));
        return row;
      }));
      comparison.hidden = !changes.length;
      const limited = current.limited || target.limited || changes.length > 600;
      status.textContent = limited ? "Der Vergleich zeigt die lesbaren Ausschnitte. Die Sicherung enthält das vollständige Dokument." :
        changes.length ? "Unterschiede zur geöffneten Fassung" : "Keine sichtbaren Unterschiede zur geöffneten Fassung.";
      restore.disabled = false;
    } catch (error) {
      if (request === sequence && dialog.open) status.textContent = error.message || "Die Sicherung konnte nicht gelesen werden.";
    }
  }
  toolkitOpenDocumentHistory = async (target = toolkitVersionActiveDocument(), anchor = document.activeElement) => {
    if (!target || dialog.open || !toolkitDocumentVersions.supports(target.workspace, target.id)) return;
    scope = target;
    returnFocus = anchor;
    const request = ++sequence;
    status.textContent = "Sicherungen werden geladen …";
    va("toolkit-version-document").textContent = scope.title;
    selectLabel.hidden = comparison.hidden = restore.disabled = true;
    dialog.showModal();
    va("toolkit-version-close").focus();
    try {
      const [versions, file] = await Promise.all([
        toolkitDocumentVersions.list(scope.workspace, scope.id), toolkitDocumentVersions.current(scope.workspace, scope.id),
      ]);
      const preview = await toolkitVersionPreview(file, scope.workspace);
      if (request !== sequence || !dialog.open) return;
      current = preview;
      if (!versions.length) {
        status.textContent = "Für dieses Dokument gibt es noch keine Sicherung.";
        return;
      }
      select.replaceChildren(...versions.map(version => new Option(date.format(new Date(version.created)), version.id)));
      selectLabel.hidden = false;
      await compare();
    } catch { if (request === sequence && dialog.open) status.textContent = "Der Versionsverlauf konnte nicht geladen werden."; }
  };
  select.addEventListener("change", compare);
  va("toolkit-version-close").addEventListener("click", close);
  dialog.addEventListener("cancel", event => { if (restoring) event.preventDefault(); });
  dialog.addEventListener("close", () => {
    ++sequence;
    const target = returnFocus?.isConnected && returnFocus.getClientRects().length ? returnFocus : va("toolkit-open-documents");
    target?.focus({preventScroll: true});
    returnFocus = null;
  });
  restore.addEventListener("click", async () => {
    if (!scope || restoring || !select.value) return;
    restoring = true;
    restore.disabled = select.disabled = va("toolkit-version-close").disabled = true;
    status.textContent = "Version wird wiederhergestellt …";
    try {
      const result = await toolkitDocumentVersions.restore(scope.workspace, scope.id, select.value);
      if (result === false) throw new Error("Die Version konnte nicht wiederhergestellt werden.");
      dialog.close();
      document.dispatchEvent(new CustomEvent("kulinna:status", {detail: "Version wiederhergestellt."}));
    } catch (error) {
      status.textContent = error.message || "Die Version konnte nicht wiederhergestellt werden.";
      restore.disabled = false;
    } finally { restoring = select.disabled = va("toolkit-version-close").disabled = false; }
  });
}
