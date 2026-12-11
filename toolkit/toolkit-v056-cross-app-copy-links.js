const toolkitCopyLinkLimit = 2000;
const toolkitCopyLinkValueLimit = 16000;
const toolkitCopyLinkPacketLimit = 512 * 1024;
const toolkitCopyLinkOfferKey = "data-range-copy";
const toolkitCopyLinkOfferLifetime = 20 * 60 * 1000;
const toolkitCopyLinkOffers = new Map();
const toolkitCopyLinkEditors = new WeakMap();
const toolkitCopyLinkTables = new WeakMap();
const toolkitCopyLinkRequests = new Map();
let toolkitCopyLinkChannel;
let toolkitCopyLinkViewKey;

function toolkitCopyLinkRangeSize(range) {
  const size = (range.bottom - range.top + 1) * (range.right - range.left + 1);
  return size > 0 && size <= toolkitCopyLinkLimit ? size : 0;
}

function toolkitCopyLinkMetadata(link, range) {
  const sync = link.copySync;
  if (!toolkitClipboardValidId(sync?.id) || !toolkitCopyLinkRangeSize(range)) return {};
  const pending = toolkitCopyLinkValidateChanges(sync.pending, range);
  const owner = xE(sync.owner);
  return {copySync: {id: sync.id, pending, ...owner && {owner}}};
}

function toolkitCopyLinkValidateChanges(changes, range) {
  if (!Array.isArray(changes) || changes.length > toolkitCopyLinkLimit) return [];
  const cells = new Map();
  let length = 0;
  for (const cell of changes) {
    if (!cell || !Number.isInteger(cell.row) || !Number.isInteger(cell.column) || cell.row < range.top || cell.row > range.bottom ||
        cell.column < range.left || cell.column > range.right || typeof cell.before !== "string" || typeof cell.value !== "string" ||
        cell.before.length > toolkitCopyLinkValueLimit || cell.value.length > toolkitCopyLinkValueLimit) continue;
    length += cell.before.length + cell.value.length;
    if (length > toolkitCopyLinkPacketLimit) break;
    cells.set(tr(cell.row, cell.column), {row: cell.row, column: cell.column, before: cell.before, value: cell.value});
  }
  return [...cells.values()];
}

function toolkitOfferCopyLink(packet, sheet, range, references) {
  if (!toolkitCopyLinkRangeSize(range) || references.length || packet.items.length !== 1 || packet.items[0].type !== "table") return;
  const rows = pre(Hc(sheet), range, sheet);
  if (rows.flat().some(value => value.length > toolkitCopyLinkValueLimit) || JSON.stringify(rows).length > toolkitCopyLinkPacketLimit) return;
  const token = $e();
  if (!toolkitClipboardValidId(token)) return;
  const offer = {token, id: sheet.linkId, owner: nb, range: fc(range), expires: Date.now() + toolkitCopyLinkOfferLifetime};
  packet.dataRangeCopy = token;
  const saved = Kye(sheet).then(() => dr([{table: "decks", key: toolkitCopyLinkOfferKey, value: offer}])).then(() => offer).catch(() => null);
  toolkitCopyLinkOffers.set(token, saved);
  if (toolkitCopyLinkOffers.size > 24) toolkitCopyLinkOffers.delete(toolkitCopyLinkOffers.keys().next().value);
  setTimeout(() => toolkitCopyLinkOffers.delete(token), toolkitCopyLinkOfferLifetime);
}

async function toolkitReadCopyLink(token) {
  if (toolkitCopyLinkOffers.has(token)) return toolkitCopyLinkOffers.get(token);
  for (const delay of [0, 40, 100, 250]) {
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    const offer = await Br("decks", toolkitCopyLinkOfferKey).catch(() => null);
    if (offer?.token === token && offer.expires > Date.now()) return offer;
  }
  return null;
}

async function toolkitPasteCopyLink(packet, event) {
  if (packet.area !== "data" || !toolkitClipboardValidId(packet.dataRangeCopy) || packet.items.length !== 1 ||
      packet.items[0].type !== "table" || (event && !event.isTrusted)) return false;
  const draft = De;
  const view = draft?.editor?.view;
  if (!view?.editable) return false;
  const target = view.state.selection;
  if (Jot(target.$from)?.link?.copySync) throw new Error("Wähle zum Einfügen einer verknüpften Tabelle einen Absatz außerhalb der Tabelle.");
  const offer = await toolkitReadCopyLink(packet.dataRangeCopy);
  if (!offer || !await XF(offer.id, true)) return false;
  if (De !== draft || view.isDestroyed || !view.state.selection.eq(target)) throw new Error("Die Einfügeposition hat sich geändert.");
  const link = qm({id: offer.id, kind: "table", range: offer.range, live: true, copySync: {id: $e(), owner: offer.owner}});
  const current = link && X8(link);
  if (!current?.rows) return false;
  Wen(draft.documentId, {kind: "table", rows: current.rows, header: packet.items[0].header, link: toolkitRefreshedDataLink(link, current)});
  return true;
}

function toolkitWriterCopyLinkTables(doc) {
  const cached = toolkitCopyLinkTables.get(doc);
  if (cached) return cached;
  const tables = new Map();
  doc.descendants((node, pos) => {
    const link = node.attrs.dataLink;
    if (node.type.name !== "table" || !link?.copySync) return !node.isTextblock;
    tables.set(link.copySync.id, {node, pos, link});
    return false;
  });
  toolkitCopyLinkTables.set(doc, tables);
  return tables;
}

function toolkitCopyLinkGrid(node, range) {
  if (!range || node.childCount !== range.bottom - range.top + 1) return null;
  const cells = new Map();
  const width = range.right - range.left + 1;
  for (let r = 0, rowOffset = 0; r < node.childCount; r++) {
    const rowNode = node.child(r);
    if (rowNode.childCount !== width) return null;
    for (let c = 0, cellOffset = 0; c < width; c++) {
      const cell = rowNode.child(c);
      if (cell.attrs.rowspan !== 1 || cell.attrs.colspan !== 1 || !cell.content.content.every(paragraph =>
        paragraph.type.name === "paragraph" && paragraph.content.content.every(part => part.isText || part.type.name === "hardBreak"))) return null;
      const row = range.top + r;
      const column = range.left + c;
      const value = cell.textBetween(0, cell.content.size, "\n", "\n");
      cells.set(tr(row, column), {cell, row, column, value, offset: rowOffset + cellOffset + 3});
      cellOffset += cell.nodeSize;
    }
    rowOffset += rowNode.nodeSize;
  }
  return cells;
}

function toolkitUpdateCopyLinkTable(node, pos, state, updates) {
  const link = node.attrs.dataLink;
  const range = Hh(link.range);
  const cells = toolkitCopyLinkGrid(node, range);
  const current = cells && X8(link);
  if (!current?.rows) return;
  const pending = new Set(link.copySync.pending.map(cell => tr(cell.row, cell.column)));
  for (const [key, {cell, row, column, offset, value}] of cells) {
    const next = current.rows[row - range.top]?.[column - range.left];
    if (pending.has(key) || next === undefined || next === value) continue;
    const first = cell.firstChild;
    const marks = first?.firstChild?.marks ?? [];
    const fragment = Yot(next).map(part => part.type === "text" ? state.schema.text(part.text, marks) : state.schema.nodeFromJSON(part));
    const paragraph = state.schema.nodes.paragraph.create(first?.type.name === "paragraph" ? first.attrs : null, fragment);
    updates.push(tr => tr.replaceWith(pos + offset, pos + offset + cell.content.size, paragraph));
  }
}

function toolkitCopyLinkTableChanges(before, after) {
  const range = Hh(after.link.range);
  const oldCells = toolkitCopyLinkGrid(before.node, range);
  const newCells = toolkitCopyLinkGrid(after.node, range);
  if (!oldCells || !newCells) return null;
  const changes = new Map(after.link.copySync.pending.map(cell => [tr(cell.row, cell.column), cell]));
  for (const [key, {row, column, value}] of newCells) {
    const old = oldCells.get(key).value;
    if (old === value) continue;
    changes.set(key, {row, column, before: changes.get(key)?.before ?? old, value});
  }
  return [...changes.values()];
}

function toolkitWriterCopyLinkPlugin() {
  toolkitCopyLinkViewKey ??= new Nr("toolkit-writer-copy-link");
  return new Rn({key: toolkitCopyLinkViewKey,
    filterTransaction(transaction) {
      if (!transaction.docChanged || transaction.getMeta("linkedDataRefresh")) return true;
      const before = toolkitWriterCopyLinkTables(transaction.before);
      if (!before.size) return true;
      for (const [id, after] of toolkitWriterCopyLinkTables(transaction.doc)) {
        const existing = before.get(id);
        if (!existing || existing.node === after.node) continue;
        const changes = toolkitCopyLinkTableChanges(existing, after);
        if (!changes || toolkitCopyLinkValidateChanges(changes, Hh(after.link.range)).length !== changes.length) {
          ME("Trenne die Tabellenverknüpfung, um Aufbau oder sehr lange Zelltexte zu ändern.");
          return false;
        }
      }
      return true;
    },
    appendTransaction(transactions, before, state) {
      if (!transactions.some(tr => tr.docChanged && !tr.getMeta("linkedDataRefresh"))) return null;
      const after = toolkitWriterCopyLinkTables(state.doc);
      if (!after.size) return null;
      const previous = toolkitWriterCopyLinkTables(before.doc);
      const tr = state.tr.setMeta("linkedDataRefresh", true).setMeta("addToHistory", false);
      for (const [id, table] of after) {
        const existing = previous.get(id);
        if (!existing || existing.node === table.node) continue;
        const changes = toolkitCopyLinkTableChanges(existing, table);
        if (!changes || JSON.stringify(changes) === JSON.stringify(table.link.copySync.pending)) continue;
        tr.setNodeMarkup(table.pos, undefined, {...table.node.attrs, dataLink: {...table.link, copySync: {...table.link.copySync, pending: changes}}});
      }
      return tr.docChanged ? tr : null;
    },
    view(view) {
      toolkitScheduleCopyLinks(view);
      return {update(current, before) {
        if (current.state.doc !== before.doc) toolkitScheduleCopyLinks(current);
      }, destroy() {
        const job = toolkitCopyLinkEditors.get(view);
        clearTimeout(job?.timer);
        toolkitCopyLinkEditors.delete(view);
      }};
    }
  });
}

async function toolkitApplyDataCopyLink(id, rangeName, submitted) {
  const sheet = W8?.state(id)?.sheet;
  const range = Hh(rangeName);
  if (!sheet || !range || !toolkitCopyLinkRangeSize(range)) return null;
  const edits = toolkitCopyLinkValidateChanges(submitted, range);
  if (!edits.length || edits.length !== submitted.length) return null;
  const source = await XF(id, true);
  if (!source || W8?.state(id)?.sheet !== sheet) return null;
  toolkitPrepareDataSource(sheet);
  const base = toolkitDataSourceBases.get(sheet);
  if (base?.revision !== source.revision || (!base?.revision && base?.data !== source.data)) return null;
  const displayed = pre(Hc(sheet), range, sheet);
  const accepted = [];
  const results = [];
  for (const edit of edits) {
    const {row, column, before, value} = edit;
    const key = tr(row, column);
    const raw = sheet.cells.get(key) ?? "";
    const current = displayed[row - range.top][column - range.left];
    const matches = before === current;
    if (current === value) results.push({row, column, value});
    else if (sheet.references.has(key) || /^\s*=/u.test(raw) || /^\s*=/u.test(value) || !matches) {
      results.push({row, column, value: current, conflict: true});
    } else {
      accepted.push({row, column, raw: value});
    }
  }
  if (accepted.length) {
    // Use the ordinary Data undoable cell operation and publish through the existing link registry.
    zk(sheet, accepted);
    try { await Kye(sheet); } catch { return null; }
    const latest = pre(Hc(sheet), range, sheet);
    for (const {row, column} of accepted) results.push({row, column, value: latest[row - range.top][column - range.left]});
  }
  return results;
}

async function toolkitSendCopyLink(link, pending) {
  const owner = link.copySync.owner;
  if (owner && owner !== nb && sp({}).some(doc => doc.workspace === "data" && doc.owner === owner)) {
    const reply = await toolkitRequestCopyLink(link, pending, owner);
    if (reply) return reply;
  }
  if (W8?.state(link.id)) {
    const result = await toolkitApplyDataCopyLink(link.id, link.range, pending);
    if (result) return result;
  }
  return toolkitRequestCopyLink(link, pending);
}

function toolkitRequestCopyLink(link, pending, owner) {
  if (!toolkitCopyLinkChannel) return null;
  const request = $e();
  return new Promise(resolve => {
    const timer = setTimeout(() => finish(null), 1200);
    function finish(result) {
      clearTimeout(timer);
      toolkitCopyLinkRequests.delete(request);
      resolve(result);
    }
    toolkitCopyLinkRequests.set(request, {id: link.id, finish});
    toolkitCopyLinkChannel.postMessage({type:"edit", request, id:link.id, range:link.range, pending, owner});
  });
}

function toolkitInstallCopyLinks() {
  try { toolkitCopyLinkChannel = new BroadcastChannel("kulinna-data-copy-links-v1" + toolkitIsolationChannel()); }
  catch { return; }
  toolkitCopyLinkChannel.onmessage = ({data}) => {
    if (!toolkitClipboardValidId(data?.request) || !xE(data?.id)) return;
    if (data.type === "reply") {
      const job = toolkitCopyLinkRequests.get(data.request);
      if (job?.id === data.id && Array.isArray(data.results)) job.finish(data.results);
    } else if (data.type === "edit" && (!data.owner || data.owner === nb) && W8?.state(data.id)) {
      void toolkitApplyDataCopyLink(data.id, data.range, data.pending).then(results => {
        if (results) toolkitCopyLinkChannel.postMessage({type:"reply", request:data.request, id:data.id, results});
      }).catch(() => {});
    }
  };
}

queueMicrotask(toolkitInstallCopyLinks);

function toolkitScheduleCopyLinks(view, delay = 350) {
  let job = toolkitCopyLinkEditors.get(view);
  if (!job) {
    job = {busy: false, timer: null, blocked: new Map()};
    toolkitCopyLinkEditors.set(view, job);
  }
  if (view.isDestroyed) return;
  if (job.busy) { job.changed = true; return; }
  clearTimeout(job.timer);
  job.timer = setTimeout(() => void toolkitFlushCopyLinks(view, job).catch(() => {}), delay);
}

async function toolkitFlushCopyLinks(view, job) {
  if (view.isDestroyed || job.busy) return;
  const tables = toolkitWriterCopyLinkTables(view.state.doc);
  job.busy = true;
  job.changed = false;
  let waiting = false;
  try {
    for (const [id, {link}] of tables) {
      const fingerprint = JSON.stringify(link.copySync.pending);
      if (!link.copySync.pending.length || fingerprint === job.blocked.get(id)) continue;
      const results = await toolkitSendCopyLink(link, link.copySync.pending);
      if (view.isDestroyed) return;
      const current = toolkitWriterCopyLinkTables(view.state.doc).get(id);
      if (!current || current.link.id !== link.id) continue;
      if (!results) { waiting = true; continue; }
      const submitted = new Map(link.copySync.pending.map(cell => [tr(cell.row, cell.column), cell]));
      const confirmed = new Map(results.map(cell => [tr(cell.row, cell.column), cell]));
      const remaining = [];
      let conflict = false;
      for (const edit of current.link.copySync.pending) {
        const key = tr(edit.row, edit.column);
        const result = confirmed.get(key);
        const sent = submitted.get(key);
        if (!result || !sent || result.conflict) {
          remaining.push(edit);
          conflict ||= Boolean(result?.conflict);
        } else if (edit.value !== sent.value) remaining.push({...edit, before: result.value});
      }
      if (conflict) {
        job.blocked.set(id, JSON.stringify(remaining));
        ME("Einige Tabellenwerte konnten nicht übertragen werden. Deine Eingaben stehen weiterhin in Write.");
      } else {
        job.blocked.delete(id);
        waiting ||= remaining.length > 0;
      }
      if (JSON.stringify(remaining) !== JSON.stringify(current.link.copySync.pending)) {
        view.dispatch(view.state.tr.setMeta("linkedDataRefresh", true).setMeta("addToHistory", false)
          .setNodeMarkup(current.pos, undefined, {...current.node.attrs,
            dataLink:{...current.link, copySync:{...current.link.copySync, pending:remaining}}}));
      }
      const draft = Ui.find(value => value.editor.view === view);
      if (draft) { await XF(link.id, true); }
    }
  } finally {
    job.busy = false;
    if (waiting || job.changed) toolkitScheduleCopyLinks(view, waiting ? 2300 : 350);
  }
}

function toolkitPaintCopyLinkControl(table) {
  const link = table.node.attrs.dataLink;
  const sync = link?.copySync;
  if (!sync) {
    table.copyLinkControl?.remove();
    table.copyLinkControl = null;
    delete table.dom.dataset.dataRangeLink;
    return;
  }
  table.dom.dataset.dataRangeLink = sync.pending.length ? "pending" : "connected";
  if (!table.copyLinkControl) {
    const button = Po("button", "", "toolkit-copy-link-gear");
    button.type = "button";
    button.contentEditable = "false";
    button.append(kv("settings"));
    button.setAttribute("aria-haspopup", "dialog");
    button.addEventListener("click", () => {
      const view = De?.editor?.view;
      const id = table.node.attrs.dataLink?.copySync?.id;
      if (view && id) toolkitOpenCopyLinkOptions(view, id, button);
    });
    table.dom.insertBefore(button, table.table);
    table.copyLinkControl = button;
  }
  const label = sync.pending.length ? "Tabellenverknüpfung · Änderungen ausstehend" : "Tabellenverknüpfung";
  table.copyLinkControl.setAttribute("aria-label", label);
  table.copyLinkControl.title = label;
}

function toolkitOpenCopyLinkOptions(view, id, anchor) {
  const target = () => toolkitWriterCopyLinkTables(view.state.doc).get(id);
  const entry = target();
  if (!entry || !view.editable) return;
  const dialog = Po("dialog", "", "toolkit-dialog toolkit-copy-link-dialog");
  const heading = Po("h2", "Tabellenverknüpfung");
  heading.id = "toolkit-copy-link-title";
  dialog.setAttribute("aria-labelledby", heading.id);
  const description = Po("p");
  description.setAttribute("role", "status");
  const open = toolkitLinkedChartButton("Data-Bereich öffnen", "external-link");
  const refresh = toolkitLinkedChartButton("Data-Werte übernehmen", "refresh-cw");
  const disconnect = toolkitLinkedChartButton("Verbindung trennen", "unlink");
  const close = toolkitLinkedChartButton("Schließen", "x");
  const controls = Po("div", "", "dialog-actions");
  controls.append(open, refresh, disconnect, close);
  dialog.append(heading, description, controls);
  function update() {
    const actual = target();
    const pending = actual?.link.copySync.pending.length;
    const waiting = pending ? " · Änderungen ausstehend. Öffne die Quelle, um sie zu übertragen. Bei Konflikten kannst du die Data-Werte übernehmen oder die Verbindung trennen." : " · Änderungen werden in beide Richtungen übertragen. Formeln und Belege bearbeitest du in Data.";
    description.textContent = "Data-Bereich " + entry.link.range + waiting;
    refresh.hidden = !pending || !V4.get(entry.link.id);
    open.disabled = !V4.get(entry.link.id);
  }
  open.onclick = () => { dialog.close(); void A2(entry.link.id, undefined, entry.link.range); };
  close.onclick = () => dialog.close();
  disconnect.onclick = () => {
    const actual = target();
    if (actual) view.dispatch(jo(view.state.tr).setMeta("linkedDataRefresh", true)
      .setNodeMarkup(actual.pos, undefined, {...actual.node.attrs, dataLink:null}));
    dialog.close();
    view.focus();
  };
  refresh.onclick = () => {
    const actual = target();
    if (!actual) return;
    view.dispatch(jo(view.state.tr).setMeta("linkedDataRefresh", true)
      .setNodeMarkup(actual.pos, undefined, {...actual.node.attrs,
        dataLink:{...actual.link, copySync:{...actual.link.copySync, pending:[]}}}));
    const draft = Ui.find(value => value.editor.view === view);
    if (draft) $ot(draft, actual.link.id);
    dialog.close();
  };
  const sync = ({detail}) => { if (entry.link.id === detail) update(); };
  Q4.addEventListener("change", sync);
  dialog.addEventListener("close", () => {
    Q4.removeEventListener("change", sync);
    dialog.remove();
    if (anchor?.isConnected && document.activeElement === document.body) anchor.focus({preventScroll:true});
  }, {once: true});
  document.body.append(dialog);
  dialog.showModal();
  update();
  void XF(entry.link.id);
}
