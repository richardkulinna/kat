"""Write selection -> real DOCX and Print/PDF. Verify with python-docx, XML, and Poppler."""
from pathlib import Path
import runpy,sys,subprocess,zipfile,xml.etree.ElementTree as ET
import docx
from playwright.sync_api import sync_playwright
src=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
if not 'function buildExcerpt121(' in src:
    split=src.index('id="writer-file"')+3700
    src=''.join(runpy.run_path(str(Path(__file__).with_name('patch-v121-excerpt.py')))['apply'](src[:split],src[split:]))
hook='function openExcerpt121(session)'
assert src.count(hook)==1
src=src.replace(hook,r'''
window.sample121=async (mode)=>{
  await UY.references;await Ll();
  const cite=(title)=>{
    const id=crypto.randomUUID();
    const csl={id,type:'book',title,author:[{family:'Hermann'}],issued:{'date-parts':[[2000]]}};
    ou.set(id,_s({id,csl,annotations:[]}));
    return {type:'citation',attrs:pc({sourceId:id,fallback:csl,locator:'47–49'})};
  };
  const entry=cite("Licht und Schatten");
  const text=(text,marks=[])=>({type:"text",text,marks});
  const note=text=>({type:"footnote",attrs:{text}});
  const para=(...content)=>({type:"paragraph",content});
  const item=(...content)=>({type:"listItem",content:[para(...content)]});
  const row=(type,...labels)=>({type:"tableRow",content:labels.map(label=>({type,content:[para(text(label))]}))});
  const table={type:"table",content:[row("tableHeader","Monat","Anzahl"),row("tableCell","März","36")]};
  const {editor}=De;
  editor.commands.setContent({type:"doc",content:[para(text("SECRET_FIRST")),para(text("PUBLIC_SECOND")),
    para(text("SECRET_THIRD")),para(),para(text("PUBLIC_LAST"))]});
  for(const [from,to] of [[13,21],[16,30],[17,21],[30,16]]){
    editor.commands.setTextSelection({from,to});
    if(buildExcerpt121(De).output.editor.state.doc.textContent!=="PUBLIC_SECOND")throw Error("boundary "+from);
  }
  editor.commands.setTextSelection({from:13,to:15});
  let blocked=false;
  try{buildExcerpt121(De)}catch{blocked=true}
  if(!blocked)throw Error("empty selection includes private text");
  editor.commands.setTextSelection({from:42,to:48});
  if(buildExcerpt121(De).output.editor.state.doc.textContent!=="PUBLIC_LAST")throw Error("empty paragraph boundary");
  De.title="Projekt Labor";De.settings.header="Interner Kopf";De.settings.footer="Interne Kennung";
  editor.commands.setContent({type:"doc",content:[
    para(text("Privater Absatz"),cite("Fremde Quelle"),note("Vertrauliche Notiz")),
    {type:"orderedList",attrs:{start:3},content:[
      item(text("Vertraulicher Punkt")),item(text("Lichtmessung",[ {type:"bold"} ]),text(" im Labor "),entry,note("Messung A.\nKalibriert.")),
      item(text("Analyse"),note("Messung B."))]},
    table,
    para(text("Ausblick "),entry),
    para(text("Geheimer Rest")),
    {type:"bibliography"}
  ]});
  Object.assign(editor.storage.citationPreferences,{style:"apa",mode:"auto",placement:mode});
  const positions={};
  editor.state.doc.descendants((node,pos)=>{if(node.isText)positions[node.text]=pos});
  const start=positions["Lichtmessung"]+2;
  const select=(from=start,to=positions["Ausblick "]+6)=>editor.commands.setTextSelection({from,to});
  window.point121=key=>select(positions[key]+1,positions[key]+1);
  window.reset121=()=>select();
  select();
  window.identity121=()=>JSON.stringify([editor.state.doc.toJSON(),editor.state.selection.toJSON(),De.settings.header,De.settings.footer]);
  window.print=()=>{};
  window.test121=()=>{const {output,paragraphs,sources,notes}=buildExcerpt121(De);return {paragraphs,sources,notes,text:output.editor.state.doc.textContent}};
  return test121();
};
'''+hook,1)
url="https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1330,'height':870},reduced_motion="reduce")
    p.route("**/*",lambda r:r.fulfill(body=src,content_type='text/html; charset=utf-8') if r.request.url.split("#")[0]==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    errors=[]
    p.on('pageerror',lambda e:(errors.append(str(e)),print('error',str(e),flush=True)))
    p.set_default_timeout(12000)
    p.goto(url,timeout=90000)
    p.wait_for_function('!!window.atExample&&!!window.sample121')
    p.evaluate("window.atExample('writer')")
    p.locator('.writer-paper .ProseMirror:visible').first.click()
    for mode in ["inline","footnote"]:
        result=p.evaluate('mode=>sample121(mode)',mode)
        print(mode,result,flush=True)
        assert result["sources"]==1 and result["notes"]==(2 if mode=="inline" else 4)
        one=p.evaluate('()=>{point121("Lichtmessung");return test121()}')
        assert one["paragraphs"]==1 and one["sources"]==1 and "Analyse" not in one["text"]
        cell=p.evaluate('()=>{point121("März");return test121()}')
        assert cell["text"]=="März"
        initial=p.evaluate('()=>{reset121();return identity121()}')
        if not p.locator('#writer-file').is_visible():p.locator('#writer-menu-file').click()
        cmd=p.locator('#writer-file [data-cmd=excerpt121]')
        cmd.click()
        d=p.locator("#excerpt121")
        d.wait_for()
        print(d.inner_text(),flush=True)
        assert d.locator("ol").first.get_attribute("start")=="4"
        assert d.locator("table").count()==1
        assert d.locator("article").inner_text().count("Licht und Schatten")>=1
        p.screenshot(path=out/(mode+".png"))
        if mode=="footnote":
            p.set_viewport_size({"width":320,"height":645})
            p.wait_for_timeout(300)
            p.screenshot(path=out/"narrow.png")
            assert d.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            p.set_viewport_size({"width":1330,"height":870})
        with p.expect_download(timeout=18000) as download:
            d.locator('[data-word121]').click()
        download.value.save_as(out/(mode+".docx"))
        d.wait_for(state="hidden")
        assert p.evaluate("identity121()") == initial
        cmd.click()
        d.locator('[data-pdf121]').click()
        d.wait_for(state="hidden")
        p.pdf(path=out/(mode+".pdf"),prefer_css_page_size=True,print_background=True)
        assert p.evaluate("identity121()") == initial
        assert not errors,errors
    browser.close()
w="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
for mode in ["inline","footnote"]:
    path=out/(mode+".docx")
    doc=docx.Document(path)
    assert [cell.text for row in doc.tables[0].rows for cell in row.cells]==["Monat","Anzahl","März","36"]
    assert doc.paragraphs[0].runs[0].bold
    assert doc.paragraphs[0]._p.pPr.numPr is not None
    with zipfile.ZipFile(path) as archive:
        xml=ET.fromstring(archive.read("word/document.xml"))
        refs=[e.get(w+"id") for e in xml.iter(w+"footnoteReference")]
        notes=ET.fromstring(archive.read("word/footnotes.xml"))
        assert refs==[e.get(w+"id") for e in notes if int(e.get(w+"id"))>0]
        assert len(refs)==(2 if mode=="inline" else 4)
        assert any(e.get(w+"val")=="4" for e in ET.fromstring(archive.read("word/numbering.xml")).iter(w+"start"))
        content=" ".join(xml.itertext())+" "+" ".join(notes.itertext())
    pdf=subprocess.check_output(['pdftotext','-layout',str(out/(mode+".pdf")),'-'],text=True)
    print(pdf,flush=True)
    assert "4." in pdf and "5." in pdf
    assert pdf.count("erstellt in Kulinna Write")==1 and pdf.count("eine App von kulinna.art")==1
    for data in [pdf,content]:
        for label in ["Lichtmessung","Analyse","Messung A.","Kalibriert.","Messung B.","Monat","36","Quellenverzeichnis","Licht und Schatten","47"]:
            assert label in data,(label,data)
        for label in ["Privater","Fremde","Vertraulich","Geheimer","Interner Kopf","Interne Kennung"]:
            assert label not in data,(label,data)
