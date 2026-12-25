"""Local keyboard and contrast checks in Write, using isolated synthetic content."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import sys
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
html=Path(sys.argv[1]).read_bytes()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(reduced_motion="reduce")
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url=='https://local.test/' else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto('https://local.test/')
    p.wait_for_selector('#at-explorer')
    p.evaluate("()=>window.atExample('writer')")
    edit=p.locator('.writer-paper .ProseMirror:visible').first
    edit.focus()
    p.wait_for_timeout(550)
    p.keyboard.press('Control+a')
    p.keyboard.type('Testkontrast')
    p.keyboard.press('Control+a')
    p.evaluate("""()=>{const f=document.querySelector('#writer-color');f.value='#bbbbbb';f.dispatchEvent(new Event('change',{bubbles:true}))}""")
    p.wait_for_timeout(380)
    p.evaluate("""()=>{const b=document.createElement('button');b.tabIndex=-1;b.id='probe107';b.textContent='Option';document.getElementById('writer-workspace').prepend(b)}""")
    panel=p.locator('#access107')
    def open_audit():
        p.keyboard.press('Control+Shift+P')
        p.locator('#command-query').fill('Bedienung prüfen')
        p.locator('#command-query').press('Enter')
        p.wait_for_timeout(200)
        assert not errors,errors
        expect(panel).to_be_visible()
    before=edit.inner_html()
    assert '187, 187, 187' in before,before
    open_audit()
    expect(panel).to_contain_text('1,92')
    expect(panel).to_contain_text('Nicht mit Tab erreichbar')
    p.screenshot(path=str(out/'check.png'))
    panel.get_by_text('Tab zulassen',exact=True).click()
    probe=p.locator('#probe107')
    expect(probe).to_have_attribute('tabindex','0')
    panel.get_by_role('button',name='Zeigen · Option',exact=True).click()
    expect(panel).to_have_count(0)
    expect(probe).to_be_focused()
    expect(p.locator('#locate107')).to_be_visible()
    open_audit()
    panel.get_by_text('Rückgängig',exact=True).click()
    expect(probe).to_have_attribute('tabindex','-1')
    assert edit.inner_html()==before
    panel.get_by_text('Textfarbe ändern',exact=True).click()
    expect(panel).to_have_count(0)
    expect(edit.locator('span').first).to_have_css('color','rgb(0, 0, 0)')
    p.keyboard.press('Control+z')
    expect(edit.locator('span').first).to_have_css('color','rgb(187, 187, 187)')
    assert edit.inner_html()==before
    p.set_viewport_size(dict(width=320,height=660))
    open_audit()
    p.screenshot(path=str(out/'narrow.png'))
    assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1&&e.querySelector("ol").scrollWidth<=e.querySelector("ol").clientWidth+1')
    p.keyboard.press('Escape')
    expect(panel).to_have_count(0)
    assert not errors,errors
    browser.close()
    print("Keyboard check, target reveal, temporary override, contrast correction and undo at 1280 and 320 px OK")
