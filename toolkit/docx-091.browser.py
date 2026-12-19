"""Export via Write, parse OOXML and re-import footnotes. Usage: python docx-091.browser.py HTML OUT_DIR"""
from pathlib import Path
import sys
import zipfile
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

html=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
anchor='setupPresets86();'
assert html.count(anchor)==1
html=html.replace(anchor,anchor+"""
window.sample91=async()=>{
    const paragraph=(text,note)=>({type:"paragraph",content:[{type:"text",text},...(note?[{type:"footnote",attrs:{text:note}}]:[])]});
    const heading=text=>({type:"heading",attrs:{level:1},content:[{type:"text",text}]});
    De.title="Licht und Schatten im Höhlengleichnis";
    De.editor.commands.setContent({type:"doc",content:[
      heading(De.title),
      paragraph("Platon fragt im siebten Buch der Politeia, wie Menschen lernen, ihren eigenen Wahrnehmungen zu misstrauen. Sein Höhlengleichnis beginnt mit einer Gruppe Gefangener. Sie kennen nur die Schatten an der Wand vor ihnen."),
      paragraph("Für die Gefangenen ist die Wand die ganze Welt. Was hinter ihrem Rücken geschieht, können sie weder sehen noch überprüfen. Deshalb halten sie die Umrisse von Gegenständen für die Gegenstände selbst.","Platon, Politeia VII, 514a–515c."),
      {type:"pageBreak"},
      heading("Der Weg ins Freie"),
      paragraph("Als ein Gefangener sich umdreht, blendet ihn das Feuer. Die vertrauten Schatten erkennt er zunächst leichter als die Dinge, die sie werfen. Erst nach und nach gewöhnt er sich an das Licht.","Platon, Politeia VII, 515c–516b.\\nDie Stellenangaben folgen der Stephanus-Zählung."),
      paragraph("Damit erklärt Platon, warum ein neuer Blick auf die Welt zunächst verunsichern kann. Wer bisher nur Schatten gesehen hat, muss erst lernen, wie sie entstehen."),
      {type:"heading",attrs:{level:2},content:[{type:"text",text:"Quelle"}]},
      paragraph("Platon. Politeia. Buch VII, 514a–516b.")
    ]});
    await new Promise(resolve=>setTimeout(resolve,300));
    const blob=await eB(De);
    const link=document.createElement("a");
    link.href=URL.createObjectURL(blob);link.download="sample91.docx";link.click();
    window.print=()=>{};
    det(De);
    const imported=await cet(blob);
    const div=document.createElement('div');div.innerHTML=imported.html;
    return [...div.querySelectorAll("sup[data-note-text]")].map(n=>n.dataset.noteText);
};
""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page(reduced_motion="reduce")
    url="https://tools.kulinna.art/toolkit/studio/"
    page.route("**/*",lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8') if r.request.url.startswith(url) else r.abort())
    page.add_init_script("localStorage.setItem('kulinna-tour-v1','done')")
    page.goto(url+"#app=writer&editor=1")
    page.locator('.writer-document:visible').first.wait_for()
    with page.expect_download() as download:
        notes=page.evaluate("sample91()")
    download.value.save_as(out/"sample91.docx")
    page.pdf(path=out/"sample91.pdf",prefer_css_page_size=True,print_background=True)
    print(notes)
    browser.close()
w="{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
with zipfile.ZipFile(out/"sample91.docx") as archive:
    body=ET.fromstring(archive.read("word/document.xml"))
    refs=[e.get(w+"id") for e in body.iter(w+"footnoteReference")]
    foot=ET.fromstring(archive.read("word/footnotes.xml"))
    items=[e for e in foot if int(e.get(w+"id"))>0]
    assert refs==[e.get(w+"id") for e in items]==['1','2']
    assert all(len(list(e.iter(w+"footnoteRef")))==1 for e in items)
    assert all(e.get(w+"val")=="FootnoteText" for item in items for e in item.iter(w+"pStyle"))
    assert len(notes)==2 and "515c–516b.\nDie Stellenangaben" in notes[1]
