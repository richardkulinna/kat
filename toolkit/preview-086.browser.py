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
    tiles = page.locator("#at-covers[data-preview84] button[data-featured-app]")
    expect(tiles).to_have_count(4)
    state = page.locator("#global-document-tabs").inner_text()
    peek = page.locator(".toolkit-document-peek")
    for area in ("writer", "slides", "data", "references"):
        tile = page.locator(f'#at-covers button[data-featured-app="{area}"]')
        tile.hover()
        content = peek.locator(f'[data-area="{area}"]')
        expect(content).to_be_visible(timeout=7000)
        expected = {"writer": "Klatschmohn am Feldrand", "data": "4200",
                    "slides": "Folie 1 von 3", "references": "HTML Living Standard"}
        expect(content).to_contain_text(expected[area])
        selector = {"writer":"img","slides":".slide-surface","data":"table","references":"ul li"}
        expect(content.locator(selector[area]).first).to_be_visible()
        box=tile.locator(":scope > div").bounding_box()
        page.wait_for_timeout(450)
        print(area,box,peek.bounding_box(),flush=True)
        assert all(abs(n-peek.bounding_box()[k])<6 for k,n in box.items())
        page.mouse.move(0,0)
        expect(peek).to_have_count(0)
    page.keyboard.press("Tab")
    tiles.first.focus()
    expect(peek.locator('[data-area="writer"]')).to_be_visible()
    page.keyboard.press("Escape")
    expect(peek).to_have_count(0)
    assert page.locator("#global-document-tabs").inner_text() == state
    tiles.first.click()
    expect(page.locator("#writer-workspace .ProseMirror:visible").first).to_contain_text("Klatschmohn am Feldrand",timeout=12000)
    tab=page.locator('.global-document-tab [role="tab"]').first
    tab.hover()
    page.wait_for_timeout(110)
    assert peek.count()==0
    expect(peek.locator("[data-lazy86]")).to_be_visible(timeout=5000)
    expect(peek).to_contain_text("Klatschmohn am Feldrand")
    page.mouse.move(0,0)
    expect(peek).to_have_count(0)
    editor=page.locator("#writer-workspace .ProseMirror:visible").first
    editor.click()
    page.keyboard.press("Control+End")
    page.keyboard.insert_text("Vorschau "*2200+"Ende86")
    tab.hover()
    lazy=peek.locator("[data-lazy86]")
    expect(lazy).to_be_visible(timeout=5000)
    page.wait_for_timeout(350)
    assert 0<lazy.locator("section").count()<=5
    assert "Ende86" not in lazy.inner_text()
    tab.dispatch_event("wheel",{"deltaY":200000})
    expect(lazy).to_contain_text("Ende86")
    assert lazy.locator("section").count()<=5
    print("Virtualized Write tab OK")
    assert not errors, errors
    browser.close()
