"""python intro-083.browser.py kulinna-toolkit.html"""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect

url = "https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    for area in ["boards", "notes", "flow"]:
        page = browser.new_page(viewport={"width":1280, "height":800})
        page.set_default_timeout(4000)
        page.route("**/*", lambda r: r.fulfill(path=Path(sys.argv[1]), content_type="text/html; charset=utf-8")
                   if r.request.url == url else r.abort())
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
        page.goto(url + "#app=" + area, timeout=30000)
        hub = page.locator("#kt-hub70[open]")
        hub.wait_for()
        if area == "boards":
            start = hub.locator(".b70-empty button")
            start.click()
            expect(hub.locator("[data-b=title]")).to_be_focused()
            page.keyboard.press("Control+z")
            expect(start).to_be_visible()
            hub.locator("[data-b=redo]").click()
            hub.locator("[data-b=view]").select_option("plan")
            card = hub.locator(".b70-card").first
            page.evaluate("document.documentElement.dataset.theme = 'dark'")
            expect(card).to_have_css("background-color","rgb(219, 212, 255)")
            rect = card.bounding_box()
            x, y = rect["x"]+50, rect["y"]+50
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x+250, y, steps=8)
            page.mouse.up()
            expect(card.locator("small")).to_have_text("In Arbeit")
        if area == "notes":
            body = hub.locator(".nt-body textarea")
            body.fill("Bestehende Notiz")
            hub.locator("[data-intro83=checklist]").click()
            expect(body).to_have_value("- [ ] Erste Aufgabe\n- [ ] Zweite Aufgabe")
            page.keyboard.type("Weiter")
            hub.locator("[data-nt=undo]").click()
            expect(body).to_have_value("- [ ] Erste Aufgabe\n- [ ] Zweite Aufgabe")
            hub.locator("[data-nt=undo]").click()
            expect(hub.locator(".nt-list")).to_contain_text("Bestehende Notiz")
        if area == "flow":
            read = hub.locator("[name=read]")
            read.check()
            raw = hub.locator("[name=script]")
            original = raw.input_value()
            hub.locator("[data-intro83=connect]").click()
            expect(read).not_to_be_checked()
            expect(hub.locator("ol li").last).to_contain_text("sortieren")
            page.keyboard.press("Control+z")
            expect(raw).to_have_value(original)
            expect(hub.locator("[name=recipe]")).to_have_value("0")
        assert not errors, errors
        print(area, "OK")
        page.close()
    browser.close()
