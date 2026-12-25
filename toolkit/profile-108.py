"""Profile a warm Write ↔ Code switch using Chromium's CPU sampling profiler.
Run from toolkit: python profile-108.py BUILD.html /tmp/out [switches_per_channel]
"""
import runpy,sys,json
from pathlib import Path
from playwright.sync_api import sync_playwright
prev=runpy.run_path(str(Path(__file__).with_name('compare-097.browser.py')))
helpers=prev['helpers']
out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
with helpers['serve']({'0.107.0':Path(sys.argv[1]).read_bytes()}) as server,sync_playwright() as pw:
 ctx=pw.chromium.launch(executable_path='/usr/bin/chromium')
 page=ctx.new_page(viewport={'width':1440,'height':940})
 page.add_init_script('localStorage.setItem("kulinna-tour-v1","done")')
 page.goto(f'http://127.0.0.1:{server.server_port}/0.107.0')
 helpers['measure'](page)
 for area,(selector,text) in prev['EDITORS'].items():
    page.evaluate("a=>window.atExample(a)", area)
    page.locator(selector+":visible").first.click()
    page.keyboard.press("Control+a")
    page.keyboard.insert_text(text)
    page.wait_for_timeout(650)
 page.wait_for_timeout(1300)
 page.evaluate(prev["INSTALL"], {k:v[0] for k,v in prev['EDITORS'].items()})
 session=page.context.new_cdp_session(page)
 session.send('Profiler.enable');session.send('Performance.enable')
 session.send('Profiler.start')
 def perf():return {m['name']:m['value'] for m in session.send('Performance.getMetrics')['metrics']}
 a=perf()
 for channel in ['tab','rail']:
    print(channel,prev['switches'](page, channel, int(sys.argv[3]) if len(sys.argv)>3 else 6),flush=True)
 b=perf()
 profile=session.send('Profiler.stop')['profile']
 (out/'switch.cpuprofile').write_text(json.dumps(profile))
 print({k:b[k]-v for k,v in a.items() if 'Duration' in k or 'Count' in k})
 for n in sorted(profile['nodes'],key=lambda x:-x.get('hitCount',0))[:25]:
    c=n['callFrame']
    print(n.get('hitCount'),c['functionName'],c['lineNumber'],c['columnNumber'])
