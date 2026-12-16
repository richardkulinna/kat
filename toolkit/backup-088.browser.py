"""Synthetic IDB round trip across clean contexts, with a stub or verified setup."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib,sys,tempfile,zipfile,json

url="https://tools.kulinna.art/toolkit/studio/"
app=Path(sys.argv[1]).read_text().replace('return {archive,restore,rows};','window.test88={archive,restore,rows,open};return window.test88;')
exe=Path(sys.argv[2]).read_bytes() if len(sys.argv)>2 else b'MZtest'
if len(sys.argv)>2:
    # Serve large files over HTTP to avoid the Playwright protocol's message limit.
    import threading
    from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path=='/':data=app.encode()
            elif self.path.endswith('Setup.exe'):data=exe
            else:return self.send_error(404)
            self.send_response(200)
            self.send_header('Content-Type','text/html;charset=UTF-8' if self.path=='/' else 'application/octet-stream')
            self.send_header('Content-Length',str(len(data)))
            self.send_header('X-Toolkit-SHA256',hashlib.sha256(exe).hexdigest())
            self.end_headers()
            self.wfile.write(data)
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(server.server_port)+'/'
    app=app.replace('https://tools.kulinna.art/toolkit/updates/',url+'toolkit/updates/')
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    def page():
        p=b.new_page()
        def route(r):
            if r.request.url==url:r.fulfill(body=app,content_type='text/html;charset=UTF-8')
            elif r.request.url.endswith('Setup.exe'):r.fulfill(body=exe,headers={'X-Toolkit-SHA256':hashlib.sha256(exe).hexdigest()})
            else:r.abort()
        if len(sys.argv)==2:p.route('**/*',route)
        p.on('pageerror',lambda e: print('Page error',e))
        p.add_init_script('if(top===window)localStorage.setItem("kulinna-tour-v1","done")')
        p.goto(url)
        p.wait_for_function('!!window.test88 && !!window.atExample')
        return p
    p=page()
    p.evaluate("()=>window.atExample('writer')")
    p.locator('.global-document-tab').first.wait_for()
    p.evaluate("""async()=>{
      localStorage.setItem('kulinna.account.session.1','sensitive');
      localStorage.setItem('kulinna.toolkit.tab-groups88','[]');
      const db=await test88.open('kulinna-toolkit');
      await new Promise((ok,no)=>{
        const tx=db.transaction(['documents','decks'],'readwrite');
        tx.objectStore('documents').put({id:'doc',folderId:'folder',blob:new Blob(['content']),title:'Test.txt',nativeFileId:null},'doc');
        tx.objectStore('decks').put({buffer:new Uint8Array([5,6])},'book');tx.oncomplete=ok;tx.onabort=no
      });db.close()
    }""")
    with p.expect_download(timeout=90000) as download:
        p.evaluate("()=>document.querySelector('#mirror-export88').click()")
        p.wait_for_function("""()=>!document.querySelector('#mirror-export88').disabled""",timeout=90000)
        print(p.locator('#mirror-status88').text_content(),flush=True)
        assert 'erstellt' in p.locator('#mirror-status88').text_content()
    archive=Path(tmp)/'backup.zip'
    download.value.save_as(archive)
    with zipfile.ZipFile(archive) as z:
        assert not z.testzip() and z.read('Kulinna Toolkit Setup.exe')==exe
        assert 'sensitive' not in z.read('Toolkit.json').decode()
        assert any(o['folder']=='folder' for o in json.loads(z.read('Index.json')) if o['id']=='doc')
    dest=page()
    def restore():
        dest.locator('#mirror-file88').evaluate("e=>e.onchange=null")
        dest.locator('#mirror-file88').set_input_files(str(archive))
        return dest.evaluate("()=>test88.restore(document.querySelector('#mirror-file88').files[0],new AbortController().signal,()=>true).catch(e=>String(e))")
    dest.wait_for_timeout(1700)
    original=archive
    archive=Path(tmp)/'damaged.zip'
    with zipfile.ZipFile(original) as src,zipfile.ZipFile(archive,'w') as damaged:
        for name in src.namelist():
            damaged.writestr(name,b'bad' if name=='Toolkit.sha256' else src.read(name))
    assert 'beschädigt' in restore()
    archive=original
    out=restore()
    assert out is True,out
    assert dest.evaluate("""async()=>{const t=await test88.rows('kulinna-toolkit');return (await t.documents.find(d=>d[0]==='doc')[1].blob.text())==='content' && t.decks.find(d=>d[0]==='book')[1].buffer[1]===6 && localStorage.getItem('kulinna.toolkit.tab-groups88')==='[]'}""")
    assert 'vorhanden' in restore()
    dest.reload()
    dest.locator('.global-document-tab').first.wait_for(timeout=18000)
    print('ZIP, setup, data, tabs and overwrite protection OK')
