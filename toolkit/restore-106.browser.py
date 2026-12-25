"""Import the two public portal samples into an isolated synthetic archive."""
from pathlib import Path
import runpy,sys
from playwright.sync_api import sync_playwright,expect
test=runpy.run_path(str(Path(__file__).with_name('package-097.browser.py')))
out=Path(sys.argv[2])
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=test['workspace'](browser,Path(sys.argv[1]).read_bytes(),False)
    pick=p.locator(test['PANE']+' input[accept=".kproject"]')
    pick.set_input_files(str(out/'sternwarte-defekt.kproject'))
    expect(p.locator(test['NOTICE'])).to_contain_text('Prüfsumme',timeout=15000)
    assert len(p.evaluate(test['READ'],'kulinna-toolkit'))==1
    pick.set_input_files(str(out/'sternwarte-intakt.kproject'))
    p.click(test['ACCEPT'])
    expect(p.locator(test['PANE']+' button[data-project-id]')).to_have_count(2,timeout=15000)
    rows=p.evaluate(test['READ'],'kulinna-toolkit')
    assert any(r[5]=='Besuch.txt' and 'Nordtor' in r[7] for r in rows)
    print("Defekte Datei abgelehnt, Original erhalten, neue Kopie mit Besuch.txt OK")
    browser.close()
