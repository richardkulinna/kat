"""Measure hover-to-content on isolated examples and verify rail/tab cancellation."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
url='https://tools.kulinna.art/toolkit/studio/'
src=Path(sys.argv[1])
before='--baseline' in sys.argv
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':768})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(path=src,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.set_default_timeout(20000)
    p.goto(url)
    p.context.set_offline(True)
    p.wait_for_function('()=>!!window.atExample')
    p.evaluate("window.atExample('writer')")
    writer=p.locator('#writer-workspace .ProseMirror:visible').first
    writer.wait_for()
    writer.click()
    p.keyboard.press('Control+Home')
    p.keyboard.press('Control+b')
    p.keyboard.insert_text('Überblick118 ')
    p.keyboard.press('Control+b')
    p.wait_for_timeout(450)
    original=writer.inner_text()
    assert 'Überblick118' in original
    rail=p.locator('#at-rail')
    write=rail.locator('[data-at=writer]')
    present=rail.locator('[data-at=slides]')
    tab=p.locator('.global-document-tab[data-app-appearance=writer] [role=tab]').first
    for target,selector in [(write, '#kt-peek .kts-writer' if before else '#kt-peek [data-area=writer] strong'),(tab,'.toolkit-document-peek [data-area=writer] strong')]:
        p.mouse.move(900,400)
        p.wait_for_timeout(450)
        target.evaluate("""(el,selector)=>{
          const on=()=>{
            const start=performance.now();
            window.elapsed=null;
            const frame=()=>{
              if(document.querySelector(selector)) window.elapsed=performance.now()-start;
              else if(performance.now()-start<5000) requestAnimationFrame(frame);
            };requestAnimationFrame(frame);
          };el.addEventListener('pointerenter',on,{once:true});
        }""",selector)
        target.hover()
        p.wait_for_function('()=>window.elapsed>0',timeout=6500)
        print(selector,round(p.evaluate('window.elapsed'),1),flush=True)
        if not before or target==tab:
            assert 'Überblick118' in p.locator(selector).first.inner_text()
        if not before and target==write:
            p.wait_for_timeout(250)
            assert p.locator('#kt-peek').bounding_box()['x']>=rail.bounding_box()['width']-1
        if '--shots' in sys.argv:
            p.wait_for_timeout(300)
            p.screenshot(path='/tmp/preview-118-'+('old-' if before else '')+('rail' if target==write else 'tab')+'.png')
    if not before:
        assert p.locator('.toolkit-document-peek [data-area=writer]').evaluate('el=>getComputedStyle(el).getPropertyValue("--document-font").length>0')
        p.mouse.move(900,400)
        write.hover()
        present.hover()
        p.locator('#kt-peek .kts-slides').wait_for()
        assert not p.locator('#kt-peek [data-area=writer]').count()
        write.hover()
        p.locator('#kt-peek [data-area=writer]').wait_for()
        p.keyboard.press('Escape')
        expect(p.locator('#kt-peek')).to_be_hidden()
        tab.hover()
        tab.dispatch_event('pointerdown')
        p.wait_for_timeout(340)
        assert not p.locator('.toolkit-document-peek').count()
        assert original==writer.inner_text()
    assert not errors,errors[:3]
    browser.close()
