"""Measure export of synthetic 48 MiB and verify abort before write. Chromium on Linux."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib,sys,tempfile
with sync_playwright() as pw,tempfile.TemporaryDirectory() as work:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-precise-memory-info'])
    page=browser.new_page(viewport=dict(width=1366,height=810))
    page.set_default_timeout(45000)
    url='https://tools.kulinna.art/toolkit/studio/'
    html=Path(sys.argv[1]).read_text().replace('return {archive,restore,rows};','window.jobs96={archive,open};return {archive,restore,rows};')
    if 'async function toolkitJob96' in html:
        html=html.replace('window.jobs96={archive,open};','window.jobs96={archive,open,toolkitJob96};')
    setup=b'MZ-test'
    def route(r):
        if r.request.url==url:r.fulfill(body=html,content_type='text/html;charset=utf-8')
        elif r.request.url.endswith('Setup.exe'):r.fulfill(body=setup,headers={'X-Toolkit-SHA256':hashlib.sha256(setup).hexdigest()})
        else:r.abort()
    page.route('**/*',route)
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.on('pageerror',lambda e: print('Page error',e))
    page.goto(url)
    page.wait_for_timeout(1200)
    page.evaluate("""async()=>{
      const db=await jobs96.open('kulinna-toolkit');
      await new Promise((ok,no)=>{
        const tx=db.transaction(['documents'],'readwrite');
        for(let i=0;i<48;i++){
          const id='test'+i,array=new Uint8Array(1048576);
          array[0]=i;
          tx.objectStore('documents').put({id,title:'Datei '+i,filename:id+'.txt',workspace:'text',blob:new Blob([array])},id);
        }
        tx.oncomplete=ok;tx.onabort=no;
      });db.close()
    }""")
    htmlJob="async function toolkitJob96" in html
    page.evaluate("document.querySelector('#mirror-export88').click()")
    page.wait_for_function("()=>document.querySelector('#mirror-status88').textContent.includes('Schritt 2')")
    page.evaluate("document.querySelector('#mirror-cancel88').click()")
    page.wait_for_function("()=>document.querySelector('#mirror-status88').textContent.includes('Abgebrochen')")
    page.wait_for_timeout(200)
    print("Abbruch OK")
    if len(sys.argv)>2:
        page.locator('#at-rail [data-go="toolkit-options"]').click()
        page.locator('#toolkit-pref-tab-account').click()
        page.locator('#mirror-status88').scroll_into_view_if_needed()
    page.evaluate("""()=>{
      window.stats96={start:performance.now(),frames:[],heap:[],last:performance.now()};
      let s=stats96;
      const frame=()=>{
        let now=performance.now();
        s.frames.push(now-s.last);s.last=now;s.heap.push(performance.memory.usedJSHeapSize);
        if(!s.done)requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      document.getElementById('mirror-export88').click();
    }""")
    page.wait_for_function("()=>!document.querySelector('#mirror-export88').disabled")
    stats=page.evaluate("""()=>{
      let s=stats96;s.done=true;
      return [document.querySelector('#mirror-status88').textContent,
        {total:performance.now()-s.start,firstFrame:s.frames[0],maxGap:Math.max(...s.frames),pageJsPeakMiB:Math.max(...s.heap)/1048576}]
    }""")
    print(stats)
    assert '100 %' in stats[0]
    if len(sys.argv)>2:
        page.screenshot(path=sys.argv[2])
        page.keyboard.press('Escape')
    if htmlJob:
        page.evaluate("""()=>{window.cancelled96=jobs96.toolkitJob96("Speichern",()=>new Promise(ok=>setTimeout(()=>ok(new Blob(["x"])),1400)))}""")
        page.locator('.job96 button').click()
        assert page.evaluate('cancelled96') is None
        print('Manuelle Speicherung abgebrochen')
    browser.close()
