"""Check main search, mobile alignment and keyboard focus at navigation breakpoints."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
html = Path(sys.argv[1]).read_bytes()
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(reduced_motion="reduce")
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8')
            if r.request.url=='https://home.test/' else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto('https://home.test/',timeout=60000)
    p.wait_for_selector('#at-explorer')
    search = p.get_by_role('searchbox', name='Dateien suchen', exact=True)
    for width in [1440,390,320,591,590,389,388,820,1152]:
        p.set_viewport_size(dict(width=width,height=880))
        p.evaluate("w=>document.documentElement.dataset.theme=w%2?'light':'dark'",width)
        search.focus()
        search.fill("Projekt")
        p.wait_for_timeout(240)
        assert p.locator('#at-samples button[data-example]:visible').count() >= 1
        assert search.evaluate("e=>e.labels.length===1 && e.matches(':focus-visible')")
        assert p.locator('.caption99').evaluate("""e=>{
            const label=e.getBoundingClientRect(), field=e.parentNode.querySelector('input').getBoundingClientRect()
            return label.top >= field.top && label.bottom <= field.top+field.height/2 && label.right < field.right
        }""")
        assert p.locator('#at-bar button:visible').evaluate_all("""buttons=>buttons.every(b=>
          b.getBoundingClientRect().right<=innerWidth && b.scrollWidth<=b.clientWidth+1)""")
        if width<=590:
            assert abs(p.locator('#at-covers').bounding_box()['x'] - search.bounding_box()['x']) < 1
        if width in [1440,390,320]:
            p.screenshot(path=str(out / ('focus'+str(width)+'.png')))
        search.fill('')
    p.locator('#at-rail nav button:visible').first.focus()
    p.keyboard.press('Tab')
    assert p.locator('#at-rail button:focus-visible').evaluate("e=>parseFloat(getComputedStyle(e).outlineWidth)>=2")
    p.screenshot(path=str(out / 'sidebar-keyboard.png'))
    assert not errors,errors
    browser.close()
    print('Main search, mobile alignment and rail focus OK')
