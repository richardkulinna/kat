"""Integration with an independent MuPDF reader. Usage: python pdf-annotations-081.browser.py kulinna-toolkit.html"""
from pathlib import Path
import sys
import fitz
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
        with fitz.open(stream=data,filetype='pdf') as pdf:
            sheet=pdf[0]
            notes=list(sheet.annots())
            assert len(notes)==1 and notes[0].type[1]=='Text'
            assert notes[0].info['content']=='Prüfung ✓'
            assert notes[0].rect.x0<90 and notes[0].rect.y0<150
            assert not list(pdf[1].annots())
            print(notes[0].info,notes[0].rect)
    browser.close()
