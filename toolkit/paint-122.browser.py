"""Verify PDF selection, comment draft and actual pixels through rapid direction changes."""
import json
import runpy
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


fixture = runpy.run_path(str(Path(__file__).with_name("speed-100.browser.py")))
boot = fixture["BOOT"]
html = Path(sys.argv[1]).read_text()
assert html.count(boot) == 1
probe = fixture["PROBE"] + r'''
window.paint122={
  select(){
    const text=Gk.children[0].querySelector(".textLayer span[role=presentation]").firstChild;
    document.getSelection().setBaseAndExtent(text,0,text,Math.min(text.length,21));
    return document.getSelection().toString();
  },
  async turns(){
    const tick=()=>new Promise(requestAnimationFrame);
    const step=Gk.children[1].offsetTop-Gk.children[0].offsetTop;
    const observer=pdf77Observer;
    const first=Gk.children[0].querySelector(".textLayer");
    const missing=[];
    let frames=0,from=0;
    for(const to of [9,5,12,4,7,0]){
      for(let i=1;i<=5*Math.abs(to-from);i++){
        rc.scrollTo({top:(from+Math.sign(to-from)*i/5)*step,behavior:"instant"});
        await tick();
        const index=Math.max(0,Math.floor((rc.scrollTop+rc.clientHeight*.5-Gk.children[0].offsetTop)/step));
        const c=Gk.children[index].querySelector("canvas");
        frames++;
        if(!c?.width||!c.height)missing.push({from,to,index,frame:frames});
      }
      from=to;
    }
    await new Promise(resolve=>setTimeout(resolve,480));
    return {frames,missing,observerKept:observer===pdf77Observer,sameTextLayer:first.isConnected};
  },
  async comments(){return (await pdf82Review(Be)).rows.map(row=>({body:row.text,page:row.anchor.page,quote:row.anchor.quote}))}
};
'''
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width": 1366, "height": 850})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    url = "https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*", lambda route: route.fulfill(body=html.replace(boot, probe + boot),
               content_type="text/html; charset=utf-8") if route.request.url == url else route.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.evaluate("scrollQa82.start()")
    page.locator("#pdf-zoom").dispatch_event("change")
    page.locator('#pdf-sheet-slot .textLayer span[role=presentation]').first.wait_for(timeout=40000)
    page.wait_for_timeout(1300)
    page.set_default_timeout(5000)
    button = page.locator("#pdf77-comment")
    expected = page.evaluate("paint122.select()")
    assert expected.startswith("Seite 1 / Zeile 1")
    button.wait_for()
    result = page.evaluate("paint122.turns()")
    print("selection", json.dumps(result), flush=True)
    assert page.evaluate("document.getSelection().toString()") == expected
    button.wait_for()
    page.screenshot(path="/tmp/paint-122-selection.png")
    assert result["observerKept"] and result["sameTextLayer"] and not result["missing"]
    button.click()
    field = page.get_by_role("textbox", name="Kommentar schreiben")
    field.fill("Erster Absatz")
    report = page.evaluate("paint122.turns()")
    print("draft", json.dumps(report), flush=True)
    assert report["sameTextLayer"] and not report["missing"]
    assert field.input_value() == "Erster Absatz"
    page.screenshot(path="/tmp/paint-122-draft.png")
    page.locator('button[aria-label="Kommentar speichern"]').click()
    page.wait_for_timeout(500)
    rows = page.evaluate("paint122.comments()")
    print("saved", rows, flush=True)
    assert rows == [{"body": "Erster Absatz", "page": 0, "quote": expected.strip()}]
    evidence = page.evaluate("scrollQa82.run(8,true)")
    print("pixels", evidence["results"], flush=True)
    assert all(r["checked"] and not r["invalid"] and not r["missing"] for r in evidence["results"])
    assert not errors, errors
    browser.close()
