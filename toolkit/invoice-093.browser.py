"""Cent rounding, mixed VAT, corrupted VAT detection and focus recovery."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
src=Path(sys.argv[1]).read_text()
anchor="  function paymentEvents(record) { return record.paymentEvents ?? []; }"
assert src.count(anchor)==1
src=src.replace(anchor,'''window.invoice93=async()=>{
  await UY.invoice;us("invoice");
  const form=Object.assign(toolkitInvoiceTemplateForm("studio"),{smallBusiness:false,items:["19","19","7"].map((rate,i)=>({description:"Test",unit:"Stk.",price:i===2?"10":"0,01",quantity:i===2?"1":"1,5",rate}))});
  const total=toolkitInvoiceTotals(form);
  if(total.net!==1004||total.tax!==71||total.gross!==1075)throw Error("rounding");
  auditInvoice93(form,total);
  total.groups[0].tax++;
  let rejected=false;
  try{auditInvoice93(form,total)}catch{rejected=true}
  if(!rejected)throw Error("VAT");
  create({form,id:""});
};'''+anchor)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path="/usr/bin/chromium")
 p=b.new_page(viewport=dict(width=1366,height=850))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route("**/*",lambda r:r.fulfill(body=src,content_type='text/html; charset=utf-8') if r.request.resource_type=='document' else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.goto("https://tools.kulinna.art/toolkit/studio/")
 p.set_default_timeout(5500)
 p.evaluate("invoice93()")
 review=p.locator(".invoice-check93")
 review.locator("summary").click()
 expect(review).to_contain_text("0,0150")
 review.scroll_into_view_if_needed()
 p.wait_for_timeout(350)
 if len(sys.argv)>2:p.screenshot(path=sys.argv[2])
 target=p.locator('[data-invoice-draft-line="2"] [data-toolkit-comment-invoice-column="price"]').first
 target.fill("")
 review.locator("button").first.click()
 expect(target).to_be_focused()
 assert not errors,errors
 b.close()
