"""Run with python templates-103.browser.py toolkit.html [screenshot_directory]."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

out = Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/templates-103')
out.mkdir(parents=True,exist_ok=True)
source = Path(sys.argv[1]).read_text(encoding='utf-8')
anchor = 'function Kot(){toolkitWriter'
assert source.count(anchor)==1
source = source.replace(anchor, """
window.projectTest103={
  state:app=>app==='writer'?De.editor.getJSON():app==='slides'?ze.slides:app==='design'?Re.document.layers:qt().layers,
  lock:app=>app==='writer'?De.editor.getHTML().includes('data-style-lock103'):JSON.stringify(projectTest103.state(app)).includes('"styleLock103":true'),
  setup(){
    const c=document.createElement('canvas'),ctx=c.getContext('2d');
    c.width=c.height=64;ctx.fillStyle='#000';ctx.fillRect(0,0,64,32);ctx.fillStyle='#fff';ctx.fillRect(0,32,64,32);
    const layer={...Re.document.layers[0],styleLock103:false,x:0,y:0,width:400,height:400,src:c.toDataURL(),type:'image',title:'Testmotiv'};
    const text={...Re.document.layers[0],x:30,y:20,width:300,height:50,text:'Projekt Morgen',sceneRoles:{font:'heading',fill:'accent'}};
    ec({...Re.document,width:400,height:400,background:'#ffffff',transparent:false,layers:[
      layer,{...text,id:$e()},{...text,id:$e(),text:'Die neue Ausgabe',y:240,sceneRoles:{font:'body',fill:'ink'}},
      {...layer,id:$e(),type:'rectangle',src:null,x:0,y:300,width:100,height:100,opacity:70,mesh:['#000000','#ff0000','#00ff00','#ffffff']},
      {...layer,id:$e(),type:'rectangle',src:null,x:100,y:300,width:100,height:100,opacity:70,fill:'#000000'}
    ]},[]);
  },
  async output(){
    const original=Re.document,opts={embedFonts:false,watermark:false};
    const svg=B2(original,opts);
    const png=await createImageBitmap(await eH(original,opts));
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    canvas.width=png.width;canvas.height=png.height;ctx.drawImage(png,0,0);png.close();
    return {svg:svg.includes('#127ffe')&&!svg.includes('<pattern'),mesh:!!original.layers[3].mesh,
      pixels:[...ctx.getImageData(50,350,1,1).data,...ctx.getImageData(150,350,1,1).data]};
  }
};
""" + anchor)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1366,height=850))
    p.set_default_timeout(12000)
    url='https://tools.kulinna.art/toolkit/studio/'
    p.route('**/*',lambda r:r.fulfill(body=source,content_type='text/html; charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(url,timeout=45000)
    d=p.locator('#project95')
    def open_dialog():
        button=p.locator(f'[data-project95={app}]')
        if not button.is_visible():
            p.click('#'+app+('-menu-file' if app=='writer' else '-tab-file'))
        button.click()
        expect(d).to_be_visible()
    def state():
        return p.evaluate('app=>projectTest103.state(app)',app)
    def close_dialog(click):
        d.locator(click).click()
        d.wait_for(state='detached')
    for app in ('slides','motion','writer','design'):
        p.evaluate('a=>window.atExample(a)',app)
        p.wait_for_timeout(700)
        before=state()
        open_dialog()
        expect(d.locator('[data-format103]')).to_have_count(3)
        titles=d.locator('[data-format103] strong').all_text_contents()
        assert len(set(titles))==1 and titles[0].strip(),titles
        d.locator('[name=ms]').fill('3200')
        d.locator('[data-replay103]').click()
        assert d.locator('[data-motion103]').evaluate('node=>node.getAnimations().length')==1
        first=d.locator('[data-lock103]').first
        first.click()
        expect(first).to_have_attribute('aria-pressed','true')
        expect(d.locator('.choice103 input').first).to_be_disabled()
        assert state()==before, app
        close_dialog('[data-close]')
        assert state()==before
        open_dialog()
        first.click()
        d.screenshot(path=out/(app+'.png'))
        close_dialog('[data-apply]')
        assert p.evaluate('app=>projectTest103.lock(app)',app),app
        open_dialog()
        expect(first).to_have_attribute('aria-pressed','true')
        close_dialog('[data-close]')
        p.keyboard.press('Control+z')
        p.wait_for_timeout(250)
        assert not p.evaluate('app=>projectTest103.lock(app)',app),app
        print(app, 'preview, animation, lock, cancel and undo passed',flush=True)
    p.evaluate('projectTest103.setup()')
    open_dialog()
    expect(d.locator('.readout103')).to_contain_text('Bildprobe')
    print(d.locator('.readout103').inner_text(),flush=True)
    expect(d.locator('[data-contrast]')).to_be_visible()
    d.locator('[data-adapt]').click()
    expect(d.locator('[data-contrast]')).to_be_hidden()
    assert d.locator('[name=accent]').input_value()=='#ffb3da'
    output=d.locator('.output103')
    expect(output).to_have_count(2)
    for index in range(2):
        output.nth(index).locator('[type=checkbox]').check()
    output.first.locator('[type=color]').evaluate("x=>{x.value='#127ffe';x.dispatchEvent(new Event('input',{bubbles:true}))}")
    d.screenshot(path=out/'image.png')
    close_dialog('[data-apply]')
    result=p.evaluate('projectTest103.output()')
    print(result,flush=True)
    assert result['svg'] and result['mesh']
    assert result['pixels'][:4]==[18,127,254,255]
    assert all(76<=x<=77 for x in result['pixels'][4:7]) and result['pixels'][7]==255
    p.emulate_media(reduced_motion='reduce')
    open_dialog()
    expect(d.locator('[data-replay103]')).to_be_disabled()
    for width in (320,390,768,1280):
        p.set_viewport_size(dict(width=width,height=820))
        p.wait_for_timeout(150)
        assert d.evaluate('node=>node.scrollWidth<=node.clientWidth+1'),width
        p.screenshot(path=out/f'width-{width}.png')
        if width==320:
            magnify=d.locator('[data-format103=letter] button')
            magnify.click()
            expect(d.locator('[data-format103]:visible')).to_have_count(1)
            p.screenshot(path=out/'enlarged-320.png')
            magnify.click()
            expect(d.locator('[data-format103]:visible')).to_have_count(3)
    close_dialog('[data-close]')
    assert not errors,errors
    print('image contrast, mesh/glass PNG and SVG, reduced motion and responsive widths passed')
