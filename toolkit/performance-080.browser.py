"""Run against the complete release, checking intent cancellation and stale search results."""
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page()
    p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    url = 'https://tools.kulinna.art/toolkit/studio/'
    p.route('**/*',lambda r:r.fulfill(path='kulinna-toolkit.html',content_type='text/html; charset=utf-8') if r.request.url.split('#')[0]==url else r.abort())
    p.goto(url)
    b = p.locator('#at-rail [data-at="writer"]')
    b.hover()
    p.mouse.down()
    assert b.get_attribute("data-launching") is not None
    assert b.get_attribute("aria-current") == "false"
    p.mouse.move(600,400)
    p.mouse.up()
    assert b.get_attribute("data-launching") is None
    assert p.evaluate("""async () => {
      const search = ToolkitShell.noteSearch();
      const rows = Array.from({length: 130}, (_, i) => ({title: String(i),text:'abc'}));
      return new Promise(resolve => {
        search(rows, 'abc', () => resolve(false));
        search(rows, '129', matches => resolve(matches.length===1 && matches[0]===rows[129]));
        setTimeout(()=>resolve(false),5000);
      });
    }""")
    browser.close()
    print('Sidebar cancellation and latest Notes search passed')
