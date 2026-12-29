"""Offline local card order, history, linked inputs and read grants."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
i=source.index('root.className="boards70"')
j=source.index('root.inert=false;',i)
source=source[:j]+r'''
window.fixture114=()=>{
  board.cards=["Nord","Süd","West","Ost"].map((text,i)=>({
    id:"q"+i,title:text,body:text,flow94:true,color:i,lane:i===1?1:0,x:24+i*225,y:36,
    parent:i===1?"q0":"",note114:{position:i,text,docId:"test"}
  }));
  picked="q0";render();save();
};
window.info114=()=>board.cards;
window.toFlow114=async changed=>{
  const selected=board.cards.map(c=>({id:c.id,text:c.body}));
  if(changed==="replace")selected[1].text="alt";
  if(changed==="remove")selected.push({id:"gone",text:"Entfernt"});
  await writes;
  toolkitHub70.open("flow",{board94:board.id,id:selected[0].id,selection114:selected,text:selected.map(c=>c.text).join("\n")});
};
''' + source[j:]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={"width":1440,"height":920},reduced_motion="reduce")
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    url="https://order.test/"
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url+'#app=boards',timeout=45000)
    def open_flow(mode):
        p.evaluate('m=>window.toFlow114(m)',mode)
        expect(p.locator('.kt-flow73')).to_be_visible()
    def preview():
        p.locator('.kt-flow73 [name=read]').check()
        p.locator('.kt-flow73 [data-flow=preview]').click()
    def back():
        p.locator('.kt-flow73 [data-flow=back94]').click()
        p.wait_for_selector('.boards70:not([inert])')
    def order():
        return p.evaluate("info114().map(c=>c.id).join(',')")
    try:
        p.wait_for_selector('.boards70:not([inert])')
        p.evaluate("fixture114()")
        node=p.locator('[data-card="q0"]')
        for view in ["free","map","plan"]:
            p.locator('.boards70 [data-b=view]').select_option(view)
            node.press("Alt+ArrowUp")
            assert order()=="q0,q1,q2,q3"
            node.press("Alt+ArrowDown")
            expect(node).to_be_focused()
            assert order()==("q1,q0,q2,q3" if view=="free" else "q2,q1,q0,q3")
            c=p.evaluate("info114().find(c=>c.id==='q0')")
            assert c["note114"]["text"]=="Nord" and c["x"]==(249 if view=="free" else 24)
            node.press("Control+z")
            assert order()=="q0,q1,q2,q3"
            node.press("Control+y")
            assert order().startswith("q1" if view=="free" else "q2")
            node.press("Alt+ArrowUp")
            assert order()=="q0,q1,q2,q3"
        print('Boards order and undo in three modes passed',flush=True)
        open_flow("replace")
        field=p.locator('.kt-flow73 [name=text]')
        diff=p.locator('.changes114')
        remote=p.locator('.remote114')
        preview()
        expect(remote).to_be_visible()
        assert remote.locator("mark").all_text_contents()==["Süd"]
        expect(p.locator('[name=read]')).not_to_be_checked()
        if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'-remote.png')
        p.locator('[data-flow=use105]').click()
        expect(field).to_have_value("Nord\nSüd\nWest\nOst")
        preview()
        expect(p.locator('.flow-result')).to_be_visible()
        expect(diff).to_be_hidden()
        back()
        open_flow("remove")
        preview()
        expect(remote).to_be_visible()
        assert remote.locator("mark").all_text_contents()==["Entfernt"]
        expect(p.locator('[data-flow=use105]')).to_be_hidden()
        back()
        open_flow(None)
        expect(diff).to_be_hidden()
        preview()
        expect(p.locator('.flow-result')).to_be_visible()
        field.fill("Nord\nSüd\nNeu\nWest\nOst")
        expect(diff).to_be_visible()
        assert diff.locator("mark").all_text_contents()==["Neu"]
        if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'-local.png')
        field.fill("Nord\nSüd\nWest\nOst")
        expect(diff).to_be_hidden()
        p.locator('.kt-flow73 [name=source]').select_option("files")
        fileinput=p.locator('.kt-flow73 [name=files]')
        from tempfile import TemporaryDirectory
        with TemporaryDirectory() as testdir:
            a,b=Path(testdir)/'A.txt',Path(testdir)/'B.txt'
            a.write_text("OK")
            b.write_text("West")
            fileinput.set_input_files([a,b])
            preview()
            expect(p.locator('.flow-result')).to_be_visible()
            # Chromium can also dispatch cancel on a same-path selection.
            fileinput.dispatch_event("cancel",dict(bubbles=True))
            expect(p.locator('.flow-result')).to_be_visible()
            fileinput.evaluate("""input=>{
              const transfer=new DataTransfer();
              transfer.items.add(input.files[0]);
              transfer.items.add(new File(['Westen'],'B.txt',{type:'text/plain'}));
              input.files=transfer.files;
              input.dispatchEvent(new Event('input',{bubbles:true}));
              input.dispatchEvent(new Event('change',{bubbles:true}));
            }""")
            expect(diff).to_be_visible()
            assert diff.locator("mark").all_text_contents()==["B.txt"]
        assert not errors,errors[:3]
        print('Flow order, changed/deleted links, fresh read grant, text and file changes passed')
    except Exception:
        print(errors[:3],p.locator(".flow-status").all_text_contents(),p.locator(".changes114").all_text_contents())
        p.screenshot(path="/tmp/order114failed.png")
        raise
    finally:
        browser.close()
