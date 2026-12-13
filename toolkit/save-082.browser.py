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
    toggle=page.locator('#text-workspace .kt-autosave')
    assert toggle.get_attribute("aria-checked")=="true"
    editor.click()
    page.keyboard.insert_text('AA3')
    wait_for_file("test.html","AA3")
    check_mirror()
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
    page.keyboard.press('Control+Shift+s')
    page.locator('dialog[open] button[type=submit]').last.click()
    check_mirror()
    wait_for_file("moved.html","AA3")
    page.get_by_text('„moved.html“ gespeichert.', exact=True).first.wait_for()
    assert toggle.get_attribute("aria-checked")=="true"
    editor.click()
    page.keyboard.insert_text('AA4')
    wait_for_file("moved.html","AA4")
    assert 'AA4' not in original()
    assert page.evaluate('calls')==2
    editor.click()
    page.keyboard.insert_text('AA5')
    page.keyboard.press('Control+s')
    wait_for_file("moved.html","AA5")
    assert page.evaluate('calls')==2
    page.get_by_text('„moved.html“ gespeichert.', exact=True).first.wait_for()
    toggle.click()
    page.wait_for_selector('.kt-autosave[aria-checked=false]:not([aria-busy])')
    toggle.click()
    page.wait_for_selector('.kt-autosave[aria-checked=true]:not([aria-busy])')
    editor.click()
    page.keyboard.insert_text('AA6')
    wait_for_file("moved.html","AA6")
    check_mirror()
    assert 'AA6' not in original()
    # The physical write completes but the catalogue transaction fails.
    page.evaluate("""()=>{
      nextName="interrupted.html";
      const tx=IDBDatabase.prototype.transaction;
      window.fail84=true;
      IDBDatabase.prototype.transaction=function(stores,mode,...etc){
        if (window.fail84 && mode==="readwrite" && stores.includes("documents") && stores.includes("fileLocations")){
          window.fail84=false;
          throw new DOMException("Test quota","QuotaExceededError");
        }
        return tx.call(this,stores,mode,...etc);
      };
    }""")
    editor.click()
    page.keyboard.press('Control+Shift+s')
    page.locator('dialog[open] button[type=submit]').last.click()
    wait_for_file("interrupted.html","AA6")
    page.wait_for_selector('.kt-autosave[aria-checked=false]')
    assert not page.evaluate("window.fail84")
    toggle.click()
    page.wait_for_selector('.kt-autosave[aria-checked=false]:not([aria-busy])')
    editor.click()
    page.keyboard.insert_text('AAretry')
    page.keyboard.press('Control+s')
    wait_for_file("interrupted.html","AAretry")
    page.get_by_text('„interrupted.html“ gespeichert.',exact=True).first.wait_for()
    toggle.click()
    page.wait_for_selector('.kt-autosave[aria-checked=true]:not([aria-busy])')
    assert page.evaluate("""async()=>{
      const h=await (await navigator.storage.getDirectory()).getFileHandle("moved.html");
      return !(await (await h.getFile()).text()).includes("AAretry")
    }""")
    page.evaluate("""async()=>{
      const h=await (await navigator.storage.getDirectory()).getFileHandle("interrupted.html");
      const stream=await h.createWritable({mode:"exclusive"});
      await stream.write("Changed outside"); await stream.close()
    }""")
    editor.click()
    page.keyboard.insert_text('AA7')
    page.wait_for_selector('.kt-autosave[aria-checked=false]')
    wait_for_file("interrupted.html","Changed outside")
    assert page.evaluate('calls')==3
    browser.close()
    print("Verified autosave follows save, save-as, and repeat opt-in. Conflicting external edit retained.")
