"""Append copied Data rows to an existing invoice and verify cancellation."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=1450,height=960))
 p.on('pageerror',lambda e: print(e,flush=True))
 src=Path(sys.argv[1]).read_text().replace('function toolkitInvoiceDraftFile(', """window.openRows93=async()=>{await UY.invoice;await Ls.invoice.openFile(toolkitInvoiceDraftFile('Muster',toolkitInvoiceTemplateForm('service')));us('invoice',{focus:false})};
function toolkitInvoiceDraftFile(""",1)
 p.route("**/*",lambda r:r.fulfill(body=src,content_type="text/html; charset=utf-8") if r.request.resource_type=="document" else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.goto("https://tools.kulinna.art/toolkit/studio/")
 p.wait_for_function('!!window.atExample')
 p.evaluate("window.openRows93()")
 p.set_default_timeout(9000)
 button=p.locator("[data-rows93]:visible").first
 p.wait_for_timeout(1600)
 p.screenshot(path="/tmp/rowsinitial.png")
 button.click()
 dialog=p.locator("#invoice-rows93")
 field=dialog.locator("textarea")
 confirm=dialog.get_by_role("button",name="Übernehmen")
 lines=p.locator(".toolkit-invoice-line:visible")
 count=lines.count()
 field.fill("A\t2\t24,00\nB\t1\tNaN")
 assert confirm.is_disabled()
 dialog.get_by_role("button",name="Abbrechen").click()
 assert count==lines.count()
 button.click()
 field.fill("Leistung\tMenge\tEinheit\tNettopreis\tUSt.\nGestaltung\t2\tStd.\t85,00\t19\nDruck\t15\tStk.\t7,50\t7")
 print(dialog.inner_text())
 p.wait_for_timeout(300)
 if len(sys.argv)>2:p.screenshot(path=sys.argv[2])
 confirm.click()
 assert lines.count()==count+2
 assert lines.last.locator("input").first.input_value()=="Druck"
 b.close()
