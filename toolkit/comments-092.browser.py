"""PDF checklist, column selection and zoom-independent rotated anchors."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
anchor="function wct({goHome:t,view,restore}){"
src=Path(sys.argv[1]).read_text()
assert src.count(anchor)==1
src=src.replace(anchor,'''
window.reviewFixture92=async()=>{
  await UY.pdf;
  const source=await $o.create();
  const sheet=source.addPage([600,800]);
  for(let i=0;i<5;i++){
    sheet.drawText("Linke Textspalte "+i,{x:40,y:700-i*35,size:18});
    sheet.drawText("Rechte Textspalte "+i,{x:335,y:700-i*35,size:18});
  }
  for(let i=1;i<6;i++)source.addPage([600,800]).drawText("Seite "+(i+1),{x:50,y:720});
  await Ls.pdf.openFile(new File([await source.save()],"Fahnenkorrektur.pdf",{type:"application/pdf"}));
  us("pdf",{focus:false});
};
window.saveReview92=async()=>{
 const layer=document.querySelector('[data-pdf77="0"] .textLayer');
 const {scope,anchor}=toolkitCommentCapture("pdf",layer);
 await toolkitCommentUpdate(scope,()=>[{id:"fixture",text:"Beleg für die Aussage ergänzen",anchor}]);
 const model=Be.project.pages[5];
 model.marks.push({id:"sechs",x:.5,y:.5,text:"Titel prüfen",kind:"note",color:"#0c7ffb"});
 return [anchor.quote,anchor.pdfBoxes.length]
};
window.twist92=()=>{Be.project.pages[0].rotation=90;Be.zoom=2;LY();gv(5)};
'''+anchor)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':820})
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    url="https://tools.kulinna.art/toolkit/studio/"
    p.route("**/*",lambda r:r.fulfill(body=src,content_type="text/html; charset=utf-8") if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    p.evaluate("reviewFixture92()")
    span=p.locator('[data-pdf77="0"] .textLayer span[role=presentation]').first
    span.wait_for()
    p.evaluate("""()=>{
      const spans=[...document.querySelectorAll('[data-pdf77="0"] .textLayer span[role=presentation]')].filter(s=>s.textContent.includes("Linke"));
      const sel=getSelection(),range=document.createRange();
      range.setStart(spans[0].firstChild,0);range.setEnd(spans[2].firstChild,spans[2].firstChild.length);
      sel.removeAllRanges();sel.addRange(range)
    }""")
    p.wait_for_selector('#pdf77-comment')
    quote,count=p.evaluate("saveReview92()")
    print(quote,count,flush=True)
    assert 'Rechte' not in quote and count==3
    p.evaluate("getSelection().removeAllRanges()")
    p.locator('#pdf-tab-annotate').click()
    p.locator('#review92').click()
    items=p.locator('.toolkit-comment-review-jump')
    expect(items).to_have_count(2)
    if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'/liste.png')
    p.locator('#toolkit-comment-review .toolkit-comment-status-checkbox').last.click()
    expect(items).to_have_count(1)
    p.locator('.toolkit-comment-review-filters label').last.click()
    expect(items).to_have_count(1)
    expect(items.first).to_contain_text("Titel prüfen")
    p.locator('#toolkit-comment-review .toolkit-comment-status-checkbox').first.click()
    expect(items).to_have_count(0)
    p.locator('.toolkit-comment-review-filters label').nth(1).click()
    expect(items).to_have_count(2)
    p.keyboard.press('Escape')
    p.evaluate('twist92()')
    p.wait_for_selector('[data-pdf77="5"] .pdf-mark-layer')
    p.locator('#review92').click()
    items.first.click()
    overlay=p.locator('.pdf81-selection i')
    expect(overlay).to_have_count(3)
    box=overlay.first.bounding_box()
    assert box["height"]>box["width"] and 0<box["x"]<1366
    if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'/sprung.png')
    assert not errors,errors
    browser.close()
