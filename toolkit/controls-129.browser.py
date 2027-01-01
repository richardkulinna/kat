from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1] if len(sys.argv)>1 else 'kulinna-toolkit.html').read_text()
portal=Path(__file__).resolve().parents[1]/'web/capture-toolkit-apps.mjs'
fixture=portal.read_text().split('const fixture = String.raw`')[1].split('};`;')[0]+'};'
anchor='const toolkitWebsiteOpenedSamples = new Set();'
source=source.replace(anchor,anchor+fixture)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1344,height=844))
    errors=[]
    p.on('pageerror',lambda e: errors.append(e.stack))
    p.route('**/*',lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url.startswith(url) else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=90000)
    p.set_default_timeout(12000)
    p.wait_for_selector('#at-explorer')
    p.evaluate('toolkitPortalCapture("writer")')
    p.wait_for_timeout(450)
    size=p.locator('#writer-size')
    values=lambda:size.evaluate("e=>[e.value,e.placeholder,e.getAttribute('aria-expanded'),document.activeElement.id,e.hasAttribute('data-text129')]")
    active=p.locator('canvas[data-fall129]')
    size.hover()
    original=float(size.input_value() or size.get_attribute('placeholder'))
    p.mouse.wheel(0,-100)
    p.wait_for_timeout(85)
    print("wheel",values(),active.count(),errors)
    assert float(size.input_value())==original+1
    assert size.get_attribute('aria-expanded')=='false'
    assert active.count()>=1
    p.mouse.wheel(0,-100)
    p.wait_for_timeout(90)
    assert float(size.input_value())==original+2
    size.click()
    p.mouse.wheel(0,-100)
    p.wait_for_timeout(70)
    assert float(size.input_value())==original+2
    def drag():
        box=size.bounding_box()
        x,y=box['x']+8,box['y']+12
        p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+18,y,steps=4);p.mouse.up()
        p.wait_for_timeout(110)
    drag()
    print('lock',values(),errors)
    assert float(size.input_value())==original+2
    p.mouse.click(121,132)
    p.wait_for_timeout(120)
    drag()
    print('drag',values(),errors)
    assert float(size.input_value())==original+4
    size.click()
    p.locator('#writer-size-choices [role=option]').filter(has_text='24 pt').first.click()
    p.wait_for_timeout(70)
    assert size.input_value()=='24'
    assert active.count()>=1
    p.locator('#writer-workspace button:visible').filter(has_text='Referenzen').first.click()
    p.wait_for_timeout(300)
    citation=p.locator('#writer-citation-style')
    citation.select_option('harvard1')
    p.wait_for_timeout(110)
    print('fall',active.count(),errors)
    assert active.count()>=1
    citation.select_option('vancouver')
    p.wait_for_timeout(390)
    citation.select_option('chicago-author-date')
    p.wait_for_timeout(640)
    expect(active).to_have_count(0)
    citation.hover()
    p.wait_for_timeout(940)
    print('scroll',citation.evaluate("e=>e.querySelector('span')?.scrollLeft"),errors)
    assert citation.evaluate("e=>e.querySelector('span')?.scrollLeft>0")
    p.mouse.move(1,1)
    p.wait_for_timeout(80)
    expect(citation.locator('[data-read129]')).to_have_count(0)
    p.emulate_media(reduced_motion="reduce")
    citation.select_option('harvard1')
    p.wait_for_timeout(90)
    expect(active).to_have_count(0)
    assert not errors,errors[:3]
    browser.close()
