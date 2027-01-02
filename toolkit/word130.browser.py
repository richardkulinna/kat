"""Run on the built HTML. Test Word markup independently of Write's own reader."""
from pathlib import Path
import sys
import zipfile
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright
from io import BytesIO
import base64

html=Path(sys.argv[1]).read_text()
anchor='setupPresets86();'
assert html.count(anchor)==1
html=html.replace(anchor,anchor+"""
window.reviewTest130=async()=>{
    const editor=De.editor;
    const run=(text,kind,id)=>({type:"text",text,marks:[{type:"wordReview",attrs:{kind,id,author:"Ada",date:"2026-01-03T08:30:00Z"}}]});
    editor.commands.setContent({type:"doc",content:[{type:"paragraph",content:[run("gestern","del","1"),run("heute","ins","2")]}]});
    const blob=await eB(De);
    const imported=await cet(blob);
    editor.commands.setContent(imported.html);
    const after=editor.getJSON();
    const marks=[];
    editor.state.doc.descendants(n=>{if(n.isText)marks.push(...n.marks.filter(m=>m.type.name==="wordReview"))});
    const texts=[];
    for(const mark of marks){resolveReview130(editor,mark,true);texts.push(editor.state.doc.textContent)}
    editor.commands.setContent(imported.html);
    for(const mark of marks){resolveReview130(editor,mark,false);texts.push(editor.state.doc.textContent)}
    editor.commands.setContent(imported.html);
    return {data:await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(blob)}),html:imported.html,after,texts};
};
""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(reduced_motion="reduce")
    page.on('pageerror',lambda e: print(e.stack))
    url="https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8') if r.request.url.startswith(url) else r.abort())
    page.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    page.goto(url+"#app=writer&editor=1")
    page.locator('.writer-document:visible').first.wait_for()
    result=page.evaluate("reviewTest130()")
    page.locator('.writer-document:visible [data-word-review]').first.click()
    page.get_by_role('button',name='Annehmen',exact=True).click(timeout=3000)
    assert page.locator('.writer-document:visible [data-word-review]').count()==1
    browser.close()
w="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
with zipfile.ZipFile(BytesIO(base64.b64decode(result.pop("data").split(",")[1]))) as archive:
    body=ET.fromstring(archive.read("word/document.xml"))
    for tag,child,expected in [('del','delText','gestern'),('ins','t','heute')]:
        rev=body.find('.//'+w+tag)
        assert rev is not None,ET.tostring(body)[:1500]
        assert rev.get(w+'author')=='Ada' and rev.get(w+'date')=="2026-01-03T08:30:00Z"
        assert rev.find('.//'+w+child).text==expected
assert result['texts']==['heute','heute','gesternheute','gestern'],result
print("Word revision import, export and acceptance passed")
