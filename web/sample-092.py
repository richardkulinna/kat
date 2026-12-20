"""Generate website media. Run with the built Toolkit HTML and an output folder."""
from pathlib import Path
import base64, io, random, subprocess, sys
import fitz
from PIL import Image
from playwright.sync_api import sync_playwright
from pypdf import PdfReader
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
for variant in ['Regular','Bold']:
    pdfmetrics.registerFont(TTFont('LiberationSans-'+variant,'/usr/share/fonts/truetype/liberation/LiberationSans-'+variant+'.ttf'))
from reportlab.lib.colors import HexColor

out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
data=io.BytesIO()
c=Canvas(data,pagesize=(540,660),invariant=True)
c.setTitle("Unter den Sternen")
c.setAuthor("kulinna.art")
rng=random.Random(920)
def line(x,y,content,size=15,weight='LiberationSans-Regular',ink='#10182C'):
    c.setFillColor(HexColor(ink))
    c.setFont(weight,size)
    assert x+c.stringWidth(content,weight,size)<525,content
    c.drawString(x,y,content)
for i in [1,2]:
    c.setFillColor(HexColor('#F8FAFB'))
    c.rect(0,0,540,660,stroke=0,fill=1)
    c.saveState()
    mask=c.beginPath()
    mask.rect(0,370,540,290)
    c.clipPath(mask,stroke=0)
    c.linearGradient(360,660,520,380,[HexColor('#0F1728'),HexColor('#472973'),HexColor('#B01667')])
    c.setFillColor(HexColor('#FFFFFF'))
    for _ in range(120):
        x,y=rng.uniform(0,540),rng.uniform(370,660)
        if x>370 or y<413:
            c.circle(x,y,rng.uniform(.25,1.15),stroke=0,fill=1)
    for r in [55,42,29]:
        c.setFillAlpha(.12 if r>29 else .95)
        c.circle(442,544,r,stroke=0,fill=1)
    c.restoreState()
    line(36,610,'STERNWARTE   /   OFFENE NACHT',11,'LiberationSans-Bold','#FAC0E4')
    line(36,522,'Unter den' if i==1 else 'Durch das',48,'LiberationSans-Bold','#FFFFFF')
    line(36,472,'Sternen' if i==1 else 'Teleskop',48,'LiberationSans-Bold','#FFFFFF')
    line(36,414,'Samstag, 12. September 2026' if i==1 else 'Drei Tipps für den ersten Blick',17,'LiberationSans-Regular','#FFFFFF')
    if i==1:
        line(36,319,'Treffpunkt',20,'LiberationSans-Bold')
        line(36,287,'Haupteingang der Sternwarte',17)
        line(36,244,'Programm',20,'LiberationSans-Bold')
        for y,t,event in [(208,'20.00 Uhr','Einführung unter der Kuppel'),(171,'20.30 Uhr','Sternbilder im Herbsthimmel'),(134,'21.00 Uhr','Blick durch das Teleskop')]:
            line(36,y,t,15,'LiberationSans-Bold')
            line(151,y,event)
        line(36,87,'Bei Regen zeigen wir den Nachthimmel im Planetarium.',15)
    else:
        for y,title,sub in [(319,'Augen an die Dunkelheit gewöhnen','Lass das Handy in der Tasche und warte zwanzig Minuten.'),(228,'Beide Augen offen lassen','Decke das freie Auge locker mit der Hand ab.'),(137,'Das Teleskop ruhig halten','Stütze dich am Geländer ab und berühre das Rohr nicht.')]:
            line(36,y,title,19,'LiberationSans-Bold')
            line(36,y-31,sub)
    c.setStrokeColor(HexColor('#CDD3DD'))
    c.line(36,61,504,61)
    line(36,31,'kulinna.art   /   Muster zur Freigabe',11,'LiberationSans-Regular','#454D63')
    line(278,31,str(i)+' / 2',11,'LiberationSans-Bold')
    c.showPage()
c.save()
anchor='function wct({goHome:t,view,restore}){'
html=Path(sys.argv[1]).read_text()
assert html.count(anchor)==1
html=html.replace(anchor,'''
window.sample92={
 async load(data){
   await UY.pdf;
   const raw=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
   await Ls.pdf.openFile(new File([raw],"Sternwarte.pdf",{type:"application/pdf"}));
   us("pdf",{focus:false});
 },
 async export(text){
   const {scope,anchor}=toolkitCommentCapture("pdf",document.querySelector("#pdf-sheet-slot .textLayer"));
   await toolkitCommentUpdate(scope,()=>[{id:"sternwarte92",text,anchor}]);
   return Array.from(await toolkitWritePdfOutput({...Be,project:NY(Be.project)}));
 }
};
'''+anchor)
note='Ist der Haupteingang stufenlos erreichbar? Bitte den barrierefreien Weg ergänzen.'
target='Haupteingang der Sternwarte'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':850})
    url='https://tools.kulinna.art/toolkit/studio/'
    p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    p.evaluate('value=>sample92.load(value)',base64.b64encode(data.getvalue()).decode())
    span=p.locator('#pdf-sheet-slot .textLayer').get_by_text(target,exact=True).first
    span.wait_for()
    span.scroll_into_view_if_needed()
    span.evaluate('s=>{const sel=getSelection(),r=document.createRange();r.selectNodeContents(s);sel.removeAllRanges();sel.addRange(r)}')
    p.locator('#pdf77-comment').wait_for(timeout=5000)
    raw=bytes(p.evaluate('text=>sample92.export(text)',note))
    browser.close()
pdf=out/'sternwarte.pdf'
pdf.write_bytes(raw)
annotation=PdfReader(io.BytesIO(raw)).pages[0]['/Annots'][0].get_object()
assert annotation['/Subtype']=='/Highlight' and annotation['/Contents']==note and len(annotation['/QuadPoints'])==8
with fitz.open(pdf) as doc:
    assert doc.page_count==2
    first=doc[0]
    mark,=first.annots()
    assert mark.info['content']==note and target in first.get_textbox(mark.rect+(-2,-8,2,8))
    assert first.get_pixmap(annots=False).samples!=first.get_pixmap(annots=True).samples
    print('MuPDF',mark.info['content'])
for i in [1,2]:
    def render(*args):
        return Image.open(io.BytesIO(subprocess.check_output(['pdftoppm','-singlefile','-f',str(i),'-r','144','-png',*args,str(pdf)])))
    img=render()
    if i==1:assert img.tobytes()!=render('-hide-annotations').tobytes()
    if i==1:img.save(out/f'sternwarte-{i}.webp',quality=90)
    print('Poppler',i,img.size)
