"""100k-row Data benchmark. Use synthetic data only. Test precise fields, edits and safe write-back."""
import math,statistics,sys
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(sys.argv[2]) if len(sys.argv)>2 else Path('/tmp/data102')
root.mkdir(parents=True,exist_ok=True)
src=Path(sys.argv[1]).read_text()
modern='function csvOutput102(' in src
key='function csv93(){'
assert src.count(key)==1
src=src.replace(key,'window.openCsv102=csv93;window.formulas102=eb;'+key)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(viewport={'width':1280,'height':900})
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('**/*',lambda r:r.fulfill(body=src,content_type='text/html; charset=utf-8') if r.request.url.startswith(url) else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    p.evaluate("window.atExample('data')")
    p.wait_for_function('()=>!!window.openCsv102')
    p.evaluate("""() => {
      const cells=new Map([[0,'1'],[1,'=A1+1'],[2,'=B1+1'],[3,'2']]);
      const calc=formulas102(cells,{local93:true});
      if(calc(0,2)!==3)throw Error('initial');
      cells.set(1,'=D1+3');calc.invalidate93([{key:1}]);
      if(calc(0,2)!==6)throw Error('dependencies');
      openCsv102();
      document.querySelector('#csv93 input[type=file]').addEventListener('change',()=>{
        const t=performance.now();
        requestAnimationFrame(function tick(){
          if(!document.querySelector('#csv93 [role=cell]'))return requestAnimationFrame(tick);
          window.first102=performance.now()-t;
        });
      },true);
    }""")
    csv=p.locator('#csv93')
    def send(data):
        csv.locator('input[type=file]').set_input_files({'name':'test.csv','mimeType':'text/csv','buffer':data})
        p.wait_for_function("() => document.querySelector('#csv93 [role=cell]') && !document.querySelector('#csv93 [aria-busy]')")
    source=('Zahl;Ort\n'+'\n'.join(f'{i};Stadt {i%80}' for i in range(100000))).encode()
    send(source)
    result=p.evaluate("""async() => {
      const input=document.querySelector('#csv93 input[type=search]');
      const panel=document.querySelector('#csv93');
      const status=panel.querySelector('[role=status]');
      if(!status.textContent.includes('4.999.950.000'))throw Error(status.textContent);
      const ref=Array.from({length:100000},(_,i)=>String(i));
      const times=[];
      for(let i=0;i<30;i++){
        const query=['21','2','199','5','11',''][i%6];
        const sum=ref.reduce((s,n)=>s+(n.includes(query)?Number(n):0),0);
        const t=performance.now();
        input.value=query;input.dispatchEvent(new Event('input',{bubbles:true}));
        while(panel.querySelector('[aria-busy]'))await new Promise(r=>requestAnimationFrame(r));
        times.push(performance.now()-t);
        if(!status.textContent.endsWith(sum.toLocaleString('de-DE')))throw Error('sum '+status.textContent+' vs '+sum);
      }
      return {first:window.first102,times};
    }""")
    times=result['times']
    print('First rows %.1f ms. Filter and exact total together median %.1f p95 %.1f ms'%(result['first'],statistics.median(times),sorted(times)[math.ceil(.95*len(times))-1]),times, flush=True)
    if not modern:
        b.close();sys.exit()
    p.evaluate("""()=>{
      const cells=new Map([[0,'1'],[1,'=A1+1'],[2,'=B1+1'],[3,'2']]);
      const calc=formulas102(cells,{local93:true});
      if(calc(0,2)!==3)throw Error('initial');
      cells.set(1,'=D1+3');calc.invalidate93([{key:1}]);
      if(calc(0,2)!==6)throw Error('changed formula');
      // Deliberately change a dependent behind the cache to detect stale links.
      cells.set(1,'=2+2');calc.invalidate93([{key:0}]);
      if(calc(0,2)!==6)throw Error('stale link');
      calc.invalidate93([{key:1}]);if(calc(0,2)!==5)throw Error('new cache');
    }""")
    def action(name):csv.locator('[data-do='+name+']').click()
    def settle():p.wait_for_function("()=>!document.querySelector('#csv93 [aria-busy]')")
    csv.locator('select').last.select_option('-1');settle()
    first=csv.locator('[role=cell]').first
    assert first.text_content()=='99999'
    p.screenshot(path=root/'large.png')
    first.click()
    csv.locator('textarea').fill('99999,15')
    csv.locator('input[type=number]').nth(0).fill('60')
    csv.locator('input[type=number]').nth(1).fill('216')
    p.screenshot(path=root/'editing.png')
    csv.locator('[type=submit]').click();settle()
    assert csv.locator('[role=status]').text_content().endswith('4.999.950.000,15')
    grid=csv.locator('[role=table]')
    grid.evaluate('t=>t.scrollTop=t.scrollHeight')
    p.wait_for_function("()=>document.querySelector('#csv93 [data-key=\"0\"]')")
    grid.evaluate('t=>t.scrollTop=0')
    p.wait_for_function("()=>document.querySelector('#csv93 .changed102')")
    assert first.evaluate('e=>[e.offsetWidth,e.parentElement.offsetHeight]')==[216,60]
    action('undo');settle();assert first.text_content()=='99999'
    action('redo');settle();assert first.text_content()=='99999,15'
    action('review')
    assert csv.locator('[data-list]').text_content().endswith('A1000019999999999,15')
    p.screenshot(path=root/'diff.png')
    with p.expect_download() as save:
        action('download')
    assert save.value.path().read_bytes()==source.replace(b'\n99999;',b'\n"99999,15";')
    action('close');action('keep');action('close');action('discard')
    p.wait_for_function('()=>!document.querySelector("#csv93")')
    p.evaluate('window.openCsv102()')
    sample=b'\xef\xbb\xbfZahl;Kommentar\r\n9007199254740993,01;"a;""b""\ntext"\r\n\r\n-9007199254740993;Test\r\n'
    send(sample)
    assert csv.locator('[role=status]').text_content().endswith('0,01')
    csv.locator('[role=cell]').last.click()
    csv.locator('textarea').fill('Neu;"Text"')
    csv.locator('[type=submit]').click();settle()
    action('review')
    p.set_viewport_size({'width':390,'height':730})
    assert csv.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    p.screenshot(path=root/'mobile.png')
    p.evaluate("""bytes=>{
      window.sourceBytes=new Uint8Array(bytes);
      window.showOpenFilePicker=async()=>[{
        getFile: async()=>new File([sourceBytes],'test.csv'),
        createWritable:async()=>({write:async data=>window.written102=Array.from(new Uint8Array(await data.arrayBuffer())),close:async()=>{}})
      }];
      sourceBytes[8]++;
    }""",list(sample))
    action('write')
    p.wait_for_function("()=>document.querySelector('#csv93 [role=alert]').textContent.includes('geänderte Datei')")
    assert not p.evaluate('window.written102')
    p.evaluate("""()=>{
      sourceBytes[8]--;
      window.retry102=window.showOpenFilePicker;
      window.showOpenFilePicker=async()=>{throw new DOMException('Cancel','AbortError')};
    }""")
    action('write')
    p.wait_for_function("()=>document.querySelector('#csv93 [role=alert]').textContent.includes('Speichern abgebrochen')")
    assert not p.evaluate('window.written102')
    p.evaluate("""()=>{
      window.showOpenFilePicker=async()=>[{
        getFile: async()=>new File([sourceBytes],'test.csv'),
        createWritable:async()=>({write:async()=>{throw Error('Kein Speicherplatz')},abort:async()=>{window.didAbort102=true}})
      }];
    }""")
    action('write')
    p.wait_for_function("()=>window.didAbort102 && document.querySelector('#csv93 [role=alert]').textContent.includes('Kein Speicherplatz')")
    assert not p.evaluate('window.written102')
    p.evaluate('window.showOpenFilePicker=window.retry102')
    print('Cancelled picker and aborted partial write retained the working copy')
    action('write')
    p.wait_for_function("()=>document.querySelector('#csv93 [role=alert]').textContent.includes('Original aktualisiert')")
    assert bytes(p.evaluate('window.written102'))==sample.replace(b'Test',b'"Neu;""Text"""')
    assert not errors,errors
    print('Undo, redo, stable sizes, exact sums, original order, stale link, changed file conflict and UTF-8 write-back OK')
    b.close()
