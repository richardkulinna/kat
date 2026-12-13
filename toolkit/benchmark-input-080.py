"""Measure Code input and selection on a large local document, including two frames."""
from playwright.sync_api import sync_playwright
import json,sys,statistics
with sync_playwright() as pw:
    for source in sys.argv[1:]:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
        p=browser.new_page()
        url='https://tools.kulinna.art/toolkit/studio/'
        p.route('**/*',lambda r:r.fulfill(path=source,content_type='text/html; charset=utf-8') if r.request.url.split('#')[0]==url else r.abort())
        p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
        p.goto(url)
        p.evaluate("()=>window.atExample('text')")
        editor=p.locator('.cm-content:visible').first
        editor.click()
        p.keyboard.press('Control+Home')
        p.keyboard.insert_text('test row for local input timing\n'*3000)
        p.wait_for_timeout(800)
        for key in ['x','Shift+ArrowLeft']:
            times=[]
            for _ in range(10):
                start=p.evaluate('performance.now()')
                p.keyboard.press(key)
                times.append(round(p.evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(performance.now()))))')-start))
            print(json.dumps(dict(file=source,key=key,ms=times,median=statistics.median(times))),flush=True)
        assert p.evaluate("document.activeElement.matches('.cm-content')")
        browser.close()
