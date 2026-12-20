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
    for(let i=0;i<300;i++){
      const sheet=source.addPage([600,800]);
      for(let j=0;j<40;j++)sheet.drawText("Seite "+(i+1)+" / Zeile "+(j+1)+"   Dies ist ein Testdokument zur PDF-Vorschau.",{x:38,y:750-j*18,size:12});
    }
    await Ls.pdf.openFile(new File([await source.save()],"Test.pdf",{type:"application/pdf"}));
    Be.zoom="2"; Pe("pdf-zoom").value="2";us("pdf",{focus:false});await SA();
  },
  async rerender(){
    if(!wv.cancel92)return;
    const delay=ms=>new Promise(r=>setTimeout(r,ms));
    const prototype=Object.getPrototypeOf(wv);
    const cancel=prototype.cancel92,source=prototype.source92;
    let cancelled=0,hits=0;
    prototype.cancel92=function(){cancelled++;return cancel.call(this)};
    prototype.source92=function(...args){
      const result=source.apply(this,args);
      if(result.items?.length)hits++;
      return result;
    };
    try{
      Be.zoom='1';await SA();
      for(const value of ['1.5','2']){
        Be.zoom=value;
        const restart=SA();
        await delay(4);
        if(value==='2')await restart;
      }
      await delay(600);
      const text=Gk.firstElementChild.querySelector('.textLayer')?.textContent;
      return {hits,cancelled,text:text?.slice(0,20)};
    }finally{
      prototype.cancel92=cancel;prototype.source92=source;
    }
  },
  async run(){
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    const tick=()=>new Promise(requestAnimationFrame);
    const step=Gk.children[1].offsetTop-Gk.children[0].offsetTop;
    if(Gk.children.length!==300||+Be.zoom!==2)throw Error('wrong benchmark setup');
    const frames=[],blank=[],numbers=[],memory=[];
    const observe=()=>memory.push({
      canvasMiB:+([...Gk.querySelectorAll("canvas")].reduce((n,c)=>n+c.width*c.height*4/1048576,0)).toFixed(2),
      heapMiB:performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(2):null,
    });
    observe();
    let renders=0;
    const render=wv.render;
    wv.render=function(...args){renders++;return render.apply(this,args)};
    for(const direction of [1,-1]){
      let last=await tick();
      for(let i=1;i<=152;i++){
        rc.scrollTo({top:step*8*(direction>0?i:152-i)/152,behavior:"instant"});
        const now=await tick();
        frames.push(now-last);last=now;
        const index=Math.floor((rc.scrollTop+rc.clientHeight*.42)/step);
        if(!Gk.children[index].querySelector("canvas"))blank.push(index);
      }
      await wait(500);
      numbers.push(Be.page);observe();
    }
    wv.render=render;
    frames.sort((a,b)=>a-b);
    return {memory,zoom:Be.zoom,pages:Gk.children.length,p95:frames[Math.floor(frames.length*.95)],slowFrames:frames.filter(n=>n>25).length,missingCenter:blank.length,renders,numbers,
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
    page.locator('#pdf-sheet-slot .textLayer span[role=presentation]').first.wait_for(timeout=40000)
    page.wait_for_timeout(1500)
    result=page.evaluate("scrollQa82.run()")
    print(path, json.dumps(result), flush=True)
    assert not errors, errors
    assert result["numbers"]==[8,0]
    result=page.evaluate("scrollQa82.rerender()")
    if result:
        print(result,flush=True)
        assert result["hits"]>0 and result.get("text","").startswith("Seite 1"),result
        assert not errors,errors
    page.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path="/usr/bin/chromium",args=["--enable-precise-memory-info"])
        for path in sys.argv[1:]:
            test(browser,path)
        browser.close()
