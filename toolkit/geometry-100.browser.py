"""Rotated layers, reflow, review export and KPDF reload. Pass HTML, optional output directory."""
import io
import json
from pathlib import Path
import subprocess
import sys
import zipfile

import fitz
from pypdf import PdfReader
from playwright.sync_api import sync_playwright, expect

out = Path(sys.argv[2]) if len(sys.argv)>2 else None
if out:
    out.mkdir(parents=True, exist_ok=True)
name = "Klara Weiß"
comment = "Höhe der Kuppel prüfen ✓"
marker = "function wct({goHome:t,view,restore}){"
html = Path(sys.argv[1]).read_text()
assert html.count(marker) == 1
html = html.replace(marker, r"""
window.geometry100 = {
  async open(rotation){
    await UY.pdf;
    const source=await $o.create();
    const sheet=source.addPage([600,800]);
    sheet.setCropBox(10,15,570,765);
    sheet.setRotation(Jt(rotation));
    const left=["Alpha","Ein langer Absatz links","Beta","Delta","Schluss"];
    const right=["Gamma","Rechte Textspalte","Mitte","Zusatz","Ende"];
    for(let i=0;i<5;i++){
      sheet.drawText(left[i],{x:40,y:700-i*35,size:18});
      sheet.drawText(right[i],{x:335,y:700-i*35,size:18});
    }
    source.addPage([600,800]).drawText("Andere Seite");
    await Ls.pdf.openFile(new File([await source.save()],"Sternwarte-"+rotation+".pdf",{type:"application/pdf"}));
    us("pdf",{focus:false});
  },
  async turn(degrees){
    getSelection().removeAllRanges();
    Be.project.pages[0].rotation=degrees;
    LY(); await SA();
  },
  select(from,to) {
    const layer=document.querySelector('[data-pdf77="0"] .textLayer');
    const spans=[...layer.querySelectorAll("span[role=presentation]")].filter(s=>s.textContent.trim());
    const sel=getSelection(),start=spans[from].firstChild,end=spans[to].firstChild;
    sel.setBaseAndExtent(start,0,end,end.length);
  },
  read(){
    const layer=document.querySelector('[data-pdf77="0"] .textLayer');
    const {anchor}=toolkitCommentCapture("pdf",layer);
    const clipboardData=new DataTransfer();
    document.dispatchEvent(new ClipboardEvent("copy",{clipboardData,cancelable:true}));
    return [anchor.quote,clipboardData.getData("text/plain"),anchor.pdfBoxes];
  },
  async snapshot(){
    const data=await Wlt(Be.id);
    await Bke(data);
    Be.project.pages.reverse();
    Be.project.pages[1].rotation=90;
    return Array.from(new Uint8Array(await data.arrayBuffer()));
  },
  async write(){
    return Array.from(await toolkitWritePdfOutput({...Be,project:NY(Be.project)}));
  },
  async comments(){return (await pdf82Review(Be)).rows}
};
""" + marker)

# PDF user-space positions are independent of /Rotate and any view-only turn.
def inspect(data, page_index, rotation):
    obj = PdfReader(io.BytesIO(data)).pages[page_index]
    note, = [a.get_object() for a in obj['/Annots']]
    assert obj.rotation == rotation
    assert (note['/Subtype'], str(note['/T']), str(note['/Contents'])) == ('/Highlight', name, comment)
    assert note['/NM'].startswith('kt-') and '/N' in note['/AP']
    q = note['/QuadPoints']
    assert len(q) == 24
    for i, width in enumerate((46,181,37)):
        left, top, right, _, _, bottom, *_ = q[i*8:i*8+8]
        assert abs(left-40)<1 and abs(right-40-width)<2 and abs(top-715+i*35)<2 and abs(top-bottom-18)<1, q
    with fitz.open(stream=data,filetype='pdf') as pdf:
        page=pdf[page_index]
        annotation, = page.annots()
        assert annotation.type[1]=='Highlight'
        assert (annotation.info["title"], annotation.info["content"]) == (name, comment)
        assert not list(pdf[1-page_index].annots())
        assert len(annotation.vertices)==12
        for i, text in enumerate(("Alpha","Ein langer Absatz links","Beta")):
            points=annotation.vertices[i*4:i*4+4]
            rect=fitz.Rect(points[0],points[3])
            assert page.get_textbox(rect+(-2,-6,2,6)).strip()==text, (text,rect)
        assert page.get_pixmap(annots=True).samples!=page.get_pixmap(annots=False).samples
    print("pypdf and MuPDF agree on author, text and three quads", page_index, rotation, flush=True)


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':820})
    p.set_default_timeout(12000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    url="https://tools.kulinna.art/toolkit/studio/"
    p.route("**/*",lambda r:r.fulfill(body=html,content_type="text/html; charset=utf-8") if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=60000)
    spans=p.locator('[data-pdf77="0"] .textLayer span[role=presentation]')
    for native in (0,90,180,270):
        p.evaluate("r=>geometry100.open(r)",native)
        spans.first.wait_for()
        for turn in (0,90,180,270):
            if turn:
                p.evaluate("r=>geometry100.turn(r)",turn)
                spans.first.wait_for()
            for a,b,quote in ((1,5,"Gamma Rechte Textspalte Mitte"),
                              (6,3,"Delta Schluss Gamma Rechte Textspalte"),
                              (0,4,"Alpha Ein langer Absatz links Beta")):
                p.evaluate("([a,b])=>geometry100.select(a,b)",[a,b])
                p.wait_for_function("""expected=>{
                  const layer=document.querySelector('[data-pdf77="0"] .pdf81-selection');
                  return layer&&layer.pdf82Boxes&&geometry100.read()[1]===expected;
                }""",arg=quote,timeout=4000)
                text,copy,boxes=p.evaluate("geometry100.read()")
                assert text==copy==quote and len(boxes)==(4 if a==6 else 3), (text,copy,boxes)
                if p.evaluate("!!document.querySelector('.pdf81-selection')?.pdf82Boxes?.some(box=>box.ink122)"):
                    # Trim on the glyph-height axis, including subsequent editor rotation.
                    checks=p.evaluate("""turn=>{
                      const host=document.querySelector('[data-pdf77="0"] .pdf81-selection');
                      return [...host.children].map((e,i)=>{
                        const b=host.pdf82Boxes[i];
                        if(!b.ink122)return true;
                        const vertical=((b.turn||0)+turn)%180!==0;
                        const m=e.style.clipPath.match(/[.0-9]+(?=%)/g)?.map(Number)||[];
                        if(!m.length)return false;
                        const [top,right=top,bottom=top,left=right]=m;
                        return vertical?top+bottom===0&&right+left>0:right+left===0&&top+bottom>0;
                      });
                    }""",turn)
                    assert all(checks),(checks,native,turn)
                if a==0:
                    # Invert native /Rotate to compare the line to the source CropBox.
                    x,y=boxes[0]['x'],boxes[0]['y']
                    w,h=boxes[0]['width'],boxes[0]['height']
                    ux,uy=[(x,y),(y,1-x-w),(1-x-w,1-y-h),(1-y-h,x)][native//90]
                    assert abs(ux-30/570)<.001 and abs(uy-65/765)<.002, (native,turn,boxes)
            if out and turn==0:
                p.screenshot(path=str(out/f"native-{native}.png"))
        p.evaluate("geometry100.turn(0)")
        spans.first.wait_for()
        spans.first.scroll_into_view_if_needed()
        p.evaluate("geometry100.select(0,4)")
        p.locator("#pdf77-comment").click()
        p.get_by_role('textbox',name='Kommentar schreiben').fill(comment)
        p.locator(".pdf-author100 input").fill(name)
        if out:
            p.screenshot(path=str(out/f"edit-{native}.png"))
        p.locator('button[aria-label="Kommentar speichern"]').click()
        p.wait_for_function("async()=> (await geometry100.comments()).length===1")
        inspect(bytes(p.evaluate("geometry100.write()")),0,native)
        archive=bytes(p.evaluate("geometry100.snapshot()"))
        with zipfile.ZipFile(io.BytesIO(archive)) as z:
            row,=json.loads(z.read('project.json'))['reviewComments']
            assert row["author"]==name and row['anchor']['quote']=="Alpha Ein langer Absatz links Beta"
        data=bytes(p.evaluate("geometry100.write()"))
        inspect(data,1,(native+90)%360)
        if out:
            f=out/f"reopened-{native}.pdf"
            f.write_bytes(data)
            subprocess.run(['pdftoppm','-png','-f','2','-l','2','-singlefile','-scale-to','640',str(f),str(f.with_suffix(''))],check=True)
        print("Native turn", native, "all editor turns, both columns and crossing verified",flush=True)
    assert not errors,errors
    browser.close()
