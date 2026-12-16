"""Offline regression for 0.89.1 export progress, cancellation and retry."""
from pathlib import Path
import hashlib
import sys
import zipfile
from playwright.sync_api import sync_playwright, expect

url = 'https://tools.kulinna.art/toolkit/studio/'
app = Path(sys.argv[1]).read_bytes()
payload = b'MZ' + bytes(2*1024*1024-2)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(reduced_motion='reduce')
    errors, downloads = [], []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('download', lambda d: downloads.append(d))
    p.route('**/*', lambda r: r.fulfill(body=app,content_type='text/html;charset=UTF-8') if r.request.url==url else r.abort())
    p.add_init_script('if (top===window) localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    p.locator('#at-rail [data-go="toolkit-options"]').click()
    p.locator('#toolkit-pref-tab-account').click()
    p.evaluate("""digest=>{
      const original=window.fetch;
      window.fetch=(url,options)=>{
        if (!String(url).endsWith('Setup.exe')) return original(url,options);
        const first=new Uint8Array(1048576);
        first.set([77,90]);
        return Promise.resolve(new Response(new ReadableStream({start(c){
          options.signal.addEventListener('abort',()=>c.error(options.signal.reason));
          c.enqueue(first);
          window.finishSetup=()=>{c.enqueue(new Uint8Array(first.length));c.close()};
        }}),{headers:{'Content-Length':String(first.length*2),'X-Toolkit-SHA256':digest}}));
      };
    }""", hashlib.sha256(payload).hexdigest())
    start = p.locator('#mirror-export88')
    progress = p.locator('#mirror-progress88')
    status = p.locator('#mirror-status88')
    for cancel in (True, False):
        start.click()
        expect(progress).to_be_visible()
        expect(start).to_be_disabled()
        p.wait_for_function("""()=>{
          const bar=document.querySelector('#mirror-progress88');
          return bar.position===0.5 && /Setup/i.test(document.querySelector('#mirror-status88').textContent)
        }""", timeout=8000)
        print(status.text_content(), progress.evaluate('e=>e.position'),flush=True)
        if cancel:
            p.locator('#mirror-cancel88').click()
            expect(start).to_be_enabled()
            expect(status).to_contain_text('Abgebrochen')
            expect(progress).to_be_hidden()
            assert not downloads
        else:
            with p.expect_download() as download:
                p.evaluate('finishSetup()')
            with zipfile.ZipFile(download.value.path()) as archive:
                assert archive.testzip() is None
                assert archive.read('Kulinna Toolkit Setup.exe') == payload
            expect(start).to_be_enabled()
            expect(status).to_contain_text('erstellt')
            assert progress.evaluate('e=>e.position') == 1
            print(status.text_content(),flush=True)
    assert not errors and len(downloads)==1, errors
    browser.close()
