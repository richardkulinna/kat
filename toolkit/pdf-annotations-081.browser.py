"""Integration with an independent MuPDF reader. Usage: python pdf-annotations-081.browser.py kulinna-toolkit.html"""
from pathlib import Path
import sys, io, zipfile, json
import fitz
from pypdf import PdfReader
from playwright.sync_api import sync_playwright
anchor="function wct({goHome:t,view,restore}){"
html=Path(sys.argv[1]).read_text().replace(anchor,'''
window.pdfAnnotationQA={
async start(){
  await UY.pdf;
  const source=await $o.create();
  source.addPage([600,800]).drawText("Geheimbericht",{x:45,y:700,size:26});
  source.addPage([600,800]);
  await Ls.pdf.openFile(new File([await source.save()],"Beispiel.pdf",{type:"application/pdf"}));
  us("pdf",{focus:false});
},
async capture(){
  const layer=document.querySelector("#pdf-sheet-slot .textLayer");
  const {scope,anchor}=toolkitCommentCapture("pdf",layer);
  await toolkitCommentUpdate(scope,()=>[{id:"abc123",text:"Prüfung ✓",anchor}]);
  return anchor;
},
async readExported(){
  const raw=await toolkitWritePdfOutput({...Be,project:NY(Be.project)});
  return (await pdf82Review({project:{pages:[{source:0,marks:[]}],title:"Test"},file:IY(raw)},true)).text;
},
async archive(){
  const data=await Wlt(Be.id);
  if(!DY(Be))throw Error("Comment did not mark PDF dirty");
  await Bke(data);
  const review=await pdf82Review(Be);
  Be.project.pages.reverse();Be.project.pages[1].rotation=90;
  return [Array.from(new Uint8Array(await data.arrayBuffer())),review];
},
async export(){
  return Array.from(await toolkitWritePdfOutput({...Be,project:NY(Be.project)}));
}
};
'''+anchor)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(viewport={"width":1366,"height":850})
    page.on("pageerror",lambda e: print(str(e)))
    url="https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*",lambda r:r.fulfill(body=html,content_type="text/html; charset=utf-8") if r.request.url==url else r.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.evaluate('pdfAnnotationQA.start()')
    span=page.locator('#pdf-sheet-slot .textLayer span[role=presentation]').first
    span.wait_for(timeout=15000)
    rect=span.bounding_box()
    x,y=rect["x"],rect["y"]+rect["height"]/2
    page.mouse.move(x+1,y)
    page.mouse.down()
    page.mouse.move(x+rect["width"]-1,y,steps=12)
    page.locator('.pdf81-selection i').first.wait_for()
    assert page.locator("#pdf77-comment").count()==0
    page.mouse.up()
    page.locator("#pdf77-comment").wait_for()
    assert page.evaluate("getSelection().toString()")=="Geheimbericht"
    span.evaluate('''span=>{const sel=getSelection(), range=document.createRange();range.selectNodeContents(span.firstChild);sel.removeAllRanges();sel.addRange(range)}''')
    page.locator('#pdf77-comment').wait_for(timeout=5000)
    overlay=page.locator('.pdf81-selection i').first
    assert abs(overlay.bounding_box()['height']-span.bounding_box()['height'])<1
    anchor=page.evaluate('pdfAnnotationQA.capture()')
    print(anchor)
    page.evaluate('getSelection().removeAllRanges()')
    page.wait_for_timeout(100)
    assert overlay.count()==0
    assert span.evaluate('e=>getComputedStyle(e).color')=='rgba(0, 0, 0, 0)'
    for _ in range(2):
        data=bytes(page.evaluate('pdfAnnotationQA.export()'))
        annot=PdfReader(io.BytesIO(data)).pages[0]["/Annots"][0].get_object()
        assert annot["/Subtype"]=="/Highlight" and annot["/Contents"]=="Prüfung ✓"
        assert len(annot["/QuadPoints"])==8 and "/N" in annot["/AP"]
        with fitz.open(stream=data,filetype='pdf') as pdf:
            sheet=pdf[0]
            notes=list(sheet.annots())
            assert len(notes)==1 and notes[0].type[1]=='Highlight'
            assert notes[0].info['content']=='Prüfung ✓'
            assert notes[0].rect.x0<90 and notes[0].rect.y0<150
            assert not list(pdf[1].annots())
            print(notes[0].info,notes[0].rect)
            assert len(notes[0].vertices)==4
            assert 'Geheimbericht' in sheet.get_textbox(notes[0].rect + (-2,-8,2,8))
            assert pdf.xref_get_key(notes[0].xref,"AP")[0]=="dict"
            normal=sheet.get_pixmap(annots=False)
            highlighted=sheet.get_pixmap(annots=True)
            assert normal.samples!=highlighted.samples
    assert "Prüfung ✓" in page.evaluate("pdfAnnotationQA.readExported()")
    archive,review=page.evaluate("pdfAnnotationQA.archive()")
    assert len(review["rows"])==1
    assert review["rows"][0]["anchor"]["quote"]=="Geheimbericht"
    with zipfile.ZipFile(io.BytesIO(bytes(archive))) as z:
        report=z.read("Kommentare.txt").decode()
        print(report)
        assert "Prüfung ✓" in report and "Geheimbericht" in report and "Seite 1" in report
        assert json.loads(z.read("project.json"))["reviewComments"][0]["text"]=="Prüfung ✓"
        with fitz.open(stream=z.read("original.pdf"),filetype="pdf") as source:
            assert not list(source[0].annots())
    with fitz.open(stream=bytes(page.evaluate("pdfAnnotationQA.export()")),filetype="pdf") as pdf:
        assert not list(pdf[0].annots())
        sheet=pdf[1]
        assert sheet.rotation==90
        notes=list(sheet.annots())
        assert len(notes)==1 and notes[0].info["content"]=="Prüfung ✓"
        assert notes[0].rect.x0<90 and notes[0].rect.y0<150
    browser.close()
