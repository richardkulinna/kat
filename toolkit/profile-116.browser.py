"""Fresh-profile startup profile including parsing, visible layout and image readiness."""
import sys,json,runpy
from pathlib import Path
from playwright.sync_api import sync_playwright
helpers=runpy.run_path(str(Path(__file__).with_name('benchmark-versions.py')))
server=helpers['serve']({'study':Path(sys.argv[1]).read_bytes()})
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=1440,height=940))
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 c=p.context.new_cdp_session(p)
 c.send('Profiler.enable');c.send('Performance.enable');c.send('Profiler.start')
 p.goto('http://127.0.0.1:%s/study'%server.server_port,timeout=60000)
 print(helpers['measure'](p))
 profile=c.send('Profiler.stop')['profile']
 if len(sys.argv)>2:Path(sys.argv[2]).write_text(json.dumps(profile))
 print({m['name']:round(m['value'],3) for m in c.send('Performance.getMetrics')['metrics'] if 'Duration'in m['name'] or 'Count'in m['name'] or 'Node'in m['name']})
 for n in sorted(profile['nodes'],key=lambda x:-x.get('hitCount',0))[:25]:
    f=n['callFrame'];print(n['hitCount'],f['functionName'],f['lineNumber'],f['columnNumber'])
 b.close()
server.shutdown()
