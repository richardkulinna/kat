"""Offline invoice link regression using two synthetic Data rows and no files from users."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
hook='  function paymentEvents(record) { return record.paymentEvents ?? []; }'
assert source.count(hook)==1
source=source.replace(hook,'''window.test111={
 async seed(){
    await UY.data;us("data");
    Hye();const s=ve;
    zk(s,[["Leistung","Menge","Einheit","Preis","USt."],["Konzept","2","Std.","0,02","19"],["Druck","1","Stk.","0,03","19"]]
      .flatMap((cells,row)=>cells.map((raw,column)=>({row,column,raw}))));
    toolkitSelectLinkedDataRange("A1:E3");
    return invoiceSelection111();
 },
 async draft(){await UY.invoice;us("invoice");await load();selectSection("invoices");create()},
 invoice(){us("invoice")},
 state:()=>tabs.get(active).form,
 change:(raw)=>{zk(ve,[{row:1,column:3,raw}]);},
 select:range=>toolkitSelectLinkedDataRange(range),
 location:()=>fc(toolkitDataSelection(ve).bounds),
 archive:()=>JSON.stringify(snapshot(active)),
 reload:async file=>{await restoreSession(JSON.parse(file))},
 lock:()=>{const t=tabs.get(active);register.records.push({id:t.id,form:structuredClone(t.form),issue:{number:"TEST",gross:100,date:"2026-04-04"}});renderEditor()},
 audit(){
    const form={items:["19","19","7","7"].map(rate=>({description:"Test",unit:"Stk.",price:"0,03",quantity:"1",rate}))};
    return auditInvoice93(form,toolkitInvoiceTotals(form)).groups
 }
};
'''+hook)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_context(viewport={"width":1440,"height":920},reduced_motion="reduce").new_page()
    p.set_default_timeout(30000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=45000)
    try:
        remote="--remote" in sys.argv
        if remote:
            data=p.context.new_page()
            data.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
            data.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
            data.on('pageerror',lambda e: errors.append(str(e)))
            data.goto(url)
            print(data.evaluate("test111.seed()"))
        else:
            selected=p.evaluate("test111.seed()")
            print(selected)
            assert selected['top']==0 and selected['right']==4
        p.evaluate("test111.draft()")
        editor=p.locator('#invoice-editor')
        dialog=p.locator('#invoice-rows93')
        review=p.locator('#invoice-review111')
        editor.locator('[data-rows93]').click()
        expect(dialog.locator('input[type=checkbox]')).to_be_checked()
        accept=dialog.get_by_role('button',name="Übernehmen")
        if not remote:
            field=dialog.locator('textarea')
            status=dialog.locator('[role=status]')
            field.fill('Konzept\t1\t80,00\t7')
            expect(status).to_contain_text("1 Position · 85,60")
            field.fill('Konzept\t1\tStd.\t80,00')
            expect(status).to_contain_text("1 Position · 95,20")
            field.fill(selected["text"])
            expect(dialog.locator('input[type=checkbox]')).to_be_checked()
        expect(accept).to_be_enabled()
        accept.click()
        expect(dialog).to_have_count(0)
        expect(editor.locator('[data-source111]')).to_have_count(2)
        assert p.evaluate("test111.state().items.map(i=>i.source102.link.range)")==["A2:E2","A3:E3"]
        if remote:
            data.evaluate("test111.change('99')")
            data.wait_for_timeout(600)
            entry=editor.locator('[data-source111]').first
            entry.click()
            expect(review.locator('tr[data-changed]')).to_have_count(1)
            print(review.inner_text())
            review.get_by_role('button',name='Änderungen übernehmen').click()
            expect(review).to_have_count(0)
            assert float(p.evaluate("test111.state().items[0].price").replace(",","."))==99
            assert not errors,errors
            print("Remote import passed")
        else:
            editor.locator('[data-rows93]').click()
            expect(accept).to_be_disabled()
            expect(dialog.locator('[role=status]')).to_contain_text("bereits")
            dialog.get_by_role('button',name='Abbrechen').click()
            p.evaluate('test111.select("A2:D2")')
            editor.locator('[data-rows93]').click()
            expect(accept).to_be_disabled()
            expect(dialog.locator('[role=status]')).to_contain_text("bereits")
            dialog.get_by_role('button',name='Abbrechen').click()
            assert p.evaluate("test111.state().items.length")==2
            archive=p.evaluate("test111.archive()")
            p.evaluate("file=>test111.reload(file)",archive)
            p.evaluate("test111.change('85,00')")
            entry=editor.locator('[data-source111]').first
            entry.click()
            expect(review.locator('tr[data-changed]')).to_have_count(1)
            if len(sys.argv)>2:p.screenshot(path=sys.argv[2])
            review.get_by_role('button',name='In Data öffnen').click()
            p.wait_for_function("()=>test111.location()==='A2:E2'")
            p.evaluate("test111.invoice()")
            assert p.evaluate('test111.state().items[0].price').replace(",",".")=="0.02"
            entry.click()
            update=review.get_by_role('button',name='Änderungen übernehmen')
            expect(update).to_be_enabled()
            p.evaluate("test111.change('98,00')")
            update.click()
            expect(review.locator("[role=status]")).to_contain_text("erneut geändert")
            assert p.evaluate('test111.state().items[0].price').replace(",",".")=="0.02"
            update.click()
            expect(review).to_have_count(0)
            assert float(p.evaluate("test111.state().items[0].price").replace(",","."))==98
            reasons=p.evaluate("test111.audit()")
            assert len(reasons)==2 and "-0,01" in reasons[0] and "0,00" in reasons[1],reasons
            p.evaluate("test111.lock();test111.change('120')")
            entry.click()
            expect(review.locator("[role=status]")).to_contain_text("Festgeschrieben")
            expect(update).to_have_count(0)
            assert float(p.evaluate("test111.state().items[0].price").replace(",","."))==98
            assert not errors,errors
            print("Linked import, duplicates, KRECH restore, review, source navigation, conflict, issued snapshot and tax groups passed.")
    finally:
        if errors:print("JS:",errors)
        browser.close()
