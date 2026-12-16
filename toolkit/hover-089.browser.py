"""Exercise the rail on a real app page, including a 230 ms pointer excursion."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

html=Path(sys.argv[1]).read_bytes()
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':768})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    p.set_default_timeout(4000)
    rail=p.locator('#at-rail')
    peek=p.locator('#kt-peek')
    write=rail.locator('[data-at=writer]')
    present=rail.locator('[data-at=slides]')
    write.hover()
    p.locator('#kt-peek .kts-writer').wait_for()
    p.evaluate("""() => {
      const peek=document.getElementById("kt-peek");
      window.flicker=0;
      new MutationObserver(list=>window.flicker+=list.length).observe(peek,{attributeFilter:["hidden"]});
    }""")
    # Cross the space next to the expanded rail and return before the grace ends.
    p.mouse.move(700,300)
    p.wait_for_timeout(230)
    assert rail.evaluate('e=>e.classList.contains("kt-expanded")') and peek.is_visible()
    present.hover()
    p.locator('#kt-peek .kts-slides').wait_for()
    # Many rapid crossings should never blank the last scene.
    for _ in range(3):
        write.hover()
        present.hover()
    write.hover()
    p.locator('#kt-peek .kts-writer').wait_for()
    assert p.evaluate("window.flicker") == 0
    p.mouse.move(700,300)
    p.wait_for_timeout(450)
    assert not rail.evaluate('e=>e.classList.contains("kt-expanded")') and not peek.is_visible()
    # Escape cancels a pending close immediately.
    write.hover()
    p.locator('#kt-peek .kts-writer').wait_for()
    p.mouse.move(700,300)
    p.keyboard.press('Escape')
    assert not rail.evaluate('e=>e.classList.contains("kt-expanded")') and not peek.is_visible()
    assert not errors, errors
    print('Rail stayed open across 230 ms gap, no hidden transitions on switching, closed after exit and Escape.')
    browser.close()
