"""Measure the 300-page PDF at 200%, offline, with alternating build order.

Default route: 30 pages each way, five frames per page. Pass --distance 299
for a traversal of every page. Rendering quality is checked separately from
timings. First and last page numbers are zero-based in the result.
"""
import argparse
import hashlib
import json
from pathlib import Path
import runpy

from playwright.sync_api import sync_playwright


legacy = runpy.run_path(str(Path(__file__).with_name("pdf-scroll-092.browser.py")))
BOOT = legacy["BOOT"]
SETUP = legacy["PROBE"].split("  async run(){")[0]
PROBE = SETUP + """
  async run(distance, pixels=false){
    const delay=ms=>new Promise(r=>setTimeout(r,ms));
    const tick=()=>new Promise(requestAnimationFrame);
    const step=Gk.children[1].offsetTop-Gk.children[0].offsetTop;
    const steps=distance*5,center=rc.clientHeight*.5;
    if(Gk.children.length!==300||+Be.zoom!==2)throw Error('wrong benchmark setup');
    const memory=[],results=[];
    const measure=()=>memory.push({
      canvasMiB:+([...Gk.querySelectorAll("canvas")].reduce((n,c)=>n+c.width*c.height*4/1048576,0)).toFixed(2),
      heapMiB:performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(2):null,
    });
    let full=0,quick=0,cancels=0;
    for(const [name,count] of [["render",()=>full++],["raster100",()=>quick++],["cancel92",()=>cancels++]]){
      const fn=wv[name];
      if(fn)wv[name]=function(...args){count();return fn.apply(this,args)};
    }
    const proof=document.createElement("canvas");
    proof.width=120;proof.height=160;
    const ctx=proof.getContext("2d",{willReadFrequently:true});
    measure();
    for(const direction of [1,-1]){
      const intervals=[],missing=[],checked=new Set();
      let previous=await tick(),invalid=0;
      for(let i=1;i<=steps;i++){
        const pos=(direction>0?i:steps-i)*step/5;
        rc.scrollTo({top:pos,behavior:"instant"});
        const now=await tick();
        intervals.push(now-previous);previous=now;
        const index=Math.min(299,Math.floor((rc.scrollTop+center-Gk.firstElementChild.offsetTop)/step));
        const canvas=Gk.children[index].querySelector("canvas");
        const bounds=canvas?.getBoundingClientRect();
        const vp=rc.getBoundingClientRect();
        if(!canvas?.width||!canvas.height||bounds.top>vp.top+center||bounds.bottom<vp.top+center||
          bounds.left>vp.left+vp.width/2||bounds.right<vp.left+vp.width/2){
          missing.push(index);
        }else if(pixels&&!checked.has(index)){
          checked.add(index);
          ctx.clearRect(0,0,120,160);
          ctx.drawImage(canvas,0,0,120,160);
          const data=ctx.getImageData(0,0,120,160).data;
          if(!data.some((n,k)=>k%4===0&&n<210&&data[k+3]>100))invalid++;
        }
      }
      const end=performance.now()+4000;
      const target=direction===1?distance:0;
      while(performance.now()<end){
        const text=Gk.children[target].querySelector(".textLayer")?.textContent;
        if(Be.page===target&&text?.includes("Seite "+(target+1)+" / Zeile 1"))break;
        await delay(25);
      }
      if(Be.page!==target||!Gk.children[target].querySelector(".textLayer span[role=presentation]"))
        throw Error("failed to restore selectable text on page "+target);
      await delay(450);
      measure();
      intervals.sort((a,b)=>a-b);
      const q=p=>+intervals[Math.ceil(intervals.length*p)-1].toFixed(1);
      results.push({direction,frames:intervals.length,page:Be.page,p50:q(.5),p95:q(.95),max:q(1),
        over32:intervals.filter(n=>n>32).length,missing:missing.length,checked:checked.size,invalid});
    }
    for(const name of ["render","raster100","cancel92"])delete wv[name];
    return {results,full,quick,cancels,memory};
  }
};
"""


def run(browser, path, distance, round_index, check_pixels):
    data = path.read_bytes()
    html = data.decode()
    assert html.count(BOOT) == 1
    page = browser.new_page(viewport={"width": 1366, "height": 850})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    url = "https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*", lambda r: r.fulfill(
        body=html.replace(BOOT, PROBE + BOOT),
        content_type="text/html; charset=utf-8"
    ) if r.request.url == url else r.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.evaluate("scrollQa82.start()")
    page.locator('#pdf-sheet-slot .textLayer span[role=presentation]').first.wait_for(timeout=40000)
    page.wait_for_timeout(1500)
    candidate = 'async raster100(' in html
    result = page.evaluate("n=>scrollQa82.run(n)", distance)
    result.update(path=str(path), sha256=hashlib.sha256(data).hexdigest(),
                  round=round_index, pages=300, zoom=2, distance=distance)
    print(json.dumps(result), flush=True)
    if candidate:
        assert result["quick"] > 0
        if check_pixels:
            proof = page.evaluate("scrollQa82.run(8,true)")
            print(json.dumps(dict(path=str(path), proof=proof["results"])), flush=True)
            assert all(r["checked"] and not r["invalid"] for r in proof["results"])
        zoom = page.evaluate("scrollQa82.rerender()")
        assert zoom["hits"] and (zoom["cancelled"] or result["cancels"]) and zoom["text"].startswith("Seite 1"), zoom
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", nargs="+", type=Path)
    parser.add_argument("--rounds", default=1, type=int)
    parser.add_argument("--distance", default=30, type=int, choices=range(5, 300), metavar="N")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path="/usr/bin/chromium",
                                     args=["--enable-precise-memory-info"])
        for i in range(args.rounds):
            for file in args.paths:
                run(browser, file, args.distance, i+1, i == 0)
            args.paths.reverse()
        browser.close()
