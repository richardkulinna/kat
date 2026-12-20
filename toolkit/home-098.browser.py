"""Check home buttons, reversible navigation and visual states in a clean local profile."""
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
    def snap(name):
        p.wait_for_timeout(270)
        p.screenshot(path=str(out / (name+'.png')))
    for w in [1440,1152,820,390,320]:
        p.set_viewport_size(dict(width=w,height=880))
        p.evaluate("t=>document.documentElement.dataset.theme=t", 'light' if w in [1152,390] else 'dark')
        p.wait_for_timeout(450)
        snap(f'home{w}')
        rect = p.locator('#at-explorer').bounding_box()
        assert p.locator('#at-covers button:visible').count()==4
        p.locator('#at-explorer').click()
        p.wait_for_selector('#docs-back')
        snap(f'library{w}')
        back = p.locator('#docs-back').bounding_box()
        print(w,rect,back,flush=True)
        assert all(abs(rect[key]-back[key])<2 for key in rect)
        assert 0<back['x'] and back['x']+back['width']<=w
        p.locator('#docs-back').click()
    p.set_viewport_size(dict(width=1440,height=900))
    for selector in ['#at-actions [data-go=home-create-toggle]','#docs-template','#docs-standards',
                     '#home-delivery-status','#home-tab-open','#home-tab-library',
                     '#home-tab-projects','#toolkit-export-history','#home-tab-trash']:
        p.locator(selector).click()
        snap(selector.split()[0][1:])
        p.keyboard.press('Escape')
        p.wait_for_timeout(260)
    assert not errors,errors
    browser.close()
