"""Offline Notes → Boards → Flow → original passage through real hub navigation."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
src=Path(sys.argv[1]).read_text()
site="https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(viewport={"width":1340,"height":840})
    page.set_default_timeout(22000)
    expect.set_options(timeout=16000)
    errors=[]
    page.on("pageerror",lambda e: (errors.append(str(e)),print(str(e))))
    page.route("**/*",lambda route:route.fulfill(body=src,content_type="text/html; charset=utf-8") if route.request.url==site else route.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(site+"#app=notes",timeout=90000)
    body=page.locator(".nt-body textarea")
    intro="Sitzung 🍊\nNicht übertragen\n"
    parts=["Text prüfen","Plan abstimmen","Datei ablegen"]
    block="\n\n".join(parts)
    note=intro+block+"\nPrivater Schluss"
    body.fill(note)
    def select():
        body.evaluate("(el,block)=>{const a=el.value.indexOf(block);el.focus();el.setSelectionRange(a,a+block.length)}",block)
        page.locator("[data-nt=paragraph114]").click()
    def capture(name):
        if len(sys.argv)>2:page.screenshot(path=sys.argv[2]+"-"+name+".png")
    select()
    cards=page.locator("[data-card]")
    expect(cards).to_have_count(3)
    expect(page.locator("[data-order114]")).to_have_count(3)
    cards.first.press("Alt+ArrowDown")
    expect(page.locator("[data-order114='1'] strong")).to_have_text(parts[1])
    capture("board")
    page.locator("[data-b=batch114]").click()
    checks=page.locator("#batch114 [type=checkbox]")
    expect(checks).to_have_count(3)
    checks.last.uncheck()
    capture("selection")
    page.locator("#batch114 [data-next]").click()
    text=page.locator(".kt-flow73 [name=text]")
    expected=parts[1]+"\n"+parts[0]
    expect(text).to_have_value(expected)
    read=page.locator(".kt-flow73 [name=read]")
    expect(read).not_to_be_checked()
    read.check()
    page.locator("[data-flow=preview]").click()
    expect(page.locator(".kt-flow73 [name=output]")).to_have_value(expected)
    print("Approved flow output",expected)
    capture("flow")
    page.locator("[data-flow=back94]").click()
    expect(page.locator("[data-order114]")).to_have_count(2)
    page.locator("[data-order114='1']").press("Enter")
    page.locator("[data-b=note]").click()
    expect(body).to_have_value(note)
    selected="el=>el.value.slice(el.selectionStart,el.selectionEnd)"
    assert body.evaluate(selected)==parts[1]
    capture("note")
    body.fill("Frühere Aufgabe\n"+note)
    select()
    expect(cards).to_have_count(3)
    expect(page.locator("[data-order114]")).to_have_count(3)
    page.locator("[data-order114='1']").press("Enter")
    page.locator("[data-b=note]").click()
    expect(body).to_have_value("Frühere Aufgabe\n"+note)
    assert body.evaluate(selected)==parts[1]
    page.set_viewport_size({"width":390,"height":844})
    select()
    page.locator("[data-b=batch114]").click()
    assert page.locator("#batch114").evaluate("d=>d.scrollWidth<=d.clientWidth+1")
    capture("390")
    page.keyboard.press("Escape")
    expect(page.locator("#batch114")).to_have_count(0)
    expect(cards).to_have_count(3)

    # Re-open through another linked card after duplicating the target paragraph.
    def jump():
        page.locator("[data-order114='1']").press("Enter")
        page.locator("[data-b=note]").click()
    jump()
    extra="\nHinweise 🍊\n"+parts[1]+"\nText prüfen auf Papier"
    body.fill(note+extra)
    select()
    old=page.locator("[data-card]").filter(has_text=parts[1]).first
    old.press("Enter")
    page.locator("[data-b=note]").click()
    choices=page.locator(".noteChoice126")
    expect(choices).to_be_visible()
    expect(choices.locator("b")).to_have_count(2)
    capture("choose")
    choices.locator("button").nth(1).click()
    assert body.evaluate(selected)==parts[1]
    assert body.evaluate("e=>e.selectionStart===e.value.lastIndexOf('Plan abstimmen')")
    assert body.input_value()==note+extra
    assert not errors,errors
    print("Moved paragraphs, duplicate chooser, literal text and Unicode OK")
    browser.close()
