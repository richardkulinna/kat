"""Regression: same comment on both pages in KPDF, PDF and after reopening."""
from pathlib import Path
import io,sys,json,zipfile,fitz
from pypdf import PdfReader
from playwright.sync_api import sync_playwright
marker="function wct({goHome:t,view,restore}){"
html=Path(sys.argv[1]).read_text()
assert html.count(marker)==1
probe="""
window.check110={
 async open(){
   await UY.pdf;
   const source=await $o.create();
   for(const text of ['Anfang','Ende']){
     const sheet=source.addPage([600,480]);
     sheet.drawText(text,{x:52,y:text==='Anfang'?55:410,size:20});
   }
   await Ls.pdf.openFile(new File([await source.save()],"Versuch.pdf",{type:"application/pdf"}));
   us('pdf',{focus:false});Be.zoom='0.75';await SA();
 },
 select(){
   const [a,b]=[0,1].map(n=>Gk.children[n].querySelector('.textLayer span[role=presentation]').firstChild);
   getSelection().setBaseAndExtent(a,0,b,b.length);
 },
 async count(){return (await pdf82Review(Be)).rows.length},
 async reload(){const file=await Wlt(Be.id);await Bke(file);return [...new Uint8Array(await file.arrayBuffer())]},
 async pdf(){return Array.from(await toolkitWritePdfOutput({...Be,project:NY(Be.project)}))}
};
"""
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':910})
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    url="https://tools.kulinna.art/toolkit/studio/"
    p.route("**/*",lambda r:r.fulfill(body=html.replace(marker,probe+marker),content_type="text/html; charset=utf-8") if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    p.evaluate('check110.open()')
    p.locator('[data-pdf77="1"] .textLayer span[role=presentation]').first.wait_for()
    p.evaluate("check110.select()")
    p.locator("#pdf77-comment").click()
    p.get_by_role('textbox',name='Kommentar schreiben').fill('Beide Seiten')
    if len(sys.argv)>2:p.screenshot(path=sys.argv[2])
    p.locator('button[aria-label="Kommentar speichern"]').click()
    p.wait_for_function("async()=>await check110.count()===1")
    for mode in ['initial','reopened']:
        data=bytes(p.evaluate("check110.pdf()"))
        pdf=PdfReader(io.BytesIO(data))
        with fitz.open(stream=data,filetype='pdf') as reader:
            for index in range(2):
                mark,=pdf.pages[index]['/Annots']
                assert mark.get_object()['/Contents']=='Beide Seiten'
                assert len(mark.get_object()['/QuadPoints'])==8
                sheet=reader[index]
                annotation,=sheet.annots()
                assert annotation.info["content"]=='Beide Seiten'
                assert ['Anfang','Ende'][index] in sheet.get_textbox(annotation.rect+(-2,-6,2,6))
        if mode=='initial':
            archive=bytes(p.evaluate('check110.reload()'))
            with zipfile.ZipFile(io.BytesIO(archive)) as f:
                row,=json.loads(f.read('project.json'))['reviewComments']
                assert len(row['anchor']['pdfParts110'])==2
        print(mode,'PDF annotations verified with pypdf and PyMuPDF')
    assert not errors,errors
    browser.close()
