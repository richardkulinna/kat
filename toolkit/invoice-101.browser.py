"""Invoice editing, seller details, draft persistence and PDF interoperability."""
from pathlib import Path
import json
import re
import sys
import base64

import fitz
from pypdf import PdfReader
from playwright.sync_api import sync_playwright,expect

out=Path(sys.argv[2]) if len(sys.argv)>2 else Path("/tmp/invoice101")
out.mkdir(parents=True,exist_ok=True)
src=Path(sys.argv[1]).read_text()
a="  function paymentEvents(record) { return record.paymentEvents ?? []; }"
assert src.count(a)==1
src=src.replace(a,'''window.test101={
  async open(){
    await UY.invoice;us("invoice");
    const company=toolkitInvoiceMasterRecord("companies",{id:"issuer-101",revision:1,legalForm:"GmbH",
      name:"Atelier Test",seat:"Kiel",owner:"Mina Beispiel",registry:"Amtsgericht Kiel, HRB 12345",street:"Teststraße",number:"1",postalCode:"24103",city:"Kiel",country:"Deutschland",taxNumber:"12/345/67890"});
    if(toolkitInvoiceJoinName({...company,name:"Atelier Test GmbH"})!=="Atelier Test GmbH")throw Error("repeated legal form");
    const form=Object.assign(toolkitInvoiceTemplateForm("studio"),{
      links:{company}, issuerName:toolkitInvoiceJoinName(company),issuerAddress:toolkitInvoiceAddress(company),
      recipientName:"Mara Muster",recipientAddress:"Beispielstraße 7, 24103 Kiel",service:"Planung im April 2027",
      due:"2099-12-31", taxNumber:company.taxNumber, recipientType:"private",delivery:"paper",
      smallBusiness:false,items:[{description:"Beratung",unit:"Std.",quantity:"4",price:"90",rate:"19"}]});
    create({form,id:""});
  },
  state:()=>tabs.get(active).form,
  master(kind){selectSection(kind);editMaster(kind)},
  async pdf({regular=false,custom=false,plain=false}={}){
    const src=this.state();
    const raw=JSON.parse(await toolkitInvoiceDraftFile("Probe",src).text());
    let form=validateDraftFile(raw.form);
    if(form.invoiceType!=="Abschlagsrechnung" || !form.smallBusiness)throw Error("draft");
    const today=toolkitInvoiceDate();
    const invalid=structuredClone(form);
    invalid.links.company.registry="";
    if(!legalChecks101(invalid).find(e=>e.key==="registry"))throw Error("company checks");
    if(!legalChecks101({...form,delivery:"xrechnung"}).length)throw Error("special case");
    if(regular){
      form.smallBusiness=false;
      form.items[0].rate="19";
      form.invoiceType="Rechnung";
    }
    if(plain){
      form.smallBusiness=true;
      form.invoiceType="";
      form.links={};
      form.issuerName="Mina Beispiel";
      form.taxNumber="DE123456789EX";
    }
    form.invoiceLayout=toolkitInvoiceDefaultEditorialLayout({headerFill:"#0055aa",pageFill:"#effaff",textInk:"#112233"});
    const t=toolkitValidateInvoice(form,today);
    if(t.gross!==(regular?42840:36000))throw Error("gross");
    const issue={number:"K-2027-00017",date:today};
    const sections=toolkitInvoiceSections(form,issue,t);
    const pdf=await toolkitInvoicePdf(subject101(form)+" "+issue.number,sections,{watermarked:false});
    return btoa(String.fromCharCode(...new Uint8Array(await pdf.arrayBuffer())));
  }
};
'''+a)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(viewport={"width":1440,"height":920},reduced_motion="reduce")
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    origin="https://tools.kulinna.art/toolkit/studio/"
    p.route("**/*",lambda r:r.fulfill(body=src,content_type='text/html;charset=utf-8') if r.request.url==origin else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(origin)
    p.set_default_timeout(8000)
    p.evaluate("test101.open()")
    def shot(name):
        p.wait_for_timeout(340)
        p.screenshot(path=out/(name+".png"))
    def pdf(name,**flags):
        data=base64.b64decode(p.evaluate("o=>test101.pdf(o)",flags))
        target=out/(name+".pdf")
        target.write_bytes(data)
        doc=fitz.open(target)
        assert len(doc)==1
        page=doc[0]
        page.get_pixmap().save(out/(name+".png"))
        reads=[page.get_text(),PdfReader(target).pages[0].extract_text()]
        for raw in reads:
            text=" ".join(raw.split())
            for value in ["K-2027-00017","Mara Muster","24103 Kiel","Beratung","360,00","Leistungsdatum","Rechnungsdatum"]:
                assert value in text,(value,text)
            if flags.get("plain"):
                assert "DE123456789EX" in text
            else:
                for value in ["Atelier Test GmbH","Sitz: Kiel","HRB 12345","Mina Beispiel","12/345/67890"]:
                    assert value in text,(value,text)
            if flags.get('regular'):
                assert "428,40" in text and "68,40" in text and "§ 19" not in text
            else:
                assert "USt. auf" not in text and "19 %" not in text and "§ 19" in text
                if not flags.get('plain'):assert "Abschlagsrechnung" in text
                assert ("Eigener Hinweis" in text)==bool(flags.get('custom'))
        colors={tuple(round(255*x) for x in d["fill"]) for d in page.get_drawings() if d['fill']}
        assert {(239,250,255),(0,85,170)}<=colors,colors
        print(name,"PDF verified by pypdf and MuPDF")
    scope=p.locator('#invoice-editor')
    scope.locator('[data-invoice-field="due"]').fill("2099-12-31")
    scope.locator('[data-invoice-field="invoiceType"]').fill("Abschlagsrechnung")
    shot("draft")
    scope.locator("[data-invoice-tax-rate]").select_option("0")
    scope.locator("[data-tax-reason101]").select_option("small")
    notice=scope.locator('[data-invoice-field="smallBusinessText"]')
    expect(notice).to_have_value("Gemäß § 19 Abs. 1 UStG gilt die Steuerbefreiung für Kleinunternehmer. Umsatzsteuer wird nicht ausgewiesen.")
    shot("exempt")
    pdf("small")
    pdf("plain",plain=True)
    notice.fill("Eigener Hinweis zur Steuerbefreiung für Kleinunternehmer nach § 19 UStG.")
    pdf("custom",custom=True)
    pdf("regular",regular=True)
    p.set_viewport_size({"width":390,"height":800})
    shot('mobile')
    p.set_viewport_size({"width":1440,"height":920})
    p.evaluate("test101.master('companies')")
    company=p.locator("#invoice-panel-companies")
    company.locator('select[name=legalForm]').select_option('UG (haftungsbeschränkt)')
    expect(company.locator('select[name=legalForm]')).to_have_value('UG (haftungsbeschränkt)')
    shot("company")
    p.evaluate("test101.master('templates')")
    template=p.locator("#invoice-panel-templates")
    for key,value in [('headerFill','#0055aa'),('pageFill','#effaff'),('textInk','#112233')]:
        template.locator('input[name="'+key+'"]').evaluate('(node,value)=>{node.value=value;node.dispatchEvent(new Event("input",{bubbles:true}));node.dispatchEvent(new Event("change",{bubbles:true}))}',value)
    expect(template.locator('rect[fill="#0055aa"]').first).to_be_attached()
    expect(template.locator('rect[fill="#effaff"]').first).to_be_attached()
    shot("templates")
    assert not errors,errors
    print("Invoice type, 0% reason, company selection and template palette OK.")
    b.close()
