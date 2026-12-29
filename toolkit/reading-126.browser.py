"""Measure typing to first paint and check the isolated preview from top to bottom."""
import sys,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
modern='function blocks126(' in source
site='https://tools.kulinna.art/toolkit/studio/'
sample=''.join('Zeile %d · Büro 🪴 <img> & Wortlaut %d\n'%(i,i) for i in range(16500))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1366,height=850))
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url.startswith(site) else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(site+"#app=text&editor=1",timeout=90000)
    p.set_default_timeout(15000)
    expect.set_options(timeout=12000)
    editor=p.locator('#text-workspace .cm-content:visible').first
    p.locator('#code-language').select_option("plain",force=True)
    editor.focus()
    p.keyboard.press('Control+a')
    p.keyboard.insert_text(sample)
    button=p.locator('#code-preview-toggle')
    if button.get_attribute('aria-pressed')!='true':button.click()
    frame=p.locator('#code-preview-frame').content_frame
    pre=frame.locator("pre").first
    pre.wait_for(timeout=22000)
    print("first preview",pre.evaluate('e=>[e.textContent.length,e.children.length,e.textContent.slice(-67)]'),flush=True)
    expect(pre).to_contain_text("Wortlaut 16499")
    assert pre.text_content()==sample and not pre.locator("img").count()
    if modern:assert 30<pre.locator('[data-part126]').count()<300
    p.screenshot(path=sys.argv[2]+'-top.png')
    editor.focus()
    p.keyboard.press("Control+Home")
    p.wait_for_timeout(400)
    p.evaluate("""()=>{window.delays=[];document.addEventListener('keydown',e=>{
      if(e.key!=='x')return;
      const t=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>delays.push(performance.now()-t)))
    },true)}""")
    for n in range(20):
        p.keyboard.press('x')
        p.wait_for_function('n=>delays.length>n',arg=n)
        p.wait_for_timeout(42)
    timings=p.evaluate('delays')
    print("typing",len(timings),"median",round(statistics.median(timings),1),"p95",round(sorted(timings)[18],1),"over200",sum(t>200 for t in timings),flush=True)
    expect(pre).to_contain_text("x"*20+"Zeile 0")
    assert pre.text_content()=="x"*20+sample
    for _ in range(4):
        pre.evaluate("e=>window.scrollTo(0,e.scrollHeight)")
        p.wait_for_timeout(170)
    print("bottom",pre.evaluate("e=>[scrollY,document.body.scrollHeight,e.lastElementChild?.getBoundingClientRect().bottom]"),flush=True)
    p.screenshot(path=sys.argv[2]+'-end.png')
    if modern: assert pre.evaluate("e=>e.lastElementChild.getBoundingClientRect().top<innerHeight && e.lastElementChild.getBoundingClientRect().bottom>0")
    editor.focus()
    p.keyboard.press('Control+a')
    p.keyboard.insert_text('klein <b>weiter</b>')
    expect(pre).to_have_text('klein <b>weiter</b>')
    if modern:
        editor.focus()
        p.keyboard.press('Control+a')
        p.keyboard.insert_text('\n\nStart')
        expect(pre).to_have_js_property("textContent","\n\nStart")
    assert not errors,errors
    browser.close()
