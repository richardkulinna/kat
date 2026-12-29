"""Hold a second tab without activating it. Verify cursor, live replacement, cancellation and touch."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect


path,out=Path(sys.argv[1]),Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
html=path.read_text()
needle='void toolkitLaunchView.then(()=>updateFocus87()'
assert html.count(needle)==1
html=html.replace(needle,'''window.peekTest128={
 ready:()=>toolkitLaunchView.then(()=>true),
 edit:()=>{De.editor.commands.focus();De.editor.commands.setTextSelection({from:2,to:5});iA(130)},
 place:()=>[_u,De.editor.state.selection.anchor,De.editor.state.selection.head,kh,fC.scrollTop,document.activeElement===De.editor.view.dom],
 slide:(n,z)=>{Cy(n);R3(z);document.dispatchEvent(new Event('kulinna:documents'))},
 record:()=>{window.signal128=toolkitActiveDocumentPeek?.controller.signal},
 aborted:()=>window.signal128.aborted,
 holder:()=>toolkitActiveDocumentPeek?.anchor?.closest("[data-app-appearance]")?.dataset.appAppearance||null,
 pages:()=>ze.slides.length
};'''+needle)
site='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':810},has_touch=True)
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==site else r.abort())
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(site,timeout=90000)
    p.evaluate('peekTest128.ready()')
    p.set_default_timeout(12000)
    expect.set_options(timeout=6500)
    def tab(area):
        return p.locator('.global-document-tab[data-app-appearance="'+area+'"] [role=tab]').first
    preview=p.locator('.toolkit-document-peek[data-held128]')
    try:
        for area in ['text','slides','writer']:
            p.evaluate('area => window.atExample(area)',area)
            p.wait_for_timeout(500)
            if area=='slides':p.evaluate("peekTest128.slide(1,75)")
        p.evaluate("peekTest128.edit()")
        p.wait_for_timeout(500)
        before=p.evaluate("peekTest128.place()")
        assert before[:4]==['writer',2,5,130] and before[-1],before
        p.keyboard.down('F9')
        expect(preview.locator('[data-area=slides] .slide-surface')).to_be_visible()
        expect(preview.locator('.caption128 span')).to_have_text('Folie 2 · 75 %')
        assert p.evaluate('peekTest128.place()')==before
        p.screenshot(path=out/'hold.png')
        p.evaluate('peekTest128.slide(0,90)')
        expect(preview.locator('.caption128 span')).to_have_text('Folie 1 · 90 %')
        expect(preview.locator('.slide-surface')).to_have_count(1)
        p.evaluate('peekTest128.record()')
        p.keyboard.press('ArrowRight')
        expect(preview.locator('[data-area=text] pre')).to_be_visible()
        assert p.evaluate('peekTest128.aborted()')
        p.evaluate('peekTest128.record()')
        p.keyboard.up('F9')
        expect(preview).to_have_count(0)
        assert p.evaluate('peekTest128.aborted()')
        assert p.evaluate('peekTest128.place()')==before
        for _ in range(10):
            p.keyboard.down('F9')
            p.keyboard.press('ArrowLeft')
            p.keyboard.up('F9')
        p.wait_for_timeout(350)
        assert p.evaluate('peekTest128.place()')==before and not p.evaluate('peekTest128.holder()')
        p.keyboard.down('F9')
        p.keyboard.press('Escape')
        p.keyboard.up('F9')
        expect(preview).to_have_count(0)
        assert p.evaluate('peekTest128.place()')==before
        print("F9, live slide index, zoom, arrows, rapid cancellation, Escape, cursor and focus passed",flush=True)
        tab('text').hover()
        p.keyboard.down('Alt')
        p.mouse.down()
        expect(preview.locator('[data-area=text]')).to_be_visible()
        p.mouse.up()
        p.keyboard.up('Alt')
        p.mouse.move(900,600)
        assert p.evaluate('peekTest128.place()')==before
        cdp=p.context.new_cdp_session(p)
        box=tab('slides').bounding_box()
        coords={'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[coords]})
        expect(preview.locator('[data-area=slides]')).to_be_visible()
        p.screenshot(path=out/'touch.png')
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        p.wait_for_timeout(350)
        assert p.evaluate('peekTest128.place()')==before
        expect(preview).to_have_count(0)
        print("Mouse hold and real Chromium touch sequence passed",flush=True)
        p.emulate_media(reduced_motion='reduce')
        p.set_viewport_size({'width':320,'height':665})
        p.wait_for_timeout(400)
        p.keyboard.down('F9')
        expect(preview).to_be_visible()
        p.screenshot(path=out/'320.png')
        assert preview.evaluate('el=>el.getBoundingClientRect().right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1')
        p.keyboard.up('F9')
        p.set_viewport_size({'width':1366,'height':810})
        p.wait_for_timeout(250)
        p.keyboard.down('F9')
        expect(preview.locator('[data-area=slides]')).to_be_visible()
        p.keyboard.press('Enter')
        p.keyboard.up('F9')
        expect(tab('slides')).to_have_attribute("aria-selected","true")
        expect(preview).to_have_count(0)
        assert not errors,errors[:3]
        print("320 px, reduced motion and confirmed switch passed",flush=True)
    except Exception:
        print(errors[:3],p.evaluate('peekTest128.place()'),p.evaluate('peekTest128.holder()'),flush=True)
        p.screenshot(path=out/'failure.png')
        raise
    finally:
        browser.close()
