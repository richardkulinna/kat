"""Rail feedback stays local. A click accepts input without a second focus step."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
candidate=Path(sys.argv[1]).absolute()
site="https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    p=browser.new_page(viewport={"width":1440,"height":940})
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(path=candidate,content_type='text/html;charset=utf-8') if r.request.url==site else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(site,timeout=90000)
    p.wait_for_function('()=>!!window.atExample')
    writer=p.locator('#at-rail [data-at="writer"]')
    rail=p.locator('#at-rail')
    writer.hover()
    p.wait_for_function('()=>document.querySelector("#at-rail nav[data-point128] [data-kt-pointed]")')
    p.mouse.down()
    assert writer.get_attribute("data-launching") is not None
    assert rail.get_attribute("data-busy128") is not None
    p.mouse.move(800,500)
    p.mouse.up()
    p.wait_for_function('()=>!document.querySelector("#at-rail [data-point128], #at-rail [data-kt-pointed], #at-rail[data-busy128], #at-rail [data-launching]")')
    for area in ["writer","text"]:
        p.evaluate("area=>window.atExample(area)",area)
        p.wait_for_selector("#"+area+"-workspace:not([hidden])")
        p.wait_for_timeout(350)
    assert p.evaluate("getComputedStyle(document.documentElement).overflow")== "clip"
    for channel in ["rail","tab"]:
        for area,selector in [("writer",".ProseMirror"),("text",".cm-content")]:
            target=('#at-rail [data-at="'+area+'"]' if channel=='rail' else '.global-document-tab[data-app-appearance="'+area+'"] [role=tab]')
            p.locator(target).click()
            token="Fokus128"+area+channel
            p.keyboard.insert_text(token)
            editor=p.locator('#'+area+'-workspace '+selector+':visible').first
            expect(editor).to_contain_text(token)
            assert editor.evaluate('e=>e.contains(document.activeElement)')
            p.keyboard.press("Control+z")
            expect(editor).not_to_contain_text(token)
    assert not errors,errors
    browser.close()
    print("0.128 rail pointer, cancel, document focus, immediate input and undo passed")
