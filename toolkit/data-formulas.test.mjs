import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

// Use the generated application so these checks cover the actual parser and fill rules.
const bundlePath = new URL("./updated-bundle.js", import.meta.url);
const bundleOptions = {skip: !existsSync(bundlePath) && "Build with KULINNA_BUILD_CHECK=1 to run the Data integration tests"};
let engine;
if (!bundleOptions.skip) {
  const bundle = readFileSync(bundlePath, "utf8");
  const start = bundle.indexOf("function tr(t,e){return t*80+e}");
  const end = bundle.indexOf("Nm();var Ua=", start);
  assert.ok(start >= 0 && end > start, "Run this test against the built Data bundle");
  engine = vm.runInNewContext(bundle.slice(start, end).replaceAll("Ar();", "") +
    "({address:zh, evaluate:eb, translate:$v, xlsx:NOe, parse:Qne, key:tr});");
}

const location = address => Object.values(engine.address(address));
const fixture = entries => new Map(Object.entries(entries).map(([address, raw]) =>
  [engine.key(...location(address)), raw]));

test("localized, conditional, lookup, and mathematical formulas recalculate", bundleOptions, () => {
  const cases = [
    ["=SUMMEWENNS(B2:B5;A2:A5;\"Ost\";C2:C5;\">2\")", 40],
    ["=ZÄHLENWENN(A2:A5;\"O*\")", 3],
    ["=WURZEL(81)+RUNDEN(1,234;2)", 10.23],
    ["=XVERWEIS(\"Nord\";A2:A5;B2:B5;\"Fehlt\")", 12],
    ["=_xlfn.XLOOKUP(\"Ost\",A2:A5,B2:B5,0,0,-1)", 31],
    ["=IFNA(VLOOKUP(\"none\",A2:B5,2,FALSE),42)", 42],
    ["=TEXTVERKETTEN(\", \";WAHR;A2:A4)", "Ost, Nord, Ost"],
    ["=INDEX(B2:C5,2,2)", 1],
    ["=ROUNDUP(-1.29,1)", -1.3],
    ["=WENNFEHLER(#DIV/0!;25)", 25],
    ["=IFNA(#N/A,7)", 7],
    ["=SUMMENPRODUKT(B2:B5;C2:C5)", 270],
    ["=ZEILE()+SPALTE()", 23],
    ["=MATCH(\">fast\",J2:J4,0)", 2],
    ["=COUNTIF(J2:J4,\"~*\")", 1],
    ["=SUMIFS(B2:B5,A1:A5,\"Ost\")", "#WERT!"],
    ["=_xlfn.XLOOKUP(15,B2:B5,C2:C5,,-1)", 1],
    ["=XVERWEIS(\"12\";B2:B5;A2:A5;\"Text\")", "Text"],
  ];
  const sheet = fixture({A2: "Ost", B2: "40", C2: "3", A3: "Nord", B3: "12", C3: "1",
    A4: "Ost", B4: "31", C4: "2", A5: "Oben", B5: "19", C5: "4", J2: "fast", J3: ">fast", J4: "*",
    ...Object.fromEntries(cases.map(([formula], index) => ["H" + (index + 3), formula]))});
  const evaluate = engine.evaluate(sheet);
  for (const [index, [formula, expected]] of cases.entries()) assert.equal(evaluate(...location("H" + (index + 3))), expected, formula);
  sheet.set(engine.key(...location("B2")), "50");
  assert.equal(engine.evaluate(sheet)(...location("H3")), 50);
});

test("fill respects fixed axes, quoted references, and bounds", bundleOptions, () => {
  assert.equal(engine.translate('=A2+$B2+C$1+$D$1+"E4"+\'Andere Werte\'!E4', 2, 1),
    '=B4+$B4+D$1+$D$1+"E4"+\'Andere Werte\'!F6');
  assert.equal(engine.translate("=A1", 0, -1), "=#BEZUG!");
  const cells = fixture({A1: "=WENNFEHLER(A1;1)", A2: "=FUNCTION(\"anything\")",
    A3: "=IFNA(#REF!,7)", A4: "=IFERROR(A2,11)"});
  const calculate = engine.evaluate(cells);
  assert.equal(calculate(...location("A1")), "#ZIRKEL!");
  assert.equal(calculate(...location("A2")), "#NAME?");
  assert.equal(calculate(...location("A3")), "#BEZUG!");
  assert.equal(calculate(...location("A4")), 11);
  assert.equal(engine.parse("=eval(\"a\")"), false);
});

test("XLSX formulas emit valid Excel separators, functions and error literals", bundleOptions, () => {
  const xlsx = expression => engine.xlsx(expression, new Map([["andere werte", "Andere Werte"]]));
  assert.equal(xlsx("=WURZEL(81)+RUNDEN(1,234;2)"), "SQRT(81)+ROUND(1.234,2)");
  assert.equal(xlsx('=XVERWEIS(2;\'Andere Werte\'!A1:A4;B1:B4;\"Leer\")'),
    '_xlfn.XLOOKUP(2,\'Andere Werte\'!A1:A4,B1:B4,\"Leer\")');
  assert.equal(xlsx("=WENNNV(#NV;25)"), "_xlfn.IFNA(#N/A,25)");
  assert.equal(xlsx("=UNBEKANNT(10)"), null);
});
