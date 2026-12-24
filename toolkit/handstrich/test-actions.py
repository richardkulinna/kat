"""Isolated browser check: python handstrich/test-actions.py base.html output_directory"""
from pathlib import Path
import json
import runpy
import sys
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
output = Path(sys.argv[2])
output.mkdir(parents=True, exist_ok=True)
baseline = Path(sys.argv[1]).read_text(encoding="utf-8")
patch = runpy.run_path(str(root / "patch-v103-hand.py"))
boundary = baseline.index("function _t(t,e=\"currentColor\"")
begin = baseline.rindex("<script",0,boundary)
end = baseline.index("</script>",boundary)
header, bundle = patch["apply"](baseline[:begin], baseline[begin:end])
tail = patch["apply_tail"](baseline[end:])
hook = "const toolkitWebsiteOpenedSamples = new Set();"
assert bundle.count(hook) == 1
patched = header + bundle.replace(hook,hook + "window.uiTest103=_t;") + tail
catalog = patch["catalog"]()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width":1440,"height":920},locale="de-DE")
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("**/*", lambda route: route.fulfill(body=patched,content_type="text/html; charset=utf-8") if route.request.url=="https://hand.test/" else route.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto("https://hand.test/")
    page.wait_for_timeout(900)
    print("boot",errors,flush=True)
    results = page.evaluate("""() => {
        const h = document.querySelectorAll('svg[data-handstrich]');
        const all = [...document.querySelectorAll('[data-ui-icon]')];
        return {
          count:h.length,
          static:all.length,
          withHand:all.filter(el => el.querySelector('svg[data-handstrich]')).length,
          ids:[...new Set([...h].map(el=>el.dataset.handstrich))],
          labels:[...h].filter(el=>el.getAttribute("aria-hidden")!=="true"||el.getAttribute("focusable")!=="false").length,
          unnamed:[...h].map(el=>el.closest('button')).filter(el=>el&&el.checkVisibility()&&!el.getAttribute('aria-label')&&!el.getAttribute('aria-labelledby')&&!el.title&&!el.textContent.trim()).map(el=>el.outerHTML.slice(0,125)),
          visible:[...h].filter(el=>el.checkVisibility()).map(el=>[el.dataset.handstrich,el.parentElement.id,el.getBoundingClientRect().width,getComputedStyle(el.querySelector("path")).strokeWidth]),
          demo:typeof window.atExample,
        }
    }""")
    print(results,flush=True)
    page.screenshot(path=output/"home.png")
    assert results["withHand"]>260 and not results["labels"] and not results["unnamed"]
    page.evaluate("""(catalog) => {
        const render = window.uiTest103, box = document.createElement('template');
        const assert = (cond, msg) => {if (!cond) throw new Error(msg)};
        for(const [name,id] of Object.entries({x:"close", "trash-2":"trash", "settings-2":"sliders",filter:"sliders",settings:"settings","rotate-ccw":"reset","refresh-cw":"refresh",printer:"print"})){
          box.innerHTML = render(name);
          assert(box.content.firstElementChild.dataset.handstrich===id, name);
        }
        const hand = sel => document.querySelector(sel)?.querySelector("svg[data-handstrich]")?.dataset.handstrich;
        assert(hand("#toolkit-settings-back")==="arrow-left","back");
        assert(hand("#pdf-prev")==="chevron-left","previous");
        assert(!hand("#pdf-rotate-left"),"actual rotation");
        assert(!hand("#motion-add-rectangle"),"actual shape");
        assert(hand("#toolkit-speech-stop")==="stop","stop");
        assert(!render("module:writer").includes("handstrich"),"module");
        assert(render("x","#abcdef",2.5).includes("#abcdef") && !render("x","#abcdef",2.5).includes('handstrich'),"authored icon");
        assert(render("not-a-glyph")==="" && render("__proto__")==="","fallback");
        for (const svg of document.querySelectorAll("svg[data-handstrich]")){
          box.innerHTML = catalog[svg.dataset.handstrich];
          assert(box.content.firstElementChild.innerHTML===svg.innerHTML,svg.dataset.handstrich);
        }
    }""",catalog)
    if results["demo"] == "function":
        page.evaluate("window.atExample('writer')")
        page.wait_for_timeout(700)
        page.screenshot(path=output/"write.png")
        page.set_viewport_size({"width":850,"height":760})
        page.wait_for_timeout(400)
        page.screenshot(path=output/"write-small.png")
    # Render the actual factory in both colour schemes and inspect the paint.
    page.evaluate("""() => {
        const panel = document.createElement('dialog');
        panel.id="hand-samples";
        panel.style.cssText = "padding:0;border:0;width:650px";
        const names = ['x','trash-2','arrow-left','chevron-left','refresh-cw','rotate-ccw','settings','settings-2','search','plus','save','printer'];
        for (const [bg,ink] of [["#151724","#f3f5ff"],["#f9faff","#0f1426"]]){
            for(const size of [16,24,32]){
                const row = document.createElement('div');
                row.style.cssText = 'background:'+bg+';color:'+ink+';display:flex;justify-content:space-evenly;padding:8px';
                row.innerHTML=names.map(name=>window.uiTest103(name)).join("");
                for(const svg of row.children) {
                    svg.style.cssText = 'width:'+size+'px!important;height:'+size+'px!important';
                }
                panel.append(row)
            }
        }
        document.body.append(panel);
        panel.showModal();
        for (const svg of panel.querySelectorAll("svg")) {
            const path = svg.querySelector("path");
            if (getComputedStyle(path).stroke!==getComputedStyle(svg).color ||
                getComputedStyle(path).strokeWidth!=="1.85px") throw new Error(svg.dataset.handstrich);
        }
    }""")
    page.locator("#hand-samples").screenshot(path=output/"hand-16-24-32.png")
    results["errors"] = errors
    (output/"result.json").write_text(json.dumps(results,indent=2))
    browser.close()
    assert not errors, errors
