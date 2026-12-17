"""python transfer-090.browser.py candidate.html [0.88.html 0.89.1.html]"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib, json, sys, tempfile, zipfile

def instrument(path):
    source = Path(path).read_text()
    marker = 'return {archive,restore,rows};'
    assert marker in source
    return source.replace(marker, 'window.transfer={archive,restore,open,rows};'+marker)

with sync_playwright() as pw, tempfile.TemporaryDirectory() as work:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    url = 'https://tools.kulinna.art/toolkit/studio/'
    setup_calls = []
    def open_toolkit(path):
        page = browser.new_page()
        def route(r):
            if r.request.url == url:
                r.fulfill(body=instrument(path), content_type='text/html;charset=UTF-8')
            elif r.request.url.endswith('Setup.exe'):
                setup_calls.append(path)
                r.fulfill(body=b'MZtest',headers={'X-Toolkit-SHA256':hashlib.sha256(b'MZtest').hexdigest()})
            else:
                r.abort()
        page.route('**/*',route)
        page.add_init_script('localStorage.setItem("kulinna-tour-v1","done")')
        page.goto(url)
        page.wait_for_function('!!window.transfer && !!window.atExample')
        page.wait_for_timeout(1700)
        return page

    dest = open_toolkit(sys.argv[1])
    dest.locator('#mirror-file88').evaluate("e=>e.onchange=null")
    def restore(path):
        dest.locator('#mirror-file88').set_input_files(str(path))
        return dest.evaluate("""()=>transfer.restore(document.querySelector('#mirror-file88').files[0],
          new AbortController().signal,()=>true).catch(e=>e.message)""")
    for n,path in enumerate(sys.argv[1:]):
        src = open_toolkit(path)
        src.evaluate("""async n=>{
          const db=await transfer.open('kulinna-toolkit');
          await new Promise((ok,no)=>{
            const tx=db.transaction(['documents'],'readwrite');
            for(const id of ['a','b','empty']){
              tx.objectStore('documents').put({id,title:'Test.txt',filename:'Test.txt',folderId:'folder-'+id,
                blob:new Blob(id==='empty'?[]:[id+n]),empty:new Uint8Array(0)},id);
            }
            tx.oncomplete=ok;tx.onabort=no
          });db.close()
        }""",n)
        for direct in ([True,False] if not n else [False]):
            name = Path(work)/('profile.ktransfer' if direct else 'profile.zip')
            with src.expect_download() as download:
                src.evaluate("direct=>document.querySelector(direct?'#mirror-direct88':'#mirror-export88').click()",direct)
            download.value.save_as(name)
            if direct:
                assert not setup_calls
                data=name.read_bytes()
                assert data[:4]==b'KTF1' and b'MZtest' not in data
                bad=Path(work)/'bad.ktransfer'
                bad.write_bytes(data[:-1])
                assert 'unvollständig' in restore(bad)
                bad.write_bytes(data[:-1]+bytes([data[-1]^1]))
                assert 'beschädigt' in restore(bad)
                assert not dest.evaluate("async()=>(await transfer.rows('kulinna-toolkit')).documents.some(([id])=>id==='a')")
            elif not n:
                with zipfile.ZipFile(name) as z:
                    rows=json.loads(z.read('Index.json'))
                    assert [z.read(row['path']) for row in rows if row['id'] in ['a','b','empty']]==[b'a0',b'b0',b'']
            result=restore(name)
            assert result is True,result
            assert dest.evaluate("""async n=>{
              const docs=new Map((await transfer.rows('kulinna-toolkit')).documents);
              return (await docs.get('a').blob.text())==='a'+n && (await docs.get('b').blob.text())==='b'+n &&
                docs.get('empty').blob.size===0 && docs.get('a').empty.byteLength===0
            }""",n)
            print('OK',path,name.suffix,flush=True)
            dest.reload()
            dest.wait_for_function('!!window.transfer && !!window.atExample')
            dest.wait_for_timeout(1700)
            dest.locator('#mirror-file88').evaluate("e=>e.onchange=null")
        src.close()
    browser.close()
