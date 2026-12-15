"""python toolkit/presets-086.browser.py toolkit/kulinna-toolkit.html"""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1]).read_text()
marker = 'function present85ApplyPreset(mode)'
assert html.count(marker) == 1
html = html.replace(marker, 'window.p85={yt,u0,pw,undo:()=>xV(d0,h0)};' + marker)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1366,'height':800}, reduced_motion='no-preference')
    page.set_default_timeout(6000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/*', lambda r: r.fulfill(body=html,content_type='text/html; charset=utf-8')
               if r.request.url=='https://tools.kulinna.art/toolkit/studio/' else r.abort())
    page.add_init_script('if (window===window.top) localStorage.setItem("kulinna-tour-v1","done")')
    page.goto('https://tools.kulinna.art/toolkit/studio/',timeout=30000)
    page.evaluate('window.atExample("slides")')
    page.locator('#slides-tab-motion').click()
    selector = page.locator('#whole86')
    selector.wait_for()
    page.evaluate(r"""async () => {
      const slide=p85.yt(), text=slide.objects[0];
      const canvas=document.createElement("canvas");
      canvas.width=canvas.height=400;
      canvas.getContext("2d").fillRect(0,320,100,80);
      const base={...text,x:12,y:30,w:900,h:200,text:"Hi",align:"left",rotation:0};
      slide.objects=[
        {...base,id:"last",type:"image",src:canvas.toDataURL(),w:400,h:400},
        {...base,id:"right",align:"right"},
        {...base,id:"lower",y:205},
        {...base,id:"left",x:145},
        {...base,id:"blank",text:"   "},
        {...base,id:"indented",text:"\nHi"},
      ];
      p85.u0();
      await document.querySelector('#slides-stage img').decode();
    }""")
    before = page.evaluate('p85.yt().objects.map(o=>[o.id,o.entrance])')
    selector.click()
    item=page.locator('#whole86-list [data-mode=story]')
    item.hover()
    page.wait_for_timeout(230)
    assert page.locator('#slides-stage .slide-object[inert]').count()==5
    assert page.evaluate('p85.yt().objects.map(o=>[o.id,o.entrance])') == before
    item.click()
    tracks = 'p85.pw(p85.yt()).tracks.map(t=>[t.object.id,t.at,t.object.entrance.preset])'
    actual = page.evaluate(tracks)
    assert actual == [[i,n*160,'zoom' if i=='last' else 'letterRise']
                      for n,i in enumerate(['left','right','indented','lower','last'])], actual
    assert page.evaluate('p85.yt().objects.map(o=>o.id)') == [x[0] for x in before]
    page.evaluate('p85.undo()')
    assert page.evaluate('p85.yt().objects.map(o=>[o.id,o.entrance])') == before
    for mode in ['rise','fade','bounce','soft','wipe','left','zoom','sort','click','none']:
        selector.click()
        page.locator(f'#whole86-list [data-mode="{mode}"]').click()
        assert page.evaluate('p85.pw(p85.yt()).groups.length') == {'none':1,'click':6}.get(mode,2)
    assert not errors, errors
    print('Present 0.86 • Folienvorlagen, sichtbare Reihenfolge, Ebenen, Rückgängig geprüft')
