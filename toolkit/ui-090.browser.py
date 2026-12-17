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
    peek = page.locator("#kt-peek")
    logo = page.locator("#at-rail .at-logo")
    logo.hover()
    expect(peek.locator(".kt-open90")).to_contain_text("Keine Dokumente",timeout=12000)
    page.locator("#at-rail [data-at=home]").hover()
    expect(peek.locator(".kt-folder-preview")).to_be_visible()
    page.mouse.move(600,600)
    expect(peek).to_be_hidden()
    for area in ("writer","slides","data","references"):
        tile=page.locator(f'#at-covers [data-featured-app="{area}"]')
        tile.hover()
        content=page.locator(f'.toolkit-document-peek[data-inline86] [data-area="{area}"]')
        expect(content).to_be_visible(timeout=12000)
        if area=="writer":
            assert content.evaluate("e=>e.querySelector('h2').getBoundingClientRect().bottom<=e.closest('[data-inline86]').getBoundingClientRect().bottom")
        if area=="data":
            assert content.evaluate("e=>e.querySelector('tr:last-child').getBoundingClientRect().bottom<=e.closest('[data-inline86]').getBoundingClientRect().bottom")
    page.locator('#at-covers [data-featured-app=writer]').click()
    expect(page.locator("#writer-workspace .ProseMirror:visible").first).to_contain_text("Klatschmohn",timeout=18000)
    logo.hover()
    expect(peek.locator(".kt-open90")).to_contain_text('Flora',timeout=12000)
    page.locator('#at-rail [data-go="toolkit-options"]').click()
    expect(page.locator('#toolkit-pref-panel-surface')).to_be_visible()
    for sel in ['#toolkit-preferences','#toolkit-preferences-form','.toolkit-theme-setting [role=group]']:
        expect(page.locator(sel)).to_have_css('background-color','rgba(0, 0, 0, 0)')
    assert not errors,errors
    browser.close()
