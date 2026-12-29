"""Cross-version PDF comment placement, cancellation, project reload and independent readers."""
import base64, json,sys,runpy
from pathlib import Path
import fitz
from pypdf import PdfReader
from playwright.sync_api import sync_playwright,expect
src=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
if 'function openTransfer122(' not in src and (patch:=Path(__file__).with_name("patch-v122-transfer.py")).exists():
    i=src.index('id="review92"')+3700
    src="".join(runpy.run_path(str(patch))["apply"](src[:i],src[i:]))
def fixture(old):
    doc=fitz.open()
    def page(text,y=160,rotate=0):
        p=doc.new_page(width=600,height=800)
        p.insert_text((85,y),text,fontsize=18)
        p.set_cropbox(fitz.Rect(20,25,575,730))
        p.set_rotation(rotate)
        return p
    if old:
        p=page("Die Kuppel bleibt offen.")
        p.insert_text((65,230),"Zeitplan und Kosten",fontsize=18)
        p.insert_text((65,320),"Alte Bezeichnung",fontsize=18)
        for i,(quote,msg) in enumerate([("Kuppel bleibt","Standort prüfen"),("Zeitplan","Bitte abgleichen"),("Alte Bezeichnung","Neue Überschrift")]):
            annot=p.add_highlight_annot(p.search_for(quote))
            annot.set_info(title="Klara",content=msg)
            annot.update()
            parent=annot.xref
            if i==0:
                for j,label in enumerate(["Erledigt","Danke"]):
                    reply=p.add_text_annot((90+j*30,130),label)
                    reply.set_info(title=["Anne","Jan"][j],content=label)
                    reply.update()
                    doc.xref_set_key(reply.xref,"IRT",f"{parent} 0 R")
                    doc.xref_set_key(reply.xref,"RT","/R")
                    parent=reply.xref
    else:
        page("Zeitplan gestern")
        page("Die Kuppel bleibt offen.",380,90)
        page("Zeitplan heute",220)
        page("Neue Bezeichnung",300)
    content=doc.tobytes()
    (out/("old.pdf" if old else "new.pdf")).write_bytes(content)
    return base64.b64encode(content).decode()
def threaded(old):
    doc=fitz.open()
    page=doc.new_page(width=450,height=620)
    for i,word in enumerate(["Ergebnis","Preis","ABAB" if old else "ABABAB"]):
        page.insert_text((60,100+i*70),word,fontsize=18)
    if old:
        for word,label,chain in [
                ("Ergebnis","Bitte prüfen",["Antwort A","Ergänzung A","Nachtrag A"]),
                ("Ergebnis","Bitte prüfen",["Antwort B"]),
                ("Preis","",["Relevante Antwort"]),
                ("ABAB","Überlappung",[])]:
            root=page.add_highlight_annot(page.search_for(word))
            root.set_info(title="Klara",content=label)
            root.update()
            ref=root.xref
            for value in chain:
                reply=page.add_text_annot((100,100),value)
                reply.set_info(title="Maria",content=value)
                reply.update()
                doc.xref_set_key(reply.xref,"IRT",f"{ref} 0 R")
                doc.xref_set_key(reply.xref,"RT","/R")
                ref=reply.xref
    else:
        page.set_rotation(270)
    data=doc.tobytes()
    (out/("thread-old.pdf" if old else "thread-new.pdf")).write_bytes(data)
    return base64.b64encode(data).decode()
hook='function wct({goHome:t,view,restore}){'
assert src.count(hook)==1
src=src.replace(hook,'''
window.pdf122={
 async start(data){
    await UY.pdf;
    const file=new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],"Nachtrag.pdf",{type:"application/pdf"});
    await Ls.pdf.openFile(file);
    us("pdf",{focus:false});
 },
 async inspect(data){
    const reader=new Tc();
    try{
       await reader.open(new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],"Alt.pdf"));
       return await reader.pageInfo(1,true);
    }finally{reader.close()}
 },
 async save(){return Array.from(await toolkitWritePdfOutput({...Be,project:NY(Be.project)}))},
 async comments(){return (await pdf82Review(Be)).rows},
 async verify(){
      const imported=await source122(await Wlt(Be.id),new AbortController().signal);
      const old=await source122(Be,new AbortController().signal);
      return [imported,old];
    },
    async reload(){return Bke(await Wlt(Be.id))}
};
'''+hook,1)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1330,'height':870},reduced_motion="reduce")
    p.route("**/*",lambda r:r.fulfill(body=src,content_type='text/html; charset=utf-8') if r.request.url.split("#")[0]==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    errors=[]
    p.on('pageerror',lambda e:(errors.append(str(e)),print('error',str(e),flush=True)))
    p.set_default_timeout(15000)
    p.goto(url,timeout=90000)
    p.evaluate('v=>pdf122.start(v)',fixture(False))
    raw=p.evaluate('v=>pdf122.inspect(v)',fixture(True))
    (out/'annotations.json').write_text(json.dumps(raw))
    print("ready",flush=True)
    p.locator('#pdf-tab-annotate').click()
    trigger=p.locator('#transfer122')
    if not trigger.is_visible():p.locator('#pdf-tab-annotate').click()
    d=p.locator('#dialog122')
    def start():
        trigger.click()
        d.locator("input[type=file]").set_input_files(out/'old.pdf')
        d.locator("article").first.wait_for()
        print(d.inner_text(),flush=True)
    start()
    p.screenshot(path=out/'preview.png')
    one=d.get_by_label('Ziel für Standort prüfen')
    two=d.get_by_label('Ziel für Bitte abgleichen')
    three=d.get_by_label('Ziel für Neue Überschrift')
    assert one.input_value()=="0" and two.input_value()=="" and three.input_value()==""
    p.keyboard.press("Escape")
    assert p.evaluate("pdf122.comments()")==[]
    start()
    two.select_option("1")
    d.locator("article").nth(2).locator('input[type=search]').fill('Neue Bezeichnung')
    d.locator('article').nth(2).locator('form button').click()
    assert three.input_value()==""
    three.select_option("0")
    p.set_viewport_size({"width":320,"height":645})
    p.wait_for_timeout(200)
    p.screenshot(path=out/'narrow.png')
    assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    p.set_viewport_size({"width":1330,"height":870})
    d.locator("[data-save]").click()
    d.wait_for(state="hidden")
    rows=p.evaluate("pdf122.comments()")
    print(rows,flush=True)
    assert len(rows)==3 and [r["anchor"]["page"] for r in rows]==[1,2,3]
    assert len(rows[0]["replies122"])==2 and rows[0]["replies122"][1]["parentId"]==rows[0]["replies122"][0]["id"]
    assert p.evaluate('pdf122.reload()')
    rows2=p.evaluate("pdf122.comments()")
    assert len(rows2)==3 and rows2[0]["replies122"]==rows[0]["replies122"]
    (out/"export.pdf").write_bytes(bytes(p.evaluate("pdf122.save()")))
    for check in p.evaluate("pdf122.verify()"):
        assert len(check)==3 and len(check[0]["replies122"])==2
    if not p.locator('#review92').is_visible():p.locator('#pdf-tab-annotate').click()
    p.locator('#review92').click()
    p.locator('#toolkit-comment-review .reply122').first.wait_for()
    p.locator('#round100-search').fill('Danke')
    expect(p.locator('.toolkit-comment-review-jump')).to_have_count(1)
    p.screenshot(path=out/'reply.png')
    p.locator('#toolkit-comment-review').evaluate('dialog=>dialog.close()')
    p.locator('#toolkit-comment-review').wait_for(state="hidden")
    p.evaluate('v=>pdf122.start(v)',threaded(False))
    threaded(True)
    if not trigger.is_visible():p.locator('#pdf-tab-annotate').click()
    trigger.click()
    d.locator("input[type=file]").set_input_files(out/'thread-old.pdf')
    expect(d.locator("article")).to_have_count(4)
    overlap=d.get_by_label("Ziel für Überlappung")
    assert overlap.input_value()=="" and overlap.locator("option").count()==3
    expect(d.locator('[role=status]')).to_contain_text("3 von 4")
    d.locator('[data-save]').click()
    d.wait_for(state="hidden")
    assert p.evaluate("pdf122.reload()")
    comments=p.evaluate("pdf122.comments()")
    assert len(comments)==3
    assert sorted(r["text"] for r in comments)==["Bitte prüfen","Bitte prüfen","Markierung"]
    path=out/"thread.pdf"
    path.write_bytes(bytes(p.evaluate("pdf122.save()")))
    refs=PdfReader(path).pages[0]["/Annots"]
    links={str(ref.get_object()['/Contents']):(ref.idnum,ref.get_object().get('/IRT')) for ref in refs}
    assert links['Antwort A'][1].idnum!=links['Antwort B'][1].idnum
    assert links['Relevante Antwort'][1].idnum==links['Markierung'][0]
    assert links['Ergänzung A'][1].idnum==links['Antwort A'][0]
    assert links['Nachtrag A'][1].idnum==links['Ergänzung A'][0]
    assert not errors,errors
    browser.close()
doc=fitz.open(out/"export.pdf")
reader=PdfReader(out/"export.pdf")
assert not list(doc[0].annots())
for n,quote in enumerate(["Kuppel bleibt","Zeitplan","Neue Bezeichnung"],1):
    p=doc[n]
    ann=list(p.annots())
    highlight=next(a for a in ann if a.type[1]=="Highlight")
    target=p.search_for(quote)[0]
    points=highlight.vertices
    box=fitz.Rect(points[0],points[3])
    print("position",quote,target,box,flush=True)
    assert (target&box).get_area()>.45*target.get_area()
    assert abs(box.x0-target.x0)<7 and abs(box.x1-target.x1)<7
    if n==1:
        assert len(ann)==3
        assert ann[1].irt_xref==ann[0].xref and ann[2].irt_xref==ann[1].xref
        refs=reader.pages[n]["/Annots"]
        assert refs[1].get_object().raw_get("/IRT")==refs[0] and refs[2].get_object().raw_get("/IRT")==refs[1]
print("OK")
