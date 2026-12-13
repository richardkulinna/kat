"""Export a Write fixture in Chromium and verify its generated WordprocessingML."""
import base64
import io
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
import zipfile
from playwright.sync_api import sync_playwright

source = Path(sys.argv[1]).read_text()
anchor = 'async function eB(t,e=t.editor.state.doc)'
assert source.count(anchor)==1
source = source.replace(anchor, 'window.testExport77=eB;'+anchor)
site='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page()
    p.route('**/*',lambda r:r.fulfill(body=source,content_type='text/html; charset=utf-8') if r.request.url.startswith(site) else r.abort())
    p.goto(site+'#app=writer&editor=1')
    data=p.evaluate("""async()=>{
      const content=Array.from({length:6},(_,i)=>({type:"heading",attrs:{level:i+1},content:[{type:"text",text:"Titel"}]}));
      content.push({type:"paragraph",attrs:{textAlign:"center"},content:[{type:"text",text:"Test",marks:[{type:"bold"},{type:"textStyle",attrs:{fontSize:"16px"}}]}]});
      const doc={descendants(){},toJSON(){return {type:"doc",content}}};
      const editor={storage:{},state:{doc}};
      const result=await window.testExport77({title:"Probe",editor,settings:{profile:"standard",useDocumentStyle:true,writerHeadingAfter:7}});
      return await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(",")[1]);r.readAsDataURL(result)});
    }""")
    browser.close()

archive=zipfile.ZipFile(io.BytesIO(base64.b64decode(data)))
ns='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
def read(part):
    root=ET.fromstring(archive.read('word/'+part+'.xml'))
    for element in root.iter():
        element.tag=element.tag.removeprefix(ns)
        element.attrib={key.removeprefix(ns):value for key,value in element.attrib.items()}
    return root
document=read('document')
styles=read('styles')
paragraphs=document.findall('body/p')
for i,size in enumerate([46,35,28,24,22,20]):
    assert styles.find(f"style[@styleId='Heading{i+1}']/rPr/sz").get('val')==str(size)
    assert paragraphs[i].find('pPr/spacing').get('after')=='140'
body=paragraphs[-1]
assert body.find('pPr/spacing').get('line')=='341'
assert body.find('pPr/spacing').get('lineRule')=='atLeast'
assert body.find('pPr/jc').get('val')=='center'
assert body.find('r/rPr/b') is not None
assert body.find('r/rPr/sz').get('val')=='24'
print('Write DOCX export passed')
