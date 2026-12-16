"""Save a tab set, close all tabs, restore from Documents and repair a missing link."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
url="https://tools.kulinna.art/toolkit/studio/"
html=Path(sys.argv[1]).read_text()
hook="const toolkitWebsiteOpenedSamples = new Set();"
assert html.count(hook)==1
html=html.replace(hook,hook+"""
window.fixture88={
  tabs:()=>toolkitStripDocuments(Ls).map(x=>[x.workspace,x.id,x.title]),
  show:()=>tabGroups88(),
  close:async()=>{for(const r of toolkitStripDocuments(Ls))await a7e(r,Ls)},
  files:async()=> (await Br('documents')).map(x=>[x.workspace,x.id,x.documentId,x.filename]),
  unlink:()=>{
    const k='kulinna.toolkit.tab-groups88'+toolkitDocumentUiScope();
    const groups=JSON.parse(localStorage.getItem(k));
    groups[0].items[0].archive="missing";
    groups[0].items[0].id="missing";
    localStorage.setItem(k,JSON.stringify(groups));
  },
  groups:()=>JSON.parse(localStorage.getItem('kulinna.toolkit.tab-groups88'+toolkitDocumentUiScope()))
};
""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(bypass_csp=True, reduced_motion="reduce")
    errors=[]
    page.on("pageerror",lambda e: (print(e),errors.append(str(e))))
    page.route("**/*",lambda route:route.fulfill(body=html,content_type="text/html; charset=utf-8") if route.request.url==url else route.abort())
    page.add_init_script('if (top===window) localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.set_default_timeout(20000)
    page.evaluate("()=>window.atExample('text')")
    page.locator('.global-document-tab').first.wait_for()
    page.evaluate("()=>window.atExample('writer')")
    page.locator('.global-document-tab').nth(1).wait_for()
    before=page.evaluate("fixture88.tabs()")

    assert len(before)==2
    page.locator('.global-document-tab').first.click(button='right')
    page.get_by_text('Tabgruppen',exact=True).last.click()
    dialog=page.locator('#tab-groups88')
    dialog.locator('input').fill('Meine Gruppe')
    dialog.get_by_text('Gruppe speichern').click()
    dialog.get_by_text('Gruppe gespeichert.').wait_for()
    assert page.evaluate('fixture88.groups().length')==1
    dialog.get_by_text('Schließen').click()
    page.evaluate('fixture88.close()')
    assert not page.evaluate('fixture88.tabs()')
    page.evaluate('fixture88.unlink()')
    page.evaluate('fixture88.show()')
    dialog.get_by_text('fehlt',exact=False).first.wait_for()
    dialog.locator('select').first.select_option(index=1)
    dialog.get_by_text('Zuordnung geändert.').wait_for()
    dialog.get_by_text('Gruppe öffnen').click()
    dialog.wait_for(state='detached')
    assert page.evaluate('fixture88.tabs()')==before
    assert not errors,errors
    print("Code + Write saved, closed, missing link repaired and restored in order")
