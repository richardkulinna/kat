"""Exercise the always-available palette, tax default and per-draft overrides."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect

out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
source = Path(sys.argv[1]).read_text()
hook = '  function paymentEvents(record) { return record.paymentEvents ?? []; }'
assert source.count(hook) == 1
source = source.replace(hook, '''window.inv105={
  async open(){
    await UY.invoice; us("invoice"); await load();
    const seller=(id,name,defaultTaxMode)=>toolkitInvoiceMasterRecord("companies",{
      id,name,revision:1,defaultTaxMode,smallBusinessText:"Steuerbefreiung nach § 19 UStG. Hinweis aus "+name
    });
    const companies=[seller("seller-105-a","Atelier","small-business"),seller("seller-105-b","Studio","regular")];
    const templates=[toolkitInvoiceMasterRecord("templates",{id:"template-105",name:"Blau",revision:1,
      layout:toolkitInvoiceDefaultEditorialLayout({accent:"#8899aa",headerFill:"#163467",smallBusinessText:"Frühere Vorlage"})})];
    await write(state=>({...state,masterData:{...catalog(state),companies,templates}}));
    selectSection("invoices");create();
  },
  state:()=>tabs.get(active).form,
  company:()=>catalog().companies[0],
  template:()=>catalog().templates[0]
};
'''+hook)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    p = browser.new_page(viewport={"width":1440,"height":920},reduced_motion="reduce")
    errors = []
    p.on('pageerror',lambda e: errors.append(str(e)))
    origin = "https://tools.kulinna.art/toolkit/studio/"
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url==origin else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(origin)
    p.set_default_timeout(6000)
    def shot(name):
        p.wait_for_timeout(230)
        p.screenshot(path=out/(name+'.png'))
    try:
        p.evaluate("inv105.open()")
        editor = p.locator('#invoice-editor')
        tax = editor.locator('.tax101 [type=checkbox]')
        notice = editor.locator('textarea[data-invoice-field=smallBusinessText]')
        company = editor.locator('[data-invoice-relation=company]')
        expect(tax).to_be_checked()
        expect(notice).to_have_value('Steuerbefreiung nach § 19 UStG. Hinweis aus Atelier')
        summary = editor.locator('.invoice-summary105')
        expect(summary).to_be_visible()
        shot('draft')
        notice.fill("Nur für diese Rechnung")
        editor.locator('[data-invoice-relation=template]').select_option('template-105')
        expect(notice).to_have_value('Nur für diese Rechnung')
        expect(tax).to_be_checked()
        summary.click()
        profile = editor.locator('[name=standard102]')
        profile.select_option('builtin-kulinna')
        state = p.evaluate('inv105.state()')
        draft = state['links']['template']['layout']
        assert 'smallBusinessText' not in draft
        assert draft['standard']['id']=='builtin-kulinna'
        assert draft['font']=='Inter'
        assert draft['editorial']['blocks']['title']['font']=='Kulinna Pair Preview'
        assert state['smallBusinessText']=='Nur für diese Rechnung'
        field = editor.locator('[name=headerFill]')
        toggle = field.locator('../..').locator('.invoice-open102')
        toggle.click()
        colors = editor.locator('.invoice-swatches102:visible button')
        assert colors.count()>=8
        expect(toggle.locator('svg')).to_be_visible()
        p.keyboard.press('Escape')
        expect(toggle).to_be_focused()
        toggle.click()
        shot('palette')
        editor.locator('.invoice-swatches102:visible button[title$="#163467"]').click()
        expect(field).to_have_value('#163467')
        assert p.evaluate("inv105.template().layout.accent")=='#8899aa'
        assert p.evaluate("inv105.state().links.template.layout.headerFill")=='#163467'
        assert p.evaluate("inv105.company().smallBusinessText").endswith("Atelier")
        company.select_option("seller-105-b")
        expect(tax).not_to_be_checked()
        expect(notice).to_be_hidden()
        company.select_option("seller-105-a")
        expect(tax).to_be_checked()
        expect(notice).to_have_value('Steuerbefreiung nach § 19 UStG. Hinweis aus Atelier')
        notice.fill('Angepasst')
        reset = editor.locator('.tax101 button')
        expect(reset).to_be_visible()
        reset.click()
        expect(notice).to_have_value('Steuerbefreiung nach § 19 UStG. Hinweis aus Atelier')
        notice.scroll_into_view_if_needed()
        shot('steuer')
        for width in (1120,390,320):
            p.set_viewport_size(dict(width=width,height=850))
            p.evaluate('document.documentElement.dataset.theme="light"')
            profile.scroll_into_view_if_needed()
            expect(profile).to_be_visible()
            toggle.click()
            shot('palette-'+str(width))
            assert editor.locator('.invoice-color102').first.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
            p.keyboard.press("Escape")
        assert not errors,errors
        print("Draft palette, original swatches, company defaults and overrides OK")
    except Exception:
        shot("failure")
        print(errors,flush=True)
        raise
    finally:
        browser.close()
