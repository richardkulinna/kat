"""Switch the action set in Settings, including a second open app and reload."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys
src=Path(sys.argv[1]).read_bytes()
out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as w:
    browser=w.chromium.launch(executable_path='/usr/bin/chromium')
    context=browser.new_context(viewport={'width':1360,'height':865},reduced_motion="reduce")
    context.route('**/*',lambda r:r.fulfill(body=src,content_type='text/html;charset=utf-8') if r.request.url=='https://home.test/' else r.abort())
    context.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    errors=[]
    def open_page():
        page=context.new_page()
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_default_timeout(25000)
        page.goto('https://home.test/',timeout=60000)
        page.wait_for_selector('#at-explorer')
        return page
    page=open_page()
    peer=open_page()
    def check(p,style):
        expect(p.locator('body')).to_have_attribute('data-action-style',style)
        expect(p.locator('body')).to_have_attribute('data-app-icon-style','glass')
        symbol=p.locator('#at-rail [data-go=toolkit-options] svg').first
        expect(symbol.locator('[data-classic105]')).to_be_visible() if style=='classic' else expect(symbol.locator('[data-classic105]')).to_be_hidden()
        expect(symbol.locator('[data-ink105]')).to_be_visible() if style=='ink' else expect(symbol.locator('[data-ink105]')).to_be_hidden()
    check(page,'classic')
    for style in ['ink','classic']:
        page.locator('#at-rail [data-go=toolkit-options]').first.click()
        for width in [390,1360]:
            page.set_viewport_size(dict(width=width,height=865))
            picker=page.locator('.actions105')
            picker.scroll_into_view_if_needed()
            expect(picker).to_be_visible()
            assert picker.evaluate("e=>e.scrollWidth<=e.clientWidth+1")
            picker.locator(f'input[value={style}]').click()
            page.wait_for_timeout(250)
            page.screenshot(path=out/f'{style}-{width}.png')
        page.locator('#toolkit-preferences-form [type=submit]').click()
        check(page,style)
        check(peer,style)
        page.reload(timeout=60000)
        check(page,style)
    assert not errors,errors
    print('PASS classic, ink, both window widths, preference persistence, peer sync and 3D logos')
    browser.close()
