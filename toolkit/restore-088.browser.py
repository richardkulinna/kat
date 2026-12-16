"""Measure reload to confirmed input on the last of ten synthetic drafts."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
source=Path(sys.argv[1]).read_text()
needle='void toolkitLaunchView.then(()=>updateFocus87()'
assert source.count(needle)==1
source=source.replace(needle,'''window.test88={
  ready:()=>toolkitLaunchView.then(()=>true),
  seed:async()=>{
    await toolkitLaunchView;
    us("writer",{focus:false});
    for(let i=0;i<10;i++)jk({title:"Draft "+i,dirty:true,content:"<p>Synthetic "+i+"</p>"});
    De.editor.commands.setTextSelection({from:2,to:5});
    iA(130);
    toolkitSaveTabOrder(ure(wh).reverse().map(d=>d.documentKey));
    await hk();await Yen();
  },
  state:()=>[_u,De?.title,De?.editor.state.selection.from,De?.editor.state.selection.to,kh,De?.editor.getText(),toolkitStripDocuments(wh).map(d=>d.title)]
};'''+needle)
url="https://tools.kulinna.art/toolkit/studio/"
if '--http' in sys.argv:
    from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
    import threading
    buff=source.encode('utf-8')
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if self.path!='/toolkit/studio/':return self.send_error(404)
            self.send_response(200)
            self.send_header("Content-Length",str(len(buff)))
            self.send_header("Content-Type","text/html;charset=utf-8")
            self.end_headers()
            self.wfile.write(buff)
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(server.server_port)+'/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    ctx=browser.new_context(bypass_csp=True)
    ctx.add_init_script('if(location.protocol.startsWith("http"))localStorage.setItem("kulinna-tour-v1","done")')
    if '--http' not in sys.argv: ctx.route('**/*',lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p=ctx.new_page()
    p.on('pageerror',lambda e: print(e))
    p.goto(url)
    p.evaluate('test88.seed()')
    p.wait_for_timeout(500)
    initial=p.evaluate('test88.state()')
    p.evaluate('sessionStorage.clear()')
    print(initial,flush=True)
    p.reload(wait_until='domcontentloaded')
    p.wait_for_function('''!document.documentElement.hasAttribute('data-toolkit-booting')&&window.test88&&test88.state()[1]==="Draft 9"''')
    before=p.evaluate('test88.state()')
    p.locator('#writer-workspace .ProseMirror:visible').first.focus()
    p.keyboard.insert_text('Z')
    elapsed=p.evaluate('''new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now()))))''')
    p.evaluate('test88.ready()')
    after=p.evaluate('test88.state()')
    print(before,after,round(elapsed),'ms',flush=True)
    if 'resumeView88' in source:
        assert before[:6]==initial[:6] and after[6]==initial[6]
        assert after[5]=='SZhetic 9'
    browser.close()
