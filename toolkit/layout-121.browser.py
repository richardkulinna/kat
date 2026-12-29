"""Time Write pagination and source lookup separately on the 150/300 fixture."""
import math
import statistics
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


html = Path(sys.argv[1]).read_text()
baseline = "--baseline" in sys.argv
fixture = Path(__file__).with_name("writer-091.browser.py").read_text().split('html=src[:i]+"""')[1].split('"""+src[i:]')[0]
anchor = "function Kot(){toolkitWriter"
assert html.count(anchor) == 1
html = html.replace(anchor, fixture + r'''
const timing121={full:[],local:[],sources:[],miss:0};
const full121=jot,local121=refresh91,source121=lh;
jot=function(...args){
  const start=performance.now();
  const result=full121(...args);
  timing121.full.push(performance.now()-start);
  return result;
};
refresh91=function(...args){
  const start=performance.now();
  const result=local121(...args);
  if(result)timing121.local.push(performance.now()-start);
  else timing121.miss++;
  return result;
};
window.sample121={
  reset(){timing121.full=[];timing121.local=[];timing121.sources=[];timing121.miss=0},
  timings(){return timing121},
  source(){
    HUe.delete(De.editor);
    const start=performance.now();
    source121(De.editor);
    timing121.sources.push(performance.now()-start);
  },
  insert(){De.editor.commands.insertContent("Eine weitere Zeile mit Text. ".repeat(5))},
  overflow(){De.editor.chain().setTextSelection(1).insertContent("Dieser Absatz muss über mehrere Seiten weiterlaufen. ".repeat(170)).run()},
  mark(){De.editor.chain().setTextSelection({from:2,to:34}).toggleBold().run()},
  pages(){
    const root=De.editor.view.dom;
    const top=root.getBoundingClientRect().top;
    return [...root.querySelectorAll("p")].map(el=>el.getBoundingClientRect().top-top);
  },
  reflow(){jot(De)},
  undo(){De.editor.commands.undo()},
  count(){return De.editor.state.doc.firstChild.textContent.length}
};
''' + anchor)


def report(label, values):
    if values:
        p95 = sorted(values)[math.ceil(.95 * len(values)) - 1]
        print(f"{label} n={len(values)} median={statistics.median(values):.1f} ms p95={p95:.1f} ms", flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width": 1440, "height": 940})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    url = "https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*", lambda route: route.fulfill(body=html, content_type="text/html; charset=utf-8")
               if route.request.url.split("#")[0] == url else route.abort())
    page.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    page.goto(url)
    page.evaluate("window.atExample('writer')")
    page.locator(".writer-paper .ProseMirror:visible").first.click()
    page.evaluate("long91()")
    page.wait_for_timeout(2000)
    assert page.evaluate("state91()[0]===150 && check91()===300")
    before = page.evaluate("sample121.count()")
    page.evaluate("sample121.reset()")
    for i in range(6):
        page.evaluate("sample121.insert()")
        page.wait_for_timeout(450)
        page.evaluate("sample121.source()")
    page.evaluate("sample121.mark()")
    page.wait_for_timeout(650)
    actual = page.evaluate("sample121.timings()")
    print(actual, flush=True)
    report("source rebuild", actual["sources"])
    report("full pagination", actual["full"])
    report("local layout + metrics", actual["local"])
    assert page.evaluate("state91()[0]===150 && check91()===300 && state91()[1]===state91()[2]")
    assert page.evaluate("sample121.count()") > before
    page.screenshot(path="/tmp/layout-121-" + ("before" if baseline else "after") + ".png")
    local = page.evaluate("sample121.pages()")
    page.evaluate("sample121.reflow()")
    page.wait_for_timeout(150)
    full = page.evaluate("sample121.pages()")
    drift = max(abs(a - b) for a, b in zip(local, full, strict=True))
    print(f"maximum drift {drift:.3f}px for {len(local)} paragraph positions", flush=True)
    assert drift <= 1
    if not baseline:
        assert len(actual["local"]) >= 6 and not actual["full"], actual
    page.evaluate("sample121.undo()")
    page.wait_for_timeout(450)
    assert page.evaluate("state91()[0]===150 && check91()===300 && state91()[1]===state91()[2]")
    page.evaluate("sample121.reset(); sample121.overflow()")
    for _ in range(50):
        page.wait_for_timeout(100)
        if page.evaluate("sample121.timings().full.length>0 && state91()[0]>150"):
            break
    else:
        raise AssertionError("Expected full pagination for overflow")
    assert page.evaluate("check91()===300 && state91()[1]===state91()[2]")
    page.evaluate("sample121.undo()")
    for _ in range(50):
        page.wait_for_timeout(100)
        if page.evaluate("state91()[0]===150 && check91()===300 && state91()[1]===state91()[2]"):
            break
    else:
        raise AssertionError("Expected original pagination after undo")
    print("Overflow and undo retained all citation nodes and word counts")
    assert not errors, errors
    browser.close()
