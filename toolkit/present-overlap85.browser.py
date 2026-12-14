"""Run with python present-overlap85.browser.py kulinna-toolkit.html."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1]).read_text()
# Give the example slide a long transition and two long independent click cues.
anchor = 'O=r(dt("stage"),s,!0),L(O,dt("stage"))'
assert html.count(anchor) == 1
fixture = '''(()=>{
    const slide=Ae[s];
    slide.motion={...slide.motion,transition:"fade",duration:4500};
    slide.objects=slide.objects.map((obj,index)=>({...obj,entrance:{
        preset:index<2?"rise":"none",start:"click",delay:0,order:index,duration:3500
    }}));
    window.testIds=slide.objects.slice(0,2).map(obj=>obj.id);
})(),'''
html = html.replace(anchor, fixture + anchor)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page = browser.new_page(viewport={"width":1366,"height":800}, reduced_motion="no-preference")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    site = "https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*", lambda route: route.fulfill(body=html,content_type="text/html; charset=utf-8") if route.request.url.startswith(site) else route.abort())
    page.add_init_script('if (window===top) localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(site)
    page.evaluate('window.atExample("slides")')
    page.locator("#slides-tab-show").click(timeout=5000)
    page.evaluate('document.querySelector("#slides-show-audience").checked=true')
    with page.expect_popup(timeout=5000) as popup:
        page.locator("#slides-present").click(timeout=5000)
    audience = popup.value
    page.evaluate('''() => {
        window.stage85=document.querySelector("#slides-present-stage");
        window.cues85=testIds.map(id=>stage85.querySelector('[data-id="'+id+'"]'));
        if(cues85.length!==2||!cues85.every(el=>el.hasAttribute("data-cue-hidden")))throw Error("Fixture missing");
        stage85.click();
        window.first85=cues85[0].querySelector(".slide-content").getAnimations()[0];
    }''')
    # Wait for the compositor even under simultaneous capture / compile load.
    def running(expression, threshold):
        page.evaluate("""async () => {
            const anim = """ + expression + """;
            await anim.ready;
            while(anim.currentTime <= """ + str(threshold) + """ && anim.playState === "running")
                await new Promise(requestAnimationFrame);
        }""")
    running("first85", 85)
    page.keyboard.press("ArrowRight")
    running('cues85[1].querySelector(".slide-content").getAnimations()[0]', 0)
    page.evaluate('''() => {
        const second=cues85[1].querySelector(".slide-content").getAnimations()[0];
        if(![first85,second].every(a=>a.playState==="running"&&a.currentTime>a.effect.getTiming().delay))throw Error("Not overlapping");
        if(!(first85.currentTime>second.currentTime))throw Error("First restarted");
    }''')
    audience.evaluate("""() => {
        window.live85=[...document.querySelectorAll(".slide-content")].flatMap(el=>el.getAnimations());
        if(live85.filter(anim=>anim.playState==="running"&&anim.effect.getTiming().duration===3500).length!==2)throw Error("Audience overlap failed");
    }""")
    page.keyboard.press("ArrowLeft")
    audience.evaluate("""() => {
        if(live85.filter(anim=>anim.playState==="running"&&anim.effect.getTiming().duration===3500).length!==1)throw Error("Audience undo failed");
    }""")
    page.evaluate('''() => {
        if(!cues85[1].hasAttribute("data-cue-hidden")||!cues85[0].isConnected||first85.playState!=="running")throw Error("Undo reset slide");
        stage85.click();
        if(cues85[1].hasAttribute("data-cue-hidden"))throw Error("Redo failed");
        return Promise.all([first85.finished,cues85[1].querySelector(".slide-content").getAnimations()[0].finished]).then(([a,b])=>{
            if(a.playState!=="finished"||b.playState!=="finished")throw Error("Cue stopped before completion");
        });
    }''')
    assert not errors, errors
    browser.close()
    print("Present 0.85 overlap, undo and replay passed")
