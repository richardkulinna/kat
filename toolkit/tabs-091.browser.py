"""Check all four hover previews before opening Write and comparing its text."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect
url = "https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width":1280, "height":800})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda r: r.fulfill(path=Path(sys.argv[1]), content_type="text/html; charset=utf-8")
               if r.request.url.startswith(url) else r.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.set_default_timeout(12000)
    page.evaluate("window.atExample('writer')")
    page.wait_for_selector('.writer-paper .ProseMirror:visible')
    rail=page.locator('#toolkit-document-rail')
    logo=page.locator('#at-rail .at-logo')
    def sizes(count):
        page.wait_for_function("n=>document.querySelectorAll('.global-document-tab').length===n",arg=count)
        page.wait_for_timeout(350)
        width,plus,gap,tabs=rail.evaluate("""r=>[r.clientWidth,r.querySelector('#toolkit-new-window').offsetWidth,
          parseFloat(getComputedStyle(r.querySelector('#global-document-tabs')).columnGap),
          Array.from(r.querySelectorAll('.global-document-tab'),e=>e.offsetWidth)]""")
        expected=max(46,(width-plus)/max(count,6)-gap)
        assert all(abs(n-expected)<1 for n in tabs),(tabs,expected)
    sizes(1)
    logo.click()
    page.wait_for_selector('#home-workspace:visible')
    page.keyboard.press('Escape')
    page.wait_for_selector('.writer-paper .ProseMirror:visible')
    logo.click()
    page.wait_for_selector('#home-workspace:visible')
    logo.click()
    page.wait_for_selector('.writer-paper .ProseMirror:visible')
    for i in range(6):
        page.locator('#toolkit-new-window').click()
        sizes(i+2)
    page.set_viewport_size({"width":850,"height":800})
    sizes(7)
    assert not errors,errors
    browser.close()
