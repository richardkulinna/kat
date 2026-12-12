// Run against built HTML in Chromium with Playwright, Python (openpyxl,
// python-docx, python-pptx) and Poppler's pdftotext installed.
// PLAYWRIGHT_MODULE can point at a shared Playwright installation.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import fs from "node:fs";
import {createRequire} from "node:module";
import {tmpdir} from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const root = fs.mkdtempSync(path.join(tmpdir(), "toolkit-office-regression-"));
assert(process.argv[2], "Pass the built Toolkit HTML path as the first argument");
const source = fs.readFileSync(process.argv[2], "utf8");

const workbookFixture = String.raw`from datetime import timedelta
from pathlib import Path
import sys
from openpyxl import Workbook
from openpyxl.worksheet.datavalidation import DataValidation

root = Path(sys.argv[1])
workbook = Workbook()
for index, (sheet, hours) in enumerate([(workbook.active, [8, 9]), (workbook.create_sheet(), [10])], 1):
    sheet.title = f"Woche {index}"
    sheet.append(["Tag", "Zeit", "Projekt"])
    for row, value in enumerate(hours, 2):
        sheet.append([f"Tag {row - 1}", timedelta(hours=value), "Projekt A"])
        sheet.cell(row, 2).number_format = "[h]:mm"
    validation = DataValidation(type="list", formula1='"Projekt A,Projekt B"', allow_blank=True, showDropDown=False)
    sheet.add_data_validation(validation)
    validation.add("C2:C6")
    sheet["B6"].number_format = "[h]:mm"
workbook.active = 1
sheet["A4"], sheet["B4"] = "Gesamtzeit", "=SUM('Woche 1'!B2:B3,B2)"
sheet["B4"].number_format = "[h]:mm"
workbook.save(root / "hours.xlsx")
`;

const verifyFiles = String.raw`from datetime import timedelta
from pathlib import Path
import sys
from docx import Document
from openpyxl import load_workbook
from pptx import Presentation

output = Path(sys.argv[1])
workbook_path = output / "hours-edit.xlsx"
workbook = load_workbook(workbook_path)
assert workbook.sheetnames == ["Woche 1", "Woche 2"]
for sheet in workbook:
    assert sheet["B6"].value is None and sheet["B6"].number_format == "[h]:mm"
    rules = sheet.data_validations.dataValidation
    assert len(rules) == 1
    assert str(rules[0].sqref) == "C2:C6" and rules[0].type == "list"
    assert rules[0].formula1 == '"Projekt A,Projekt B"'
    assert rules[0].allowBlank and not rules[0].showDropDown
total = workbook["Woche 2"]["B4"]
assert total.value == "=SUM('Woche 1'!B2:B3,B2)" and total.number_format == "[h]:mm"
cached = load_workbook(workbook_path, data_only=True)
assert cached["Woche 2"]["B4"].value == timedelta(hours=28)
assert any(paragraph.text == "Bearbeiteter Absatz."
           for paragraph in Document(output / "writer-edit.docx").paragraphs)
assert any(shape.has_text_frame and shape.text == "Bearbeiteter Folientext."
           for shape in Presentation(output / "slides-edit.pptx").slides[0].shapes)
print("Independent parsers confirmed the Excel formula, duration format, dropdowns, blank cells, DOCX and PPTX content.")
`;

const anchor = "function wct({goHome:t,view,restore}){";
assert(source.includes(anchor));
const html = source.replace(anchor, `
  window.officeTest = (() => {
    const bytes = async data => Array.from(new Uint8Array(await (await data).arrayBuffer()));
    const file = (data, name) => new File([new Uint8Array(data)], name);
    const duration = () => ({value: Hc(ve)(3, 1), format: ve.formats.get(241),
      display: V8(Hc(ve)(3,1),ve.formats.get(241),ve.date1904)});
    return {
      async workbook(data) { await Ls.data.openFile(file(data, "hours.xlsx")); return duration(); },
      async edit() {
        zk(ve,[{row:1,column:1,raw:String(11/24)}]);
        const roundTrip = MD(eL(ve));
        return {result:duration(), validation:roundTrip.validations, futureRow:roundTrip.cells.get(401),
          export:await bytes(xst(ve).write())};
      },
      writer() {
        De.editor.commands.setContent("<h1>Office-Prüfung Write</h1><p>Absatz zum Bearbeiten.</p>");
        return bytes(eB(De));
      },
      async writerImport(data) {
        const original = file(data, "Office-Prüfung.docx");
        await Ls.writer.openFile(original);
        const before = De.editor.getText();
        De.editor.commands.setContent("<h1>Office-Prüfung Write</h1><p>Bearbeiteter Absatz.</p>");
        const docx = await bytes(eB(De));
        return {before, docx};
      },
      async slides() {
        const deck = Sb({title:"Office-Prüfung Present", slides:[{objects:[
          {type:"text",text:"Office-Prüfung Present",x:60,y:70,w:700,h:90},
          {type:"text",text:"Text zum Bearbeiten.",x:60,y:175,w:700,h:90},
        ]}]});
        return bytes(nfe(deck));
      },
      async slidesImport(data) {
        await Ls.slides.openFile(file(data, "Office-Prüfung.pptx"));
        const object = yt().objects.find(item=>item.text==="Text zum Bearbeiten.");
        const before = object?.text;
        if(!object) return {before};
        en(()=>{object.text="Bearbeiteter Folientext.";});
        return {before, pptx:await bytes(nfe(ze))};
      }
    };
  })();
` + anchor);
(async () => {
  execFileSync("python", ["-c", workbookFixture, root], {stdio:"inherit"});
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium", args:["--no-sandbox"]});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:940}});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*",route=>route.request().url()==="https://office.test/" ?
      route.fulfill({body:html,contentType:"text/html; charset=utf-8"}) : route.abort());
    await page.context().addInitScript(()=>window===window.top&&localStorage.setItem("kulinna-tour-v1","done"));
    await page.goto("https://office.test/");
    await page.waitForFunction(()=>window.officeTest&&!document.documentElement.hasAttribute("data-toolkit-booting"));
    const data = [...fs.readFileSync(path.join(root,"hours.xlsx"))];
    const original = await page.evaluate(data=>officeTest.workbook(data),data);
    assert.equal(original.display,"27:00");
    assert.equal(original.format.number,"elapsedMinutes");
    const result = await page.evaluate(()=>officeTest.edit());
    assert.equal(result.result.display,"28:00");
    assert.equal(result.futureRow,undefined);
    assert.equal(result.validation[0].formula1,'"Projekt A,Projekt B"');
    fs.writeFileSync(path.join(root,"hours-edit.xlsx"),Buffer.from(result.export));
    console.log("XLSX from actual Data importer/serializer: 27:00 → 28:00, validation and future blank retained");

    await page.locator('#at-rail [data-at="writer"]').click();
    await page.locator("#overview-new").click();
    await page.locator(".writer-paper:visible .writer-document").waitFor();
    const writer = await page.evaluate(()=>officeTest.writer());
    fs.writeFileSync(path.join(root,"writer.docx"),Buffer.from(writer));
    await page.evaluate(()=>{window.print=()=>{};document.querySelector("#writer-workspace [data-cmd=print]").click();});
    await page.waitForFunction(()=>document.querySelector("#print-document").textContent.includes("Office-Prüfung Write"));
    await page.pdf({path:path.join(root,"writer.pdf"),printBackground:true,preferCSSPageSize:true});
    const writerImport = await page.evaluate(data=>officeTest.writerImport(data),writer);
    assert.match(writerImport.before,/Absatz zum Bearbeiten/);
    fs.writeFileSync(path.join(root,"writer-edit.docx"),Buffer.from(writerImport.docx));
    console.log("Writer DOCX exports, reopens, edits and exports again. Writer PDF emitted via print layout.");

    const slides = await page.evaluate(()=>officeTest.slides());
    fs.writeFileSync(path.join(root,"slides.pptx"),Buffer.from(slides));
    const slidesImport = await page.evaluate(data=>officeTest.slidesImport(data),slides);
    assert.equal(slidesImport.before,"Text zum Bearbeiten.");
    fs.writeFileSync(path.join(root,"slides-edit.pptx"),Buffer.from(slidesImport.pptx));
    assert.deepEqual(errors,[]);
    const pdfText = execFileSync("pdftotext",[path.join(root,"writer.pdf"),"-"],{encoding:"utf8"});
    assert.match(pdfText,/Office-Prüfung Write/);
    assert.match(pdfText,/Absatz zum Bearbeiten/);
    execFileSync("python", ["-c", verifyFiles, root], {stdio:"inherit"});
    console.log("Present PPTX exports, reopens, edits and exports again.");
    console.log(`Generated test files are in ${root}`);
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
