"""Verify the settings surface, responsive spacing and equal cell insets."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = "https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(reduced_motion="reduce")
    page.route("**/*", lambda route: route.fulfill(path=Path(sys.argv[1]), content_type="text/html; charset=utf-8")
               if route.request.url == url else route.abort())
    page.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    page.goto(url)
    page.locator('#at-rail [data-go="toolkit-options"]').first.click()
    page.locator("#toolkit-preferences").wait_for()
    for width, height, scale in [(1280,720,1), (390,844,1), (320,768,1), (1000,900,2)]:
        page.set_viewport_size(dict(width=width, height=height))
        if scale == 2:
            page.add_style_tag(content="html:root {font-size:30px!important}")
        page.wait_for_timeout(240)
        gap = page.locator("#at-rail nav").first.evaluate("e=>parseFloat(getComputedStyle(e).rowGap)")
        assert abs(gap - min(width,height)*.006)<.01, (width, gap)
        for selector in ["#toolkit-preferences","#toolkit-preferences-form",".toolkit-settings-header",
                         "#toolkit-pref-tabs","#toolkit-preferences-form > [role=tabpanel]:visible",
                         ".toolkit-settings-group-rows:visible"]:
            statuses = page.locator(selector).evaluate_all("""elements=>elements.map(e=>{
                const css=getComputedStyle(e)
                return [css.backgroundColor, css.backgroundImage, e.scrollWidth-e.clientWidth]
            })""")
            assert statuses and all(bg=="rgba(0, 0, 0, 0)" and image=="none" and extra<=1
                                    for bg,image,extra in statuses), (width, selector, statuses)
    # Fixtures isolate the CSS from any user's file or table style.
    cells = page.evaluate("""() => {
        const fixture = document.createElement('div')
        fixture.hidden=true
        document.body.append(fixture)
        const result={}
        for(const name of ['writer-document','writer-print-content','slide-object','workspace-content-preview',
                           'saved-preview-content','toolkit-preview-media','toolkit-writer-template-paper']) {
            fixture.className=name
            fixture.innerHTML='<table><tr><th>Title</th><td>Test</td></tr></table>'
            result[name]=[...fixture.querySelectorAll('th,td')].map(e=>getComputedStyle(e).padding)
        }
        for(const name of ['data-layout-cell','data-grid-cell']) {
            fixture.className=name
            result[name]=[getComputedStyle(fixture).padding]
        }
        fixture.remove()
        return result
    }""")
    for group, values in cells.items():
        assert all(len(value.split()) == 1 and value != '0px' for value in values), (group,values)
    print("Settings, x spacing, 200% root text size and cell styles OK")
    browser.close()
