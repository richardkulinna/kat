"""Measure the amount of work on a single edit and compare with a complete preview."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
folder=Path(sys.argv[2])
folder.mkdir(exist_ok=True,parents=True)
anchor='function V_(t,e,n,theme){'
assert source.count(anchor)==1
source=source.replace(anchor,anchor+'(window.calls106??=[]).push([e,t.length]);')
site='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1366,height=850))
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url.startswith(site) else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(site+"#app=text&editor=1",timeout=60000)
    p.set_default_timeout(20000)
    expect.set_options(timeout=12000)
    editor=p.locator('#text-workspace .cm-content:visible').first
    def write(text):
        editor.focus()
        p.keyboard.press('Control+a')
        p.keyboard.insert_text(text)
    toggle=p.locator('#code-preview-toggle')
    iframe=p.locator('#code-preview-frame')
    frame=iframe.content_frame
    jump=p.locator('#code-jump106')
    def key(mode):
        p.locator('#code-language').select_option(mode,force=True)
        if toggle.get_attribute('aria-pressed')!='true':toggle.click()
    def compare_complete():
        actual=frame.locator('body').evaluate('el=>el.innerHTML')
        toggle.click()
        toggle.click()
        expect(frame.locator('body')).to_have_js_property('innerHTML',actual)
    base='<style>h1{color:#931755}</style>\n<h1>Ein Abend in der Sternwarte</h1>\n<details><summary>Was ist zu sehen?</summary>Jupiter und seine Monde</details>\n'
    base+=''.join('<p>Programmpunkt '+str(i)+'</p>\n' for i in range(130))
    write(base+'<p>Freitag</p>')
    key('html')
    frame.get_by_text('Freitag').wait_for()
    frame.locator('summary').click()
    expect(frame.locator('details')).to_have_js_property('open',True)
    frame.locator('h1').evaluate('el=>window.same106=el')
    p.evaluate('window.calls106=[]')
    write(base+'<p onclick="window.changed106=true">Samstag</p>')
    frame.get_by_text('Samstag').wait_for()
    print('HTML',p.evaluate('window.calls106'),flush=True)
    assert p.evaluate('calls106.length && calls106.every(c=>c[1]<100)')
    expect(jump).to_be_visible()
    jump.click()
    expect(frame.get_by_text('Samstag')).to_be_in_viewport()
    frame.get_by_text('Samstag').click()
    assert frame.locator('h1').evaluate("el=>window.same106===el&&!window.changed106&&origin==='null'")
    assert frame.locator('details').evaluate('el=>el.open')
    assert frame.locator('body script,body [onclick]').count()==0
    p.screenshot(path=str(folder/'html.png'))
    frame.locator('summary').click()
    compare_complete()
    key('markdown')
    md='# Programm\n\n'+'\n\n'.join('Termin '+str(i) for i in range(120))+'\n\n'
    write(md+'Treffen am Tor')
    frame.get_by_text('Treffen am Tor').wait_for()
    frame.locator('h1').evaluate('el=>window.first106=el')
    p.evaluate('window.calls106=[]')
    write(md+'Treffen am **Eingang**')
    frame.get_by_text('Eingang').wait_for()
    print('Markdown',p.evaluate('window.calls106'),flush=True)
    assert p.evaluate('calls106.length && calls106.every(c=>c[1]<100)')
    assert frame.locator('h1').evaluate("el=>window.first106===el")
    expect(jump).to_be_visible()
    compare_complete()
    write('# Programm\n\n~~~\nA\n\nB\n~~~\n\n[Quelle][a]\n\n[a]: https://example.org')
    frame.locator('pre').wait_for()
    assert 'A\n\nB' in frame.locator('pre').text_content()
    assert frame.locator('a').text_content()=='Quelle'
    expect(jump).to_be_hidden()
    for width in [1366,390]:
        p.set_viewport_size(dict(width=width,height=850))
        p.wait_for_timeout(250)
        p.screenshot(path=str(folder/f'markdown-{width}.png'))
    assert not errors,errors
    browser.close()
    print('HTML, Markdown, isolation, jump, fallback and full-pass equivalence OK')
