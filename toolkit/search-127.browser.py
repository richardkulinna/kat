"""Offline Accessibility Tree and real keyboard routes at 320px and 200% zoom."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import sys
html=Path(sys.argv[1]).read_text()
site="https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--force-renderer-accessibility'])
    p=browser.new_page(viewport=dict(width=320,height=660),reduced_motion="reduce")
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==site else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(site,timeout=90000)
    p.wait_for_selector('#at-explorer')
    p.wait_for_timeout(800)
    def screenshot(label):
        if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'-'+label+'.png')
    visible="""el=>{
      const b=el.getBoundingClientRect();
      return b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1&&
        el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
    }"""
    p.keyboard.press("Control+Shift+P")
    query=p.locator('#command-query')
    expect(query).to_be_focused()
    for w in [1440,390,320]:
        p.set_viewport_size(dict(width=w,height=766))
        for term in ['','PDF','Kopie','leerxyz']:
            query.fill(term)
            p.wait_for_timeout(450)
            panel=p.locator('#command-palette')
            assert panel.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
            if term=="":
                hit=p.locator("#command-option-1")
                expect(hit).to_have_accessible_name("Bedienung prüfen")
                expect(hit).to_have_accessible_description("Documents")
                p.keyboard.press("Alt+9")
                expect(query).to_have_attribute("aria-activedescendant","command-option-8")
                assert p.locator("#command-option-8").evaluate(visible)
                p.keyboard.press("Alt+1")
            screenshot(str(w)+(term or 'all'))
        recover=p.locator("#command-reset127")
        assert recover.evaluate(visible)
        p.locator("#command-workspace89").select_option("writer")
        expect(recover).to_be_visible()
        p.keyboard.press("Tab")
        expect(recover).to_be_focused()
        p.keyboard.press("Enter")
        expect(query).to_be_focused()
        expect(query).to_have_value("")
        expect(p.locator("#command-workspace89")).to_have_value("")
        expect(recover).to_be_hidden()
        expect(query).to_have_attribute('aria-activedescendant','command-option-0')
    assert not errors,errors
    print("Search names, scope, Alt+9, reset and focus at 1440/390/320 px OK")
    browser.close()
