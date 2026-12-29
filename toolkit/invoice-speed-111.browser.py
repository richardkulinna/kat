"""Offline time to the first painted A4 page of a 100-line draft. No customer data."""
import argparse
import json
from pathlib import Path
from statistics import median
from playwright.sync_api import sync_playwright

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('html', type=Path)
cli.add_argument('--rounds', type=int, default=3)
cli.add_argument('--shot', type=Path)
args = cli.parse_args()
source = args.html.read_text()
marker = '  function paymentEvents(record) { return record.paymentEvents ?? []; }'
assert source.count(marker) == 1
source = source.replace(marker, r'''
window.invoiceSpeed111 = {
  async prepare() {
    await UY.invoice;
    us("invoice");
    await load();
    selectSection("invoices");
    const form = {...defaultForm(), ...toolkitInvoiceDraftExamples, due:"2027-01-31",
      items:Array.from({length:100}, (_,i)=>({
        description:"Modul "+(i+1)+" – "+["Konzept und Skript","Fotobearbeitung","Layout und Korrektur","Bildauswahl"][i%4],
        quantity:String(i%5+1), unit:"Std.", price:i%2?"84,50":"90,00", rate:"19"
      }))};
    let supports100=true;
    try{validateDraftFile(form)}catch{supports100=false}
    let rejected101=false;
    try{validateDraftFile({...form,items:[...form.items,form.items[0]]})}catch{rejected101=true}
    this.form=form;
    return {supports100,rejected101};
  },
  async run(index) {
    const frame = ()=>new Promise(requestAnimationFrame);
    const form=structuredClone(this.form);
    form.issuerName="Studio Beispiel "+index;
    const file=toolkitInvoiceDraftFile("Beispiel "+index, form);
    await frame();
    const start=performance.now();
    if(!await openFile(file)) throw Error('Draft open failed');
    const opened=performance.now();
    const paper=editor.querySelector(".invoice-editorial-paper");
    const waitFor=async ok=>{
      while(!ok()) {
        if(performance.now()-start>20000)throw Error('Missing invoice content: '+editor.innerText.slice(0,200));
        await frame();
      }
    };
    await waitFor(()=>paper?.textContent.includes("Modul 1 ")&&paper.textContent.includes(form.issuerName));
    const box=paper.getBoundingClientRect();
    if(!box.width||!box.height||box.bottom<=0||box.top>=innerHeight||box.left>=innerWidth)throw Error("Page off screen");
    await frame();
    const painted=performance.now();
    await waitFor(()=>[...editor.querySelectorAll(".invoice-editorial-paper")].some(n=>n.textContent.includes("Modul 100 ")));
    const finished=performance.now();
    const fields=editor.querySelectorAll('[data-toolkit-comment-invoice-column="description"]');
    const pages=[...editor.querySelectorAll(".invoice-editorial-paper")].map(n=>n.textContent).join(" ");
    if(fields.length!==100 || form.items.some((item,i)=>fields[i].value!==item.description || !pages.includes("Modul "+(i+1)+" ")))
      throw Error("Incomplete draft or preview");
    return {dom:Math.round(opened-start), first:Math.round(painted-start), last:Math.round(finished-start),
      pages:editor.querySelectorAll('.invoice-editorial-paper').length};
  }
};
'''+marker)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1440,'height':920}, reduced_motion='reduce')
    p.route('**/*',lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(url)
    flags=p.evaluate('invoiceSpeed111.prepare()')
    print(flags,flush=True)
    if 'form.items.length > 50 ||' in source:
        assert not flags['supports100']
        print("Baseline rejects 100-line draft. No valid first page timing.")
        browser.close()
        raise SystemExit(0)
    assert flags == {'supports100':True,'rejected101':True}
    values=[]
    for i in range(args.rounds):
        result=p.evaluate('i=>invoiceSpeed111.run(i)',i)
        print(json.dumps(result),flush=True)
        assert result['pages']>1
        values.append(result['first'])
        if args.shot and i==0:
            p.screenshot(path=args.shot)
    print('Median time to visible first page (ms)',median(values),flush=True)
    last=p.locator('[data-toolkit-comment-invoice-column="description"]').last
    last.focus()
    last.fill('Abschlusskorrektur')
    p.wait_for_function("""()=>[...document.querySelectorAll('#invoice-editor .invoice-editorial-paper')]
        .some(n=>n.textContent.includes('Abschlusskorrektur'))""")
    assert not errors,errors[:3]
    browser.close()
