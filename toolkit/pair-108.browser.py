"""Exercise the document pair picker via Chromium, reopen an isolated browser profile."""
from pathlib import Path
import runpy,sys,tempfile
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
serve=runpy.run_path(str(root/'benchmark-versions.py'))['serve']
html=Path(sys.argv[1]).read_text()
needle='void toolkitLaunchView.then(()=>updateFocus87()'
assert html.count(needle)==1
html=html.replace(needle,'''window.testPair108={
  ready:()=>toolkitLaunchView.then(()=>true),
  writer:()=>{De.editor.commands.setTextSelection({from:2,to:5});iA(130)},
  text:()=>{zn.dispatch({selection:{anchor:2,head:6}});bB=150;Cve()},
  flush:async()=>{await hk();await Yen()},
  state:()=>[_u, ...[captureView88('writer',De.documentId),captureView88('text',nt.id)]
    .map(({anchor,head,zoom})=>[anchor,head,zoom])]
};'''+needle)

def check(area):
    p.wait_for_timeout(240)
    state=p.evaluate('testPair108.state()')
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
        p.evaluate('testPair108.ready()')
        if not step:
            for area,selector in [('writer','.writer-paper .ProseMirror'),('data',None),('text','.cm-content')]:
                p.evaluate('area => window.atExample(area)',area)
                p.wait_for_timeout(340)
                if selector:
                    p.locator(selector+':visible').first.click()
                    p.keyboard.press('Control+Home')
                    p.keyboard.insert_text('test-'+area)
                    p.evaluate('area=>testPair108[area]()',area)
            check('text')
            p.keyboard.press('Shift+F8')
            dlg=p.locator('#pair108')
            dlg.wait_for(timeout=4000)
            print(dlg.inner_text(),flush=True)
            shot('pair')
            dlg.locator('.pair108-list button').first.click()
            dlg.get_by_role('button',name='Paar merken').click(timeout=1500)
            p.keyboard.press('F8')
            check('writer')
            assert p.evaluate("document.activeElement.matches('.ProseMirror')")
            p.keyboard.press('F8')
            check('text')
            assert p.evaluate("document.activeElement.matches('.cm-content')")
            p.locator('#toolkit-open-documents').click()
            p.locator('.pair-trigger108').click(timeout=1500)
            assert dlg.locator('[aria-pressed=true]').count()==2
            p.keyboard.press('Escape')
            p.evaluate('testPair108.flush()')
            p.wait_for_timeout(1500)
        else:
            check('text')
            p.keyboard.press('F8')
            check('writer')
            p.keyboard.press('Shift+F8')
            p.get_by_role('button',name='Paar lösen').click(timeout=1500)
            p.keyboard.press('F8')
            p.locator('#pair108:modal').wait_for(timeout=1000)
            assert p.locator('#pair108:modal').get_by_text('Paar lösen').count()==0
            p.keyboard.press('Escape')
        p.goto('about:blank')
        ctx.close()
    assert not errors,errors
