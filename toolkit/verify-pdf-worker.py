"""Check the first offline PDF open in Chromium. Pass a built Toolkit HTML file."""

import argparse
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


def verify(browser, html, fallback):
    page = browser.new_page(viewport={"width": 1440, "height": 940})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    site = "https://toolkit-pdf.test/"
    page.route("**/*", lambda route: route.fulfill(body=html, content_type="text/html; charset=utf-8")
               if route.request.url == site else route.abort())
    if fallback:
        page.add_init_script("Uint8Array.fromBase64 = undefined; window.DecompressionStream = undefined;")
    page.add_init_script("""{
      const create = URL.createObjectURL;
      window.pdfBlobs = new Map();
      URL.createObjectURL = function(blob) {
        const url = create.call(URL, blob);
        if (blob.type === "text/javascript") pdfBlobs.set(url, blob);
        return url;
      };
    }""")
    page.goto(site)
    page.locator("html:not([data-toolkit-booting]) #at-rail").wait_for(state="attached")
    assert page.evaluate("pdfBlobs.size") == 0
    page.evaluate("() => window.atExample('pdf')")
    page.locator("#pdf-workspace canvas").first.wait_for(state="visible")
    result = page.evaluate("""async () => {
      const options = pdfjsLib.GlobalWorkerOptions;
      const url = options.workerSrc;
      const digest = await crypto.subtle.digest("SHA-256", await pdfBlobs.get(url).arrayBuffer());
      return [url === options.workerSrc, pdfBlobs.size,
        Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("")];
    }""")
    assert not errors, errors
    assert result == [True, 1, "1e64c8240e54735ec5913b37acd5134747799cb8c6bb3777c70adbc01232d2aa"], result
    page.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("html", type=Path)
    source = cli.parse_args().html.read_bytes()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"))
        try:
            for legacy in (False, True):
                verify(browser, source, legacy)
        finally:
            browser.close()
    print("Offline PDF worker verified with native and fallback decoding.")
