"""python rail-086.browser.py kulinna-toolkit.html"""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import sys
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1366,height=850))
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    url='https://tools.kulinna.art/toolkit/studio/'
    p.route('**/*',lambda r:r.fulfill(path=Path(sys.argv[1]),content_type="text/html; charset=utf-8") if r.request.url==url else r.abort())
    p.goto(url,timeout=30000)
    expect(p.locator('.tour-row86')).to_have_count(12)
    p.get_by_role('button',name='Write nach unten',exact=True).click()
    expect(p.locator('.tour-row86 input').first).to_have_value('slides')
    p.locator('#kt-tour [data-tour=exit]').click()
    expect(p.locator('#at-actions .kt-workspaces73')).to_have_count(0)
    folder=p.locator('#at-rail .folder86')
    expect(folder).to_have_attribute('aria-label','Weitere')
    expect(folder.locator('i svg')).to_have_count(3)
    folder.click()
    p.locator('#folder-menu86 button').first.click()
    p.locator('#kt-hub70[open]').wait_for()
    p.keyboard.press('Escape')
    p.locator('#at-rail [data-go="toolkit-options"]').click()
    p.locator('[data-app-entry^="folder86:"]').first.click()
    p.locator('.folder-create86').click()
    p.locator('.folder-editor86 input[type=checkbox][value=writer]').check()
    p.locator('.folder-editor86>input').fill("Projekt")
    p.locator('.folder-editor86 button').last.click()
    p.locator('#toolkit-preferences-form [type=submit]').first.click()
    expect(folder).to_have_attribute('aria-label','Projekt')
    p.reload(timeout=30000)
    expect(folder).to_have_attribute('aria-label','Projekt')
    expect(p.locator('#at-rail [data-at=writer]')).to_be_hidden()
    folder.click()
    p.locator('#folder-menu86 button[aria-label=Write]').click()
    expect(p.locator('body')).to_have_attribute('data-active-workspace','writer')
    assert not errors,errors
    print("Tour order, folder contents, Boards, custom folder persistence and Write OK")
    browser.close()
