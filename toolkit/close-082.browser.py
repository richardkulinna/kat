"""Regression cases for title-bar, remote, grouped, sidebar and suite closes."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = "https://tools.kulinna.art/toolkit/studio/"
html = Path(sys.argv[1]).read_text()
hook = "const toolkitWebsiteOpenedSamples = new Set();"
assert html.count(hook)==1
html = html.replace(hook,hook+"""
window.closeFixture82 = {
  files: async()=>Promise.all((await Br('documents')).map(async row=>[row.filename,await row.blob.text()])),
  remote: async()=>{const {id,workspace}=ure(Ls)[0];return toolkitCloseIncomingDocument({id,workspace,background:true,action:"close"},Ls,us)},
  exit: ()=>toolkitSaveWindowForSuiteExit(hk,false),
  make: ()=>Ls.text.create(),
  release: ()=>toolkitReleaseSuiteExit(),
  fail: async()=>{const previous=toolkitSaveClosedDocument;try {
    toolkitSaveClosedDocument=async()=>{throw new Error("disk full")};
    const result=await toolkitCloseWorkspaceInWindow("text");return result.closed;
  } finally { toolkitSaveClosedDocument=previous; }}
};
""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(bypass_csp=True, reduced_motion="reduce")
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.route("**/*",lambda route:route.fulfill(body=html,content_type="text/html; charset=utf-8") if route.request.url==url else route.abort())
    page.add_init_script('if (top===window) localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.set_default_timeout(6000)
    tabs=page.locator('.global-document-tab')
    def count(n):
        page.wait_for_function('n=>document.querySelectorAll(".global-document-tab").length===n',arg=n)
    def type_text(text):
        page.locator('.cm-content:visible').first.click()
        page.keyboard.insert_text(text)
    def saved(text):
        assert page.evaluate('async t=>(await closeFixture82.files()).some(([name,body])=>name && body.includes(t))',text)
    page.evaluate("()=>window.atExample('text')")
    count(1)
    for n in (2,3):
        page.evaluate("()=>{closeFixture82.make()}")
        count(n)
    tabs.first.locator('[role=tab]').click(button="right")
    page.get_by_text("Dazwischen schließen",exact=True).click()
    count(2)
    tabs.first.locator(".global-document-close").click()
    count(1)
    type_text("CLOSE82sidebar")
    assert page.evaluate('closeFixture82.fail()') is False
    count(1)
    page.locator('#at-rail [data-at="text"]').click(button='right')
    page.wait_for_timeout(750)  # Expanded sidebar and its preview must not cover the menu.
    page.get_by_text("Alle Dokumente schließen",exact=True).click()
    count(0)
    saved("CLOSE82sidebar")
    page.evaluate("()=>window.atExample('text')")
    count(1)
    type_text("CLOSE82remote")
    assert page.evaluate('closeFixture82.remote()')
    count(0)
    saved("CLOSE82remote")
    page.evaluate("()=>window.atExample('text')")
    count(1)
    type_text("CLOSE82exit")
    assert page.evaluate('closeFixture82.exit()')
    saved("CLOSE82exit")
    assert page.evaluate('document.body.inert')
    page.evaluate('closeFixture82.release()')
    page.evaluate("()=>document.getElementById('kt-open-notes').click()")
    page.locator('#kt-hub70 .kt-notes70 textarea').fill("CLOSE82note")
    assert page.evaluate('closeFixture82.exit()')
    assert not page.locator('#kt-hub70[open]').count()
    page.evaluate('closeFixture82.release()')
    page.evaluate("()=>document.getElementById('kt-open-notes').click()")
    assert page.locator('#kt-hub70 .kt-notes70 textarea').input_value()=="CLOSE82note"
    assert not errors, errors
    print("OK: close between, X, failed write, sidebar, remote save, suite checkpoint, Notes reopen")
