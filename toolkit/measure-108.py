"""Measure edited input in two warm editors with eight other documents open.
Run from toolkit with Python Playwright, e.g. python measure-108.py previous.html current.html.
Frame timestamps are renderer proxies, not GPU presentation or native startup.
"""
import argparse, json, statistics, math, runpy, re, time
from pathlib import Path
from playwright.sync_api import sync_playwright

base = runpy.run_path(str(Path(__file__).with_name('compare-097.browser.py')))
helpers = base['helpers']
apps = ['slides','data','design','motion','slides','pdf','slides','motion','writer','text']
cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('paths',nargs='+',type=Path)
cli.add_argument('--rounds',type=int,default=3)
cli.add_argument('--count',type=int,default=20)
cli.add_argument('--channel',choices=['tab','rail'],default='tab')
cli.add_argument("--native-focus",action="store_true",help="Require immediate input without explicit test focus")
cli.add_argument("--soak", action="store_true",help="Measure heap at 10 and 60 min with ten documents open")
args=cli.parse_args()
if args.count<2 or args.rounds<1:cli.error("At least two switches and one round required")

def run(browser, url, count):
    page=browser.new_page(viewport={'width':1440,'height':940})
    page.add_init_script('if (window===top) localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    helpers['measure'](page)
    for app in apps:
        page.evaluate('app=>window.atExample(app)',app)
        page.wait_for_timeout(420)
    page.wait_for_timeout(1200)
    tabs=page.locator('.global-document-tab').evaluate_all('els=>els.map(e=>e.dataset.appAppearance)')
    assert sorted(tabs)==sorted(apps),tabs
    page.evaluate("""() => {
      document.addEventListener('pointerdown', e => { window.begin108=e.timeStamp },true);
      document.addEventListener('input',e=>{
        window.input108=performance.now()-window.begin108;
        requestAnimationFrame(()=>requestAnimationFrame(()=>{
          window.frame108=performance.now()-window.begin108;
        }));
      },true)
    }""")
    samples=[]
    for i in range(count):
        app=['writer','text'][i%2]
        selector=base['EDITORS'][app][0]
        page.evaluate('window.frame108=window.input108=null')
        target=(f'#at-rail [data-at="{app}"]' if args.channel=='rail' else
                f'.global-document-tab[data-app-appearance="{app}"] [role=tab]')
        page.locator(target).click(timeout=5000)
        if not args.native_focus: page.evaluate("""sel=>{
          const editor=[...document.querySelectorAll(sel)].find(e=>e.getClientRects().length&&!e.closest('[inert]'));
          if (!editor) throw Error('Missing editor '+sel);
          editor.focus({preventScroll:true});
        }""",selector)
        token=chr(0x410+i%30)
        page.keyboard.insert_text(token)
        page.evaluate('new Promise(resolve=>{function tick(){if(window.frame108!==null||performance.now()-window.begin108>3000)resolve();else requestAnimationFrame(tick)}tick()})')
        sample=page.evaluate('[window.input108,window.frame108]')
        assert None not in sample,(app,i,sample)
        samples.append(sample)
        page.wait_for_timeout(220)
        assert token in page.locator(selector+':visible').first.inner_text(),(app,i)
    if args.soak:
        cdp=page.context.new_cdp_session(page)
        begin=time.monotonic()
        heaps=[]
        for minute in (10,60):
            while time.monotonic()-begin<minute*60:
                for app in ("writer","text"):
                    page.locator(f'.global-document-tab[data-app-appearance="{app}"] [role=tab]').click(timeout=5000)
                    page.wait_for_timeout(2000)
            assert page.locator('.global-document-tab').count()==10
            cdp.send('HeapProfiler.collectGarbage')
            heaps.append(cdp.send('Runtime.getHeapUsage')['usedSize'])
            print(json.dumps(dict(url=url,minute=minute,heap=heaps[-1],growth=heaps[-1]/heaps[0]-1)),flush=True)
    page.close()
    return samples

builds={re.search(rb'<meta name="kulinna-version" content="([0-9.]+)"',p.read_bytes()[:4096])[1].decode():p.read_bytes() for p in args.paths}
with helpers['serve'](builds) as server,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for r in range(args.rounds):
        for v in (list(builds) if r%2==0 else list(reversed(builds))):
            data=run(browser,f'http://127.0.0.1:{server.server_port}/{v}',args.count)
            print(json.dumps(dict(version=v,helperFocus=not args.native_focus,trial=r+1,rows=data,median=list(map(statistics.median,zip(*data))),p95=[sorted(a)[math.ceil(.95*len(a))-1] for a in zip(*data)])),flush=True)
    browser.close()
