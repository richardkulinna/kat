"""Linked Data changes in an invoice. Run against bundled HTML and a screenshot directory."""
from pathlib import Path
import runpy,sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
if "function invoiceSources123(" not in source:
    i=source.index('</head>')+7
    source="".join(runpy.run_path(str(Path(__file__).with_name('patch-v123-compare.py')))["apply"](source[:i],source[i:]))
if '--legacy' in sys.argv:
    s=Path(__file__).with_name('invoice-111.browser.py').read_text().replace('source=Path(sys.argv[1]).read_text()','')
    sys.argv=sys.argv[:2]+[str(out/'legacy.png')]+(["--remote"] if "--remote" in sys.argv else [])
    exec(s);sys.exit()
hook='  function paymentEvents(record) { return record.paymentEvents ?? []; }'
assert source.count(hook)==1
source=source.replace(hook,r'''
window.compareTest123={
 async seed(){
    await UY.data;us("data");
    Hye();const s=ve;
    zk(s,[["ID","Leistung","Menge","Einheit","Preis","USt."],["ALPHA","Beratung","2","Std.","80","19"],["BETA","Beratung","3","Std.","50","7"]]
      .flatMap((cells,row)=>cells.map((raw,column)=>({row,column,raw}))));
    toolkitSelectLinkedDataRange("A1:F3");
    return invoiceSelection111();
 },
 async draft(){await UY.invoice;us("invoice");await load();selectSection("invoices");create()},
 state:()=>tabs.get(active).form,
 total:()=>toolkitInvoiceTotals(tabs.get(active).form),
 change:(raw)=>{zk(ve,[{row:2,column:4,raw}]);},
 duplicate:()=>{zk(ve,[{row:1,column:0,raw:"ALPHA"}]);},
 moved:()=>{
    zk(ve,[["BETA","Beratung","3","Std.","90","7"],["ALPHA","Workshop","4","Std.","100","7"]]
       .flatMap((cells,i)=>cells.map((raw,column)=>({row:i+1,column,raw}))));
 },
 archive:()=>JSON.stringify(snapshot(active)),
 reload:async file=>{await restoreSession(JSON.parse(file))},
 lock:(render)=>{const t=tabs.get(active);register.records.push({id:t.id,form:structuredClone(t.form),issue:{number:"TEST",gross:100,date:"2026-04-04"}});if(render)renderEditor()},
 render:()=>renderEditor()
};
'''+hook,1)
url="https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1420,'height':940},reduced_motion="reduce")
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html; charset=utf-8') if r.request.url.split("#")[0]==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    errors=[]
    p.on('pageerror',lambda e:(errors.append(str(e)),print('error',str(e),flush=True)))
    p.set_default_timeout(22000)
    p.goto(url,timeout=90000)
    print(p.evaluate('compareTest123.seed()'),flush=True)
    p.evaluate('compareTest123.draft()')
    editor=p.locator('#invoice-editor')
    dialog=p.locator('#invoice-rows93')
    editor.locator('[data-rows93]').click()
    expect(dialog.locator('input[type=checkbox]')).to_be_checked()
    print(dialog.inner_text(),flush=True)
    dialog.get_by_role('button',name="Übernehmen").click()
    dialog.wait_for(state="hidden")
    state=lambda:p.evaluate('compareTest123.state().items')
    initial=state()
    assert initial[0]["source102"]["link"]["key123"]["value"]=="alpha"
    archive=p.evaluate("compareTest123.archive()")
    p.evaluate("file=>compareTest123.reload(file)",archive)
    assert state()==initial
    p.evaluate("compareTest123.moved()")
    trigger=editor.locator('[data-compare123]')
    d=p.locator('#invoice-compare123')
    submit=d.get_by_role('button',name="Änderungen übernehmen")
    check=d.locator('[data-position123="1"] [data-field123="price"]')
    trigger.click()
    d.locator("article").first.wait_for()
    print(d.inner_text(),flush=True)
    assert d.locator("input:checked").count()==0 and submit.is_disabled()
    assert "B2:F2 → B3:F3" in d.inner_text()
    assert d.locator('tr[data-changed]').count()==5
    check.check()
    expect(d.locator('[data-sum123=gross] strong')).to_contain_text('398,50')
    p.screenshot(path=out/'vergleich.png')
    p.keyboard.press('Escape')
    d.wait_for(state='hidden')
    assert state()==initial
    trigger.click()
    check.check()
    p.evaluate('compareTest123.change("125")')
    submit.click()
    expect(d.locator('[role=status]')).to_contain_text("erneut geändert")
    assert state()==initial
    assert submit.is_disabled()
    check.check()
    p.set_viewport_size({"width":320,"height":680})
    p.wait_for_timeout(200)
    p.screenshot(path=out/'narrow.png')
    assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    p.set_viewport_size({"width":1420,"height":940})
    submit.click()
    d.wait_for(state="hidden")
    final=state()
    assert final[0]['price']=='125' and final[0]['description']==initial[0]['description']
    assert final[0]['rate']==initial[0]['rate'] and final[0]['quantity']==initial[0]['quantity']
    assert final[0]['source102']['link']['range']=='B3:F3' and final[1]==initial[1]
    assert final[0]['source102']['values']==[initial[0][key] if key!='price' else '125' for key in ('description','quantity','unit','price','rate')]
    trigger.click()
    d.locator('[data-position123="1"] [data-field123="rate"]').check()
    p.evaluate('compareTest123.lock(false)')
    submit.click()
    expect(d.locator('[role=status]')).to_contain_text("ausgestellt")
    assert state()==final
    d.get_by_role("button",name="Abbrechen").click()
    p.evaluate('compareTest123.render()')
    trigger.click()
    d.locator('article').first.wait_for()
    print(d.inner_text(),flush=True)
    assert d.locator('input,button.primary').count()==0
    p.screenshot(path=out/'issued.png')
    d.get_by_role('button',name="Schließen").click()
    p.evaluate('compareTest123.duplicate()')
    trigger.click()
    expect(d.locator('article').first).to_contain_text("mehrfach")
    assert not errors,errors
    print("OK")
    browser.close()
