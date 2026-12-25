"""Offline cross-folder repair, selected device media, large UTF-8 input and cancellation."""
from pathlib import Path
import tempfile,sys
from playwright.sync_api import sync_playwright,expect
dest=Path(sys.argv[2])
dest.mkdir(parents=True,exist_ok=True)
original=Path(sys.argv[1]).read_text()
hook='return {open, refresh, report};'
assert original.count(hook)==1
source=original.replace(hook,'window.test106={exportPackage,importPackage,toolkitOpenHub,toolkitProjectFiles,Br,dr,review97};'+hook)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw,tempfile.TemporaryDirectory() as work:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(viewport=dict(width=1366,height=850),offline=True)
    p.set_default_timeout(25000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=60000)
    p.wait_for_function('!!window.test106')
    p.evaluate('test106.toolkitOpenHub(true,true)')
    p.locator('#home-tab-projects').click()
    p.evaluate("""async()=>{
      const project={id:'p',kind:'folder',project:true,parent:'',name:'Sternwarte'};
      const text=' '.repeat(262143)+'Ü'+' '.repeat(262136)+'![Mond](../bilder/Mond.jpg?size=1#c)'+'x'.repeat(9*1024*1024)+' [Plan](plan.pdf)\\r\\n';
      window.original=text;
      const rows=[project,{id:'sub',kind:'folder',parent:'p',name:'Heft'},
       {id:'md',workspace:'text',filename:'Anreise.md',folder:'sub',blob:new Blob([text])},
       {id:'html',workspace:'text',filename:'Start.html',folder:'p',blob:new Blob(['<img src="./bilder/Mond.jpg"><a href="https://example.net">Hi</a>'])}];
      await test106.dr(rows.map(value=>({table:'documents',key:value.id,value})));
      await test106.toolkitProjectFiles.addCopies('p',[new File(['plan'],'Anfahrt.pdf'),new File(['taken'],'Mond neu.jpg')]);
      window.export106=()=>{window.done=false;test106.exportPackage(project).then(()=>window.done=true)};
      window.export106();
    }""")
    d=p.locator('#pack97')
    d.wait_for()
    expect(d.locator('.rows106 article')).to_have_count(2)
    assert '2 Verweise' in d.inner_text()
    d.locator('.rows106 input[type=file]').first.set_input_files(dict(name='Mond neu.jpg',mimeType='image/jpeg',buffer=b'replacement'))
    second=d.locator('.rows106 article').nth(1)
    second.get_by_role('button',name='Im Projekt').click()
    second.locator('select').select_option(label='Anfahrt.pdf')
    expect(d.locator('[role=status]')).to_contain_text('Alle Dateien')
    for w in [390,1366]:
        p.set_viewport_size(dict(width=w,height=850))
        p.wait_for_timeout(250)
        assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        p.screenshot(path=dest/f'projekt-{w}.png')
    d.locator('.save106 input').check()
    with p.expect_download(timeout=40000) as dl:
        d.locator('[data-confirm]').click()
    f=Path(work)/'Sternwarte.kproject'
    dl.value.save_as(f)
    data=f.read_bytes()
    assert b'../Mond%20neu%20%282%29.jpg?size=1#c' in data
    assert b'src="Mond%20neu%20%282%29.jpg"' in data
    assert b'../Anfahrt.pdf' in data
    assert b'bild' not in data and b'example.net' in data and b'replacement' in data
    expect(d.locator('h2')).to_contain_text('Projektpaket öffnen')
    expect(d.locator('.repairs106')).to_have_count(0)
    d.locator('[data-confirm]').click()
    p.locator('.toolkit-project-feedback').filter(has_text='importiert').wait_for()
    assert p.evaluate("""async()=>{
      const docs=await test106.Br('documents'), copy=docs.find(e=>e.name==='Sternwarte (2)');
      const child=docs.find(e=>e.parent===copy.id);
      const old=await docs.find(e=>e.id==='md').blob.text();
      const changed=await docs.find(e=>e.folder===child.id).blob.text();
      return old===window.original && changed===old.replace('../bilder/Mond.jpg','../Mond%20neu%20%282%29.jpg').replace('plan.pdf','../Anfahrt.pdf')
        &&(await test106.toolkitProjectFiles.list(copy.id)).length===3;
    }""")
    p.evaluate("""()=>{
      const file=new File(['a'.repeat(16*1024*1024)],'Test.md');
      // Hold the first real chunk until the user can cancel even on a fast machine.
      const slice=file.slice.bind(file);
      file.slice=(...args)=>({arrayBuffer:()=>new Promise(resolve=>{
        window.releaseTestChunk=()=>resolve(slice(...args).arrayBuffer())
      })});
      window.cancelled=null;
      test106.review97({records:[],documents:[file],metadata:{}},false).then(x=>window.cancelled=x===null);
    }""")
    p.locator('.check106 button').click(timeout=5000)
    p.evaluate('window.releaseTestChunk()')
    p.wait_for_timeout(350)
    assert p.evaluate('window.cancelled===true')
    assert not errors,errors
    print('Project repair, 9 MiB text, UTF-8 split, shared media, suffixes, collision, original and cancel passed.')
