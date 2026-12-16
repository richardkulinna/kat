from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
html=Path(sys.argv[1]).read_bytes()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport={'width':1366,'height':768},bypass_csp=True)
 p.on('pageerror',lambda e: print(e))
 url="https://tools.kulinna.art/toolkit/studio/"
 p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 html=html.replace(b'const toolkitWebsiteOpenedSamples = new Set();',b'window.hub86=toolkitHub70;window.gridTest86=layout86;const toolkitWebsiteOpenedSamples = new Set();')
 html=html.replace(b'window.hub86=toolkitHub70;',b'''window.invoice86=async()=>{
  await UY.invoice;
  const file=toolkitInvoiceDraftFile('Test',toolkitInvoiceTemplateForm('service'));
  await Ls.invoice.openFile(file);
  us('invoice',{focus:false});
 };
 window.hub86=toolkitHub70;''')
 p.goto(url)
 for a in ('writer','slides','data','design','motion','pdf','text','references','invoice','boards','notes','flow'):
  p.evaluate("a=>a==='invoice'?invoice86():['boards','notes','flow'].includes(a)?hub86.open(a):window.atExample(a)",a)
  p.wait_for_timeout(600)
  selector={'slides':'.slide-ruler','design':'.design-ruler'}.get(a,'#layout86 canvas')
  if a in ('text','references','invoice','notes','flow'):
   assert not p.locator('#layout86').is_visible(),a
   continue
  p.locator(selector+":visible").nth(1).wait_for(timeout=6000)
  print(a,p.locator(selector+':visible').count(),flush=True)
  if a in ['motion','writer','boards','data','pdf']:
   p.locator('#layout86 .corner86').click(timeout=3000)
   p.locator('#grid86 [name=size]').fill('32')
   p.locator('#grid86 [name=snap]').check()
   p.locator('#grid86 [name=show]').check()
   p.locator('#grid86 button[value=save]').click()
   p.locator('#layout86 .lines86').wait_for(timeout=3000)
   assert p.evaluate("a=>gridTest86.snap(a,47,{})===32&&gridTest86.snap(a,47,{altKey:true})===47",a)
