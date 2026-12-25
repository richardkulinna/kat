"""Measure .kproject assembly on synthetic documents without uploading or writing the blob.
Use the same script on 0.105 and 0.106. A separate Windows test exercises disk failures.
"""
from pathlib import Path
import math,sys,json,tempfile
from playwright.sync_api import sync_playwright
source=Path(sys.argv[1]).read_text()
modern='function exportDigests106' in source
hook='return {open, refresh, report};'
assert source.count(hook)==1
source=source.replace(hook,'window.project106=toolkitProjectFiles;'+hook)
out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
url='https://tools.kulinna.art/toolkit/studio/'
result={}
def p95(items):
    return round(sorted(items)[math.ceil(len(items)*.95)-1],1)
with tempfile.TemporaryDirectory() as profile,sync_playwright() as pw:
    ctx=pw.chromium.launch_persistent_context(profile,executable_path='/usr/bin/chromium',viewport=dict(width=1366,height=850))
    browser=ctx.browser
    p=ctx.pages[0]
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=60000)
    def wait(expr):
        for i in range(900):
            if p.evaluate(expr):return
            p.wait_for_timeout(100)
        raise TimeoutError(expr)
    wait('!!window.project106')
    p.wait_for_selector('#at-explorer')
    fixture=Path(profile)/'sources'
    fixture.mkdir()
    files=[fixture/f'{i}.bin' for i in range(1000)]
    for i,f in enumerate(files):
        with f.open('wb') as stream:
            stream.write(i.to_bytes(4,'little'))
            stream.truncate(512*1024)
    p.evaluate("""()=>{const input=document.createElement('input');input.type='file';input.multiple=true;input.hidden=true;input.id='pack-fixture';document.body.append(input)}""")
    p.locator('#pack-fixture').set_input_files(files)
    p.evaluate("""()=>{
      window.parts106=Array.from(document.querySelector('#pack-fixture').files);
      window.go106=()=>{window.ended=null;window.out106=null;window.failure=null;
        const t=performance.now();
        project106.exportProject('demo106',{name:'Sternwarte',paths97:parts106.map(()=>[])},
          {documents:parts106,review97:async()=>true}).then(f=>{window.out106=f;window.ended=performance.now()-t},
          e=>{window.failure=e.message;window.ended=-1});
      };
    }""")
    p.evaluate("()=>window.atExample('writer')")
    editor=p.locator('.writer-paper .ProseMirror:visible').first
    editor.click()
    p.wait_for_timeout(600)
    if modern:
        result['cancel']=p.evaluate("""async()=>{
          go106();
          while(!document.querySelector('.export106 button')&&!ended)await new Promise(r=>requestAnimationFrame(r));
          const t=performance.now();
          document.querySelector('.export106 button').click();
          while(document.querySelector('.export106'))await new Promise(r=>requestAnimationFrame(r));
          return performance.now()-t;
        }""")
        wait('window.ended!==null')
        assert p.evaluate('out106===null&&!failure')
        p.evaluate('go106()')
        p.wait_for_selector('.export106')
        p.screenshot(path=out/'export.png')
        p.evaluate("document.querySelector('.export106 button')?.click()")
        wait('ended!==null')
        assert p.evaluate('!failure'),p.evaluate('failure')
    cdp=p.context.new_cdp_session(p)
    browser_cdp=browser.new_browser_cdp_session()
    workers=[]
    browser_cdp.on('Target.receivedMessageFromTarget',lambda event:workers.append(json.loads(event['message']).get('result',{})))
    editor.click()
    old_workers={w.url for w in p.workers}
    p.evaluate("""()=>{
      window.keys106=[];
      document.activeElement.addEventListener('input',e=>{
        const t=e.timeStamp;
        requestAnimationFrame(()=>requestAnimationFrame(()=>keys106.push(performance.now()-t)));
      });
      go106();
    }""")
    renderer=[]
    session=None
    for i in range(500):
        if p.evaluate('ended!==null'):break
        p.keyboard.press('a' if i%2==0 else 'Backspace')
        renderer.append(cdp.send('Runtime.getHeapUsage'))
        if modern:
            try:
                if session is None:
                    infos=browser_cdp.send("Target.getTargets")["targetInfos"]
                    worker=next((x for x in infos if x.get("type")=="worker" and x.get('url','').startswith('blob:') and x.get('url') not in old_workers),None)
                    if worker:session=browser_cdp.send("Target.attachToTarget",{"targetId":worker["targetId"],"flatten":False})["sessionId"]
                if session:browser_cdp.send("Target.sendMessageToTarget",{"sessionId":session,"message":json.dumps({"id":i+1,"method":"Runtime.getHeapUsage"})})
            except Exception:
                session=None
        p.wait_for_timeout(35)
    wait('ended!==null')
    p.wait_for_timeout(200)
    assert p.evaluate('!failure'),p.evaluate('failure')
    assert not errors,errors
    result.update(p.evaluate("""async()=>{
        const a=await project106.inspectProject(out106);
        if(a.documents.length!==1000||a.documents.reduce((n,f)=>n+f.size,0)!==524288000||
            new Set(a.metadata.sums97).size!==1000)throw Error('Incorrect export');
        return {ms:ended,size:out106.size,inputs:keys106,first:a.metadata.sums97[0],last:a.metadata.sums97[999]};
    }"""))
    import hashlib
    for i, key in [(0,'first'),(999,'last')]:
        chunk=hashlib.sha256(i.to_bytes(4,'little')+bytes(512*1024-4)).digest()
        assert result[key]==hashlib.sha256(chunk).hexdigest()
    result['inputP95']=p95(result['inputs'])
    result['workerSamples']=len(workers)
    for k,data in [('worker',workers),('renderer',renderer)]:
        result[k]={key:max((sample[key] for sample in data if key in sample),default=None) for key in ['usedSize','backingStorageSize']}
    (out/'results.json').write_text(json.dumps(result,indent=2)+'\n')
    print({k:v for k,v in result.items() if k!='inputs'},flush=True)
    ctx.close()
