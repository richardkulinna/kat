const toolkitDataSelections = new WeakMap();
const toolkitDataGridClipboard = "application/x-kulinna-data-cells";
const toolkitDataClipboardLimit = 8 * 1024 * 1024;
const toolkitDataClipboardBoundsMessage = "Die Zwischenablage passt hier nicht vollständig ins Tabellenblatt. Wähle eine andere Startzelle.";
const toolkitDataSingleRangeMessage = "Wähle für diese Aktion einen zusammenhängenden Zellbereich.";

function toolkitDataRangeContains(range, row, column) {
  return row >= range.top && row <= range.bottom && column >= range.left && column <= range.right;
}

function toolkitDataSelection(sheet = ve) {
  let state = toolkitDataSelections.get(sheet);
  if (!state) toolkitDataSelections.set(sheet, state = {});
  const cached = state.selection;
  if (cached?.anchor === sheet.anchor && cached.cursor === sheet.selected && cached.extra === state.extra) return cached;

  const primary = N1(sheet);
  const extra = state.extra;
  const bounds = {...primary};
  const size = range => (range.bottom - range.top + 1) * (range.right - range.left + 1);
  let count = size(primary);
  const rows = new Set(), columns = new Set();
  for (const key of extra ?? []) {
    const row = Math.floor(key / 80), column = key % 80;
    if (toolkitDataRangeContains(primary, row, column)) continue;
    rows.add(row);
    columns.add(column);
    bounds.top = Math.min(bounds.top, row);
    bounds.bottom = Math.max(bounds.bottom, row);
    bounds.left = Math.min(bounds.left, column);
    bounds.right = Math.max(bounds.right, column);
    count++;
  }
  state.selection = {
    anchor: sheet.anchor, cursor: sheet.selected, extra, primary, bounds, count,
    disjoint: count !== size(bounds),
    row: index => rows.has(index) || index >= primary.top && index <= primary.bottom,
    column: index => columns.has(index) || index >= primary.left && index <= primary.right,
    contains: (row, column) => toolkitDataRangeContains(primary, row, column) || Boolean(extra?.has(tr(row, column))),
  };
  return state.selection;
}

function toolkitDataSelectedKeys(sheet) {
  const {primary, extra} = toolkitDataSelection(sheet);
  const keys = new Set(extra);
  for (let row = primary.top; row <= primary.bottom; row++) {
    for (let column = primary.left; column <= primary.right; column++) keys.add(tr(row, column));
  }
  return keys;
}

function toolkitDataContiguousRange(sheet = ve) {
  const selection = toolkitDataSelection(sheet);
  if (!selection.disjoint) return selection.bounds;
  $r(toolkitDataSingleRangeMessage);
  return null;
}

function toolkitDataSelectArea(range, cursor, {additive = false, shift = false, axis} = {}) {
  const state = toolkitDataSelections.get(ve) ?? {};
  const anchor = {row: range.top === cursor.row ? range.bottom : range.top, column: range.left === cursor.column ? range.right : range.left};
  if (additive) {
    const keys = toolkitDataSelectedKeys(ve);
    const toggleKeys = [];
    for (let row = range.top; row <= range.bottom; row++) {
      for (let column = range.left; column <= range.right; column++) toggleKeys.push(tr(row, column));
    }
    if (toggleKeys.every(key => keys.has(key))) {
      for (const key of toggleKeys) keys.delete(key);
      let active = tr(ve.selected.row, ve.selected.column);
      if (!keys.has(active)) active = keys.values().next().value;
      if (active !== undefined) cursor = {row: Math.floor(active / 80), column: active % 80};
      Object.assign(anchor, cursor);
      if (axis) axis = {kind: axis.kind, index: cursor[axis.kind]};
    }
    state.extra = keys.size ? keys : undefined;
  } else if (!shift) {
    state.extra = undefined;
  }
  state.axis = axis;
  toolkitDataSelections.set(ve, state);
  ve.anchor = anchor;
  L1(cursor.row, cursor.column, true, false);
  Lk = null;
}

function toolkitDataSelectAxis(axis, index, shift, additive) {
  const state = toolkitDataSelections.get(ve);
  const coordinate = axis === "row" ? "row" : "column";
  const from = shift ? (state?.axis?.kind === axis ? state.axis.index : ve.selected[coordinate]) : index;
  const start = Math.min(from, index), end = Math.max(from, index);
  const range = axis === "row"
    ? {top: start, bottom: end, left: 0, right: 79}
    : {top: 0, bottom: 999, left: start, right: end};
  const cursor = axis === "row" ? {row: index, column: 0} : {row: 0, column: index};
  toolkitDataSelectArea(range, cursor, {additive, shift, axis: {kind: axis, index: from}});
}

function toolkitDataSelectionSummary(sheet, selection) {
  if (selection.count === 1) return "";
  const count = selection.count + " Zellen";
  if (selection.count > 1000) return count;
  const calculate = Hc(sheet);
  let sum = 0, numbers = 0;
  for (const key of toolkitDataSelectedKeys(sheet)) {
    const value = calculate(Math.floor(key / 80), key % 80);
    if (typeof value === "number") {
      sum += value;
      numbers++;
    }
  }
  return count + (numbers && Number.isFinite(sum) ? " · Summe " + _a(sum) : "");
}

function toolkitDataCopySelection(event, cut) {
  const {bounds, count, disjoint, contains} = toolkitDataSelection();
  const rows = [], entries = [];
  event.preventDefault();
  let length = 0;
  for (let row = bounds.top; row <= bounds.bottom; row++) {
    const cells = [];
    for (let column = bounds.left; column <= bounds.right; column++) {
      const selected = contains(row, column);
      const raw = selected ? ve.cells.get(tr(row, column)) ?? "" : "";
      const text = /[\t\r\n]/u.test(raw) || count !== 1 && raw.includes('"') ? '"' + raw.replaceAll('"', '""') + '"' : raw;
      length += text.length + 1;
      if (length > toolkitDataClipboardLimit) {
        $r("Die Zwischenablage ist zu groß.");
        return;
      }
      cells.push(text);
      if (disjoint && selected) entries.push([tr(row - bounds.top, column - bounds.left), raw]);
    }
    rows.push(cells.join("\t"));
  }
  const text = rows.join("\n");
  const mask = disjoint ? JSON.stringify(entries) : "";
  if (mask.length > toolkitDataClipboardLimit) {
    $r("Die Zwischenablage ist zu groß.");
    return;
  }
  event.clipboardData.setData("text/plain", text);
  if (mask) event.clipboardData.setData(toolkitDataGridClipboard, mask);
  if (cut) _ye();
}

function toolkitDataPasteSelection(event) {
  const data = event.clipboardData;
  const text = data.getData("text/plain"), mask = data.getData(toolkitDataGridClipboard);
  if (!text && !mask) return;
  event.preventDefault();
  if (text.length > toolkitDataClipboardLimit || mask.length > toolkitDataClipboardLimit) {
    $r("Die Zwischenablage ist zu groß.");
    return;
  }
  const destination = toolkitDataContiguousRange();
  if (!destination) return;
  const {top, left} = destination;
  const entries = [];
  let width = 0;
  try {
    if (mask) {
      const cells = JSON.parse(mask);
      if (!Array.isArray(cells) || !cells.length || cells.length > 80000 ||
          cells.some(cell => !Array.isArray(cell) || !Number.isInteger(cell[0]) || cell[0] < 0 ||
            cell[0] >= 80000 || typeof cell[1] !== "string")) {
        $r("Die Zellenauswahl in der Zwischenablage ist ungültig.");
        return;
      }
      const visited = new Set();
      for (const [offset, raw] of cells) {
        if (visited.has(offset)) {
          $r("Die Zellenauswahl in der Zwischenablage ist ungültig.");
          return;
        }
        visited.add(offset);
        entries.push({row: top + Math.floor(offset / 80), column: left + offset % 80, raw});
      }
    } else {
      const rows = /[\t\r\n]/u.test(text) ? F3(text, "\t") : [[text]];
      if (top + rows.length > 1000 || rows.some(row => left + row.length > 80)) {
        $r(toolkitDataClipboardBoundsMessage);
        return;
      }
      for (const [rowOffset, row] of rows.entries()) {
        width = Math.max(width, row.length);
        for (const [columnOffset, raw] of row.entries()) entries.push({row: top + rowOffset, column: left + columnOffset, raw});
      }
    }
    if (!entries.length) return;
    if (entries.some(({row, column}) => row >= 1000 || column >= 80)) {
      $r(toolkitDataClipboardBoundsMessage);
      return;
    }
    zk(ve, entries);
    toolkitDataSelections.delete(ve);
    if (mask) {
      const {row, column} = entries.at(-1);
      toolkitDataSelections.set(ve, {extra: new Set(entries.map(cell => tr(cell.row, cell.column)))});
      ve.anchor = {row, column};
      L1(row, column, true, false);
    } else {
      ve.anchor = {row: top, column: left};
      L1(entries.at(-1).row, left + width - 1, true, false);
    }
    $r("Zwischenablage eingefügt.");
  } catch (error) {
    $r(error.message);
  }
}
