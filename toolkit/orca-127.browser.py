"""Run in a dedicated local graphical session with AT-SPI and Orca debug logging.

Usage: python orca-127.browser.py candidate.html /path/to/orca.log
Open a new debug log for this isolated test only. The script checks new Orca
SPEECH OUTPUT events, without reading unrelated history or requiring audio playback.
"""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text()
log=Path(sys.argv[2])
start=log.stat().st_size
site="https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=False,args=['--force-renderer-accessibility','--disable-gpu','--disable-gpu-shader-disk-cache','--disk-cache-size=1','--no-default-browser-check'])
 p=b.new_page(viewport=dict(width=940,height=600),reduced_motion="reduce")
 p.on("pageerror",lambda e: print("err",str(e)[:80]))
 p.route("**/*",lambda r:r.fulfill(body=s,content_type='text/html;charset=utf-8') if r.request.url==site else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.goto(site,timeout=60000)
 p.wait_for_selector('#at-explorer')
 p.bring_to_front()
 p.wait_for_timeout(1600)
 p.keyboard.press("Control+Shift+P")
 p.wait_for_timeout(3600)
 p.keyboard.press("Alt+9")
 p.wait_for_timeout(3600)
 p.locator('#command-query').fill('Bedienung prüfen')
 p.wait_for_timeout(3600)
 p.keyboard.press("Enter")
 p.wait_for_timeout(3600)
 p.keyboard.press("F6")
 p.wait_for_timeout(3600)
 assert p.evaluate('document.activeElement.textContent.trim()')=="Erneut prüfen"
 # Generate a subsequent focus event so file-buffered Orca logs flush the last target.
 p.keyboard.press("Escape")
 p.wait_for_timeout(900)
 p.keyboard.press("Control+Shift+P")
 # Wait for the AT-SPI queue before Chromium tears down the accessibility tree.
 for _ in range(60):
    with log.open("rb") as messages:
        messages.seek(start)
        spoken=[line for line in messages.read().decode("utf-8","replace").splitlines() if "SPEECH OUTPUT:" in line]
    if any("Erneut prüfen" in line for line in spoken):break
    p.wait_for_timeout(250)
 b.close()
for expected in ("Suchergebnisse","Letzte Bearbeitungsstellen","Bedienung prüfen","Ein Treffer","Erneut prüfen"):
    assert any(expected in line for line in spoken),expected
assert sum("Keine Auffälligkeiten in den geprüften Elementen." in line for line in spoken)==1
assert not any("suchenPfeiltasten" in line or "prüfenDocuments" in line for line in spoken)
print("Orca announced the list, ninth command, filtered result, result count and action row")
