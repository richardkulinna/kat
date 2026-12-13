"""Run python toolbar-083.browser.py kulinna-toolkit.html against an offline build."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = "https://tools.kulinna.art/toolkit/studio/"
commands = {
    "text": ("text-tools-home", None),
    "writer": ("writer-home", '#writer-workspace [data-cmd="link"]'),
    "slides": ("slides-ribbon-start", "#slides-add-text"),
    "data": ("data-start", "#data-freeze-top"),
}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(reduced_motion="reduce")
    page.route("**/*", lambda route: route.fulfill(path=Path(sys.argv[1]), content_type="text/html; charset=utf-8")
               if route.request.url == url else route.abort())
    page.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    page.goto(url)
    for app, (panel, source) in commands.items():
        page.evaluate("area=>window.atExample(area)", app)
        rail = page.locator("#" + panel)
        rail.wait_for(state="visible", timeout=5000)
        for width in (1366, 650, 400):
            page.set_viewport_size({"width": width, "height": 800})
            page.wait_for_timeout(250)
            if app == "text":
                preview = page.locator("#code-preview-toggle").bounding_box()
                image = page.locator("#code-image-add").bounding_box()
                assert image["x"] >= preview["x"] + preview["width"], width
                assert abs(image["y"] - preview["y"]) <= 3, width
            page.keyboard.press("Alt+F10")
            assert rail.evaluate("el=>el.contains(document.activeElement)"), (app, width)
            first = page.evaluate_handle("document.activeElement")
            page.keyboard.press("End")
            assert page.evaluate("el=>el!==document.activeElement", first), app
            page.keyboard.press("Home")
            assert page.evaluate("el=>el===document.activeElement", first), app
        if source:
            # Exercise the original listener path without modifying an example.
            page.locator(source).first.evaluate("""el=>el.addEventListener('click', event=>{
                window.commandSeen=true; event.stopImmediatePropagation()
            },{once:true,capture:true})""")
            page.locator('[data-direct83="' + panel + '"]').click(timeout=3000)
            assert page.evaluate("window.commandSeen"), app
            page.evaluate("delete window.commandSeen")
        print(app, "ok", flush=True)
    browser.close()
