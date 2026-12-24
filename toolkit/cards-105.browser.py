"""Linked cards, explicit field updates, missing notes and read-only previous output."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

html = Path(sys.argv[1]).read_bytes()
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    ctx = browser.new_context(viewport=dict(width=1366, height=850), reduced_motion="reduce")
    p = ctx.new_page()
    p.set_default_timeout(12000)
    p.set_default_navigation_timeout(40000)
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    origin = "https://cards.test/"
    p.route("**/*", lambda r: r.fulfill(body=html, content_type="text/html; charset=utf-8") if r.request.url == origin else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(origin+"#app=notes")

    def board(name):
        return p.locator('[data-b="'+name+'"]')

    def flow(name):
        return p.locator('.kt-flow73 [name="'+name+'"]')

    def image(name):
        p.wait_for_timeout(120)
        p.screenshot(path=out/(name+".png"))

    def change_note(title, body, repair=False):
        p.evaluate("""([title,text,repair])=>{
            const key='kulinna-notes-v1',item=JSON.parse(localStorage.getItem(key))[0];
            if(repair)item.id=crypto.randomUUID();
            localStorage.setItem(key,JSON.stringify([{...item,title,text}]));
        }""", [title, body, repair])

    p.locator('.nt-body textarea').fill("Kuppel öffnen")
    p.locator('.kt-notes70 input[name=title]').fill("Sternwarte")
    p.click('[data-nt=board]')
    p.wait_for_selector('[data-card]')
    board('edit').click()
    board("title").fill("Mein Plan")
    change_note("Beobachtung", "Kuppel um 20 Uhr öffnen")
    board("compare105").click()
    p.check('[data-take105=body]')
    image("vergleich")
    board("apply105").click()
    assert board("body").input_value() == "Kuppel um 20 Uhr öffnen"
    assert board("title").input_value() == "Mein Plan"
    board("undo").click()
    assert board("body").input_value() == "Kuppel öffnen"
    board("redo").click()
    board("compare105").click()
    p.check('[data-take105=title]')
    change_note("Neuer Plan", "Beobachtung um 21 Uhr")
    board("apply105").click()
    assert board("title").input_value() == "Mein Plan"
    assert board("apply105").is_disabled()
    board("compare105").click()
    change_note("Ersatz", "Ein anderer Text", True)
    board("done").click()
    board("edit").click()
    assert board("note").is_hidden()
    board("compare105").click()
    board("picker105").select_option(index=1)
    image("reparieren")
    board("apply105").click()
    assert board("note").is_visible()
    assert board("body").input_value() == "Kuppel um 20 Uhr öffnen"
    board("step94").click()
    flow("text").wait_for()
    flow("cards94").wait_for()
    assert flow("text").input_value() == "Kuppel um 20 Uhr öffnen"

    def run():
        flow("read").check()
        p.click("[data-flow=preview]")

    run()
    flow("output").wait_for()
    original = flow("output").input_value()
    flow("text").fill("Anderer Ablauf")
    assert flow("oldOutput105").input_value() == original
    assert "lokal bearbeitet" in p.inner_text(".affected105")
    flow("format").select_option("json")
    run()
    p.locator(".flow-status").filter(has_text="Smart Export").wait_for()
    assert flow("oldOutput105").input_value() == original
    assert flow("write").is_hidden()
    assert p.locator("[data-flow=export]").is_disabled()
    image("vorherige-ausgabe")
    flow("format").select_option("txt")
    run()
    flow("output").wait_for()
    assert flow("oldOutput105").is_hidden()
    assert flow("output").input_value() == "Anderer Ablauf"
    other = p.context.new_page()
    other.route("**/*", lambda r: r.fulfill(body=html, content_type="text/html; charset=utf-8") if r.request.url == origin else r.abort())
    other.goto(origin+"#app=boards", timeout=40000)
    other.wait_for_selector("[data-card]")
    other.click("[data-b=edit]")
    other.fill("[data-b=body]", "Mars beobachten")
    other.locator("[data-b=status]").filter(has_text="gespeichert").wait_for()
    other.close()
    run()
    flow("remote105").wait_for()
    assert flow("remote105").input_value() == "Mars beobachten"
    assert flow("oldOutput105").input_value() == "Anderer Ablauf"
    p.click("[data-flow=use105]")
    assert flow("text").input_value() == "Mars beobachten"
    assert not flow("read").is_checked()
    run()
    flow("output").wait_for()
    assert flow("output").input_value() == "Mars beobachten"
    flow("source").select_option("files")
    flow("files").set_input_files([dict(name=n+".txt", mimeType="text/plain", buffer=n.encode()) for n in ["Mars", "Venus"]])
    assert "Mars.txt" in p.inner_text(".affected105") and "Venus.txt" in p.inner_text(".affected105")
    run()
    flow("output").wait_for()
    flow("source").select_option("paste")
    flow("oldFile105").select_option(index=1)
    assert flow("oldOutput105").input_value() == "Venus"
    p.set_viewport_size(dict(width=390, height=780))
    assert p.locator(".kt-flow73").evaluate("n=>n.scrollWidth<=n.clientWidth+1")
    assert not errors, errors
    print("Vergleich, Teilübernahme, Undo, Quellkonflikt, Reparatur, Flow-Rückfall und Dateistapel OK")
    browser.close()
