"""Fresh-profile and ten-document process restart. Local, network-free fixture."""
import json
import runpy
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

helpers = runpy.run_path(str(Path(__file__).with_name("benchmark-versions.py")))
source = Path(sys.argv[1]).read_text()
needle = 'void toolkitLaunchView.then(()=>updateFocus87()'
assert source.count(needle) == 1
fixture = '''window.start99 = {
  ready: () => toolkitLaunchView.then(()=>true),
  views: () => Object.fromEntries(typeof firstPaint99==="undefined" ? [] : firstPaint99),
  active: () => _u,
  go: area => us(area,{focus:false}),
  seed: async () => {
    await toolkitLaunchView;
    for(const area of ["slides","data","design","motion","invoice","slides","data","design"])
      await AL(area);
    await window.atExample("writer");
    await window.atExample("text");
    await hk(); await Yen();
  }
};'''
source = source.replace(needle, fixture + needle)
with helpers["serve"]({"test": source.encode()}) as server, sync_playwright() as pw, tempfile.TemporaryDirectory() as profile:
    errors = []
    for step in ("fresh", "restart"):
        ctx = pw.chromium.launch_persistent_context(profile, executable_path="/usr/bin/chromium",
                                                     viewport={"width":1440, "height":940})
        ctx.add_init_script('if(window===top&&location.protocol==="http:")localStorage.setItem("kulinna-tour-v1","done")')
        p = ctx.pages[0]
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.goto(f"http://127.0.0.1:{server.server_port}/test", timeout=60000)
        p.evaluate("start99.ready()")
        state = helpers["measure"](p)
        views = p.evaluate("start99.views()")
        print(json.dumps({"step":step,"elapsed":state["elapsed"],"views":views,"tabs":len(state["tabs"])}), flush=True)
        assert not state["broken"] and not errors, errors
        if step == "fresh":
            assert not state["tabs"]
            p.evaluate("start99.seed()")
            p.wait_for_timeout(1750)
            expected = helpers["measure"](p)
            assert len(expected["tabs"]) == 10, expected
        else:
            assert p.evaluate("start99.active()") == "text"
            assert state["tabs"] == expected["tabs"], (state,expected)
            for area, selector in [("slides","#slides-thumbnails .slide-thumb"),("data","#data-cells > *"),("motion","#motion-ruler > *")]:
                if views:
                    assert views[area] == "pending", views
                p.evaluate("area=>start99.go(area)",area)
                p.wait_for_selector(selector, state="attached", timeout=8000)
                if views:
                    assert p.evaluate("start99.views()")[area] == "painted"
                print(area, p.locator(selector).count(),flush=True)
        p.goto("about:blank")
        ctx.close()
    assert not errors,errors
