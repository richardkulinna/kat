"""Search toggle, color contrast, function search and sidebar motion."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

source=Path(sys.argv[1] if len(sys.argv)>1 else 'kulinna-toolkit.html').read_text()
portal=Path(__file__).resolve().parents[1]/'web/capture-toolkit-apps.mjs'
fixture=portal.read_text().split('const fixture = String.raw`')[1].split('};`;')[0]+'};'
anchor='const toolkitWebsiteOpenedSamples = new Set();'
source=source.replace(anchor,anchor+fixture)
url='https://toolkit.kulinna.invalid/index.html'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width":1500, "height":900})
    page.route("**/*", lambda route: route.fulfill(body=source, content_type="text/html; charset=utf-8")
               if route.request.url == url else route.abort())
    page.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    page.on("pageerror", lambda e: print(e))
    page.goto(url)
    page.set_default_timeout(7000)
    page.wait_for_selector("#at-explorer")
    page.evaluate("toolkitPortalCapture('writer')")
    editor = page.locator('#writer-workspace .ProseMirror:visible').first
    editor.wait_for()
    editor.locator('p:visible').first.click()
    page.keyboard.press('Control+f')
    field = page.locator('#writer-query')
    field.wait_for()
    for theme,fg,bg in [('dark','rgb(250, 250, 250)','rgb(23, 25, 30)'), ('light','rgb(23, 25, 30)','rgb(255, 255, 255)')]:
        page.evaluate('t=>document.documentElement.dataset.theme=t',theme)
        page.wait_for_timeout(650)
        assert field.evaluate('e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]') == [fg,bg]
    page.keyboard.press('Control+f')
    field.wait_for(state='hidden')
    search = page.locator('#writer-workspace .toolkit-function-search')
    assert search.evaluate('e=>e.previousElementSibling.classList.contains("toolkit-advanced-trigger")')
    search.click()
    page.locator('#command-palette[open]').wait_for()
    page.keyboard.press('Escape')
    page.locator('#at-rail .at-logo').hover()
    page.wait_for_selector('#at-rail.kt-expanded')
    assert page.locator('#at-rail').evaluate('e=>getComputedStyle(e).transitionDuration') == '0.6s'
    assert not page.locator('#kt-peek').count()
    browser.close()
