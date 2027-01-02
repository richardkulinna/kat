const toolkitTableSides = ["top", "right", "bottom", "left"];
const toolkitTableSideLabels = {top:"Oben", right:"Rechts", bottom:"Unten", left:"Links"};
const toolkitTableApps = {writer:"Write", slides:"Present", data:"Data", text:"Code", design:"Design", motion:"Motion", pdf:"PDF", references:"References", "invoice-template":"Rechnungen"};
const toolkitTableAccent = {writer:"#0c7ffb", slides:"#fc4d4d", data:"#04dea6", text:"#0c7ffb", design:"#7d67fc", motion:"#fba529", pdf:"#fc4d4d", references:"#7d67fc", "invoice-template":"#ffcf46"};
const toolkitTableBorderOptions = [
  ["none","Keine Linie"], ["solid","Durchgezogen"], ["dashed","Gestrichelt"], ["dotted","Gepunktet"],
];
const toolkitTableStyleOptions = [
  ["standard","Aus dem Gestaltungsstandard"], ["header","Nur Kopfzeile"], ["striped","Abwechselnde Zeilen"], ["plain","Ohne Füllung"],
];

function toolkitTableColor(value) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/iu.test(value) ? value.toLowerCase() : null;
}

function toolkitTableBorder(value) {
  if (!value || !toolkitTableBorderOptions.some(([style]) => style === value.style)) return null;
  const width = Number(value.width);
  return {style:value.style, width:Number.isFinite(width) ? Math.min(12, Math.max(.25, width)) : 1,
    color:toolkitTableColor(value.color) ?? "#a9b5c5"};
}

function toolkitTableBorders(source) {
  return Object.fromEntries(toolkitTableSides.flatMap(side => {
    const border = toolkitTableBorder(source?.[side]);
    return border ? [[side, border]] : [];
  }));
}

function toolkitTableCellFormat(source) {
  if (!source || typeof source !== "object") return null;
  return {...Object.hasOwn(source,"fill") && {fill:toolkitTableColor(source.fill)},
    ...source.manualText===true && {manualText:true}, text:toolkitTableColor(source.text), borders:toolkitTableBorders(source.borders)};
}

function toolkitTableTheme(source) {
  if (!source || typeof source !== "object") return null;
  return {
    header: ["brand","custom","none"].includes(source.header) ? source.header : "brand",
    headerColor: toolkitTableColor(source.headerColor) ?? "#0c7ffb",
    first: toolkitTableColor(source.first),
    second: toolkitTableColor(source.second),
    borders:toolkitTableBorders(source.borders),
  };
}

function toolkitStandardTableThemes(source) {
  return Object.fromEntries(Object.keys(toolkitTableApps).flatMap(app => {
    const style = toolkitTableTheme(source?.[app]);
    return style ? [[app, style]] : [];
  }));
}

function toolkitTableDefaultStyle(app, profile, selection = "standard") {
  const accent = toolkitTableAccent[app];
  const saved = selection === "standard" ? profile?.tableThemes?.[app] : null;
  const defaultBorder = {style:"solid", width:1, color:"#a9b5c5"};
  return {
    header:"brand", headerColor:accent, first:null,
    second:selection === "striped" ? toolkitTableTint(accent, .12) : null,
    borders:Object.fromEntries(toolkitTableSides.map(side => [side, defaultBorder])),
    ...saved, ...selection === "plain" && {header:"none"},
  };
}

function toolkitTableTint(color, amount) {
  return "#" + [1,3,5].map(start => Math.round(255 + (parseInt(color.slice(start,start+2),16) - 255) * amount)
    .toString(16).padStart(2,"0")).join("");
}

function toolkitTableHaveTextContrast(fill) {
  if (!fill) return null;
  const rgb = [1,3,5].map(start => parseInt(fill.slice(start,start+2),16) / 255)
    .map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
  const brightness = rgb[0]*.2126 + rgb[1]*.7152 + rgb[2]*.0722;
  const whiteRatio = 1.05 / (brightness + .05);
  const navyRatio = (brightness + .05) / .058;
  return navyRatio > whiteRatio ? "#0f1728" : "#ffffff";
}

function toolkitResolveTableCell(style, app, row, hasHeader, override) {
  if (!style) return override ? {...override,text:override.text??toolkitTableHaveTextContrast(override.fill)} : null;
  const bodyRow = row - Number(hasHeader);
  const inferred = hasHeader && row === 0 ? style.header === "custom" ? style.headerColor :
    style.header === "brand" ? toolkitTableAccent[app] : null : (bodyRow % 2 === 0 ? style.first : style.second);
  const fill = override && Object.hasOwn(override,"fill") ? override.fill : inferred;
  return {fill, text:override?.text ?? toolkitTableHaveTextContrast(fill), borders:{...style.borders,...override?.borders}};
}

function toolkitTableCellCSS(format, transparentEmpty = false) {
  if (!format) return "";
  const properties = [];
  if (format.fill || transparentEmpty && Object.hasOwn(format,"fill")) {
    properties.push("background-color:" + (format.fill || "transparent"));
  }
  if (format.text) properties.push("color:" + format.text);
  for (const [side, border] of Object.entries(format.borders)) {
    properties.push("border-" + side + ":" + (border.style === "none" ? "none" : border.width + "px " + border.style + " " + border.color));
  }
  return properties.join(";");
}

function toolkitPaintTableCell(element, format, transparentEmpty = false) {
  if (!format) return;
  const css = toolkitTableCellCSS(format,transparentEmpty);
  if (css) element.style.cssText += ";" + css;
  element.toggleAttribute("data-toolkit-table-fill", Boolean(format.fill));
}

function toolkitTableSelectOptions(entries) {
  return entries.map(([value, label]) => ({label, value}));
}

function toolkitTableBorderFields(existing) {
  return [
    {name:"side", label:"Zellseite", options:toolkitTableSelectOptions([["all","Alle Seiten"], ...Object.entries(toolkitTableSideLabels)])},
    {name:"style", label:"Linienstil", value:existing?.style ?? "solid", options:toolkitTableSelectOptions(toolkitTableBorderOptions)},
    {name:"width", label:"Stärke in px", type:"number", min:.25, max:12, value:existing?.width ?? 1, prepare:field => { field.step = ".25"; }},
    {name:"color", label:"Linienfarbe", type:"color", value:existing?.color ?? "#a9b5c5"},
  ];
}

async function toolkitChooseTableBorder(current) {
  const input = await Kt("Zellrahmen", toolkitTableBorderFields(current));
  if (!input) return null;
  const normalized = toolkitTableBorder(input);
  const sides = input.side === "all" ? toolkitTableSides : [input.side].filter(side => toolkitTableSides.includes(side));
  return Object.fromEntries(sides.map(side => [side, normalized]));
}

function toolkitWriterCellAttr() {
  return {
    default:null,
    parseHTML(element) {
      try { return toolkitTableCellFormat(JSON.parse(element.getAttribute("data-kulinna-cell"))); }
      catch { return null; }
    },
    renderHTML({kulinnaCell}) {
      const format = toolkitTableCellFormat(kulinnaCell);
      return format ? {"data-kulinna-cell":JSON.stringify(format), style:toolkitTableCellCSS(format,true)} : {};
    },
  };
}

function toolkitWriterInsertStyledTable(editor, rows, cols, style) {
  const table = {type:"table", content:Array.from({length:rows}, (_, row) => ({
    type:"tableRow", content:Array.from({length:cols}, () => ({
      type:row ? "tableCell" : "tableHeader",
      attrs:{kulinnaCell:toolkitResolveTableCell(style, "writer", row, true)},
      content:[{type:"paragraph"}],
    })),
  }))};
  // Keep the native insertion semantics, including default column widths and the first-cell caret.
  return editor.chain().focus().command(({tr, state, dispatch}) => {
    const node = state.schema.nodeFromJSON(table);
    if (!dispatch) return true;
    const start = tr.selection.from;
    tr.replaceSelectionWith(node).scrollIntoView();
    tr.setSelection(state.selection.constructor.near(tr.doc.resolve(Math.min(start + 1, tr.doc.content.size))));
    return true;
  }).run();
}

function toolkitWriterTablePositions(editor, entire) {
  const {selection, doc} = editor.state;
  const cellTypes = ["tableCell","tableHeader"];
  let position = selection.$headCell ?? selection.$from;
  let tableDepth = position.depth;
  while (tableDepth > 0 && position.node(tableDepth).type.name !== "table") tableDepth--;
  if (!tableDepth) return [];
  const tableStart = position.start(tableDepth);
  const table = position.node(tableDepth);
  const selected = new Set();
  if (!entire) {
    if (typeof selection.forEachCell === "function") selection.forEachCell((_node, offset) => selected.add(offset));
    else {
      for (let depth = position.depth; depth > tableDepth; depth--) {
        if (cellTypes.includes(position.node(depth).type.name)) { selected.add(position.before(depth)); break; }
      }
    }
  }
  const positions = [];
  table.forEach((row, rowOffset, rowIndex) => row.forEach((cell, cellOffset) => {
    const offset = tableStart + rowOffset + 1 + cellOffset;
    if ((entire || selected.has(offset)) && doc.nodeAt(offset) === cell) positions.push({offset, row:rowIndex, node:cell});
  }));
  return positions;
}

function toolkitWriterApplyTableStyle(editor, positions, action) {
  const tr = editor.state.tr;
  for (const {offset, row, node} of positions) {
    tr.setNodeMarkup(offset, undefined, {...node.attrs, kulinnaCell:action(node.attrs.kulinnaCell, row)});
  }
  if (tr.docChanged) editor.view.dispatch(tr);
  editor.commands.focus();
}

async function toolkitWriterFormatTable(editBorders = false) {
  const current = De;
  const editor = current?.editor;
  if (!editor) return;
  const state = editor.state.doc;
  const positions = toolkitWriterTablePositions(editor, !editBorders);
  if (!positions.length) { $r("Setze den Cursor in eine Tabellenzelle."); return; }
  if (editBorders) {
    const borders = await toolkitChooseTableBorder(positions[0].node.attrs.kulinnaCell?.borders.top);
    if (!borders || editor.isDestroyed || editor.state.doc !== state) return;
    toolkitWriterApplyTableStyle(editor, positions, (existing) => ({...existing, borders:{...existing?.borders,...borders}}));
  } else {
    const style = await toolkitChooseTableStyle("writer", current.settings.standard ?? Gn());
    if (!style || editor.isDestroyed || editor.state.doc !== state) return;
    const hasHeader = positions.some(({row,node}) => row === 0 && node.type.name === "tableHeader");
    toolkitWriterApplyTableStyle(editor, positions, (existing,row) => ({...toolkitResolveTableCell(style,"writer",row,hasHeader),...existing?.manualText && {text:existing.text,manualText:true}}));
  }
}

async function toolkitChooseTableStyle(app, profile) {
  const result = await Kt("Tabellenvorlage", [{name:"style", label:"Stil", options:toolkitTableSelectOptions(toolkitTableStyleOptions)}], "Anwenden");
  return result ? toolkitTableDefaultStyle(app, profile, result.style) : null;
}

function toolkitNormalizePresentTableCells(source) {
  return Object.fromEntries(Object.entries(source ?? {}).slice(0,2400).flatMap(([key, value]) => {
    if (!/^\d{1,2}:\d{1,2}$/u.test(key) || !value || typeof value !== "object") return [];
    const format = toolkitTableCellFormat(value);
    return [[key, {borders:format.borders, ...Object.hasOwn(value,"fill") && {fill:format.fill},
      ...format.text && {text:format.text}}]];
  }));
}

function toolkitPresentTableCell(object, row, column) {
  return toolkitResolveTableCell(object.tableStyle, "slides", row, object.header !== false, object.tableCells?.[row + ":" + column]);
}

function toolkitMovePresentTableCells(object, change, active, final) {
  if (!object.tableCells) return;
  const axis = change.axis === "row" ? 0 : 1;
  const at = change.index ?? active[change.axis] + Number(change.kind === "insert");
  const target = final[change.axis];
  object.tableCells = Object.fromEntries(Object.entries(object.tableCells).flatMap(([key, format]) => {
    const coordinates = key.split(":").map(Number);
    const index = coordinates[axis];
    switch (change.kind) {
      case "insert": if (index >= at) coordinates[axis]++; break;
      case "remove": if (index === at) return []; if (index > at) coordinates[axis]--; break;
      case "move":
        if (index === at) coordinates[axis] = target;
        else if (at < index && index <= target) coordinates[axis]--;
        else if (target <= index && index < at) coordinates[axis]++;
        break;
    }
    return [[coordinates.join(":"), format]];
  }));
}

async function toolkitPresentFormatTable(editBorders = false) {
  const object = $a();
  if (object?.type !== "table") { $r("Wähle eine Tabelle auf der Folie."); return; }
  const {row,column} = qfe(object);
  const key = row + ":" + column;
  const style = editBorders ? await toolkitChooseTableBorder(toolkitPresentTableCell(object,row,column)?.borders.top) :
    await toolkitChooseTableStyle("slides", ze.standard ?? Gn());
  if (!style || $a() !== object) return;
  en(() => {
    if (editBorders) {
      const current = object.tableCells?.[key];
      object.tableCells = {...object.tableCells, [key]:{...current,borders:{...current?.borders,...style}}};
    }
    else { object.tableStyle = style; object.tableCells = Object.fromEntries(Object.entries(object.tableCells??{}).filter(([,v])=>v.text).map(([k,v])=>[k,{text:v.text,borders:{}}])); }
  });
}

function toolkitDataNormalizeTableStyles(source) {
  return (Array.isArray(source) ? source.slice(-128) : []).flatMap(rule => {
    const {top, left, bottom, right} = rule ?? {};
    if (![top,left,bottom,right].every(Number.isInteger) || left < 0 || top < 0 || top > bottom || left > right || bottom >= 1000 || right >= 80) return [];
    const style = toolkitTableTheme(rule.style);
    const borders = toolkitTableBorders(rule.borders);
    const colors=rule.colors && toolkitTableCellFormat(rule.colors);
    return style || colors || Object.keys(borders).length ? [{top,left,bottom,right,style,borders,...colors&&{colors}}] : [];
  });
}

function toolkitDataTableCell(sheet, row, column) {
  let result = null;
  for (const rule of sheet.tableStyles ?? []) {
    if (row < rule.top || row > rule.bottom || column < rule.left || column > rule.right) continue;
    if (rule.style) result = {...toolkitResolveTableCell(rule.style,"data",row - rule.top,true),...result?.manualText&&{text:result.text,manualText:true}};
    else result = {...result,borders:{...result?.borders,...rule.borders}};
    if(rule.colors) result=editColors130(result,rule.colors);
  }
  return result;
}

async function toolkitDataFormatTable(editBorders = false) {
  const sheet = ve;
  if (!sheet) return;
  const range = toolkitDataContiguousRange(sheet);
  if (!range) return;
  if (sheet.tableStyles?.length >= 128 && !sheet.tableStyles.some(rule => !rule.colors && toolkitEqualTableRange(rule,range))) {
    $r("Das Tabellenblatt enthält bereits 128 formatierte Bereiche.");
    return;
  }
  const style = editBorders ? await toolkitChooseTableBorder(toolkitDataTableCell(sheet,range.top,range.left)?.borders.top) :
    await toolkitChooseTableStyle("data", sheet.standard ?? Gn());
  if (!style || ve !== sheet) return;
  const old = sheet.tableStyles ?? [];
  const previous = old.findLast(rule => !rule.colors && toolkitEqualTableRange(rule,range));
  const next = editBorders && previous?.style ? [...old.filter(rule => rule !== previous), {...previous, borders:{...previous.borders,...style},
    style:{...previous.style,borders:{...previous.style.borders,...style}}}] :
    [...old.filter(rule => rule.colors || !toolkitEqualTableRange(rule,range)), {...range,...editBorders ? {borders:{...previous?.borders,...style}} : {style}}];
  Fu(sheet, {tableStyles:{old,value:toolkitDataNormalizeTableStyles(next)}});
}

function toolkitEqualTableRange(a, b) {
  return a.top === b.top && a.left === b.left && a.bottom === b.bottom && a.right === b.right;
}

function toolkitTableProfileRead(fields) {
  return Object.fromEntries(Object.keys(toolkitTableApps).map(app => {
    const field = name => fields["table-" + app + "-" + name];
    return [app, toolkitTableTheme({
      header:field("header").value, headerColor:field("header-color").value,
      first:field("first-on").checked ? field("first").value : null,
      second:field("second-on").checked ? field("second").value : null,
      borders:Object.fromEntries(toolkitTableSides.map(side => [side, {
        style:field(side + "-style").value, width:field(side + "-width").value, color:field(side + "-color").value,
      }])),
    })];
  }));
}

function toolkitTableProfileWrite(fields, profile) {
  for (const app of Object.keys(toolkitTableApps)) {
    const style = toolkitTableDefaultStyle(app, profile);
    const field = name => fields["table-" + app + "-" + name];
    field("header").value = style.header;
    field("header-color").value = style.header === "custom" ? style.headerColor : toolkitTableAccent[app];
    for (const row of ["first","second"]) {
      field(row + "-on").checked = Boolean(style[row]);
      field(row).value = style[row] ?? toolkitTableTint(toolkitTableAccent[app], .12);
    }
    for (const side of toolkitTableSides) {
      const border = style.borders[side];
      field(side + "-style").value = border?.style ?? "solid";
      field(side + "-width").value = border?.width ?? 1;
      field(side + "-color").value = border?.color ?? "#a9b5c5";
    }
  }
}

function toolkitTableProfilePane(dialog, workspace) {
  const panel = dialog.querySelector("#standards-tables-pane");
  const select = panel.querySelector("select[data-table-app-picker]");
  const tab = dialog.querySelector("[data-standard-tab=tables]");
  tab.hidden = Boolean(workspace && !Object.hasOwn(toolkitTableApps,workspace));
  select.closest("label").hidden = Boolean(workspace);
  if (Object.hasOwn(toolkitTableApps,workspace)) select.value = workspace;
  else if (!select.value) select.value = "writer";
  const update = () => {
    for (const card of panel.querySelectorAll("[data-table-app-settings]")) card.hidden = card.dataset.tableAppSettings !== select.value;
  };
  select.onchange = update;
  if (!panel.dataset.tableValidationBound) {
    panel.dataset.tableValidationBound = "";
    panel.addEventListener("invalid", event => {
      const card = event.target.closest("[data-table-app-settings]");
      if (!card || !card.hidden) return;
      select.value = card.dataset.tableAppSettings;
      update();
    }, true);
  }
  update();
}

function toolkitSlideStandardMargins(value) {
  if (!value || typeof value !== "object") return null;
  return Object.fromEntries(toolkitTableSides.map(side => {
    const n = Number(value[side]);
    return [side, Number.isFinite(n) ? Math.min(225,Math.max(0,Math.round(n))) : 48];
  }));
}

function toolkitLayoutProfileWrite(fields, profile) {
  fields["useSlideMargins"].checked = Boolean(profile.presentationMargins);
  for (const side of toolkitTableSides) fields["slide-margin-" + side].value = profile.presentationMargins?.[side] ?? 48;
}

function toolkitLayoutSyncFields(dialog) {
  const panel = dialog.querySelector("[data-slide-margin-fields]");
  const checkbox = dialog.querySelector("[name=useSlideMargins]");
  panel.hidden = !checkbox.checked;
  for (const input of panel.querySelectorAll("input")) input.disabled = !checkbox.checked;
}

function toolkitTableHTML(app, rows, columns, style) {
  const cell = (row, column) => {
    const tag = row ? "td" : "th";
    const css = toolkitTableCellCSS(toolkitResolveTableCell(style,app,row,true));
    return "    <" + tag + (row ? "" : ' scope="col"') + ' style="padding:.45em;' + css + '">' +
      (row ? "" : "Spalte " + (column + 1)) + "</" + tag + ">";
  };
  const makeRow = row => "  <tr>\n" + Array.from({length:columns}, (_, column) => cell(row,column)).join("\n") + "\n  </tr>";
  return [
    '<table style="border-collapse:collapse;font:inherit;width:100%;text-align:left">',
    "<thead>", makeRow(0), "</thead>",
    "<tbody>", ...Array.from({length:rows-1}, (_,index) => makeRow(index + 1)), "</tbody>", "</table>",
  ].join("\n");
}

async function toolkitInsertCodeTable() {
  const session = nt;
  if (!session) return;
  const mode = zs(session);
  if (!["html","markdown","plain"].includes(mode)) { $r("Tabellen können in HTML-, Markdown- und Textdokumenten eingefügt werden."); return; }
  const size = await ZU();
  if (!size || nt !== session) return;
  const labels = Array.from({length:size.cols}, (_, column) => "Spalte " + (column + 1));
  const line = values => "| " + values.join(" | ") + " |";
  const source = mode === "html" ? toolkitTableHTML("text",size.rows,size.cols,toolkitTableDefaultStyle("text",session.standard ?? Gn())) :
    [line(labels),line(labels.map(() => "---")), ...Array.from({length:Math.max(1,size.rows - 1)}, () => line(labels.map(() => "")))].join("\n");
  zn.dispatch(zn.state.replaceSelection("\n" + source + "\n"));
  zn.focus();
}

async function toolkitInsertTableHTML(app, profile, apply) {
  const size = await ZU();
  if (!size) return;
  const style = toolkitTableDefaultStyle(app,profile ?? Gn());
  const source = '<main style="background:white;color:#0f1728;padding:1rem;font:16px sans-serif">\n' +
    toolkitTableHTML(app,size.rows,size.cols,style) + "\n</main>";
  try { await apply({title:"Tabelle", source}); }
  catch (error) { $r(error.message); }
}

function toolkitInstallTableCommands() {
  const commands = {
    "writer-table-style":() => toolkitWriterFormatTable(),
    "writer-table-borders":() => toolkitWriterFormatTable(true),
    "slides-table-style":() => toolkitPresentFormatTable(),
    "slides-table-borders":() => toolkitPresentFormatTable(true),
    "data-table-style":() => toolkitDataFormatTable(),
    "data-table-borders":() => toolkitDataFormatTable(true),
    "code-table-insert":toolkitInsertCodeTable,
    "design-table-insert":() => {
      const active = Re;
      if (active) toolkitInsertTableHTML("design",active.document.standard, seed => { if (Re === active) return Nst(null,seed); });
    },
    "motion-table-insert":() => {
      const active = Ue;
      if (active) toolkitInsertTableHTML("motion",active.project.standard, seed => { if (Ue === active) return slt(null,seed); });
    },
    "pdf-table-insert":() => {
      const active = Be;
      const page = Di();
      if (active && page) toolkitInsertTableHTML("pdf",active.project.standard, seed => { if (Be === active && Di() === page) return _lt(null,seed); });
    },
    "refs-table-insert":() => {
      const active = vi;
      if (active) toolkitInsertTableHTML("references",null, seed => { if (vi === active) return Dat(false,seed); });
    },
  };
  for (const [id,action] of Object.entries(commands)) document.getElementById(id)?.addEventListener("click",action);
}

document.addEventListener("DOMContentLoaded", toolkitInstallTableCommands);
