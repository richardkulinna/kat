"""Exercise the MRU picker via Chromium, reopen an isolated browser profile."""
from pathlib import Path
import runpy,sys,tempfile
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
serve=runpy.run_path(str(root/'benchmark-versions.py'))['serve']
html=Path(sys.argv[1]).read_text()
needle='void toolkitLaunchView.then(()=>updateFocus87()'
assert html.count(needle)==1
html=html.replace(needle,'''window.test98={
  ready:()=>toolkitLaunchView.then(()=>true),
  writer:()=>{De.editor.commands.setTextSelection({from:2,to:5});iA(130)},
  text:()=>{zn.dispatch({selection:{anchor:2,head:6}});bB=150;Cve()},
  flush:async()=>{await hk();await Yen()},
  state:()=>[_u, ...[captureView88('writer',De.documentId),captureView88('text',nt.id)]
    .map(({anchor,head,zoom})=>[anchor,head,zoom])]
};'''+needle)

def check(area):
    p.wait_for_timeout(240)
    state=p.evaluate('test98.state()')
    print(state,flush=True)
    assert state==[area,[2,5,130],[2,6,150]],state

def shot(theme):
    if len(sys.argv)>2:
        p.wait_for_timeout(240)
        p.screenshot(path=Path(sys.argv[2])/f'recent-{theme}.png')

with serve({'test':html.encode()}) as server,sync_playwright() as pw,tempfile.TemporaryDirectory() as profile:
    errors=[]
    for step in (0,1):
        ctx=pw.chromium.launch_persistent_context(profile,executable_path='/usr/bin/chromium',
            viewport={'width':1366,'height':810})
        ctx.add_init_script("location.protocol==='http:'&&window===window.top&&localStorage.setItem('kulinna-tour-v1','done')")
        p=ctx.pages[0]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto(f'http://127.0.0.1:{server.server_port}/test',timeout=45000)
        p.evaluate('test98.ready()')
        if not step:
            for area,selector in [('writer','.writer-paper .ProseMirror'),('data',None),('text','.cm-content')]:
                p.evaluate('area => window.atExample(area)',area)
                p.wait_for_timeout(340)
                if selector:
                    p.locator(selector+':visible').first.click()
                    p.keyboard.press('Control+Home')
                    p.keyboard.insert_text('test-'+area)
                    p.evaluate('area=>test98[area]()',area)
            check('text')
            p.keyboard.down('Control')
            p.keyboard.press('Tab')
            shot('dark')
            assert p.locator('#recent98 [aria-selected=true] small').inner_text()=='Data'
            p.keyboard.press('Escape')
            p.keyboard.up('Control')
            check('text')
            p.keyboard.press('Control+Shift+Tab')
            check('writer')
            p.keyboard.press('Control+.')
            check('text')
            p.locator('#toolkit-open-documents').click()
            p.locator('.recent-trigger98').click()
            p.evaluate("document.documentElement.dataset.theme='light'")
            shot('light')
            p.keyboard.press('Enter')
            check('writer')
            p.keyboard.press('Control+Tab')
            check('text')
            p.evaluate('test98.flush()')
            p.wait_for_timeout(1500)
        else:
            check('text')
            print('restart ok')
        p.goto('about:blank')
        ctx.close()
    assert not errors,errors
