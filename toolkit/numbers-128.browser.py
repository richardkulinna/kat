"""Draggable values, keyboard and zoom entry on all nine document workspaces."""
from pathlib import Path
import runpy,sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
if "function installNumberControls128(" not in source:
    i=source.index('id="team-standards"')
    source="".join(runpy.run_path(str(Path(__file__).with_name('patch-v128-numbers.py')))["apply"](source[:i],source[i:]))
assert 'data-scale125' not in source and 'bar.dataset.scale125' not in source
portal=Path(__file__).resolve().parents[1]/'web/capture-toolkit-apps.mjs'
fixture=portal.read_text().split('const fixture = String.raw`')[1].split('};`;')[0]+'};'
anchor='const toolkitWebsiteOpenedSamples = new Set();'
source=source.replace(anchor,anchor+fixture)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1344,height=844),reduced_motion="reduce")
    errors=[]
    p.on('pageerror',lambda e: errors.append(e.stack))
    p.route('**/*',lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url.startswith(url) else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=90000)
    p.set_default_timeout(12000)
    p.wait_for_selector('#at-explorer')
    dialog=p.locator('.toolkit-direct-zoom')
    field=dialog.locator('input[type=number]')
    def drag(el,delta,cancel=False):
        el.scroll_into_view_if_needed()
        box=el.bounding_box()
        x,y=round(box['x']+.5*box['width']),round(box['y']+.5*box['height'])
        p.mouse.move(x,y);p.mouse.down()
        p.mouse.move(x+delta,y,steps=max(1,int(abs(delta)/8)))
        if cancel:
            p.wait_for_timeout(75)
            p.keyboard.press('Escape')
        p.mouse.up()
        p.wait_for_timeout(115)
    def shot(name):
        p.wait_for_timeout(100)
        p.screenshot(path=out/(name+'.png'))
    def check_dialog(value):
        expect(dialog).to_be_visible()
        expect(field).to_have_value(str(value))
        assert not dialog.locator('input[type=range],[role=slider]').count()
        assert field.evaluate("e=>getComputedStyle(e).appearance==='textfield'")
        assert dialog.locator('.toolkit-direct-zoom-presets button').count()==6
        dims=dialog.evaluate('''d=>{
          const rect=d.getBoundingClientRect();
          return [rect.left,rect.right-innerWidth,rect.top,rect.bottom-innerHeight,d.scrollWidth-d.clientWidth,
           ...[...d.querySelectorAll('button,input')].filter(n=>n.getBoundingClientRect().right>rect.right+1||n.getBoundingClientRect().left<rect.left-1).map(n=>n.textContent)];
        }''')
        assert dims[0]>=-1 and dims[1]<=1 and dims[2]>=-1 and max(dims[3:5])<=1 and len(dims)==5,dims
    try:
        for area in sys.argv[3:] or ['writer','slides','data','design','motion','invoice','text','pdf','references']:
            print('Opening',area,flush=True)
            p.evaluate('area=>toolkitPortalCapture(area)',area)
            p.wait_for_timeout(450)
            group=p.locator('#'+area+'-workspace .toolkit-footer-zoom')
            level=group.locator('button').nth(1)
            assert group.locator('button').count()==3
            assert not group.locator('input,[role=slider]').count()
            expect(level).to_be_visible()
            value=lambda:int(level.inner_text().strip().split('%')[0])
            drag(level,7)
            # A subthreshold gesture is a normal click, including reset/fit.
            if area=='design':
                assert level.inner_text().strip()=='Einpassen'
                drag(level,16,True)
                assert level.inner_text().strip()=='Einpassen'
                level.click(button='right')
                fitted=field.evaluate('f=>f.valueAsNumber')
                field.press('Enter')
                expect(dialog).to_have_count(0)
                p.wait_for_timeout(200)
                assert value()==fitted,(value(),fitted)
            old=value()
            drag(level,24)
            assert value()==old+3,(old,value())
            drag(level,-8)
            assert value()==old+2,(old,value())
            drag(level,-17,True)
            assert value()==old+2,(old,value())
            level.press('ArrowRight')
            p.wait_for_timeout(180)
            assert value()==old+3,(old,value())
            level.press('ArrowLeft')
            p.wait_for_timeout(180)
            assert value()==old+2,(old,value())
            level.click(button='right')
            check_dialog(old+2)
            if area=='writer':
                p.keyboard.down('Shift')
                drag(field,24)
                p.keyboard.up('Shift')
                expect(field).to_have_value(str(old+2))
            drag(field,24)
            assert int(field.input_value())==old+5,field.input_value()
            drag(field,24,True)
            expect(dialog).to_be_visible()
            assert int(field.input_value())==old+5
            field.press('ArrowUp')
            assert int(field.input_value())==old+6
            field.fill('200')
            field.press('Enter')
            expect(dialog).to_have_count(0)
            p.wait_for_timeout(260)
            assert value()==200,(area,value())
            shot(area+'-200')
            level.press('Shift+F10')
            check_dialog(200)
            shot(area+'-dialog')
            dialog.locator('button[value=cancel]').click()
            expect(dialog).to_have_count(0)
            assert value()==200
            for width,height,key in [(320,580,'small'),(672,422,'half')]:
                p.set_viewport_size(dict(width=width,height=height))
                p.wait_for_timeout(190)
                assert p.evaluate('()=>[innerWidth,innerHeight]')==[width,height]
                p.keyboard.press('Control+Shift+0')
                check_dialog(200)
                shot(area+'-'+key)
                field.press('Escape')
                expect(dialog).to_have_count(0)
            p.set_viewport_size(dict(width=1344,height=844))
            p.wait_for_timeout(200)
            level.click()
            p.wait_for_timeout(250)
            if area!='design': assert value()==100,(area,value())
            if area=='text':
                p.locator('.kt-code-tools-toggle').click()
                tools=p.locator('#kt-code-tools')
                tools.locator('select').first.select_option('map')
                assert not tools.locator('input[type=range]').count()
                line=tools.locator('input[type=number]')
                line.fill('1')
                line.press('Enter')
                tools.locator('canvas').click()
                shot('code-map')
                p.locator('.kt-code-tools-toggle').click()
            selectors={'slides':'#slides-quick-size','motion':'#motion-font-size','invoice':'[data-toolkit-comment-invoice-column=price]'}
            if area in selectors:
                number=p.locator(selectors[area]).filter(visible=True).first
                current=lambda:float(number.input_value().replace(',','.'))
                initial=current()
                drag(number,16)
                step=.01 if area=='invoice' else 1
                assert abs(current()-initial-2*step)<1e-6,(area,current(),initial)
                drag(number,-16)
                assert abs(current()-initial)<1e-6
            print(area,'drag, cancel, keyboard, 200%, 320 px and half viewport passed',flush=True)
        assert not errors,errors[:2]
        assert p.locator('#slides-grid-opacity[type=range],#slides-timeline-time[type=range],#toolkit-ui-zoom[type=range]').count()==3
        assert p.evaluate('''()=>[...document.querySelectorAll('input[type=number]')].every(e=>getComputedStyle(e).appearance==='textfield')''')
    finally:
        if errors:print(errors[:3],flush=True)
        shot('end')
        browser.close()
