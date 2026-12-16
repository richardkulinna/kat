"""Measure the live app chooser and ruler intervals at several zoom factors."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

html=Path(sys.argv[1]).read_bytes()
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':768})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    menu=p.locator('#kt-all-apps')
    menu.evaluate('el=>el.showPopover()')
    menu.wait_for()
    p.wait_for_timeout(450)
    assert menu.evaluate("""el=>{
      const icons=Array.from(el.querySelectorAll('button>:is(img,svg)'));
      return icons.length>=13 && icons.every(i=>i.offsetWidth===25 || i.getBoundingClientRect().width===25)
       && icons.every(i=>getComputedStyle(i).opacity==='0.7' &&
          getComputedStyle(i.parentNode).backgroundColor==='rgba(0, 0, 0, 0)')
       && getComputedStyle(el).backgroundColor.includes('0.7)');
    }""")
    menu.evaluate('el=>el.hidePopover()')
    p.evaluate("()=>atExample('writer')")
    ruler=p.locator('#layout86 canvas').first
    ruler.wait_for()
    values=[]
    for factor in [1,2,4]:
        p.evaluate("""z=>{
          const el=document.querySelector('#writer-zoom-select');
          if(!Array.from(el.options).some(o=>o.value===String(100*z)))el.add(new Option(String(z*100),String(z*100)));
          el.value=String(100*z);
          el.dispatchEvent(new Event('change',{bubbles:true}));
        }""",factor)
        p.wait_for_timeout(550)
        values.append(int(ruler.get_attribute('data-interval')))
    print('Write 100%, 200%, 400%',values,flush=True)
    assert values[2]<values[1]<values[0]<50
    p.evaluate("()=>atExample('text')")
    p.locator('#layout86').wait_for(state='hidden')
    p.evaluate("()=>atExample('slides')")
    p.locator('.slide-ruler-x:visible span').first.wait_for(timeout=10000)
    assert not errors,errors
    print('Chooser, Code, Write and Present OK')
