"""Offline focal-point regression with an independent PNG reader and SVG checks."""
from pathlib import Path
import sys
import xml.etree.ElementTree as ET
from PIL import Image
from playwright.sync_api import sync_playwright,expect

src=Path(sys.argv[1]).read_text()
anchor="function wct({goHome:t,view,restore}){"
assert src.count(anchor)==1
src=src.replace(anchor,r"""
window.cropTest={
  create(){
    us("design");
    Ust(Y6({width:1200,height:800,background:"#101020",title:"Farbfelder",layers:[
      {type:"rectangle",x:0,y:0,width:400,height:800,fill:"#de3050"},
      {type:"rectangle",x:400,y:0,width:400,height:800,fill:"#8240b7"},
      {type:"rectangle",x:800,y:0,width:400,height:800,fill:"#00b4ac",locked:true}
    ]}));
  },
  state(){return Jz(Oae(Re.document)).focal113??null},
  other(){const page=Ije(Re.document);return [page.focal113??null,FT(page,Ax(page),0).focal113]},
};
"""+anchor)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(viewport={"width":1440,"height":920},reduced_motion="reduce")
    page.set_default_timeout(30000)
    expect.set_options(timeout=18000)
    errors=[]
    page.on("pageerror",lambda e: (errors.append(str(e)),print(str(e))))
    site="https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*",lambda route:route.fulfill(body=src,content_type="text/html; charset=utf-8") if route.request.url==site else route.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(site)
    page.evaluate("cropTest.create()")
    page.locator("#design-tab-board").click()
    trigger=page.locator("#design-focal113-board")
    trigger.click()
    dlg=page.locator("#focal113")
    source=dlg.locator("[data-source] canvas")
    expect(source).to_be_visible()
    source.click(position={"x":12,"y":50})
    dlg.locator("[data-select=square]").click()
    dlg.locator("[data-x]").press("End")
    assert dlg.locator("[data-x]").input_value()=="100"
    dlg.locator("[data-select=shared]").click()
    dlg.locator("[data-x]").press("Home")
    dlg.locator("[data-y]").press("Home")
    expect(dlg.locator("[data-format=square] [data-origin]")).to_have_text("Eigene Mitte")
    if len(sys.argv)>2:page.screenshot(path=sys.argv[2]+".png")
    for mode,x,y,color in [("portrait",1080,1920,(222,48,80)),("wide",1920,1080,(130,64,183)),("square",1080,1080,(0,180,172))]:
        for extension in ("png","svg"):
            with page.expect_download() as download:
                dlg.locator(f"[data-format={mode}] [data-export={extension}]").click()
            file=download.value.path()
            if extension=="png":
                output=Image.open(file)
                assert output.size==(x,y)
                assert output.getpixel((x//2,y//2))[:3]==color,(mode,output.getpixel((x//2,y//2)))
            else:
                root=ET.parse(file).getroot()
                assert root.get("viewBox")==f"0 0 {x} {y}" and len(root.findall(".//{*}rect"))>=4
            print(mode,extension,download.value.suggested_filename)
    dlg.locator("[data-apply]").click()
    expect(dlg).to_have_count(0)
    saved=page.evaluate("cropTest.state()")
    assert saved["shared"]=={"x":0,"y":0} and saved["square"]["x"]==1,saved
    assert page.evaluate("cropTest.other()")==[None,saved]
    page.locator("#design-tab-file").click()
    page.locator("#design-focal113-file").click()
    dlg.locator("[data-select=square]").click()
    dlg.locator("[data-reset]").click()
    expect(dlg.locator("[data-format=square] [data-origin]")).to_have_text("Gemeinsam")
    page.set_viewport_size({"width":390,"height":844})
    assert dlg.evaluate("d=>d.scrollWidth<=d.clientWidth+1")
    if len(sys.argv)>2:page.screenshot(path=sys.argv[2]+"-390.png")
    page.keyboard.press("Escape")
    dlg.locator("[data-discard]").click()
    assert page.evaluate("cropTest.state()")==saved
    page.keyboard.press("Control+z")
    assert page.evaluate("cropTest.state()") is None
    assert not errors,errors
    browser.close()
    print("Shared and per-format crop, 6 local exports, roundtrip, boards, undo, discard and 390px passed")
