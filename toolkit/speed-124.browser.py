"""Use the 0.112 timing test plus two-window overlap and reduced motion."""
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


path, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
html = path.read_text()
modern = "function prepare124()" in html
prior = Path(__file__).with_name("speed-112.browser.py").read_text()
fixture = prior.split('html=html.replace(anchor,anchor+"""')[1].split('""")')[0]
measure = prior.split('result=page.evaluate("""')[1].split('""")')[0]
anchor = "setupPresets86();"
assert html.count(anchor)==1
html = html.replace(anchor, anchor + fixture + '''
window.surfaces124=()=>[document.querySelector("#slides-present-stage"),window.audience90];
window.delays124=()=>en(()=>{
  const object=yt().objects[8];
  object.entrance=kb({...object.entrance,delay:1500});
});
window.settings124=()=>JSON.stringify(yt().objects.map(obj=>obj.entrance));
''')
html = html.replace("function Je(Ae){Ae.window.closed||l||",
                    "function Je(Ae){window.audience90=Ae.stage;Ae.window.closed||l||")
html = html.replace("function X(Ae){", "window.reset112=()=>{for(const id of [...z.keys()].reverse())W(id,true)};function X(Ae){", 1)
if modern:
    html = html.replace("if(prepared)next124.set(node,prepared);",
                        "if(prepared){next124.set(node,prepared);t.preloads124=(t.preloads124||0)+1;}")
    html = html.replace("const {animation}=hold124;", "t.parentNode.hits124=(t.parentNode.hits124||0)+1;const {animation}=hold124;")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width":1366,"height":800},reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    site = "https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*", lambda route: route.fulfill(body=html,content_type="text/html; charset=utf-8")
               if route.request.url.startswith(site) else route.abort())
    page.add_init_script('if (window===top) localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(site,timeout=50000)
    page.evaluate('window.atExample("slides")')
    page.locator("#slides-tab-motion").click()
    page.evaluate("fixture90()")
    page.locator("#slides-tab-show").click()

    def show(reduced=False):
        page.locator("#slides-show-audience").check()
        page.locator("#slides-show-reduced112").set_checked(reduced)
        with page.expect_popup() as popup:
            page.locator("#slides-present").click()
        popup.value.on("pageerror", lambda e: errors.append(str(e)))
        popup.value.wait_for_selector(".slide-object",state="attached")
        page.wait_for_timeout(400)
        return popup.value

    audience = show()
    if modern:
        counts = page.evaluate('surfaces124().map(t=>[t.preloads124,t.getAnimations({subtree:true}).length])')
        assert all(n and n<=24 and active==0 for n,active in counts), counts
    result = page.evaluate(measure)
    assert len(result)==20 and not errors, errors
    stats=dict(path=str(path),timings=result,p95=[sorted(xs)[18] for xs in zip(*result)])
    print(json.dumps(stats),flush=True)
    (out/"times.json").write_text(json.dumps(stats))
    if modern:
        hits=page.evaluate("surfaces124().map(t=>t.hits124)")
        print("preloaded effects used",hits,flush=True)
        assert min(hits)>=20
    page.evaluate("reset112()")
    page.wait_for_timeout(300)
    overlap = page.evaluate("""async()=>{
      const pair=surfaces124();
      const active=stage=>[...stage.querySelectorAll('.slide-content')].flatMap(c=>c.getAnimations())
        .filter(a=>a.playState==="running");
      pair[0].click();
      const initial=pair.map(active);
      await new Promise(resolve=>requestAnimationFrame(resolve));
      pair[0].click();
      return pair.map((stage,index)=>{
        const now=active(stage);
        return [initial[index].length,now.length,initial[index].every(a=>now.includes(a))];
      });
    }""")
    assert overlap == [[10,20,True]]*2, overlap
    print("first group retained", overlap, flush=True)
    page.screenshot(path=out/"stage.png")
    audience.screenshot(path=out/"audience.png")
    page.keyboard.press("Escape")
    page.evaluate("delays124()")
    before=page.evaluate("settings124()")
    audience=show(True)
    reduced = page.evaluate("""()=>{
      const pair=surfaces124();
      pair[0].click();
      return pair.map(stage=>{
        const visible=[...stage.querySelectorAll('.slide-object:not([data-cue-hidden]) .slide-content')];
        const readable=visible.filter(el=>{
          const style=el.ownerDocument.defaultView.getComputedStyle(el);
          return Number(style.opacity)>0&&style.visibility==='visible';
        });
        return [visible.length,readable.length,stage.getAnimations({subtree:true}).length];
      });
    }""")
    print("reduced motion [revealed, readable immediately, animations]",reduced,flush=True)
    if modern:
        assert reduced==[[10,10,0]]*2,reduced
    page.screenshot(path=out/"reduced.png")
    page.keyboard.press("Escape")
    assert page.evaluate("settings124()")==before
    assert not errors,errors
    browser.close()
