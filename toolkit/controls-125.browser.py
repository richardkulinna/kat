from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
html=Path(sys.argv[1]).read_text()
portal=Path(__file__).resolve().parents[1]/"web/capture-toolkit-apps.mjs"
hook='const toolkitWebsiteOpenedSamples = new Set();'
fixture=portal.read_text().split('const fixture = String.raw`')[1].split('};`;')[0]+'};'
html=html.replace(hook,hook+fixture)
site="https://tools.kulinna.art/toolkit/studio/"
folder=Path(sys.argv[2])
folder.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=1344,height=844),reduced_motion="reduce")
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==site else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.goto(site,timeout=90000)
 p.wait_for_selector('#at-explorer')
 def drag(node,dx,abort=False):
  node.scroll_into_view_if_needed()
  box=node.bounding_box()
  x,y=box["x"]+box["width"]*.4,box["y"]+box["height"]*.5
  p.mouse.move(x,y)
  p.mouse.down()
  p.mouse.move(x+dx,y,steps=4)
  if abort:p.keyboard.press('Escape')
  p.mouse.up()
  p.wait_for_timeout(225)
 for area in ["writer","slides","data","design","motion","invoice","text","pdf","references"]:
  print(area,flush=True)
  p.evaluate("a=>toolkitPortalCapture(a)",area)
  p.wait_for_timeout(650)
  info=p.evaluate("""()=>({work:document.body.dataset.activeWorkspace,
  zoom:[...document.querySelectorAll('.toolkit-footer-zoom')].filter(e=>e.offsetWidth).map(g=>[g.className,g.innerText,g.offsetWidth,g.offsetHeight,g.parentElement.className]),
  nums:[...document.querySelectorAll('input[type=number],input[inputmode]')].filter(n=>n.offsetWidth).map(n=>[n.id,n.name,n.type,n.step,n.value]).slice(0,7),
  sizes:[...new Set([...document.querySelectorAll('button,input,select')].filter(e=>e.offsetWidth).map(n=>getComputedStyle(n).borderRadius))]})""")
  print(info,flush=True)
  if 'installControls125' in html and info['zoom']:
   zoom=p.locator('.toolkit-footer-zoom:visible').first
   print(zoom.evaluate("e=>[...e.children].map(c=>[c.tagName,c.disabled,c.id,c.textContent.slice(0,12),c.offsetWidth,getComputedStyle(c).borderRadius])"),flush=True)
   level=zoom.locator('button').nth(1)
   box=level.bounding_box()
   x=box['x']+box['width']/2
   y=box['y']+box['height']/2
   initial=level.inner_text()
   p.mouse.move(x,y)
   p.mouse.down()
   p.mouse.move(x+33,y,steps=4)
   p.mouse.up()
   p.wait_for_timeout(175)
   print("adjust",initial,level.inner_text(),flush=True)
   assert level.inner_text()!=initial and (area=='design' or level.inner_text().strip()=='104 %'),area
   assert zoom.evaluate("e=>Math.abs(parseFloat(getComputedStyle(e).borderRadius)-.016*innerWidth*innerHeight/(innerWidth+innerHeight))<0.1")
   if area=='writer':
    drag(level,-17)
    assert level.inner_text().strip()=='102 %'
    drag(level,34,True)
    assert level.inner_text().strip()=='102 %'
    slider=zoom.locator('input[data-scale125]')
    slider.press('ArrowRight')
    p.wait_for_timeout(220)
    assert level.inner_text().strip()=='103 %',level.inner_text()
    level.click()
    p.wait_for_timeout(230)
    assert level.inner_text().strip()=='100 %'
    level.click(button="right")
    field=p.locator('.toolkit-direct-zoom input[type=number]')
    field.wait_for()
    p.wait_for_timeout(330)
    drag(field,-24)
    assert field.input_value()=='97',field.input_value()
    field.click()
    field.fill('125')
    field.press('Enter')
    p.wait_for_timeout(350)
    assert level.inner_text().strip()=='125 %'
   if area in ('slides','motion','invoice'):
    field=p.locator({'slides':'#slides-quick-size','motion':'#motion-font-size','invoice':'[data-toolkit-comment-invoice-column=price]'}[area]).filter(visible=True).first
    value=lambda:float(field.input_value().replace(',','.'))
    base=value()
    increment=0.01 if area=='invoice' else 1
    drag(field,17)
    print("changed",area,base,value(),flush=True)
    assert abs(value()-base-2*increment)<1e-6
    drag(field,-17)
    assert abs(value()-base)<1e-6
  p.screenshot(path=folder/(area+".png"))
  if area in ['writer','slides','data','invoice','pdf']:
   p.set_viewport_size(dict(width=390,height=754))
   p.wait_for_timeout(400)
   p.screenshot(path=folder/(area+"-390.png"))
   assert not p.locator('input[data-scale125]:visible').count()
   p.set_viewport_size(dict(width=1344,height=844))
   p.wait_for_timeout(300)
 assert not errors,errors
 print('Controls OK')
 b.close()
