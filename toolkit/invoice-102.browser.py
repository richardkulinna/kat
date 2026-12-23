"""Real company/template controls, invoice isolation, audit and PDF round-trip."""
import base64
from pathlib import Path
import sys
import fitz
from playwright.sync_api import sync_playwright,expect

out=Path(sys.argv[2])
out.mkdir(parents=True,exist_ok=True)
src=Path(sys.argv[1]).read_text()
hook="  function paymentEvents(record) { return record.paymentEvents ?? []; }"
assert src.count(hook)==1
src=src.replace(hook,'''window.inv102={
  async open(){await UY.invoice; us("invoice");await load();this.add("companies")},
  add(kind){selectSection(kind);editMaster(kind)},
  list:kind=>available(kind), state:()=>tabs.get(active).form,
  newInvoice(){selectSection("invoices");create()},
  profiles:()=>aE().map(p=>[p.id,p.name,p.headingFont,p.bodyFont,p.colors]),
  async legacy(){
    const t=toolkitInvoiceMasterRecord("templates",{id:"legacy-102",name:"Alt",revision:1,layout:{defaultTaxMode:"small-business",smallBusinessText:"Hinweis aus der Vorlage"}});
    const old={...toolkitInvoiceTemplateForm("studio"),links:{template:t},smallBusiness:true};
    const draft=validateDraftFile(JSON.parse(await toolkitInvoiceDraftFile("Alt",old).text()).form);
    if(!toolkitInvoiceSmallBusinessNotice(draft).includes("Hinweis aus der Vorlage"))throw Error("legacy draft");
    await write(state=>({...state,masterData:{...catalog(state),templates:[...catalog(state).templates,t]}}));
  },
  async pdf(){
    const src=this.state();
    const raw=JSON.parse(await toolkitInvoiceDraftFile("Probe",src).text());
    let form=validateDraftFile(raw.form);
    if(form.items[0].source102.kind!=="data" || !form.smallBusiness)throw Error("lost snapshot");
    Object.assign(form,{issuerAddress:"Beispielstraße 7, 24103 Kiel",recipientName:"Mara Muster",recipientAddress:"Beispielstraße 7, 24103 Kiel",service:"Planung im April 2027",
      due:"2099-12-31",taxNumber:"12/345/67890", recipientType:"private",delivery:"paper"});
    const today=toolkitInvoiceDate();
    const t=toolkitValidateInvoice(form,today);
    if(t.gross!==4)throw Error("wrong tax");
    const issue={number:"K-2027-00017",date:today};
    const sections=toolkitInvoiceSections(form,issue,t);
    const pdf=await toolkitInvoicePdf("Rechnung "+issue.number,sections,{watermarked:false});
    return await new Promise((ok,fail)=>{
      const r=new FileReader(); r.onload=()=>ok(r.result.split(",")[1]); r.onerror=fail; r.readAsDataURL(pdf);
    });
  }
};
'''+hook)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(viewport={"width":1440,"height":920},reduced_motion="reduce")
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    origin="https://tools.kulinna.art/toolkit/studio/"
    p.route("**/*",lambda r:r.fulfill(body=src,content_type='text/html;charset=utf-8') if r.request.url==origin else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(origin)
    p.set_default_timeout(7000)
    p.evaluate("inv102.open()")
    def shot(name):
        p.wait_for_timeout(240)
        p.screenshot(path=out/(name+".png"))
    def save(scope,kind,n):
        scope.get_by_role('button',name='Speichern',exact=True).click()
        p.wait_for_function(f"inv102.list('{kind}').length==={n}")
    try:
        company=p.locator("#invoice-panel-companies")
        company.locator('input[name=name]').fill('Kreativstudio')
        company.locator('select[name=legalForm]').select_option('Einzelunternehmen')
        company.locator('input[name=owner]').fill('Mara Beispiel')
        notice=company.locator('textarea[name=smallBusinessText]')
        expect(notice).to_be_hidden()
        company.locator('select[name=defaultTaxMode]').select_option('small-business')
        expect(notice).to_be_visible()
        text='Steuerbefreiung nach § 19 UStG. Persönlicher Hinweis.'
        notice.fill(text)
        shot("unternehmen")
        save(company,'companies',1)
        p.evaluate("inv102.legacy()")
        p.evaluate("inv102.add('templates')")
        template=p.locator("#invoice-panel-templates")
        assert template.locator('[name=smallBusinessText],[name=defaultTaxMode]').count()==0
        template.locator('[name=name]').fill('Vorlage 102')
        profiles=p.evaluate("inv102.profiles()")
        assert any(f[0]=="builtin-neutral" for f in profiles)
        profile=next(f for f in profiles if f[0]=='builtin-kulinna')
        template.locator('select[name=standard102]').select_option(profile[0])
        expect(template.locator('[name=accent]')).to_have_value(profile[4][0].lower())
        expect(template.locator('[name=pageFill]')).to_have_value(profile[4][7].lower())
        expect(template.locator('[name=textInk]')).to_have_value(profile[4][6].lower())
        template.locator('[name=headerFill]').locator('../..').locator('.invoice-open102').click()
        swatches=template.locator('.invoice-swatches102:visible button')
        assert swatches.count()>=5
        shot("palette")
        selected=swatches.nth(1).get_attribute('title').split(' · ')[-1]
        swatches.nth(1).click()
        expect(template.locator('[name=headerFill]')).to_have_value(selected)
        save(template,'templates',2)
        saved=p.evaluate("inv102.list('templates')[1]")
        assert saved["layout"]["headerFill"]==selected
        assert saved["layout"]["standard"]["id"]==profile[0]
        print('Transferred',saved['layout']['font'],saved['layout']['editorial']['blocks']['title']['font'],flush=True)
        assert not saved['layout'].get('defaultTaxMode')
        p.evaluate('inv102.newInvoice()')
        draft=p.locator('#invoice-editor')
        tax=draft.locator('.tax101 [type=checkbox]')
        expect(tax).to_be_checked()
        note=draft.locator('textarea[data-invoice-field=smallBusinessText]')
        expect(note).to_have_value(text)
        note.fill("Persönliche Änderung")
        tax.uncheck()
        choose=draft.locator('[data-invoice-relation=template]')
        choose.select_option('legacy-102')
        expect(tax).not_to_be_checked()
        choose.select_option(saved["id"])
        expect(tax).not_to_be_checked()
        tax.check()
        expect(note).to_have_value("Persönliche Änderung")
        draft.locator('.tax101 button').click()
        expect(note).to_have_value(text)
        assert p.evaluate("inv102.list('companies')[0].smallBusinessText")==text
        tax.uncheck()
        draft.locator('[data-rows93]').click()
        p.locator('#invoice-rows93 textarea').fill("Konzept\t1,5\t0,01\nUmsetzung\t1,5\t0,01")
        p.locator('#invoice-rows93').get_by_role('button',name='Übernehmen').click()
        check=draft.locator('.invoice-check93')
        check.locator('summary').click()
        expect(check).to_contain_text("0,0150")
        expect(check).to_contain_text("Anteil 0,01")
        expect(check).to_contain_text("Data · Importposition 2")
        draft.locator('[data-invoice-draft-line="1"] [data-toolkit-comment-invoice-column=description]').fill('Korrektur')
        expect(check).to_contain_text("geändert")
        check.scroll_into_view_if_needed()
        shot('rundung')
        tax.check()
        data=base64.b64decode(p.evaluate('inv102.pdf()'))
        target=out/'muster.pdf'
        target.write_bytes(data)
        doc=fitz.open(target)
        alltext=" ".join(" ".join(page.get_text().split()) for page in doc)
        assert 'Korrektur' in alltext and 'Persönlicher Hinweis' in alltext,alltext
        doc[0].get_pixmap().save(out/'muster.png')
        colors={tuple(round(255*x) for x in d["fill"]) for d in doc[0].get_drawings() if d['fill']}
        assert tuple(bytes.fromhex(selected[1:])) in colors,colors
        fonts={font[3].split('-')[0] for font in doc[0].get_fonts()}
        assert {"KulinnaPairPreview","Inter"} <= fonts,fonts
        print("PDF fonts",fonts)
        assert not errors,errors
        print('Company, template and invoice isolation, palette, profile, import and rounding passed')
    except Exception:
        shot("failure")
        print('PAGE ERRORS',errors,flush=True)
        raise
    finally:
        b.close()
