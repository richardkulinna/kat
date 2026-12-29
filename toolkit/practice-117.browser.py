"""Real Write editing inside a disposable sample with an unsaved control outside."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

shots=Path(sys.argv[2])
shots.mkdir(parents=True,exist_ok=True)
url="https://tools.kulinna.art/toolkit/studio/"
errors=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(viewport={"width":1280,"height":800})
    page.set_default_timeout(60000)
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done");')
    page.on("pageerror",lambda e: errors.append(e.stack))
    page.route("**/*",lambda r:r.fulfill(path=Path(sys.argv[1]),content_type="text/html; charset=utf-8") if r.request.url==url else r.abort())
    page.goto(url)
    page.click('#at-rail [data-at="writer"]')
    page.click('#overview-new')
    control=page.locator('.ProseMirror:visible').first
    control.fill("Privater Entwurf 117")
    tabs=page.locator("#global-document-tabs .global-document-tab")
    assert tabs.count()==1
    page.click('#at-rail [data-go="toolkit-options"]')
    page.click('#toolkit-pref-tab-surface')
    page.focus('#open-practice117')
    page.keyboard.press("Enter")
    dialog=page.locator("#practice117")
    ready=dialog.locator("iframe:not([inert])")
    frame=dialog.frame_locator("iframe")
    ready.wait_for()
    assert ready.get_attribute('sandbox')=='allow-scripts'
    assert frame.locator("body").evaluate('()=>window.origin==="null"&&!window.chrome?.webview && !window.showOpenFilePicker && !window.BroadcastChannel')
    editor=frame.locator(".ProseMirror:visible").first
    assert "Feldnotizen" in editor.inner_text()
    assert "Privater Entwurf" not in frame.locator("body").inner_text()
    editor.fill("Test im Übungsmodus")
    editor.press("Control+a")
    frame.locator('button[data-cmd=bold]:visible').first.click()
    assert editor.locator("strong").first.inner_text()=="Test im Übungsmodus"
    editor.press("F6")
    page.locator("#practice117 select:focus").wait_for()
    dialog.locator("input").check()
    page.screenshot(path=shots/"practice-write.png")
    dialog.locator("[data-reset]").click()
    ready.wait_for()
    assert "Feldnotizen" in editor.inner_text()
    assert "Test im Übungsmodus" not in editor.inner_text()
    assert tabs.count()==1 and "Privater Entwurf 117" in "".join(page.locator(".ProseMirror").all_text_contents())
    assert dialog.locator("input").is_checked()
    page.set_viewport_size({"width":320,"height":580})
    page.wait_for_timeout(250)
    page.screenshot(path=shots/"practice-narrow.png")
    assert dialog.evaluate('e=>e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().right<=320')
    dialog.locator("[data-exit]").click()
    dialog.wait_for(state="detached")
    page.set_viewport_size({"width":1280,"height":800})
    page.click("#open-practice117")
    ready.wait_for()
    assert dialog.locator("input").is_checked()
    dialog.locator("select").select_option("data")
    ready.wait_for()
    assert frame.locator("body").get_attribute("data-active-workspace")=="data"
    assert not dialog.locator("input").is_checked()
    dialog.locator("[data-exit]").click()
    dialog.wait_for(state="detached")
    page.keyboard.press("Escape")
    assert tabs.count()==1 and "Privater Entwurf 117" in control.inner_text()
    assert not errors,errors
    browser.close()
    print("Practice sandbox, actual formatting, F6, reset, app choice, progress, exit and unchanged original passed.")
