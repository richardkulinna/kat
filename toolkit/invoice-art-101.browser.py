"""Regression test for Design letterhead and draggable pictures on invoice templates."""
from pathlib import Path
import base64
import json
import sys
import fitz
from PIL import Image
from playwright.sync_api import sync_playwright,expect

out=Path(sys.argv[2]) if len(sys.argv)>2 else Path("/tmp/invoice101-art")
out.mkdir(parents=True,exist_ok=True)
src=Path(sys.argv[1]).read_text()
a="  function paymentEvents(record) { return record.paymentEvents ?? []; }"
assert src.count(a)==1
src=src.replace(a,'''window.art101={
  async open(){
    await UY.invoice; us("invoice");
    selectSection("templates");
    editMaster("templates");
  },
  template:()=>available("templates").find(t=>t.name==="Briefpapier mit Bild"),
  async pdf(){
    const template=this.template();
    if(!template.layout.layers101 || !template.layout.editorial.decorations.some(d=>d.type==="picture"))throw Error("Template lost assets");
    const today=toolkitInvoiceDate();
    const draft=Object.assign(toolkitInvoiceTemplateForm("studio"),{
      links:{template},issuerName:"Mina Beispiel",issuerAddress:"Beispielstraße 7, 24103 Kiel",
      recipientName:"Mara Muster",recipientAddress:"Beispielstraße 8, 24103 Kiel",service:"Planung im April 2027",
      due:"2099-12-31", taxNumber:"12/345/67890", recipientType:"private",delivery:"paper",
      smallBusiness:false,items:[{description:"Beratung",unit:"Std.",quantity:"4",price:"90",rate:"19"}]});
    const raw=JSON.parse(await toolkitInvoiceDraftFile("Probe",draft).text());
    const form=validateDraftFile(raw.form);
    const t=toolkitValidateInvoice(form,today);
    const issue={number:"K-2027-00017",date:today};
    const sections=toolkitInvoiceSections(form,issue,t);
    const pdf=await toolkitInvoicePdf(subject101(form)+" "+issue.number,sections,{watermarked:false});
    return await new Promise((ok,fail)=>{
      const r=new FileReader(); r.onload=()=>ok(r.result.split(",")[1]); r.onerror=fail; r.readAsDataURL(pdf);
    });
  }
};
'''+a)
design={"format":"kulinna-design","version":1,"document":{"title":"Briefbogen","width":595,"height":842,
        "layers":[{"type":"rectangle","id":"banner","x":0,"y":0,"width":595,"height":20,"fill":"#0055aa","shapeStyle":"solid"}]}}
paper=out/"Briefbogen.kdesign"
paper.write_text(json.dumps(design))
logo=out/"Bild.png"
Image.new("RGB",(60,30),(255,2,113)).save(logo)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=b.new_page(viewport={"width":1440,"height":920},reduced_motion="reduce")
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    origin="https://tools.kulinna.art/toolkit/studio/"
    p.route("**/*",lambda r:r.fulfill(body=src,content_type='text/html;charset=utf-8') if r.request.url==origin else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(origin)
    p.set_default_timeout(5000)
    p.evaluate("art101.open()")
    scope=p.locator("#invoice-panel-templates")
    def shot(name):
        p.wait_for_timeout(240)
        p.screenshot(path=out/(name+".png"))
    def upload(button,path):
        with p.expect_file_chooser() as pick:
            scope.get_by_role("button",name=button,exact=True).click()
        pick.value.set_files(path)
    try:
        scope.locator('input[name=name]').fill("Briefpapier mit Bild")
        upload("Design als Briefpapier",paper)
        expect(scope.get_by_text(paper.name,exact=True)).to_be_visible()
        expect(scope.locator("svg image").first).to_be_attached()
        shot("letterhead")
        upload("Bild einfügen",logo)
        handle=scope.locator('rect[data-box-key][aria-label=Bild]')
        expect(handle).to_be_visible()
        shot("insert")
        box=handle.bounding_box()
        x,y=box["x"]+box["width"]*.7,box["y"]+box["height"]*.5
        p.mouse.move(x,y)
        p.mouse.down()
        scale=box["width"]/float(handle.get_attribute("width"))
        dx=(230-float(handle.get_attribute("x")))*scale
        dy=(260-float(handle.get_attribute("y")))*scale
        p.mouse.move(x+dx,y+dy,steps=15)
        p.mouse.up()
        shot("move")
        after=handle.bounding_box()
        assert abs(after["x"]-box["x"]-dx)<8 and abs(after["y"]-box["y"]-dy)<8,(box,after)
        scope.get_by_role('button',name='Speichern',exact=True).click()
        p.wait_for_function("()=>Boolean(art101.template())")
        data=base64.b64decode(p.evaluate("art101.pdf()"))
        target=out/"Briefpapier.pdf"
        target.write_bytes(data)
        doc=fitz.open(target)
        page=doc[0]
        page.get_pixmap().save(out/"Briefpapier.png")
        assert "Beratung" in page.get_text()
        # MuPDF can omit translucent images in get_image_info(). Check all XObjects
        # and verify the actual rendered letterhead in the top margin.
        assert sorted((w,h) for _,_,w,h,*_ in page.get_images())==[(1414,2000),(1440,720)]
        fg=next(i for i in page.get_image_info() if i["width"]==1440)
        assert abs(fg["bbox"][0]-230)<8 and abs(fg["bbox"][1]-260)<8
        render=page.get_pixmap()
        assert render.pixel(100,10)[0]<render.pixel(100,10)[2]
        x,y=map(int,fg["bbox"][:2])
        assert render.pixel(x+5,y+5)==(255,2,113)
        assert not errors,errors
        print("Design import, picture placement, template save, draft load and two embedded PDF images verified.")
    except Exception:
        shot("failure")
        print(errors,scope.inner_text()[:1000])
        raise
    finally:
        b.close()
