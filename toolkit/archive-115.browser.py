"""Generate real Toolkit exports and test read-only browsing, nested copies and grouped conflicts."""
import hashlib
from pathlib import Path
import tempfile
import sys
from playwright.sync_api import sync_playwright,expect

html=Path(sys.argv[1]).read_text()
site="https://tools.kulinna.art/toolkit/studio/"
database="""async operation=>{
 const db=await new Promise((ok,fail)=>{
   const query=indexedDB.open("kulinna-toolkit");
   query.onsuccess=()=>ok(query.result);query.onerror=()=>fail(query.error);
 });
 const tx=db.transaction("documents",operation==="read"?"readonly":"readwrite");
 const store=tx.objectStore("documents");
 const put=row=>store.put(row,row.id);
 if(operation!=="read"){
   put({id:"old115",kind:"folder",name:"Bühne",parent:""});
   if(operation==="seed"){
     put({id:"child115",kind:"folder",name:"Rohdaten",parent:"old115"});
     put({id:"empty115",kind:"folder",name:"Leer",parent:"old115"});
     put({id:"spare115",kind:"folder",name:"Einladungen",parent:""});
     for(const [id,folder,filename] of [
       ["text115","old115","Notiz.txt"],["nested115","child115","Daten.txt"],
       ["extra115","spare115","Brief.txt"],["file115","","Frei.txt"]]){
        put({id,folder,filename,title:filename.slice(0,-4),workspace:"text",
          modified:Date.now(),destination:"library",blob:new File(["Text "+id],filename,{type:"text/plain"})});
     }
   }
 }
 const query=store.getAll();
 await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=()=>fail(tx.error)});
 db.close();
 if(operation!=="read")document.dispatchEvent(new Event('kulinna:archive-changed'));
 return Promise.all(query.result.map(async row=>({id:row.id,parent:row.parent,folder:row.folder,
   name:row.name,filename:row.filename,content:row.blob?await row.blob.text():null})));
}"""
errors=[]
def workspace():
    page=browser.new_page(viewport={"width":1350,"height":870},reduced_motion="reduce")
    page.set_default_timeout(30000)
    page.on("pageerror",lambda e:(errors.append(str(e)),print(str(e))))
    def local(route):
        if route.request.url==site:route.fulfill(body=html,content_type="text/html; charset=utf-8")
        elif route.request.url.endswith("Setup.exe"):
            setup=b"MZoffline-test"
            route.fulfill(body=setup,headers={"X-Toolkit-SHA256":hashlib.sha256(setup).hexdigest()})
        else:route.abort()
    page.route("**/*",local)
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(site,timeout=60000)
    page.wait_for_function("!!window.atExample")
    page.wait_for_timeout(1200)
    return page

with tempfile.TemporaryDirectory() as work,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    expect.set_options(timeout=20000)
    if len(sys.argv)>3:
        work=sys.argv[3]
    paths=[Path(work)/("Probe."+ext) for ext in ["ktransfer","zip"]]
    if not all(p.is_file() for p in paths):
        source=workspace()
        source.evaluate(database,"seed")
        for path,trigger in zip(paths,["#mirror-direct88","#mirror-export88"]):
            with source.expect_download() as save:
                source.locator(trigger).evaluate("btn=>btn.click()")
            save.value.save_as(path)
            print("Created fixture",path,path.stat().st_size)
        source.close()
    if len(sys.argv)>4 and sys.argv[4]=="seed-only":
        browser.close();sys.exit()
    for path in paths:
        p=workspace()
        p.context.set_offline(True)
        baseline=p.evaluate(database,"existing")
        p.locator("#at-explorer").click()
        p.locator("#docs-archive115").click()
        dlg=p.locator("#archive115")
        picker=dlg.locator("[type=file]")
        notice=dlg.locator("[role=status]")
        def capture(tag):
            if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+"-"+tag+".png")
        def folder(name):
            return dlg.get_by_role("checkbox",name=name+" einschließlich Unterordner auswählen")
        picker.set_input_files(dict(name="defekt.ktransfer",mimeType="application/octet-stream",buffer=b"KTF1-bad"))
        expect(dlg.locator("[data-pick]")).to_be_enabled()
        expect(dlg.locator("[data-browse]")).to_be_hidden()
        assert p.evaluate(database,"read")==baseline
        picker.set_input_files(path)
        expect(dlg.locator("[data-pick]")).to_be_enabled()
        print(path.name,notice.inner_text())
        expect(folder("Bühne")).to_be_visible()
        folder("Bühne").check()
        expect(folder("Rohdaten")).to_be_checked()
        expect(folder("Leer")).to_be_disabled()
        expect(dlg.locator("[data-summary]")).to_contain_text("2 Dateien")
        expect(dlg.locator("[data-summary]")).to_contain_text("Byte")
        expect(dlg.locator("[data-conflicts]")).to_be_visible()
        dlg.locator("summary").click()
        expect(dlg.locator("ol")).to_contain_text("Bühne")
        dlg.locator("[data-files] button",has_text="Rohdaten").click()
        expect(dlg.locator("[data-files]")).to_contain_text("Daten.txt")
        assert p.evaluate(database,"read")==baseline
        capture("conflicts")
        submit=dlg.locator("[data-copy]")
        if path.suffix==".zip":
            folder("Einladungen").check()
            expect(dlg.locator("[data-summary]")).to_contain_text("3 Dateien")
            dlg.locator("[data-strategy]").select_option("skip")
            expect(dlg.locator("[data-summary]")).to_contain_text("1 Datei")
            p.set_viewport_size({"width":390,"height":844})
            assert dlg.evaluate("d=>d.scrollWidth<=d.clientWidth+1")
            capture("390")
        submit.click()
        expect(dlg.locator("[data-done]")).to_be_visible()
        dlg.locator("[data-done]").click()
        rows=p.evaluate(database,"read")
        assert all(r in rows for r in baseline),rows
        if path.suffix==".zip":
            assert len(rows)==3 and any(r.get("content")=="Text extra115" for r in rows),rows
        else:
            assert len(rows)==6,rows
            byname={r.get("name") or r.get("filename"):r for r in rows}
            parent=next(r for r in rows if (r.get("name") or "").startswith("Bühne") and r["id"]!="old115")
            assert byname["Rohdaten"]["parent"]==byname["Leer"]["parent"]==parent["id"]
            assert byname["Daten.txt"]["folder"]==byname["Rohdaten"]["id"]
            assert byname["Daten.txt"]["content"]=="Text nested115"
            assert byname["Notiz.txt"]["folder"]==parent["id"]
        print("Read-only browsing and selective restore passed",path.suffix)
        p.close()
    assert not errors,errors
    browser.close()
