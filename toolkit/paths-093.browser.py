"""Run on the generated HTML with a synthetic dependency graph."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
html=Path(sys.argv[1]).read_text()
k='function data69Open(initial) {'
assert html.count(k)==1
html=html.replace(k,'''window.testPath93=()=>{
 ve.cells.clear();
 ["2","3","=SUM(A1:B1)","=C1*2","=E1","=SUM(A2:A101)"].forEach((v,i)=>ve.cells.set(tr(0,i),v));
 nY(ve);L1(0,3);
 window.trace93=i=>{L1(0,i);data69Open(2)};
 window.position93=()=>Ma(ve.selected.row,ve.selected.column)
};
'''+k)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=1240,height=800))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8') if r.request.resource_type=='document' else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.goto('https://tools.kulinna.art/toolkit/studio/')
 p.wait_for_function('!!window.atExample')
 p.evaluate("window.atExample('data')")
 p.wait_for_selector('#data-scroll:visible')
 p.evaluate("testPath93()")
 p.locator('#data-tab-formulas').click()
 p.locator('#data-explain').click()
 rows=p.locator('.source93')
 expect(rows.first).to_contain_text('C1 · 5')
 rows.first.get_by_text('Weiter').click()
 expect(rows).to_have_count(2)
 if len(sys.argv)>2:p.screenshot(path=sys.argv[2])
 p.locator('.formula-paths93 nav button').first.click()
 rows.first.get_by_text('Weiter').click()
 rows.last.locator('button').first.click()
 assert p.evaluate('position93()')=='B1'
 p.evaluate('trace93(4)')
 expect(rows.first).to_contain_text('Zirkelbezug')
 p.keyboard.press('Escape')
 p.evaluate('trace93(5)')
 expect(rows).to_have_count(20)
 p.get_by_text('Weitere Bezüge').click()
 expect(rows).to_have_count(40)
 assert not errors,errors
 print("Formula path, range, cell jump, cycle and paging OK")
 b.close()
