"""Compare identical offline PDF scrolls in the published and candidate HTML files."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

BOOT = 'function wct({goHome:t,view,restore}){'
PROBE = '''
window.scrollQa82 = {
  async start(){
    await UY.pdf;
    const source=await $o.create();
    for(let i=0;i<32;i++){
      const sheet=source.addPage([600,800]);
      for(let j=0;j<40;j++)sheet.drawText("Seite "+(i+1)+" / Zeile "+(j+1)+"   Dies ist ein Testdokument zur PDF-Vorschau.",{x:38,y:750-j*18,size:12});
    }
    await Ls.pdf.openFile(new File([await source.save()],"Test.pdf",{type:"application/pdf"}));
    us("pdf",{focus:false});
  },
  async run(){
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    const tick=()=>new Promise(requestAnimationFrame);
    const step=Gk.children[1].offsetTop-Gk.children[0].offsetTop;
    const frames=[],blank=[],numbers=[];
    let renders=0;
    const render=wv.render;
    wv.render=function(...args){renders++;return render.apply(this,args)};
    for(const direction of [1,-1]){
      let last=await tick();
      for(let i=1;i<=88;i++){
        rc.scrollTo({top:step*8*(direction>0?i:88-i)/88,behavior:"instant"});
        const now=await tick();
        frames.push(now-last);last=now;
        const index=Math.floor((rc.scrollTop+rc.clientHeight*.42)/step);
        if(!Gk.children[index].querySelector("canvas"))blank.push(index);
      }
      await wait(500);
      numbers.push(Be.page);
    }
    wv.render=render;
    frames.sort((a,b)=>a-b);
    return {p95:frames[Math.floor(frames.length*.95)],slowFrames:frames.filter(n=>n>25).length,missingCenter:blank.length,renders,numbers,
      canvases:Gk.querySelectorAll("canvas").length};
  }
};
'''

def test(browser, path):
    html=Path(path).read_text()
    assert html.count(BOOT)==1
    page=browser.new_page(viewport={"width":1366,"height":850})
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    url="https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*",lambda r:r.fulfill(body=html.replace(BOOT,PROBE+BOOT),content_type="text/html; charset=utf-8") if r.request.url==url else r.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.evaluate('scrollQa82.start()')
    page.locator('#pdf-sheet-slot .textLayer span[role=presentation]').first.wait_for(timeout=15000)
    page.wait_for_timeout(700)
    result=page.evaluate("scrollQa82.run()")
    print(path, json.dumps(result), flush=True)
    assert not errors, errors
    assert result["numbers"]==[8,0]
    page.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
        for path in sys.argv[1:]:
            test(browser,path)
        browser.close()
