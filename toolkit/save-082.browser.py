"""Check OPFS handoff and explicit consent using a disposable browser profile."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

url = "https://tools.kulinna.art/toolkit/studio/"
html = Path(sys.argv[1]).read_bytes()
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
    page.evaluate("()=>window.atExample('text')")
    editor=page.locator('.cm-content:visible').first
    editor.click()
    page.keyboard.insert_text('AA1')
    page.locator('#text-workspace .kt-autosave').click()
    def wait_for_file(name, marker):
        page.wait_for_function("""async ([name,marker])=>{
          try {
            const handle=await (await navigator.storage.getDirectory()).getFileHandle(name);
            return (await (await handle.getFile()).text()).includes(marker);
          } catch (error) {
            if (error.name==="NotReadableError" || error.name==="NotFoundError") return false;
            throw error;
          }
        }""",arg=[name,marker])
    def check_mirror(marker=None):
        page.wait_for_function("""async marker=>{
          try {
            const root=await navigator.storage.getDirectory();
            const folder=await (await root.getDirectoryHandle("Toolkit")).getDirectoryHandle("Explorer");
            for await(const entry of folder.values()) {
              if (!marker) return false;
              if((await (await entry.getFile()).text()).includes(marker)) return true;
            }
            return !marker;
          } catch(error) {
            if (error.name==="NotReadableError" || error.name==="NotFoundError") return false;
            throw error;
          }
        }""",arg=marker)
    def original():
        return page.evaluate("""async()=>{
          const h=await (await navigator.storage.getDirectory()).getFileHandle("test.html");
          return (await h.getFile()).text()
        }""")
    check_mirror("AA1")
    assert page.evaluate('calls')==0
    editor.click()
    page.keyboard.press('Control+s')
    page.locator('dialog[open] button[type=submit]').last.click()
    check_mirror()
    wait_for_file("test.html","AA1")
    editor.click()
    page.keyboard.insert_text('AA2')
    page.keyboard.press('Control+s')
    wait_for_file("test.html","AA2")
    assert page.evaluate('calls')==1
    page.locator('#text-workspace .kt-autosave').click()
    editor.click()
    page.keyboard.insert_text('AA3')
    check_mirror("AA3")
    assert 'AA3' not in original()
    editor.click()
    page.keyboard.press('Control+s')
    wait_for_file("test.html","AA3")
    assert page.evaluate('calls')==1
    assert page.locator('#text-workspace .kt-autosave').get_attribute('aria-checked')=='true'
    page.evaluate("""async()=>{
      nextName='moved.html';
      const root=await navigator.storage.getDirectory();
      const other=await root.getFileHandle(nextName,{create:true});
      const w=await other.createWritable();
      await w.write('Existing file'); await w.close();
    }""")
    editor.click()
    page.keyboard.insert_text('AA4')
    page.keyboard.press('Control+Shift+s')
    page.locator('dialog[open] button[type=submit]').last.click()
    check_mirror()
    wait_for_file("moved.html","AA4")
    assert 'AA4' not in original()
    assert page.evaluate('calls')==2
    page.get_by_text('„moved.html“ gespeichert.', exact=True).first.wait_for()
    editor.click()
    page.keyboard.insert_text('AA5')
    page.keyboard.press('Control+s')
    wait_for_file("moved.html","AA5")
    assert page.evaluate('calls')==2
    browser.close()
    print("Verified original separate from autosave, explicit overwrite, save-as and repeat save")
