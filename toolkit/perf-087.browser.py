"""Regression check for workspace accents and per-axis ruler rasterization."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright


html = Path(sys.argv[1]).read_bytes()
url = 'https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={'width': 1366, 'height': 850})
    p.route('**/*', lambda r: r.fulfill(body=html, content_type='text/html;charset=utf-8')
            if r.request.url == url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    for area, color in [('writer','#86b0ff'), ('text','#83c7ff'), ('data','#65ddaa')]:
        p.evaluate('area => window.atExample(area)', area)
        p.wait_for_function("""([area,color]) => document.body.dataset.activeWorkspace===area &&
            [document.body,document.getElementById(area+'-workspace')].every(node =>
             getComputedStyle(node).getPropertyValue('--app-tint').trim()===color)""",
             arg=[area,color],timeout=6000)
    p.locator('#layout86 canvas:visible').first.wait_for(timeout=6000)
    p.wait_for_timeout(600)
    p.evaluate("""() => {
        const [x,y]=document.querySelectorAll('#layout86 canvas');
        window.redrawn=[];
        new MutationObserver(list=>{
          for(const change of list) redrawn.push(change.target===x?'x':'y');
        }).observe(x.parentElement,{subtree:true,attributes:true,attributeFilter:['width']});
        document.querySelector('#data-scroll').scrollTop+=48;
    }""")
    p.wait_for_function("() => redrawn.includes('y')",timeout=3000)
    p.wait_for_timeout(650)
    assert 'x' not in p.evaluate('redrawn')
    p.evaluate("""() => {
        redrawn.length=0;
        document.querySelector('#layout86 canvas').dispatchEvent(new Event('contextrestored'));
    }""")
    p.wait_for_function("() => redrawn.includes('x')",timeout=3000)
    assert 'y' not in p.evaluate('redrawn')
    print('Workspace accents, vertical scroll and horizontal context recovery passed.')
    browser.close()
