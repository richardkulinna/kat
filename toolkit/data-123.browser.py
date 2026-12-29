"""Use the actual Large CSV dialog, worker, table and exact totals for 100k rows."""
import json
import math
import statistics
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


def benchmark(browser, path):
    source = Path(path).read_text()

    def inject(key, value):
        nonlocal source
        assert source.count(key) == 1, key
        source = source.replace(key, value)

    inject("function csv93(){", "window.csv123=csv93;function csv93(){")
    after = "linkedRows123" in source
    invalidation = "if(rows||change?.col===col||column!==col)filters111.clear();" if after else "if(rows||change||column!==col)filters111.clear();"
    inject(invalidation, """const started123=performance.now();
    const report123=(payload,buffers)=>self.postMessage({...payload,
      worker123:performance.now()-started123},buffers);
    """ + invalidation)
    inject("self.postMessage({...cached,id,indexes}", "report123({...cached,id,indexes}")
    inject("self.postMessage({id,indexes:result,count,total:",
           "report123({id,indexes:result,count,total:")
    inject("if(data.id!==job||!dialog.open)return;",
           "if(data.id!==job||!dialog.open)return;const start123=performance.now();")
    inject("grid.removeAttribute('aria-busy');\n      };", """grid.removeAttribute('aria-busy');
        window.cost123={id:data.id,worker:data.worker123,dom:performance.now()-start123,computed:performance.now()};
      };""")
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    url = "https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*", lambda route: route.fulfill(body=source,content_type="text/html; charset=utf-8")
               if route.request.url == url else route.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.evaluate("window.atExample('data')")
    page.evaluate("csv123()")
    rows = "Zahl;Ort\n" + "\n".join(f"{i};Stadt {i % 80}" for i in range(100000))
    dialog = page.locator("#csv93")
    dialog.locator("input[type=file]").set_input_files(
        {"name": "Städte.csv", "mimeType": "text/csv", "buffer": rows.encode()})
    page.wait_for_function("()=>!!window.cost123")
    assert dialog.locator("[role=status]").text_content().endswith("4.999.950.000")
    page.evaluate("""() => {
        window.first123=document.querySelector('#csv93 [role=cell]');
        document.querySelector('#csv93 input[type=search]').focus();
    }""")
    for mode, queries in [
        ("cold", [str(10 + (i*37 % 90)) for i in range(30)]),
        ("repeat", ["2", "21", "199", "5", "11", ""] * 5),
    ]:
        if mode == "cold":
            assert len(set(queries)) == 30
        totals = []
        for needle in queries:
            indexes = [i for i in range(100000) if needle in str(i)]
            totals.append([needle, len(indexes), sum(indexes), str(indexes[0])])
        samples = page.evaluate("""async queries=>{
          const dialog=document.querySelector('#csv93'),filter=dialog.querySelector('input[type=search]');
          const grid=dialog.querySelector('[role=table]'),summary=dialog.querySelector('[role=status]');
          const tick=()=>new Promise(requestAnimationFrame);
          const samples=[];
          for(const [needle,count,sum,first] of queries){
            const prev=cost123.id;
            const started=performance.now();
            filter.value=needle;filter.dispatchEvent(new Event('input',{bubbles:true}));
            const handler=performance.now()-started;
            while(grid.hasAttribute('aria-busy'))await tick();
            const visible=performance.now()-started;
            const {worker,dom,computed,id}=cost123;
            if(id<=prev||grid.getAttribute('aria-rowcount')!=count+1||
               !summary.textContent.endsWith('Summe '+sum.toLocaleString('de-DE'))||
               grid.querySelector('[role=cell]')?.textContent!==first)throw Error(needle+' '+summary.textContent);
            samples.push({worker,dom,handler,computed:computed-started,visible});
          }
          return samples;
        }""", totals)
        report = {}
        for k in samples[0]:
            values = [sample[k] for sample in samples]
            report[k] = {"median": round(statistics.median(values), 2),
                         "p95": round(sorted(values)[math.ceil(len(values)*.95)-1], 2)}
        print(json.dumps({"path": path, "mode": mode, "n": len(samples), "ms": report}), flush=True)
    page.screenshot(path="/tmp/data-123-" + ("after" if "linkedRows123" in source else "before") + ".png")
    if after:
        assert page.evaluate("document.querySelector('#csv93 [role=cell]')===window.first123")
    checks = page.evaluate("""async () => {
      const dialog=document.querySelector('#csv93'),filter=dialog.querySelector('input[type=search]');
      const table=dialog.querySelector('[role=table]'),col=dialog.querySelector('select');
      const tick=()=>new Promise(requestAnimationFrame);
      const issue=text=>{filter.value=text;filter.dispatchEvent(new Event('input',{bubbles:true}))};
      async function expect(query,n,first){
        issue(query);
        while(table.hasAttribute('aria-busy'))await tick();
        const cell=table.querySelector('[role=cell]');
        if(+table.getAttribute('aria-rowcount')!==n+1||cell?.textContent!==(first??undefined)||
          (cell&&cell.dataset.key!==String(Number(first)*80)))throw Error(query+" "+cell?.textContent);
        if(cell&&cell.getAttribute('aria-label')!=='A'+(Number(first)+2)+' '+first)throw Error('wrong address');
      }
      table.scrollTop=table.scrollHeight;await tick();await tick();
      col.value="1";issue("st");issue("stadt");issue("Stadt 6");
      await expect("adt 7",13750,"7");
      await expect("STADT 79",1250,"79");
      if(table.scrollTop!==0)throw Error("scroll did not reset");
      await expect("Stadt 96",0);
      await expect("Stadt 6",13750,"6");
      col.value="0";
      await expect("99999",1,"99999");
      await expect("",100000,"0");
      const first=table.querySelector('[role=cell]');
      first.focus();first.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
      return document.activeElement?.textContent==="Stadt 0";
    }""")
    assert checks
    assert not errors, errors
    page.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    for html in sys.argv[1:]:
        benchmark(browser, html)
    browser.close()
