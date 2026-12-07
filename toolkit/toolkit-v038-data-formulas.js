const toolkitDataFormulaNames = {
  SQRT: ["WURZEL"], POWER: ["POTENZ"], PRODUCT: ["PRODUKT"], INT: ["GANZZAHL"], TRUNC: ["KÜRZEN"],
  ROUNDUP: ["AUFRUNDEN"], ROUNDDOWN: ["ABRUNDEN"], SIGN: ["VORZEICHEN"], PI: [], EXP: [], LN: [],
  LOG: [], LOG10: [], SIN: [], COS: ["KOS"], TAN: [], MEDIAN: [], "STDEV.S": ["STDEV", "STABW", "STABW.S"],
  "STDEV.P": ["STDEVP", "STABWN", "STABW.N"], COUNTBLANK: ["ANZAHLLEEREZELLEN"],
  IFERROR: ["WENNFEHLER"], IFNA: ["WENNNV"], AND: ["UND"], OR: ["ODER"], NOT: ["NICHT"],
  SUMIF: ["SUMMEWENN"], COUNTIF: ["ZÄHLENWENN"], AVERAGEIF: ["MITTELWERTWENN"],
  SUMIFS: ["SUMMEWENNS"], COUNTIFS: ["ZÄHLENWENNS"], AVERAGEIFS: ["MITTELWERTWENNS"], SUMPRODUCT: ["SUMMENPRODUKT"],
  INDEX: [], MATCH: ["VERGLEICH"], VLOOKUP: ["SVERWEIS"], HLOOKUP: ["WVERWEIS"], XLOOKUP: ["XVERWEIS"],
  ROW: ["ZEILE"], COLUMN: ["SPALTE"], ROWS: ["ZEILEN"], COLUMNS: ["SPALTEN"],
  LEN: ["LÄNGE"], LEFT: ["LINKS"], RIGHT: ["RECHTS"], MID: ["TEIL"], LOWER: ["KLEIN"], UPPER: ["GROSS"],
  TRIM: ["GLÄTTEN"], CONCATENATE: ["VERKETTEN"], CONCAT: [], TEXTJOIN: ["TEXTVERKETTEN"],
};
const toolkitDataFormulaAliases = Object.fromEntries(Object.entries(toolkitDataFormulaNames)
  .flatMap(([name, aliases]) => [name, ...aliases, "_XLFN." + name, "_XLFN._XLWS." + name].map(alias => [alias, name])));
const toolkitDataFutureFunctions = new Set(["XLOOKUP", "IFNA", "STDEV.S", "STDEV.P", "CONCAT", "TEXTJOIN"]);
const toolkitDataXlsxFunction = name => toolkitDataFutureFunctions.has(name) ? "_xlfn." + name : name;
const toolkitDataErrorNames = {"#BEZUG!": "#REF!", "#ZAHL!": "#NUM!", "#WERT!": "#VALUE!", "#NV": "#N/A"};
const toolkitDataLocalErrors = Object.fromEntries(Object.entries(toolkitDataErrorNames).map(([local, english]) => [english, local]));
const toolkitDataNormalizeError = input => toolkitDataLocalErrors[input.toUpperCase()] ?? input.toUpperCase();
const toolkitDataXlsxError = input => toolkitDataErrorNames[toolkitDataNormalizeError(input)] ?? input.toUpperCase();

function toolkitDataFormulaDecimal(expression) {
  // Excel files use decimal points. German entry uses decimal commas with semicolon separators.
  const quoted = /("(?:[^"]|"")*"|'(?:[^']|'')*')/gu;
  const segments = expression.split(quoted);
  if (!segments.some((part, index) => index % 2 === 0 && part.includes(";"))) return expression;
  return segments.map((part, index) => index % 2 ? part : part.replace(/(?<![\p{L}\d_$])\d+,\d+(?![\p{L}\d_])/gu,
    number => number.replace(",", "."))).join("");
}

function toolkitDataFormulaGrid(arg, read) {
  if (arg.kind === "range") {
    const {top, left, bottom, right} = arg.range;
    const columns = right - left + 1;
    return {rows: bottom - top + 1, columns, top, left, at: (row, column) => read(top + row, left + column, arg.sheet)};
  }
  if (arg.kind === "cell") return {rows: 1, columns: 1, top: arg.row, left: arg.column, at: () => read(arg.row, arg.column, arg.sheet)};
  return {rows: 1, columns: 1, at: () => lg(arg, read)};
}

function* toolkitDataFormulaValues(args, read) {
  for (const arg of args) {
    const grid = toolkitDataFormulaGrid(arg, read);
    for (let row = 0; row < grid.rows; row++) for (let column = 0; column < grid.columns; column++) {
      yield grid.at(row, column);
    }
  }
}

function toolkitDataFormulaCheckCount(args, minimum, maximum = minimum) {
  if (args.length < minimum || args.length > maximum) bs("#WERT!");
}

function toolkitDataFormulaArrayShape(reference, test) {
  if (reference.rows !== test.rows || reference.columns !== test.columns) bs("#WERT!");
}

function toolkitDataFormulaCompare(a, b) {
  const x = q8(a);
  const y = q8(b);
  if (x !== null && y !== null) return Math.sign(x - y);
  const left = String(a).toLowerCase();
  const right = String(b).toLowerCase();
  return left < right ? -1 : left > right ? 1 : 0;
}

function toolkitDataWildcard(pattern, value) {
  const tokens = (pattern.toLowerCase().match(/~[~*?]|[\s\S]/gu) ?? []);
  const input = Array.from(value.toLowerCase());
  let token = 0;
  let index = 0;
  let star = -1;
  let resume = 0;
  while (index < input.length) {
    const next = tokens[token];
    if (next === "*") { star = token++; resume = index; }
    else if (next === "?" || (next?.length === 2 && next[0] === "~" ? next[1] : next) === input[index]) { token++; index++; }
    else if (star >= 0) { token = star + 1; index = ++resume; }
    else return false;
  }
  while (tokens[token] === "*") token++;
  return token === tokens.length;
}

function toolkitDataCriterion(value) {
  if (typeof value !== "string") return current => toolkitDataFormulaCompare(current, value) === 0;
  const [, operator = "=", text = ""] = /^(<=|>=|<>|=|<|>)?([\s\S]*)$/u.exec(value);
  if ((operator === "=" || operator === "<>") && /[*?~]/u.test(text)) {
    if (text.length > 255) bs("#WERT!");
    return current => (operator === "=") === (typeof current === "string" && toolkitDataWildcard(text, current));
  }
  return current => {
    const other = q8(text);
    const actual = q8(current);
    if (other !== null && actual === null) return operator === "<>";
    const order = toolkitDataFormulaCompare(current, text);
    return {"=": order === 0, "<>": order !== 0, "<": order < 0, ">": order > 0, "<=": order <= 0, ">=": order >= 0}[operator];
  };
}

function toolkitDataConditionalFormula(name, args, read) {
  const count = name.startsWith("COUNT");
  const average = name.startsWith("AVERAGE");
  const multiple = name.endsWith("IFS");
  toolkitDataFormulaCheckCount(args, multiple ? count ? 2 : 3 : 2, multiple ? 33 : count ? 2 : 3);
  const pairArgs = multiple ? args.slice(count ? 0 : 1) : args.slice(0, 2);
  if (pairArgs.length % 2) bs("#WERT!");
  const tested = [];
  for (let index = 0; index < pairArgs.length; index += 2) {
    tested.push({grid: toolkitDataFormulaGrid(pairArgs[index], read), rule: toolkitDataCriterion(lg(pairArgs[index + 1], read))});
  }
  const total = count ? tested[0].grid : toolkitDataFormulaGrid(multiple ? args[0] : args[2] ?? args[0], read);
  for (const {grid} of tested) toolkitDataFormulaArrayShape(total, grid);
  let sum = 0;
  let hits = 0;
  for (let y = 0; y < total.rows; y++) for (let x = 0; x < total.columns; x++) {
    if (!tested.every(({grid, rule}) => rule(grid.at(y, x)))) continue;
    if (count) hits++;
    else {
      const current = total.at(y, x);
      if (typeof current === "number") { sum += current; hits++; }
    }
  }
  if (count) return hits;
  if (average && !hits) bs("#DIV/0!");
  return sg(average ? sum / hits : sum);
}

function toolkitDataLookupVector(grid) {
  if (grid.rows > 1 && grid.columns > 1) bs("#WERT!");
  return {length: Math.max(grid.rows, grid.columns), at: index => grid.at(grid.rows === 1 ? 0 : index, grid.rows === 1 ? index : 0)};
}

function toolkitDataLookupCompare(left, right) {
  const ranks = {number: 0, string: 1, boolean: 2};
  if (typeof left !== typeof right) return Math.sign(ranks[typeof left] - ranks[typeof right]);
  const a = typeof left === "string" ? left.toLowerCase() : left;
  const b = typeof right === "string" ? right.toLowerCase() : right;
  return a < b ? -1 : a > b ? 1 : 0;
}

function toolkitDataSearchVector(needle, ordered, mode, reverse = false, wildcards = false) {
  let closest = -1;
  let best;
  const pattern = wildcards && typeof needle === "string" && /[*?~]/u.test(needle);
  if (pattern && needle.length > 255) bs("#WERT!");
  for (let offset = 0; offset < ordered.length; offset++) {
    const index = reverse ? ordered.length - 1 - offset : offset;
    const value = ordered.at(index);
    const compare = toolkitDataLookupCompare(value, needle);
    if (pattern ? typeof value === "string" && toolkitDataWildcard(needle, value) : compare === 0) {
      if (!mode) return index;
      closest = index;
      best = value;
    } else if (mode && compare === mode && (closest === -1 ||
      toolkitDataLookupCompare(value, best) * mode <= 0)) { closest = index; best = value; }
  }
  return closest;
}

function toolkitDataLookupFormula(name, args, read, scalar, integer) {
  const provided = index => args[index] && args[index].kind !== "missing";
  if (name === "INDEX") {
    toolkitDataFormulaCheckCount(args, 2, 3);
    const grid = toolkitDataFormulaGrid(args[0], read);
    const vector = !provided(2) && grid.rows === 1;
    const row = vector ? 1 : integer(1);
    const column = vector ? integer(1) : provided(2) ? integer(2) : 1;
    if (row < 1 || row > grid.rows || column < 1 || column > grid.columns) bs("#BEZUG!");
    return grid.at(row - 1, column - 1);
  }
  if (name === "MATCH") {
    toolkitDataFormulaCheckCount(args, 2, 3);
    const mode = provided(2) ? integer(2) : 1;
    if (![-1, 0, 1].includes(mode)) bs("#WERT!");
    const hit = toolkitDataSearchVector(scalar(0), toolkitDataLookupVector(toolkitDataFormulaGrid(args[1], read)), -mode, false, mode === 0);
    return hit === -1 ? bs("#NV") : hit + 1;
  }
  if (name === "XLOOKUP") {
    toolkitDataFormulaCheckCount(args, 3, 6);
    const source = toolkitDataLookupVector(toolkitDataFormulaGrid(args[1], read));
    const result = toolkitDataLookupVector(toolkitDataFormulaGrid(args[2], read));
    if (source.length !== result.length) bs("#WERT!");
    const mode = provided(4) ? integer(4) : 0;
    const direction = provided(5) ? integer(5) : 1;
    if (![-1, 0, 1, 2].includes(mode) || ![-1, 1].includes(direction)) bs("#WERT!");
    const hit = toolkitDataSearchVector(scalar(0), source, mode === 2 ? 0 : mode, direction === -1, mode === 2);
    return hit >= 0 ? result.at(hit) : provided(3) ? scalar(3) : bs("#NV");
  }
  toolkitDataFormulaCheckCount(args, 3, 4);
  const source = toolkitDataFormulaGrid(args[1], read);
  const index = integer(2);
  const horizontal = name === "HLOOKUP";
  if (index < 1 || index > (horizontal ? source.rows : source.columns)) bs("#BEZUG!");
  const mode = !provided(3) || !!z8(scalar(3)) ? -1 : 0;
  const vector = {length: horizontal ? source.columns : source.rows, at: offset => horizontal ? source.at(0, offset) : source.at(offset, 0)};
  const hit = toolkitDataSearchVector(scalar(0), vector, mode, false, mode === 0);
  return hit === -1 ? bs("#NV") : horizontal ? source.at(index - 1, hit) : source.at(hit, index - 1);
}

const toolkitDataSingleMath = {
  SQRT: Math.sqrt, INT: Math.floor, SIGN: Math.sign, EXP: Math.exp, LN: Math.log, LOG10: Math.log10,
  SIN: Math.sin, COS: Math.cos, TAN: Math.tan,
};
const toolkitDataTextCase = {LOWER: text => text.toLowerCase(), UPPER: text => text.toUpperCase(), TRIM: text => text.trim().replace(/ +/gu, " ")};

function toolkitDataEvaluate(name, args, readCell) {
  let accesses = 0;
  const read = Object.assign((...coordinate) => {
    if (++accesses > 200000) bs("#LIMIT!");
    return readCell(...coordinate);
  }, {row: readCell.row, column: readCell.column});
  const scalar = index => lg(args[index], read);
  const number = index => z8(scalar(index));
  const integer = index => Math.trunc(number(index));
  const count = (min, max) => toolkitDataFormulaCheckCount(args, min, max);
  if (Object.hasOwn(toolkitDataSingleMath, name)) { count(1); return sg(toolkitDataSingleMath[name](number(0))); }
  if (Object.hasOwn(toolkitDataTextCase, name)) { count(1); return toolkitDataTextCase[name](_a(scalar(0))); }
  if (["SUMIF", "COUNTIF", "AVERAGEIF", "SUMIFS", "COUNTIFS", "AVERAGEIFS"].includes(name)) return toolkitDataConditionalFormula(name, args, read);
  if (["INDEX", "MATCH", "VLOOKUP", "HLOOKUP", "XLOOKUP"].includes(name)) return toolkitDataLookupFormula(name, args, read, scalar, integer);
  if (name === "PI") { count(0); return Math.PI; }
  if (name === "POWER") { count(2); return sg(number(0) ** number(1)); }
  if (name === "LOG") {
    count(1, 2);
    const base = args.length === 2 ? number(1) : 10;
    return sg(Math.log(number(0)) / Math.log(base));
  }
  if (["TRUNC", "ROUNDUP", "ROUNDDOWN"].includes(name)) {
    count(name === "TRUNC" ? 1 : 2, 2);
    const value = number(0);
    const digits = args.length === 2 ? integer(1) : 0;
    if (Math.abs(digits) > 308) bs("#ZAHL!");
    const scale = 10 ** digits;
    const amount = Math.abs(value * scale);
    const adapted = Math.abs(Math.round(amount) - amount) <= Math.min(1e-8, Number.EPSILON * amount * 4) ? Math.round(amount) : amount;
    return sg(Math.sign(value) * (name === "ROUNDUP" ? Math.ceil(adapted) : Math.floor(adapted)) / scale);
  }
  if (name === "IFERROR" || name === "IFNA") {
    count(2);
    try { return scalar(0); }
    catch (error) {
      if (!(error instanceof H4) || ["#ZIRKEL!", "#LIMIT!"].includes(error.message) || name === "IFNA" && error.message !== "#NV") throw error;
      return scalar(1);
    }
  }
  if (name === "NOT") { count(1); return !number(0); }
  if (name === "AND" || name === "OR") {
    count(1, 255);
    let known = false;
    let result = name === "AND";
    for (const value of toolkitDataFormulaValues(args, read)) {
      if (typeof value !== "boolean" && typeof value !== "number") continue;
      known = true;
      result = name === "AND" ? result && !!value : result || !!value;
    }
    return known ? result : bs("#WERT!");
  }
  if (["ROW", "COLUMN", "ROWS", "COLUMNS"].includes(name)) {
    count(name.endsWith("S") ? 1 : 0, 1);
    const arg = args[0];
    const grid = arg ? toolkitDataFormulaGrid(arg, read) : {top: read.row, left: read.column};
    if (name === "ROWS") return grid.rows;
    if (name === "COLUMNS") return grid.columns;
    const position = name === "ROW" ? grid.top : grid.left;
    return Number.isInteger(position) ? position + 1 : bs("#WERT!");
  }
  if (name === "LEN") { count(1); return _a(scalar(0)).length; }
  if (["LEFT", "RIGHT", "MID"].includes(name)) {
    count(name === "MID" ? 3 : 1, name === "MID" ? 3 : 2);
    const text = _a(scalar(0));
    const start = args.length > 1 ? integer(1) : 1;
    const length = name === "MID" ? integer(2) : start;
    if (start < (name === "MID" ? 1 : 0) || length < 0) bs("#WERT!");
    return name === "LEFT" ? text.slice(0, length) : name === "RIGHT" ?
      text.slice(Math.max(0, text.length - length)) : text.slice(start - 1, start - 1 + length);
  }
  if (["CONCAT", "CONCATENATE", "TEXTJOIN"].includes(name)) {
    const joined = name === "TEXTJOIN";
    count(joined ? 3 : 1, 255);
    const separator = joined ? _a(scalar(0)) : "";
    const omitEmpty = joined && !!number(1);
    let text = "";
    let seen = false;
    for (const value of toolkitDataFormulaValues(joined ? args.slice(2) : args, read)) {
      const part = _a(value);
      if (omitEmpty && !part) continue;
      if (text.length + (seen ? separator.length : 0) + part.length > 32767) bs("#WERT!");
      text += (seen ? separator : "") + part;
      seen = true;
    }
    return text;
  }
  if (name === "SUMPRODUCT") {
    count(1, 16);
    const grids = args.map(arg => toolkitDataFormulaGrid(arg, read));
    const first = grids[0];
    for (const grid of grids) toolkitDataFormulaArrayShape(first, grid);
    let sum = 0;
    for (let y = 0; y < first.rows; y++) for (let x = 0; x < first.columns; x++) {
      sum += grids.reduce((value, grid) => {
        const element = grid.at(y, x);
        return value * (typeof element === "number" ? element : 0);
      }, 1);
    }
    return sg(sum);
  }
  count(1, 255);
  const values = [...toolkitDataFormulaValues(args, read)];
  if (name === "COUNTBLANK") return values.filter(value => value === "").length;
  const numeric = values.filter(value => typeof value === "number");
  if (name === "PRODUCT") return numeric.length ? sg(numeric.reduce((total, value) => total * value, 1)) : 0;
  if (name === "MEDIAN") {
    if (!numeric.length) bs("#ZAHL!");
    numeric.sort((a, b) => a - b);
    const center = Math.floor(numeric.length / 2);
    return numeric.length % 2 ? numeric[center] : numeric[center - 1] / 2 + numeric[center] / 2;
  }
  const divisor = numeric.length - Number(name === "STDEV.S");
  if (divisor < 1) bs("#DIV/0!");
  let mean = 0;
  let squares = 0;
  numeric.forEach((value, index) => {
    const difference = value - mean;
    mean += difference / (index + 1);
    squares += difference * (value - mean);
  });
  return sg(Math.sqrt(Math.max(0, squares / divisor)));
}

const toolkitDataFormulaExamples = [
  ["Rechnen", "=A1*B1"],
  ["Summieren", "=SUMME(A1:A10)"],
  ["Runden und Bedingungen", "=WENN(B2>10;RUNDEN(B2;1);0)"],
  ["Potenzen und Wurzeln", "=POTENZ(A1;2)+WURZEL(B1)"],
  ["Statistik", "=STABW.S(B2:B20)"],
  ["Bedingte Summe", '=SUMMEWENNS(C2:C20;A2:A20;"Ost";B2:B20;">10")'],
  ["Bedingt zählen", '=ZÄHLENWENN(A2:A20;"Art*")'],
  ["Gewichtete Summe", "=SUMMENPRODUKT(A2:A20;B2:B20)"],
  ["Werte nachschlagen", '=XVERWEIS(A2;D2:D20;E2:E20;"Kein Treffer")'],
  ["Fehler abfangen", "=WENNFEHLER(A1/B1;0)"],
  ["Text verknüpfen", '=TEXTVERKETTEN(", ";WAHR;A2:A10)'],
  ["Laufende Nummer", "=ZEILE()-1"],
];

async function toolkitDataFormulaCatalogue() {
  const sheet = ve;
  const examples = toolkitDataFormulaExamples.map(([label, value]) => ({label: label + " · " + value, value}));
  const answer = await Kt("Formelkatalog", [
    {message: "Englische Excel-Funktionsnamen und die deutschen Namen der Beispiele werden unterstützt. Für Dezimalkommas nutze Semikolons als Argumenttrenner, z. B. =RUNDEN(1,234;2). Fixiere einen Bezug mit $, z. B. $A$1."},
    {name: "formula", label: "Beispiel", options: examples},
  ], "In Formelzeile übernehmen");
  if (answer && sheet && ve === sheet) KZ(answer.formula);
}

async function toolkitDataProgramFormula() {
  if (!ve) return;
  N0(true);
  const sheet = ve;
  const selection = N1();
  const active = {...sheet.selected};
  const used = NV(sheet.cells);
  const defaults = sheet.cells.get(tr(active.row, active.column));
  const result = await Kt("Formel anwenden", [
    {message: "Schreibe die Formel für die erste Zielzelle. Beim Ausfüllen passen sich relative Bezüge an. Absolute Bezüge wie $A$1 bleiben fest."},
    {name: "formula", label: "Formel", value: defaults?.startsWith("=") ? defaults : "=", required: true, maxLength: 2048},
    {name: "scope", label: "Ziel", options: [
      {value: "range", label: "Zellbereich"},
      {value: "row", label: "Aktive Zeile bis zur letzten belegten Spalte"},
      {value: "column", label: "Aktive Spalte bis zur letzten belegten Zeile"},
    ], prepare(select) {
      const field = select.form.elements.range;
      const sync = () => { field.disabled = select.value !== "range"; field.closest("label").hidden = field.disabled; };
      select.addEventListener("change", sync);
      sync();
    }},
    {name: "range", label: "Zellbereich", value: fc(selection), required: true},
    {name: "existing", label: "Vorhandene Zellen", options: [
      {value: "empty", label: "Nur leere Zellen"},
      {value: "replace", label: "Vorhandene Werte ersetzen"},
    ]},
  ], "Anwenden");
  if (!result || ve !== sheet) return;
  const formula = result.formula.trim();
  if (formula[0] !== "=" || !Qne(formula)) {
    $r("Die Formel ist ungültig. Verwende = und eine unterstützte Funktion oder einen Zellbezug.");
    return;
  }
  const box = result.scope === "row" ? {top: active.row, bottom: active.row, left: active.column, right: Math.max(active.column, used.right)}
    : result.scope === "column" ? {top: active.row, bottom: Math.max(active.row, used.bottom), left: active.column, right: active.column}
    : Hh(result.range ?? "");
  if (!box) { $r("Gib einen gültigen Bereich ein, zum Beispiel C2:C20."); return; }
  const changes = [];
  for (let row = box.top; row <= box.bottom; row++) for (let column = box.left; column <= box.right; column++) {
    const key = tr(row, column);
    const raw = $v(formula, row - box.top, column - box.left);
    const previous = sheet.cells.get(key);
    if ((result.existing === "replace" || !previous) && raw !== previous) changes.push({row, column, raw});
  }
  if (changes.length) zk(sheet, changes);
  Me("scroll").focus({preventScroll: true});
  $r(changes.length ? (changes.length === 1 ? "Formel in 1 Zelle angewendet." : "Formel in " + changes.length + " Zellen angewendet.")
    : "Keine Zielzellen geändert.");
}
