"""Offline regression for PDF alignment, anchored navigation, dismissal and narrow windows."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect

src=Path(sys.argv[1]).read_text()
anchor="function wct({goHome:t,view,restore}){"
assert src.count(anchor)==1
src=src.replace(anchor, """
window.compareTest=async()=>{
  await UY.pdf;
  for(const n of [1,0]){
    const source=await $o.create();
    for(const text of n?["Anfang","Zusatz","Mitte","Ende"]:["Anfang","Mitte","Ende"]){
      const page=source.addPage([600,800]);
      page.drawText(text,{x:40,y:740,size:20});
      if(text===(n?"Zusatz":"Anfang"))page.drawText("Fussnote zum Westtor",{x:40,y:70,size:16});
      page.drawText("Gemeinsamer Absatz",{x:40,y:n?250:520,size:20});
    }
    for (const degrees of [0,90,180,270]){
      const page=source.addPage([600,800]);
      page.setRotation({type:"degrees",angle:degrees});
      page.drawText("Kontrolle "+degrees,{x:56,y:540,size:22});
      page.drawText("Andere Zeile",{x:56,y:476,size:20});
    }
    await Ls.pdf.openFile(new File([await source.save()],"Fassung"+n+".pdf",{type:"application/pdf"}));
  }
  us("pdf",{focus:false});
};
"""+anchor)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(viewport={"width":1366,"height":820})
    page.set_default_timeout(22000)
    expect.set_options(timeout=18000)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    url="https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*",lambda route:route.fulfill(body=src,content_type="text/html; charset=utf-8")
               if route.request.url==url else route.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    page.evaluate("compareTest()")
    page.wait_for_selector('[data-pdf77="0"] .textLayer span[role=presentation]')
    button=page.locator("#compare110")
    if not button.is_visible(): page.locator("#pdf-tab-view").click()
    button.click()
    dialog=page.locator("#pdf-compare110")
    dialog.locator("[data-tabs] button").first.click()
    expect(dialog.locator("canvas")).to_have_count(2)
    pairs=dialog.locator("[data-pairs]")
    expect(pairs.locator("option")).to_have_count(8)
    for i,angle in enumerate([0,90,180,270],4):
        pairs.select_option(str(i))
        expect(dialog.locator("canvas")).to_have_count(2)
        dialog.locator("[data-line]").select_option(label="Kontrolle "+str(angle))
        expect(dialog.locator("mark")).to_have_count(2)
        for paper in dialog.locator(".compare110-paper").all():
            # Compare projected selection against rasterized ink, not the geometry code.
            result=paper.evaluate("""(p)=>{
              const c=p.querySelector("canvas"), m=p.querySelector("mark").getBoundingClientRect();
              const r=c.getBoundingClientRect();
              const x=Math.round((m.x-r.x)*c.width/r.width), y=Math.round((m.y-r.y)*c.height/r.height);
              const w=Math.round(m.width*c.width/r.width), h=Math.round(m.height*c.height/r.height);
              const pixels=c.getContext("2d").getImageData(x,y,w,h).data;
              let first=Infinity,last=-Infinity;
              for(let j=0;j<w*h;j++)if(pixels[4*j]<120) {
                const advance=w>h?j%w:Math.floor(j/w);
                first=Math.min(first,advance);last=Math.max(last,advance);
              }
              return [w,h,(last-first)/Math.max(w,h)];
            }""")
            w,h,coverage=result
            assert (w<h)==(angle in (90,270)) and coverage>.8,(angle,result)
        dialog.locator("[data-line]").select_option(label="Andere Zeile")
        target=dialog.locator(".compare110-paper").first
        pos=target.evaluate("""p=>{
          const r=p.querySelector("mark").getBoundingClientRect(),t=p.getBoundingClientRect();
          return {x:r.x+r.width/2-t.x,y:r.y+r.height/2-t.y};
        }""")
        dialog.locator("[data-line]").select_option(value="")
        target.click(position=pos)
        assert dialog.locator("[data-line]").evaluate("el=>el.selectedOptions[0].textContent")=="Andere Zeile"
    pairs.select_option("0")
    expect(dialog.locator("canvas")).to_have_count(2)
    dialog.locator("[data-line]").select_option(label="Fussnote zum Westtor")
    dialog.locator("[data-switch]").click()
    expect(pairs).to_have_value("1")
    dialog.locator("[data-switch]").click()
    expect(pairs).to_have_value("0")
    dialog.locator("[data-next]").click()
    expect(dialog.locator("[data-hint]")).to_contain_text("Eingefügte")
    expect(dialog.locator("canvas")).to_have_count(1)
    dialog.locator("[data-next]").click()
    expect(dialog.locator("canvas")).to_have_count(2)
    assert pairs.evaluate("el=>el.selectedOptions[0].textContent")=="A 2  /  B 3"
    dialog.locator("[data-line]").select_option(label="Gemeinsamer Absatz")
    expect(dialog.locator("mark")).to_have_count(2)
    dialog.locator("[data-switch]").click()
    expect(dialog).to_have_attribute("data-side","1")
    assert dialog.locator("[data-line]").evaluate("el=>el.selectedOptions[0].textContent")=="Gemeinsamer Absatz"
    dialog.locator("[data-scale]").select_option("2")
    expect(dialog.locator("canvas")).to_have_count(2)
    expect(dialog.locator("mark")).to_have_count(2)
    if len(sys.argv)>2:page.screenshot(path=sys.argv[2]+".png")
    page.set_viewport_size({"width":320,"height":740})
    dialog.locator("[data-switch]").click()
    expect(dialog).to_have_attribute("data-side","0")
    expect(dialog.locator("mark:visible")).to_have_count(1)
    assert dialog.evaluate("el=>el.scrollWidth<=el.clientWidth+1")
    if len(sys.argv)>2:page.screenshot(path=sys.argv[2]+"-320.png")
    page.keyboard.press("Escape")
    expect(dialog).to_be_hidden()
    assert not errors,errors
    browser.close()
    print("Synchronized comparison, insertion, 0/90/180/270° text anchors, zoom, 320px and keyboard passed.")
