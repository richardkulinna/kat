"""Exercise real mouse input on independent scroll axes and the Boards overlay."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page()
    page.set_content("""
    <section id="writer-workspace">
      <div id="writer-scroll" style="width:450px;height:400px;overflow:auto">
        <div style="width:1000px;height:2000px;"></div>
      </div>
    </section>
    <dialog id="kt-hub70" open style="margin:0;position:fixed;top:0;left:0">
      <div class="kt-hub70-body">
        <div class="b70-scroll" style="width:400px;height:200px;overflow:auto">
          <div class="b70-plane" style="width:1300px;height:900px"></div>
        </div>
      </div>
    </dialog>""")
    page.add_script_tag(path=Path(__file__).parent / "src/compiled/shell.js")
    page.add_script_tag(path=Path(__file__).parent / "visual/interaction.js")
    page.mouse.move(140, 130)
    page.keyboard.down("Control")
    page.mouse.wheel(0, -120)
    page.keyboard.up("Control")
    page.wait_for_function("parseFloat(document.querySelector('.b70-plane').style.zoom)>1")
    page.evaluate("document.querySelector('dialog').close()")
    page.mouse.move(270, 250)
    page.mouse.wheel(0, 100)
    page.wait_for_function("document.querySelector('#writer-scroll').scrollTop===100")
    page.keyboard.down("Shift")
    page.mouse.wheel(0, 100)
    page.keyboard.up("Shift")
    page.wait_for_function("document.querySelector('#writer-scroll').scrollLeft===100")
    page.mouse.down(button="middle")
    page.mouse.move(185, 180, steps=6)
    page.mouse.up(button="middle")
    assert page.locator("#writer-scroll").evaluate("n=>[n.scrollTop,n.scrollLeft]") == [170,185]
    assert not page.locator("[data-kt-pan]").count()
    # Wide pasteboard, narrow page. The bar disappears without disabling Shift+wheel.
    page.add_style_tag(path=Path(__file__).parent / "visual/interaction.css")
    page.evaluate("""() => {
      const port=document.querySelector('#writer-scroll');
      port.scrollTo(0,0);
      port.firstElementChild.innerHTML='<div class="writer-sheet" style="width:360px;height:1200px"></div>';
    }""")
    page.wait_for_function("getComputedStyle(document.querySelector('#writer-scroll')).overflowX==='hidden'")
    page.mouse.move(220,180)
    page.keyboard.down("Shift")
    page.mouse.wheel(0,110)
    page.keyboard.up("Shift")
    page.wait_for_function("document.querySelector('#writer-scroll').scrollLeft>0")
    page.evaluate("document.querySelector('.writer-sheet').style.width='680px'")
    page.wait_for_function("getComputedStyle(document.querySelector('#writer-scroll')).overflowX==='auto'")
    print('Sheet threshold and Shift+wheel passed')
    browser.close()
