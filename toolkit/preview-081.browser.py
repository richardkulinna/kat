"""Regression checks for cached rail scenes, image workers, cancellation, and fallback."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright


def verify(pw, source):
    html = Path(source).read_text(encoding="utf-8")
    anchor = "async function toolkitDocumentMediaFrame(file, type, signal) {"
    assert html.count(anchor) == 1
    html = html.replace(anchor, "window.previewTest = toolkitDocumentMediaFrame;\n" + anchor)
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(viewport={"width": 1366, "height": 850})
    url = "https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*", lambda route: route.fulfill(body=html,content_type="text/html; charset=utf-8")
               if route.request.url == url else route.abort())
    page.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    page.goto(url)
    page.locator("#at-rail [data-at=writer]").wait_for()
    page.evaluate("""() => {
      const rail = document.getElementById("at-rail");
      const peek = document.getElementById("kt-peek");
      window.samples = [];
      let start;
      rail.addEventListener("pointerover", () => {start=performance.now()},true);
      new MutationObserver(() => {
        if(!peek.hidden) samples.push([peek.querySelector('strong').innerText,performance.now()-start]);
      }).observe(peek,{attributeFilter:["hidden"]});
    }""")
    for area in ["writer","slides","writer"]:
        page.locator(f"#at-rail [data-at={area}]").hover()
        page.locator(f"#kt-peek .kts-{area}").wait_for()
        if area == "writer":
            assert page.evaluate("""() => {
              const svg=document.querySelector('#kt-peek svg');
              window.first ??= svg;
              return window.first === svg;
            }""")
    print(page.evaluate("samples"))
    page.mouse.move(600,400)
    page.locator("#kt-peek").wait_for(state="hidden")
    result = page.evaluate("""async () => {
      const image = document.createElement('canvas');
      image.width = 1920;
      image.height = 1080;
      image.getContext('2d').fillRect(0,0,1920,1080);
      const blob = await new Promise(resolve=>image.toBlob(resolve));
      const make = control=>previewTest(blob,'image/png',control.signal);
      const Native = Worker;
      let spawned=0;
      window.Worker=class extends Native {constructor(...args){super(...args);spawned++}};
      const controls=Array.from({length:10},()=>new AbortController());
      const jobs=controls.map(make);
      const peak=spawned;
      controls[0].abort();
      controls[9].abort();
      const completed=await Promise.allSettled(jobs);
      const valid=completed.every((job,i)=>[0,9].includes(i) ?
        job.status==="rejected" && job.reason.name==="AbortError":
        job.status==="fulfilled" && job.value.width===960 && job.value.height===540 &&
        job.value.getContext('2d').getImageData(0,0,1,1).data[3]===255);
      return {valid,peak};
    }""")
    print(result)
    assert result["valid"] and 1 <= result["peak"] <= 4
    page.add_init_script("window.Worker=class {constructor(){throw Error('disabled')}}")
    page.reload()
    assert page.evaluate("""async () => {
      const image=document.createElement('canvas');
      const blob=await new Promise(resolve=>image.toBlob(resolve));
      const result=await previewTest(blob,'image/png',new AbortController().signal);
      return result.width===300 && result.height===150;
    }""")
    browser.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        verify(pw, sys.argv[1])
