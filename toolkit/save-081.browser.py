"""Check OPFS handoff and explicit consent using a disposable browser profile."""
from pathlib import Path
import sys
import fitz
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
      window.calls=0;
      window.showSaveFilePicker=async()=>{
        calls++;
        return (await navigator.storage.getDirectory()).getFileHandle("test.html",{create:true});
      };
    }""")
    page.goto(url)
    page.evaluate("()=>window.atExample('text')")
    editor=page.locator('.cm-content:visible').first
    editor.click()
    page.keyboard.insert_text('AA1')
    page.locator('#text-workspace .kt-autosave').click()
    page.wait_for_function("""async()=>{try{
        const root=await navigator.storage.getDirectory();
        window.folder=(await (await root.getDirectoryHandle("Toolkit")).getDirectoryHandle("Explorer"));
        for await(const entry of folder.values()) if((await (await entry.getFile()).text()).includes("AA1")) return true;
    } catch {} return false}""")
    assert page.evaluate('calls')==0
    editor.click()
    page.keyboard.press('Control+s')
    page.locator('dialog[open] button[type=submit]').last.click()
    page.wait_for_function("""async()=>{
      for await(const entry of folder.values())return false;
      window.dest=await (await navigator.storage.getDirectory()).getFileHandle("test.html");
      return (await (await dest.getFile()).text()).includes("AA1");
    }""")
    editor.click()
    page.keyboard.insert_text('AA2')
    page.keyboard.press('Control+s')
    page.wait_for_function("""async()=>{
      try { const file=await (await navigator.storage.getDirectory()).getFileHandle("test.html"); return (await (await file.getFile()).text()).includes("AA2"); }
      catch (error) {
        // OPFS invalidates snapshots read while the stream atomically replaces them.
        if (error.name==="NotReadableError" || error.name==="NotFoundError") return false;
        throw error;
      }
    }""")
    assert page.evaluate('calls')==1
    page.evaluate("()=>location.hash='app=pdf&editor=1'")
    page.wait_for_function("document.body.dataset.activeWorkspace==='pdf'")
    with fitz.open() as pdf:
        pdf.new_page().insert_text((60,60),"External")
        page.locator('#pdf-file-input').set_input_files(dict(name='Extern.pdf',mimeType='application/pdf',buffer=pdf.tobytes()))
    page.locator('#pdf-sheet-slot canvas:visible').first.wait_for()
    page.keyboard.press('Control+s')
    choice=page.locator('dialog[open] select[name=action]')
    choice.wait_for()
    assert choice.input_value()=='copy'
    assert choice.locator('option[value=original]').count()==1
    browser.close()
    print("Verified OPFS mirror, move after file confirmation, repeat save and external PDF consent")
