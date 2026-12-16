"""Run with candidate.html [setup.exe]. Set BASELINE to 0.88 HTML for comparison and migration tests. SETUP_DELAY_MS simulates network latency."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,statistics,hashlib,sys,tempfile,zipfile,json

url="https://tools.kulinna.art/toolkit/studio/"
def instrument(path):
    return Path(path).read_text().replace('return {archive,restore,rows};','window.test88={archive,restore,rows,open,undo:typeof undo==="function"?undo:null};return window.test88;')
app=instrument(sys.argv[1])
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
    if 'BASELINE' in os.environ:
        candidate=app
        migration=Path(tmp)/'migration.zip'
        paths=(os.environ['BASELINE'],sys.argv[1])
        timings={path:[] for path in paths}
        for path in paths+paths[::-1]+paths:
            app=instrument(path).replace('https://tools.kulinna.art/toolkit/updates/',url+'toolkit/updates/')
            src=page()
            src.wait_for_timeout(1700)
            if 'SETUP_DELAY_MS' in os.environ:
                src.evaluate("""delay=>{
                    const fetch=window.fetch.bind(window);
                    window.fetch=async (url,...args)=>{
                        if(String(url).endsWith('Setup.exe'))await new Promise(r=>setTimeout(r,delay));
                        return fetch(url,...args)
                    };
                }""",int(os.environ['SETUP_DELAY_MS']))
            src.evaluate("""async()=>{
                const db=await test88.open('kulinna-toolkit');
                await new Promise((ok,no)=>{
                    const tx=db.transaction(['documents'],'readwrite');
                    for(let i=0;i<500;i++)tx.objectStore('documents').put({id:'s'+i,title:i+'.txt',blob:new Blob([i,'a'.repeat(4096)])},'s'+i);
                    tx.oncomplete=ok;tx.onabort=no
                });db.close()
            }""")
            with src.expect_download() as d:
                duration=src.evaluate("""async()=>{
                    const start=performance.now(),blob=await test88.archive(new AbortController().signal);
                    const end=performance.now(),a=document.createElement('a');
                    a.href=URL.createObjectURL(blob);a.download='backup.zip';a.click();return end-start
                }""")
            target=Path(tmp)/'benchmark.zip'
            d.value.save_as(target)
            if path==os.environ['BASELINE']:d.value.save_as(migration)
            dest=page()
            dest.wait_for_timeout(1700)
            dest.locator('#mirror-file88').evaluate("e=>e.onchange=null")
            dest.locator('#mirror-file88').set_input_files(str(target))
            ms=dest.evaluate("""async()=>{
                const start=performance.now();
                if(!await test88.restore(document.querySelector('#mirror-file88').files[0],new AbortController().signal,()=>true))throw Error('restore failed');
                return performance.now()-start
            }""")
            assert dest.evaluate("async()=>(await test88.rows('kulinna-toolkit')).documents.length")>=500
            dest.close()
            timings[path].append((round(duration),round(ms)))
            src.close()
        for path,runs in timings.items():
            print(path,'export/import (ms)',runs,'median',list(map(statistics.median,zip(*runs))),flush=True)
        app=candidate
        dest=page()
        dest.wait_for_timeout(1700)
        dest.locator('#mirror-file88').evaluate("e=>e.onchange=null")
        dest.locator('#mirror-file88').set_input_files(str(migration))
        assert dest.evaluate("()=>test88.restore(document.querySelector('#mirror-file88').files[0],new AbortController().signal,()=>true)")
        assert dest.evaluate("async()=>(await test88.rows('kulinna-toolkit')).documents.length")>=500
        dest.close()
        print('0.88 migration OK')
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
    def restore(approve=True):
        dest.locator('#mirror-file88').evaluate("e=>e.onchange=null")
        dest.locator('#mirror-file88').set_input_files(str(archive))
        return dest.evaluate("approve=>test88.restore(document.querySelector('#mirror-file88').files[0],new AbortController().signal,msg=>{window.promptText=msg;return approve}).catch(e=>String(e))",approve)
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
    dest.reload()
    dest.locator('.global-document-tab').first.wait_for(timeout=18000)
    dest.evaluate("""async()=>{
      localStorage.setItem('kulinna.account.session.1','local');
      localStorage.setItem('kulinna.extra-test','before');
      const db=await test88.open('kulinna-toolkit');
      await new Promise((ok,no)=>{
        const tx=db.transaction(['documents'],'readwrite');
        tx.objectStore('documents').put({id:'doc',title:'Prior'},'doc');
        tx.objectStore('documents').put({id:'extra',title:'Extra'},'extra');
        tx.oncomplete=ok;tx.onabort=no
      });db.close()
    }""")
    def prior(expected=True):
        assert dest.evaluate("""async expected=>{
          const docs=new Map((await test88.rows('kulinna-toolkit')).documents);
          return localStorage.getItem('kulinna.account.session.1')==='local' &&
            docs.has('extra')===expected && docs.get('doc')?.title===(expected?'Prior':'Test.txt') &&
            localStorage.getItem('kulinna.extra-test')===(expected?'before':null)
        }""",expected)
    assert restore(False) is False
    assert 'überschrieben' in dest.evaluate('window.promptText')
    prior()
    dest.evaluate("""()=>{
      const put=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k==='kulinna.toolkit.tab-groups88'){
          Storage.prototype.setItem=put;
          throw Error('synthetic quota');
        }
        return put.call(this,k,v)
      }
    }""")
    error=restore()
    assert 'synthetic quota' in str(error),error
    print('Injected failure',error)
    prior()
    assert restore() is True
    prior(False)
    dest.reload()
    dest.locator('.global-document-tab').first.wait_for(timeout=18000)
    prior(False)
    assert dest.evaluate("()=>test88.undo(new AbortController().signal,()=>true)")
    prior()
    print('ZIP, setup, data, tabs, cancel, rollback, overwrite and undo OK')
