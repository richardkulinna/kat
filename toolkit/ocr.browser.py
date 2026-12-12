"""Opt-in online integration test. Requires Playwright, Chromium and PyMuPDF.
Run python ocr.browser.py kulinna-toolkit.html. Uses a synthetic scan only.
"""
import runpy
import sys
from pathlib import Path
import fitz
from playwright.sync_api import sync_playwright


def scan():
    original = fitz.open()
    page = original.new_page(width=470, height=320)
    for y, text in [(68, "Sachstand zur Planung"), (123, "Termin am 12. Dezember 2026"),
                    (163, "Die Sitzung beginnt um 14 Uhr."), (203, "Raum 47 im Rathaus")]:
        page.insert_text((32, y), text, fontsize=25 if y == 68 else 18)
    image = fitz.open()
    target = image.new_page(width=470, height=320)
    target.insert_image(target.rect, stream=page.get_pixmap(matrix=fitz.Matrix(2, 2)).tobytes())
    assert not target.get_text()
    return image.tobytes(deflate=True)


source = Path(sys.argv[1]).read_text()
anchor = 'function wct({goHome:t,view,restore}){'
assert source.count(anchor) == 1
source = source.replace(anchor, """
window.loadScan = async bytes => {
  await UY.pdf;
  await Ls.pdf.openFile(new File([new Uint8Array(bytes)],"raster.pdf",{type:"application/pdf"}));
  us("pdf",{focus:false});
  await jY("Sachstand");
};
""" + anchor)
serve = runpy.run_path(str(Path(__file__).with_name("benchmark-versions.py")))["serve"]
with serve({"studio": source.encode()}) as server, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page()
    requests = []
    page.on("requestfailed",lambda req: print(req.url[:100],req.failure,flush=True))
    if len(sys.argv)>2:
        # Optional local asset directory for environments without a trusted CDN connection.
        page.route("https://cdn.jsdelivr.net/npm/**",lambda r:r.fulfill(
            path=Path(sys.argv[2])/r.request.url.split("/")[-1],headers={"access-control-allow-origin":"*"}))
    page.on("request", lambda r: requests.append(r) if r.url.startswith("https:") else None)
    page.add_init_script('window===window.top&&localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(f"http://127.0.0.1:{server.server_port}/studio")
    page.evaluate("f=>window.loadScan(f)", list(scan()))
    page.locator("#pdf-search-hits button").click()
    panel = page.locator("[data-toolkit-advanced-option=local-ocr]")
    assert not any("jsdelivr" in r.url for r in requests)
    panel.get_by_text("Laden und Seite erkennen").click()
    page.wait_for_function("""()=>!document.querySelector('[data-toolkit-advanced-option=local-ocr] button:not([hidden])').disabled""", timeout=95000)
    assert panel.locator("textarea").is_visible(), panel.inner_text()
    value = panel.locator("textarea").input_value()
    for word in ["Sachstand", "12. Dezember 2026", "14 Uhr", "Raum 47"]:
        assert word in value, value
    assert all(r.method == "GET" and r.post_data is None for r in requests)
    assert sorted(r.url for r in requests if not r.url.endswith("/toolkit/updates/browser.json")) == [
        "https://cdn.jsdelivr.net/npm/@tesseract.js-data/deu@1.0.0/4.0.0_best_int/deu.traineddata.gz",
        "https://cdn.jsdelivr.net/npm/tesseract.js-core@6.0.0/tesseract-core-lstm.wasm.js",
    ]
    browser.close()
    print("Image-only scan, explicit loading and local recognition verified.")
