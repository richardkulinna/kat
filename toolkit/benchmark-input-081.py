"""Measure keystroke through two frames, on the same local text across releases."""
from playwright.sync_api import sync_playwright
import json,sys,statistics
with sync_playwright() as pw:
 for source in sys.argv[1:]:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for area,selector in [('writer','.writer-paper .ProseMirror'),('text','.cm-content'),('notes','.kt-notes70 textarea')]:
        p=browser.new_page()
        url='https://tools.kulinna.art/toolkit/studio/'
        p.route('**/*',lambda r:r.fulfill(path=source,content_type='text/html; charset=utf-8') if r.request.url.split('#')[0]==url else r.abort())
        p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
        p.goto(url+('#app=notes' if area=='notes' else ''))
        if area!='notes':p.evaluate("a=>window.atExample(a)",area)
        editor=p.locator(selector+':visible').first
        editor.click()
        p.keyboard.press('Control+Home')
        p.keyboard.insert_text('test row for local input timing '*1000)
        p.wait_for_timeout(1200)
        editor.focus()
        p.keyboard.press('Control+Home')
        p.wait_for_timeout(300)
        for key in ['x','Shift+ArrowLeft']:
            times=[]
            for _ in range(20):
                start=p.evaluate('performance.now()')
                p.keyboard.press(key)
                times.append(round(p.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(performance.now()))))')-start))
            print(json.dumps(dict(file=source,area=area,key=key,ms=times,median=statistics.median(times),p95=sorted(times)[18])),flush=True)
        assert editor.evaluate('e=>e===document.activeElement')
        p.close()
    browser.close()
