"""Verify actual strip order on reload and two process restarts, including a manual move."""
from pathlib import Path
import runpy,sys,tempfile
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parent
serve=runpy.run_path(str(root/'benchmark-versions.py'))['serve']
measure=runpy.run_path(str(root/'benchmark-startup.py'))['measure']
html=Path(sys.argv[1]).read_bytes()
with serve({'test':html}) as server,sync_playwright() as pw,tempfile.TemporaryDirectory() as profile:
    expected=[]
    errors=[]
    for step in (0,1,2):
        context=pw.chromium.launch_persistent_context(profile,executable_path='/usr/bin/chromium',
            viewport={'width':1366,'height':810})
        context.add_init_script("location.protocol==='http:'&&window===window.top&&localStorage.setItem('kulinna-tour-v1','done')")
        page=context.pages[0]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/test',timeout=45000)
        first=measure(page)
        if not step:
            for area,selector in [('writer','.writer-paper .ProseMirror'),('text','.cm-content')]:
                page.evaluate('area => window.atExample(area)',area)
                page.locator(selector+':visible').first.click()
                page.keyboard.press('Control+Home')
                page.keyboard.insert_text('test-'+area)
                page.wait_for_timeout(350)
            page.wait_for_timeout(1900)
            expected=measure(page)['tabs']
            assert [tab[0] for tab in expected]==['writer','text']
            page.reload()
            first=measure(page)
        page.wait_for_timeout(1300)
        settled=measure(page)['tabs']
        print('reload' if not step else 'restart',step,[tab[0] for tab in settled],flush=True)
        if len(first['tabs'])==2:assert first['tabs']==expected,first
        assert settled==expected,settled
        assert page.evaluate("""() => ['writer','text'].every(area =>
            document.querySelector('#'+area+'-workspace').textContent.includes('test-'+area))""")
        if step==1:
            if len(sys.argv)>2:page.screenshot(path=sys.argv[2])
            page.locator('.global-document-tab [role=tab]').last.press('Alt+ArrowLeft')
            page.wait_for_timeout(1100)
            expected.reverse()
            assert measure(page)['tabs']==expected
        page.goto('about:blank')
        context.close()
    assert not errors,errors
