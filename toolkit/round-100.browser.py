"""PDF round selection, keyboard, KPDF round trip and one-click reopen."""
import io
import json
from pathlib import Path
import sys
import zipfile

from playwright.sync_api import sync_playwright, expect

anchor = "function wct({goHome:t,view,restore}){"
src = Path(sys.argv[1]).read_text()
assert src.count(anchor) == 1
src = src.replace(anchor, """
window.r100 = {
  async start(){
    await UY.pdf;
    const source=await $o.create();
    for(let i=1;i<=5;i++)
      source.addPage([600,800]).drawText("Station "+i,{x:40,y:640,size:20});
    await Ls.pdf.openFile(new File([await source.save()],"Sternwarte.pdf",{type:"application/pdf"}));
    us("pdf",{focus:false});
    const rows=[0,3].map(page=>({
      id:"review-"+page,text:page?"Koordinaten kontrollieren":"Aufnahmezeit ergänzen",
      anchor:{kind:"pdf-text",page,pdfSource:page,label:"Station "+(page+1),
        quote:"Station "+(page+1),offset:0,pdfBoxes:[{x:.07,y:.18,width:.125,height:.028}]}
    }));
    await toolkitCommentUpdate(toolkitCommentScope("pdf"),()=>rows);
    Be.project.pages[4].marks.push({id:"mark5",x:.45,y:.52,text:"Bildnachweis ergänzen",kind:"note",color:"#0c7ffb"});
  },
  dirty:()=>DY(Be),
  state:()=>[Be.page,Be.marked,Be.project.reviewRound100],
  async save(){
    const file=await Wlt(Be.id);
    window.testKPDF100=file;
    return Array.from(new Uint8Array(await file.arrayBuffer()));
  },
  reopen:()=>Bke(window.testKPDF100),
  undo:()=>yY(true),
  redo:()=>yY(false)
};
""" + anchor)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width":1366,"height":820})
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    url = "https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*", lambda route: route.fulfill(body=src,content_type="text/html; charset=utf-8")
               if route.request.url == url else route.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.evaluate("r100.start()")
    page.wait_for_selector('[data-pdf77="0"] .textLayer span[role=presentation]')
    page.locator('#pdf-tab-annotate').click()
    trigger = page.locator("#review92")
    modal = page.locator("#toolkit-comment-review")
    edit = modal.locator("#round100-edit")
    submit = modal.locator("#round100-save")
    resume = modal.locator("#round100-continue")
    toggle = modal.locator("#round100-filter")
    picks = modal.locator(".round100-pick input")
    rows = modal.locator(".toolkit-comment-review-jump")
    checks = modal.locator(".toolkit-comment-status-checkbox")
    hint = modal.locator(".round100 p")
    undo = modal.locator("#round100-reopen")

    def snapshot(name):
        if len(sys.argv)>2:
            folder = Path(sys.argv[2])
            folder.mkdir(parents=True,exist_ok=True)
            page.wait_for_timeout(250)
            page.screenshot(path=folder/(name+".png"))
        assert modal.evaluate('(d)=>d.scrollWidth <= d.clientWidth + 1 && d.getBoundingClientRect().right<=innerWidth+1')

    if not trigger.is_visible(): page.locator('#pdf-tab-annotate').click()
    trigger.click()
    expect(rows).to_have_count(3)
    edit.click()
    expect(submit).to_be_disabled()
    picks.first.press('Space')
    page.keyboard.press('Escape')
    expect(edit).to_be_focused()
    expect(picks).to_have_count(0)
    edit.click()
    expect(picks.first).not_to_be_checked()
    picks.nth(1).press("Space")
    picks.nth(2).check()
    expect(hint).to_contain_text("2 von 3")
    snapshot("auswahl")
    submit.click()
    expect(rows).to_have_count(2)
    expect(hint).to_contain_text("2 von 2 offen")
    assert page.evaluate('r100.dirty()')
    snapshot("gespeichert")
    toggle.click()
    expect(rows).to_have_count(3)
    page.keyboard.press("Escape")
    page.evaluate('r100.undo()')
    assert not page.evaluate('r100.state()[2]')
    page.evaluate('r100.redo()')
    data = bytes(page.evaluate('r100.save()'))
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        project = json.loads(archive.read("project.json"))
        assert project["reviewRound100"]==["comment/review-3","note/4/mark5"]
        assert len(project["reviewComments"])==2
    assert page.evaluate("r100.reopen()")
    if not trigger.is_visible(): page.locator('#pdf-tab-annotate').click()
    trigger.click()
    expect(hint).to_contain_text("2 von 2 offen")
    page.locator(".toolkit-comment-review-search").fill("Aufnahmezeit")
    expect(rows).to_have_count(1)
    resume.click()
    page.wait_for_selector('[data-pdf77="3"] .pdf81-selection i')
    # A deferred selection event must not erase the review flash.
    page.evaluate('document.dispatchEvent(new Event("selectionchange"))')
    page.wait_for_timeout(250)
    assert page.locator('[data-pdf77="3"] .pdf81-selection i').count()==1
    assert page.evaluate("r100.state()[0]") == 3
    if not trigger.is_visible(): page.locator('#pdf-tab-annotate').click()
    trigger.click()
    toggle.click()
    expect(rows).to_have_count(2)
    checks.first.click()
    expect(hint).to_contain_text("1 von 2 offen")
    undo.click()
    expect(hint).to_contain_text("2 von 2 offen")
    checks.first.click()
    expect(hint).to_contain_text("1 von 2 offen")
    snapshot("fortsetzen")
    resume.click()
    page.wait_for_function('r100.state()[0]===4 && !!r100.state()[1]')
    if not trigger.is_visible(): page.locator('#pdf-tab-annotate').click()
    trigger.click()
    toggle.click()
    checks.last.click()
    expect(hint).to_contain_text("abgeschlossen")
    expect(resume).to_be_hidden()
    undo.click()
    expect(hint).to_contain_text("1 von 2 offen")
    page.set_viewport_size({"width":390,"height":800})
    snapshot("mobil")
    edit.click()
    snapshot("mobil-auswahl")
    page.set_viewport_size({"width":320,"height":680})
    page.evaluate('document.documentElement.dataset.theme="light"')
    snapshot("mobil-hell320")
    picks.nth(1).uncheck()
    picks.nth(2).uncheck()
    expect(submit).to_contain_text("Runde entfernen")
    submit.click()
    expect(rows).to_have_count(3)
    expect(toggle).to_be_hidden()
    assert page.evaluate('r100.state()[2]')==[]
    rail = page.locator('#pdf-pages')
    rail_toggle = page.locator('#pdf-pages-toggle')
    expect(rail).to_be_hidden()
    expect(rail_toggle).to_have_attribute('aria-expanded','false')
    page.keyboard.press("Escape")
    expect(page.locator('#pdf-viewer')).to_be_visible()
    assert page.locator('#pdf-viewer').bounding_box()['width'] > 215
    rail_toggle.evaluate('button => button.click()')
    expect(rail).to_be_visible()
    expect(rail_toggle).to_have_attribute('aria-expanded','true')
    for width in [1100, 390]:
        page.set_viewport_size({"width":width,"height":700})
        page.wait_for_timeout(120)
        expect(rail).to_be_visible()
    assert not errors, errors
    print("Round saved, KPDF import, selection-independent jump, notes and text reopen, keyboard, undo, mobile OK")
    browser.close()
