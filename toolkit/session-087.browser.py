"""Verify editor return and per-file retries without touching originals."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = "https://tools.kulinna.art/toolkit/studio/"
html = Path(sys.argv[1]).read_text()
hook = "const toolkitWebsiteOpenedSamples = new Set();"
assert html.count(hook)==1
html = html.replace(hook,hook+"""
window.sessionFixture87 = {
  test: async()=>{
    const version=document.querySelector('meta[name="kulinna-version"]').content;
    const active=wh.text.documents().find(d=>d.active);
    updateFocus87(version);
    us('home');
    updateFocus87();
    if (_u!=='text' || !wh.text.documents().some(d=>d.id===active.id && d.active))
      throw new Error('focus recovery failed');
    const before = toolkitDocumentVersions.flush, enabled=toolkitDocumentAutosave.enabled;
    const docs=wh.text.documents;
    const results=[];
    window.sessionResults=results;
    window.sessionCleanup=()=>{
      toolkitDocumentVersions.flush=before;
      toolkitDocumentAutosave.enabled=enabled;
      wh.text.documents=docs;
    };
    wh.text.documents=()=>["A","B","C"].map(id=>({id,title:id,dirty:true}));
    toolkitDocumentVersions.flush=async(area,id)=>{
      results.push(id);
      if(results.length===1) throw Error('disk');
      return results.length!==2;
    };
    toolkitDocumentAutosave.enabled=()=>true;
    try { await checkMirrors87(); }
    catch (error) { showUpdateProblems87(error); }
    return results;
  }
};
""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(bypass_csp=True, reduced_motion="reduce")
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.route("**/*",lambda route:route.fulfill(body=html,content_type="text/html; charset=utf-8") if route.request.url==url else route.abort())
    page.add_init_script('if (top===window) localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.set_default_timeout(6000)
    page.evaluate("()=>window.atExample('text')")
    page.locator('.global-document-tab').first.wait_for()
    assert page.evaluate('sessionFixture87.test()')==["A","B","C"]
    retry=page.get_by_role('button',name='Erneut sichern')
    assert retry.count()==2
    retry.last.click()
    assert page.evaluate('sessionResults')==["A","B","C","B"]
    assert page.locator('#update-retry87').get_by_text('Gesichert').count()==1
    page.keyboard.press('Escape')
    page.evaluate('sessionCleanup()')
    assert not errors,errors
    print('OK editor focus, per-file failures and isolated retry')
