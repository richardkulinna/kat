from playwright.sync_api import sync_playwright
from pathlib import Path
import sys

# Usage: python taskbar-icons-086.browser.py kulinna-toolkit.html
s=Path(sys.argv[1]).read_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 c=b.new_context()
 c.route('**/*',lambda r:r.fulfill(body=s,content_type='text/html;charset=utf-8') if r.request.url=='https://toolkit.kulinna.invalid/index.html' else r.abort())
 c.add_init_script('''if(window===top){
 localStorage.setItem("kulinna-tour-v1","done");
 window.styles=[];
 const fake = window.chrome.webview=new EventTarget();
 fake.postMessage=data=>{if(data.type==="kulinna.app-icon-style")styles.push(data.style)}
 }''')
 a=c.new_page(); d=c.new_page()
 for p in (a,d): p.goto('https://toolkit.kulinna.invalid/index.html')
 for style in ('original','symbols','glass'):
  d.evaluate('''style=>localStorage.setItem("kulinna-toolkit-preferences-v1",JSON.stringify({appIconStyle:style}))''',style)
  a.locator('body[data-app-icon-style='+style+']').wait_for(timeout=5000)
  assert a.evaluate("window.styles.at(-1)")==style,a.evaluate("window.styles")
 print(a.evaluate("window.styles"))
 b.close()
