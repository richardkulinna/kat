"""Offline smoke tests for the caret overlay, editor previews and motion opt-out."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = "https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width":1500, "height":900})
    page.route("**/*", lambda route: route.fulfill(path=Path(sys.argv[1]), content_type="text/html; charset=utf-8")
               if route.request.url == url else route.abort())
    page.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    page.goto(url)
    page.evaluate("window.atExample('writer')")
    page.set_default_timeout(6500)
    editor = page.locator('#writer-workspace .ProseMirror:visible').first
    editor.wait_for()
    page.evaluate("""() => {
        window.seen84 = []
        const original = Element.prototype.animate
        Element.prototype.animate = function(frames, opts) {
            if (this.id === 'kt-caret84') seen84.push([frames[0].transform,frames[1].transform])
            return original.apply(this, arguments)
        }
    }""")
    editor.locator('p:visible').first.click()
    page.keyboard.press('End')
    page.keyboard.type('zzktest', delay=90)
    page.wait_for_timeout(200)
    assert 'zzktest' in editor.inner_text()
    assert page.evaluate('seen84.length > 0 && seen84.every(pair=>pair[1]==="none")')
    assert not page.locator('#kt-caret84,[data-glide84]').count()
    page.keyboard.press("Control+Shift+ArrowLeft")
    for cmd, expected in [('bold','kt-weight84'),('underline','kt-underline84'),('bullets','kt-indent84'),('numbering','kt-indent84')]:
        page.locator('#writer-home button[data-cmd="'+cmd+'"]:visible').first.hover()
        target = page.locator('[data-toolkit-writer-inline-preview]:visible').first
        assert target.evaluate('e=>getComputedStyle(e).animationName') == expected, cmd
        page.mouse.move(0,0)
    page.emulate_media(reduced_motion="reduce")
    page.evaluate('seen84.length=0')
    page.keyboard.press('End')
    page.keyboard.type('test',delay=60)
    page.wait_for_timeout(120)
    assert page.evaluate('seen84.length===0')
    print("Caret, untouched input, bold, underline, list previews and reduced motion OK")
    browser.close()
