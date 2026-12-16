"""Exercise the local command index, deferred text, trash and return shortcut."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
url="https://tools.kulinna.art/toolkit/studio/"
html=Path(sys.argv[1]).read_text()
hook="const toolkitWebsiteOpenedSamples = new Set();"
assert html.count(hook)==1
html=html.replace(hook,hook+"""window.setup89=async()=>{const blob=new Blob(["Finde mich hier"],{type:"text/plain"});await dr(Array.from({length:5000},(_,i)=>({table:"documents",key:"test"+i,value:{destination:"library",workspace:"text",id:"test"+i,title:"Titel"+i,filename:"Titel"+i+".txt",blob,modified:i,username:i===124?"another-account":undefined,deletedAt:i===123?1:0}})))}"""+ ";")
end='if(!signal.aborted&&o.open&&painted!==combined.length)show89(combined,true);'
assert html.count(end)==1
html=html.replace(end,end+'if(!signal.aborted)window.searchFinished89=query;')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(bypass_csp=True, reduced_motion="reduce")
    errors=[]
    page.on("pageerror",lambda e: (print(e),errors.append(str(e))))
    page.route("**/*",lambda route:route.fulfill(body=html,content_type="text/html; charset=utf-8") if route.request.url==url else route.abort())
    page.add_init_script('if (top===window) localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.evaluate("setup89()")
    page.evaluate("document.getElementById('toolkit-commands').click()")
    page.wait_for_timeout(1500)
    field=page.locator('#command-query')
    print(page.locator('#command-workspace89').inner_text())
    print(page.evaluate("""async()=>{let a=document.getElementById('command-query'),start=performance.now();a.value='Titel4999';a.dispatchEvent(new Event('input'));await new Promise(requestAnimationFrame);return [performance.now()-start,document.getElementById('command-results').innerText.slice(0,120)]}"""))
    page.wait_for_timeout(200)
    print(page.locator('#command-results').inner_text()[:100])
    assert "Titel4999" in page.locator('#command-results').inner_text()
    field.fill('Titel124.txt')
    assert "Titel124.txt" not in page.locator('#command-results').inner_text()
    field.fill('Titel123.txt')
    assert "Titel123.txt" not in page.locator('#command-results').inner_text()
    page.select_option("#command-workspace89","text")
    page.evaluate("window.start89=performance.now()")
    field.fill("KeinTrefferXYZ")
    page.wait_for_function("window.searchFinished89==='KeinTrefferXYZ'",timeout=90000)
    print("full scan",page.evaluate("performance.now()-window.start89"),flush=True)
    page.evaluate("window.start89=performance.now()")
    field.fill("Finde mich")
    page.wait_for_function("document.querySelectorAll('#command-results li').length===80",timeout=12000)
    print("first 80 text hits",page.evaluate("performance.now()-window.start89"))
    page.locator('#command-results li').first.wait_for(timeout=4000)
    print(page.locator('#command-results').inner_text()[:100])
    field.press('Enter')
    page.wait_for_timeout(500)
    page.keyboard.press('Alt+ArrowLeft')
    assert field.is_visible() and field.input_value()=='Finde mich'
    assert page.locator("#command-workspace89").input_value()=="text"
    page.evaluate("document.dispatchEvent(new Event('kulinna:account-change'))")
    assert not field.is_visible()
    assert not errors
