"""Verify editor contracts and cold activation under a blocked network."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1]).read_text()
anchor = 'function wct({goHome:t,view,restore}){'
assert html.count(anchor) == 1
html = html.replace(anchor, """
window.editorCheck82={
  get apps(){return Ls}, activate:AL, go:us, ready:()=>kL,
  hasProvider:area=>P3.has(area)
};
""" + anchor)
for name in ['Lnn','Nrn']:
    old = f'function {name}(){{'
    assert html.count(old) == 1
    html = html.replace(old, old + f'window.editorStarts82.{name}++;')
url = "https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda r: r.fulfill(body=html,content_type='text/html; charset=utf-8') if r.request.url==url else r.abort())
    page.add_init_script('if(window===top){localStorage.setItem("kulinna-tour-v1","done");window.editorStarts82={Nrn:0,Lnn:0}}')
    page.goto(url)
    page.context.set_offline(True)
    page.evaluate("editorCheck82.ready()")
    assert page.evaluate('editorStarts82') == {"Lnn":0, "Nrn":0}
    assert page.evaluate('editorCheck82.hasProvider("design")')
    page.locator('#at-rail [data-at="pdf"]').hover()
    page.wait_for_timeout(250)
    assert page.evaluate("editorStarts82.Nrn") == 1,errors
    assert page.evaluate('document.body.dataset.activeWorkspace') == 'home'
    assert page.evaluate('editorStarts82.Lnn') == 0
    for area in ["pdf","design","writer","slides","data","motion","text","invoice"]:
        result = page.evaluate("""async area=>{
          const {apps,activate,go}=window.editorCheck82;
          const app=apps[area];
          const missing=['create','openFile','openDocument','renameDocument','closeDocument','documentFile','documents']
            .filter(name=>!(area==="invoice" && name==="renameDocument") && typeof app[name]!=="function");
          if(missing.length)throw Error(area+': '+missing);
          await activate(area);
          const file=app.documents().find(d=>d.active);
          if(!file || !file.id || !file.title || !('dirty' in file) || !('revision' in file))
            throw Error(area+': incomplete document '+JSON.stringify(file));
          const exported=await app.documentFile(file.id);
          go("home",{focus:false});
          go(area,{focus:false});
          return [app.documents().some(d=>d.id===file.id && d.active),exported?.size];
        }""",area)
        print(area, result, flush=True)
        assert result[0] and (result[1] > 0 or area == 'text' and result[1] == 0)
    assert page.evaluate('editorStarts82') == {"Lnn":1,"Nrn":1}
    assert not errors, errors
    browser.close()
