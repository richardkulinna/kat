"""Offline Accessibility Tree and real keyboard routes at 320px and 200% zoom."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import sys
html=Path(sys.argv[1]).read_text()
site="https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--force-renderer-accessibility'])
    p=browser.new_page(viewport=dict(width=320,height=660),reduced_motion="reduce")
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==site else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(site,timeout=90000)
    p.wait_for_selector('#at-explorer')
    p.wait_for_timeout(800)
    def screenshot(label):
        if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'-'+label+'.png')
    visible="""el=>{
      const b=el.getBoundingClientRect();
      return b.left>=-1&&b.right<=innerWidth+1&&b.top>=-1&&b.bottom<=innerHeight+1&&
        el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
    }"""
    try:
        for zoom in (1,2):
            p.evaluate('z=>document.documentElement.style.zoom=z',zoom)
            p.keyboard.press("Control+Shift+P")
            query=p.locator('#command-query')
            expect(query).to_be_focused()
            query.fill("")
            expect(p.locator("#command-option-8")).to_have_count(1)
            p.keyboard.press("Alt+9")
            expect(query).to_have_attribute("aria-activedescendant","command-option-8")
            expect(p.locator('#command-option-8')).to_have_attribute("aria-selected","true")
            p.keyboard.press("PageUp")
            assert query.get_attribute("aria-activedescendant")!="command-option-8"
            query.fill("Bedienung prüfen")
            expect(p.locator("#command-palette .sr117[role=status]")).to_contain_text("Treffer")
            screenshot("search"+str(zoom))
            tree=p.locator("#command-palette").aria_snapshot()
            assert 'Befehle suchen' in tree and 'Bedienung prüfen' in tree and 'Treffer' in tree,tree[:350]
            p.keyboard.press("Shift+F6")
            expect(p.locator('#command-dismiss')).to_be_focused()
            p.wait_for_timeout(180)
            assert p.locator('#command-dismiss').evaluate(visible),p.locator('#command-dismiss').bounding_box()
            p.keyboard.press("F6")
            expect(query).to_be_focused()
            p.keyboard.press("Enter")
            expect(p.locator("#access107")).to_be_visible()
            p.keyboard.press("F6")
            p.wait_for_timeout(180)
            assert p.locator("#access107 footer button").evaluate(visible)
            p.keyboard.press("Escape")
            expect(p.locator("#access107")).to_have_count(0)
            for dialog in ["save-dialog","close-dialog","toolkit-shortcuts","team-standards","grid86","toolkit-sync-import","toolkit-home-privacy","toolkit-diagnostics"]:
                panel=p.locator("#"+dialog)
                panel.evaluate("d=>d.showModal()")
                p.wait_for_timeout(75)
                failures=panel.evaluate("""async(d)=>{
                  const out=[];
                  const box=d.getBoundingClientRect();
                  if(box.width>innerWidth+1||box.height>innerHeight+1)out.push(['dialog',box.width,box.height]);
                  for(const node of d.querySelectorAll('button:not([disabled])')){
                    const rect=node.getBoundingClientRect();
                    if(!rect.width)continue;
                    node.focus();
                    node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
                    const b=node.getBoundingClientRect(),at=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
                    if(!node.contains(at)||b.left<-1||b.right>innerWidth+1||b.top<-1||b.bottom>innerHeight+1)out.push([node.id||node.innerText.slice(0,26),b.x,b.y,b.width,b.height,at?.tagName]);
                  }
                  return out;
                }""")
                if failures:
                    print('fail',zoom,dialog,failures[:3],flush=True)
                    screenshot(dialog+str(zoom))
                assert not failures,(zoom,dialog,failures)
                panel.evaluate("d=>d.close()")
            if 'id="open-practice117"' in html:
                p.keyboard.press("Control+Shift+P")
                p.locator('#command-query').fill('Übungsmodus starten')
                p.keyboard.press("Enter")
                expect(p.locator('#practice117')).to_be_visible()
                for key in ["select","[data-exit]","[data-reset]"]:
                    control=p.locator("#practice117 "+key)
                    control.scroll_into_view_if_needed()
                    assert control.evaluate(visible),(key,control.bounding_box())
                screenshot("practice"+str(zoom))
                p.locator('#practice117 [data-exit]').click()
                expect(p.locator('#practice117')).to_have_count(0)
            print("Done",zoom,flush=True)
        assert not errors,errors[:4]
    except Exception:
        screenshot("failed")
        print(errors[:3],p.evaluate('document.activeElement?.outerHTML.slice(0,225)'))
        raise
    finally:
        browser.close()
