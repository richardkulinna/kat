"""Offline Write proofing, selection, ignore and custom correction."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect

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
    page.keyboard.press('Control+a')
    page.keyboard.insert_text('Das ist ein Schreibfehller und ein Tippfehller.')
    page.locator('#writer-workspace button[aria-label="Fehler prüfen (F7)"]').click()
    panel=page.locator('.toolkit-spell-review:visible')
    panel.locator('.toolkit-spell-review-issue strong').wait_for(timeout=20000)
    print(panel.inner_text(),flush=True)
    panel.get_by_role('button',name='Nächste Stelle').click()
    panel.get_by_role('button',name='Einmal ignorieren').click()
    expect(panel.locator(".toolkit-spell-review-navigation strong")).to_contain_text("1 von 1",timeout=12000)
    panel.locator('input').fill('Schreibfehler')
    panel.get_by_role('button',name='Korrigieren',exact=True).click()
    assert 'Schreibfehler' in editor.inner_text()
    browser.close()
