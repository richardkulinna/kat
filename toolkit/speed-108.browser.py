"""Exercise first keystrokes while a real sandboxed autosave write is held."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = "https://tools.kulinna.art/toolkit/studio/"
html = Path(sys.argv[1]).read_bytes()
# Create a deterministic pending preview without slowing real typing.
assert html.count(b'function toolkitCodeSchedulePreview(delay = 120) {')==1
html=html.replace(b'function toolkitCodeSchedulePreview(delay = 120) {',
 b'window.pending108=()=>{toolkitCodeSchedulePreview(60000);return toolkitCodePreviewJob?.signal};function toolkitCodeSchedulePreview(delay = 120) {')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page()
    page.route("**/*", lambda route: route.fulfill(body=html,content_type="text/html; charset=utf-8")
               if route.request.url.split("#")[0]==url else route.abort())
    page.add_init_script("""if(window===top){
      localStorage.setItem("kulinna-tour-v1","done");
      window.calls=0;window.nextName="test.html";
      window.showSaveFilePicker=async()=>{
        calls++;
        return (await navigator.storage.getDirectory()).getFileHandle(nextName,{create:true});
      };
    }""")
    page.goto(url)
    errors=[]
    page.on("pageerror", lambda e:errors.append(str(e)))
    page.evaluate("()=>window.atExample('writer')")
    page.evaluate("()=>window.atExample('text')")
    editor=page.locator('.cm-content:visible').first
    editor.click()
    page.keyboard.insert_text('AA1')
    page.evaluate("""()=>{
      const proto=FileSystemFileHandle.prototype, original=proto.createWritable;
      window.hold108=new Promise(done=>window.resume108=done);
      proto.createWritable=async function(...args) {
        window.wait108=true;
        await window.hold108;
        return original.apply(this,args);
      };
    }""")
    page.locator('#text-workspace .kt-autosave').click()
    page.wait_for_timeout(1200)
    page.wait_for_function('window.wait108',timeout=15000)
    page.evaluate("window.signal108=window.pending108()")
    for app, key in [('writer','z'), ('text','b')]:
        page.locator(f'.global-document-tab[data-app-appearance="{app}"] [role=tab]').first.click()
        page.keyboard.press(key)
        page.keyboard.insert_text('test108')
        target=page.locator('.writer-paper .ProseMirror:visible' if app=='writer' else '.cm-content:visible').first
        assert key+'test108' in target.text_content(),page.evaluate('document.activeElement.outerHTML.slice(0,200)')
        if app=='writer':
            assert page.evaluate('signal108.aborted')
    page.evaluate("window.resume108()")
    page.wait_for_selector('#text-workspace .kt-autosave[aria-checked=true]:not([aria-busy])')
    page.wait_for_timeout(1200)
    assert 'btest108' in editor.text_content()
    assert 'ztest108' in page.locator('.writer-paper .ProseMirror').first.text_content()
    assert not errors,errors
    print('Write and Code retained immediate keyboard input across delayed OPFS autosave.')
