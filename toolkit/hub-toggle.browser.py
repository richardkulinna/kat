"""Check both ways through the Toolkit header at desktop and mobile widths."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = "https://tools.kulinna.art/toolkit/studio/"
page_bytes = Path(sys.argv[1]).read_bytes()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(reduced_motion="reduce")
    page.route("**/*", lambda route: route.fulfill(body=page_bytes, content_type="text/html;charset=utf-8")
               if route.request.url == url else route.abort())
    page.add_init_script('localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    for width in [1440,1120,790,420]:
        page.set_viewport_size(dict(width=width,height=850))
        explorer = page.locator("#at-explorer")
        back = page.locator("#docs-back")
        explorer.wait_for()
        before = explorer.bounding_box()
        explorer.click()
        back.wait_for()
        after = back.bounding_box()
        assert all(abs(before[k]-after[k])<1 for k in before), (width,before,after)
        back.click()
        explorer.wait_for()
        create = page.locator('#at-actions [data-go="home-create-toggle"]')
        for expanded in ["true","false"]:
            create.click()
            assert create.get_attribute("aria-expanded") == expanded
            assert page.locator("#home-create-grid").is_visible() == (expanded=="true")
    browser.close()
