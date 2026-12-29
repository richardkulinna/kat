"""Practice mode resumes by local step, never by editor contents."""
from pathlib import Path
import runpy,sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
if "function show127(" not in source:
    i=source.index('id="team-standards"')
    source="".join(runpy.run_path(str(Path(__file__).with_name('patch-v127-trainer.py')))["apply"](source[:i],source[i:]))
if '--legacy' in sys.argv:
    script=Path(__file__).with_name('practice-117.browser.py').read_text().replace('path=Path(sys.argv[1])','body=source')
    sys.argv=sys.argv[:2]+[str(out/'legacy')]
    exec(script);sys.exit()
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1280,height=800),reduced_motion="reduce")
    errors=[]
    p.on('pageerror',lambda e: errors.append(e.stack))
    p.route('**/*',lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url.startswith(url) else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=90000)
    p.set_default_timeout(60000)
    p.click('#at-rail [data-at="writer"]')
    p.click('#overview-new')
    control=p.locator('.ProseMirror:visible').first
    control.fill("Privater Entwurf 127")
    p.click('#at-rail [data-go="toolkit-options"]')
    p.click('#toolkit-pref-tab-surface')
    d=p.locator('#practice117')
    f=d.frame_locator('iframe')
    editor=f.locator('.ProseMirror:visible').first
    progress=d.locator('[role=status]')
    current=progress.locator('[aria-current=step]')
    choice=d.locator('select')
    done=d.locator('input')
    more=d.locator('[data-next127]')
    only=d.locator('[data-only127]')
    def ready():
        d.locator('iframe:not([inert])').wait_for()
        assert d.locator('iframe').get_attribute('sandbox')=='allow-scripts'
    def open_practice():
        p.focus('#open-practice117')
        p.keyboard.press('Enter')
        ready()
    def close():
        d.locator('[data-exit]').click()
        d.wait_for(state="detached")
    def shot(name):
        p.wait_for_timeout(250)
        p.screenshot(path=out/(name+'.png'))
    def saved():
        return p.evaluate('JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith("kulinna.practice117."))))')
    try:
        open_practice()
        assert not done.is_checked()
        expect(choice).to_have_value('writer')
        expect(progress.locator('span')).to_have_count(3)
        expect(current).to_contain_text('Feldnotizen')
        assert f.locator('body').evaluate('()=>window.origin==="null"&&!window.chrome?.webview && !window.showOpenFilePicker && !window.BroadcastChannel')
        editor.fill('Privater Übungstext 127')
        editor.press('F6')
        p.locator('#practice117 select:focus').wait_for()
        p.keyboard.press('F6')
        expect(editor).to_be_focused()
        editor.press('F6')
        only.press('Enter')
        expect(progress.locator('span')).to_have_count(1)
        more.press('Enter')
        expect(current).to_contain_text('Fett')
        assert 'Privater Übungstext' in editor.inner_text()
        shot('step')
        close()
        old=saved()
        assert old['steps127']['writer']==1 and old['one127']
        assert set(old)=={'steps127','done','one127','last'}
        assert 'Privater' not in str(old)
        old['done']=['data','not-real']
        old['steps127']['text']=-1
        p.evaluate('data=>localStorage.setItem(Object.keys(localStorage).find(k=>k.startsWith("kulinna.practice117.")),JSON.stringify(data))',old)
        open_practice()
        assert 'Feldnotizen' in editor.inner_text() and 'Privater' not in editor.inner_text()
        expect(current).to_contain_text('Fett')
        expect(progress.locator('span')).to_have_count(1)
        p.keyboard.press("F6")
        expect(editor).to_be_focused()
        assert f.locator('body').evaluate('()=>getSelection().toString()')=='Feldnotizen'
        assert saved()['steps127']['text']==0 and saved()['done']==['data']
        more.click()
        close()
        open_practice()
        expect(current).to_contain_text('Strg + Z')
        expect(editor.locator('strong')).to_have_text('Feldnotizen')
        editor.press('Control+z')
        expect(editor.locator('strong')).to_have_count(0)
        more.click()
        assert done.is_checked()
        shot('write')
        p.set_viewport_size(dict(width=320,height=580))
        p.wait_for_timeout(650)
        shot('narrow')
        assert d.evaluate('e=>e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().right<=320')
        assert editor.evaluate('e=>{const r=e.firstElementChild.getBoundingClientRect();return r.top>=0&&r.top<innerHeight}')
        p.set_viewport_size(dict(width=1280,height=800))
        d.locator('[data-reset]').click()
        ready()
        assert done.is_checked() and saved()['steps127']['writer']==0
        choice.select_option('data')
        ready()
        assert done.is_checked()
        p.set_viewport_size(dict(width=320,height=678))
        more.click()
        close()
        open_practice()
        expect(choice).to_have_value('data')
        expect(f.locator('#data-chart-panel')).to_be_hidden()
        expect(f.locator('#data-address')).to_have_value("B3")
        shot("data-resume")
        p.once('dialog',lambda msg:msg.dismiss())
        d.locator('[data-erase127]').click()
        assert saved()['steps127']['data']==1
        p.once('dialog',lambda msg:msg.accept())
        d.locator('[data-erase127]').click()
        ready()
        assert not done.is_checked() and not saved()['done'] and not any(saved()['steps127'].values())
        close()
        p.keyboard.press('Escape')
        assert 'Privater Entwurf 127' in control.inner_text()
        assert not errors,errors[:3]
        print('Exercise isolation, F6, one-step, recovery, normal and full reset, undo, 320px and private draft passed',flush=True)
    finally:
        if errors:print(errors[:4],flush=True)
        if d.count():shot('last')
        browser.close()
