"""Use portal samples to exercise actual keyboard paths and Chromium's AX tree."""
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
fixture=(Path(__file__).resolve().parents[1]/'web/capture-toolkit-apps.mjs').read_text().split('const fixture = String.raw`')[1].split('`;')[0]
anchor='const toolkitWebsiteOpenedSamples = new Set();'
assert source.count(anchor)==1
source=source.replace(anchor,anchor+fixture)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1366,height=850),reduced_motion='reduce')
    p.set_default_timeout(10000)
    p.route('**/*',lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url=='https://home.test/' else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto('https://home.test/',timeout=60000)
    p.wait_for_selector('#at-explorer',timeout=30000)
    p.wait_for_function('window.toolkitPortalCapture!==undefined')
    # Replace the actual opener, as a toolbar re-render would.
    p.evaluate("""()=>{
      const b=document.createElement('button');b.id='focus-test';b.textContent='Prüfen';
      b.onclick=()=>{
        let d=document.createElement('dialog');
        d.innerHTML='<h2>Neu aufgebaut</h2><button>OK</button>';
        document.body.append(d);d.showModal();b.replaceWith(b.cloneNode(true));
      };
      document.body.append(b);
    }""")
    test=p.locator('#focus-test')
    test.press('Enter')
    expect(p.get_by_role('dialog',name='Neu aufgebaut')).to_be_visible()
    p.keyboard.press('Escape')
    expect(test).to_be_focused()
    p.evaluate("document.getElementById('focus-test').remove()")
    command=p.locator('#at-rail [data-go=toolkit-commands]').first
    dialog=p.locator('#command-palette')
    for width in (320,390,1366):
        p.set_viewport_size(dict(width=width,height=850))
        command.press('Enter')
        expect(dialog).to_be_visible()
        expect(p.locator('#command-query')).to_be_focused()
        p.keyboard.press('ArrowDown')
        p.screenshot(path=out/f'commands-{width}.png')
        print(width,dialog.evaluate('e=>[e.scrollWidth,e.clientWidth,getComputedStyle(e).backgroundColor,getComputedStyle(e).borderRadius]'),flush=True)
        assert dialog.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert dialog.evaluate("e=>Math.abs(parseFloat(getComputedStyle(e).borderRadius)-.016*innerWidth*innerHeight/(innerWidth+innerHeight))<.1")
        p.keyboard.press('Escape')
        expect(command).to_be_focused()
    client=p.context.new_cdp_session(p)
    result={}
    for app in ('home','documents','writer','slides','data','pdf','text','references','design','motion','invoice','boards','notes','flow'):
        p.evaluate('app=>window.toolkitPortalCapture(app)',app)
        hub=app in ('boards','notes','flow')
        button=p.locator('#kt-hub70-close') if hub else command
        expect(button).to_be_visible()
        button.focus()
        expect(button).to_be_focused()
        node=client.send('Accessibility.getFullAXTree')['nodes']
        focus=next(n for n in node if any(a['name']=='focused' and a['value']['value'] for a in n.get('properties',[])) and n['role']['value']=='button')
        assert focus.get('name',{}).get('value','').strip()
        p.keyboard.press('Tab')
        assert p.evaluate("document.activeElement!==document.body")
        p.keyboard.press('Shift+Tab')
        expect(button).to_be_focused()
        assert button.evaluate("e=>getComputedStyle(e).animationName==='none'&&getComputedStyle(e).transitionDuration==='0s'")
        result[app]=focus['name']['value']
        print(app,result[app],flush=True)
        if hub:
            p.screenshot(path=out/f'{app}.png')
            button.press('Enter')
            expect(button).to_be_hidden()
        else:
            button.press('Enter')
            expect(dialog).to_be_visible()
            p.keyboard.press('Escape')
            expect(button).to_be_focused()
    assert not errors,errors
    (out/'focus.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
    print('PASS keyboard, AX focus names, dialog recovery and reduced motion')
    browser.close()
