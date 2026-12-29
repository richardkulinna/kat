"""Offline regression for Design rulers, mixed locked selections and export boundaries."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
hook='function Kot(){toolkitWriter'
assert source.count(hook)==1
source=source.replace(hook,r'''
window.layout113={
  run(){
    const layers=[[140,100],[300,100],[190,260]].map(([x,y],i)=>Qm({
      type:"rectangle",id:"a"+i,x,y,width:60,height:60,visible:true,locked:i===0,
      group:i===2?"":"g",fill:"#fa126c",title:"Rechteck "+i,opacity:100
    }));
    ec({...Re.document,width:600,height:520,alignSnap:true,gridSnap:false,layers},["a0","a1"]);
  },
  point(x,y){const p=new DOMPoint(x,y).matrixTransform(ti.getScreenCTM());return [p.x,p.y]},
  layers(){return Re.document.layers},
  actions(){
    const locked=JSON.stringify(Re.document.layers[0]);
    Re.selected=["a0","a1","a2"];
    const check=()=>{if(JSON.stringify(Re.document.layers[0])!==locked)throw Error("locked layer changed")};
    $ye(true);check();
    if(!Re.document.layers[1].group||Re.document.layers[1].group!==Re.document.layers[2].group)throw Error("group");
    $ye(false);check();xnn("left");check();
    const duplicate=toolkitDuplicateDesignSelection();
    if(duplicate.ids.length!==2)throw Error("key duplicate");
    oY();check();
    if(Re.document.layers.length!==5)throw Error("menu duplicate");
    Re.selected=["a0","a1","a2"];Jye();check();
    if(Re.document.layers.length!==3)throw Error("delete");
    Re.selected=["a0"];oY();
    if(Re.document.layers.length!==3||toolkitDuplicateDesignSelection())throw Error("locked-only duplicate");
  },
  async clipping(){
    const layers=[{}, {x:575}, {y:505,text:"mehr\nZeilen"}, {x:575,visible:false}, {x:575,opacity:0},
      {y:0,rotation:90},{x:590,locked:true}].map((props,i)=>Qm({type:"text",x:15,y:60,width:130,height:80,
        font:"Arial",size:26,id:"t"+i,visible:true,text:"Literatur",title:"Probe "+i,opacity:100,...props}));
    const page={...Re.document,width:600,height:520,layers};
    if(!await checkText113({...page,layers:[layers[0]]}))throw Error("unexpected warning");
    const result=(await clipped113(page)).map(layer=>layer.id);
    ec(page,[]);
    return result;
  },
  export(){void _st("export","svg")}
};
'''+hook,1)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={"width":1440,"height":920},reduced_motion="reduce")
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    url='https://tools.kulinna.art/toolkit/studio/'
    p.route("**/*",lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url.startswith(url) else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url,timeout=45000)
    try:
        p.evaluate('window.atExample("design")')
        p.wait_for_timeout(650)
        p.evaluate("layout113.run()")
        p.wait_for_timeout(1200)
        p.mouse.move(*p.evaluate("layout113.point(330,130)"))
        p.mouse.down()
        p.mouse.move(*p.evaluate("layout113.point(360,130)"),steps=5)
        labels=p.locator('.design-gaps113 text:not([visibility])').all_text_contents()
        print('gap',labels,flush=True)
        assert any(abs(float(label[:-3].replace(',','.'))-130)<2 for label in labels)
        if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'-gap.png')
        p.mouse.up()
        expect(p.locator('.design-gaps113')).to_have_count(0)
        layers=p.evaluate("layout113.layers()")
        assert layers[0]['x']==140 and abs(layers[1]['x']-330)<2, layers[:2]
        p.evaluate("layout113.actions()")
        result=p.evaluate("layout113.clipping()")
        print('clipped',result,flush=True)
        assert result==['t1','t2','t5','t6']
        for cancel in (True,False):
            p.evaluate('layout113.export()')
            p.locator('.toolkit-export-dialog select[name=format]').select_option('svg')
            p.locator('.toolkit-export-dialog button[type=submit]').click()
            dialog=p.get_by_role('dialog',name="Text außerhalb der Ausgabe")
            expect(dialog).to_be_visible()
            if cancel:
                if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'-text.png')
                dialog.get_by_role("button",name="Abbrechen").click()
                expect(dialog).to_have_count(0)
                p.wait_for_timeout(150)
            else:
                with p.expect_download() as download:
                    dialog.get_by_role('button',name="Trotzdem exportieren").click()
                assert download.value.suggested_filename.endswith(".svg")
                assert 'Literatur' in download.value.path().read_text()
        assert not errors,errors[:2]
        print('Design 113 passed')
    except Exception:
        print(errors[:3],p.locator("dialog[open]").all_text_contents()[:1])
        p.screenshot(path="/tmp/layout113failed.png")
        raise
    finally:
        browser.close()
