"""Flow to isolated Code, selective return, conflicts, no side effects on abort."""
from pathlib import Path
import runpy,sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
if "function suggest126(" not in source:
    i=source.index('id="team-standards"')
    source="".join(runpy.run_path(str(Path(__file__).with_name('patch-v126-suggest.py')))["apply"](source[:i],source[i:]))
anchor='function Kot(){toolkitWriter'
assert source.count(anchor)==1
source=source.replace(anchor,r'''
window.qa126={
 flow:()=>toolkitHub70.open("flow"),
 close:()=>toolkitHub70.close(),
 code:()=>zn.state.doc.toString(),
 docs:()=>wi.map(session=>[session.id,session.name,session.dirty,session.state.doc.length]),
 conflict:()=>zn.dispatch({changes:{from:0,insert:"Parallel · "}}),
 random(){
    let seed=1;
    const random=n=>{seed=seed*16807%2147483647;return seed%n};
    const text=()=>Array.from({length:random(15)},()=>['Hallo','📚','x','é','  ','','x','yy','ß'][random(9)]).join('\n');
    for(let i=0;i<2000;i++){
      const before=lines126(text()),after=lines126(text());
      const hunks=hunks126(before.text,after.text);
      for(const picked of [hunks,hunks.filter(()=>random(2))]){
        const merged=combine126(before,after.text,picked);
        const expected=[...before.text];
        for(const h of [...picked].reverse())expected.splice(h.a,h.b-h.a,...after.text.slice(h.c,h.d));
        if(merged.text!==expected.join('\n')||picked===hunks&&merged.text!==after.raw)throw Error('Incorrect line merge');
      }
    }
    const sorted=hunks126(["z","w","z","y"],["w","y","z","z"]);
    if(sorted.length!==1||!sorted[0].moved)throw Error('Split duplicate move');
    for(let n=0;n<1000;n++){
      const raw=lines126(text()),ordered=[...raw.text].sort();
      for(const h of hunks126(raw.text,ordered)){
        const part=lines126(combine126(raw,ordered,[h]).text);
        if(JSON.stringify(part.text.sort())!==JSON.stringify(ordered))throw Error('Line lost in partial sort');
      }
    }
    const before=lines126("Eins\r\nZwei\nDrei\r\n"),after=lines126("A\nZwei\nDrei\n");
    if(combine126(before,after.text,hunks126(before.text,after.text)).text!=="A\r\nZwei\nDrei\r\n")throw Error("EOL");
 }
};
'''+anchor)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport=dict(width=1366,height=850),reduced_motion="reduce")
    errors=[]
    p.on('pageerror',lambda e: errors.append(e.stack))
    p.route('**/*',lambda r:r.fulfill(body=source,content_type='text/html;charset=utf-8') if r.request.url.startswith(url) else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url+'#app=text&editor=1',timeout=90000)
    p.set_default_timeout(5500)
    d=p.locator('#suggest126')
    flow=p.locator('.kt-flow73')
    edit=d.locator('.cm-content')
    apply=d.locator('[data-apply]')
    changes=d.locator('[data-hunk]')
    src=p.locator('#text-workspace .cm-content:visible').first
    def field(name):return flow.locator('[name="'+name+'"]')
    def button(name):return flow.locator('[data-flow="'+name+'"]')
    def write(editor,text):
        editor.focus()
        p.keyboard.press('Control+a')
        if text:p.keyboard.insert_text(text)
        else:p.keyboard.press('Backspace')
    def shot(name):
        p.wait_for_timeout(170)
        p.screenshot(path=out/(name+'.png'))
    def preview():
        field('read').check()
        button('preview').click()
        expect(field('output')).to_be_visible()
    def open_editor():
        button('code126').click()
        expect(edit).to_be_visible()
    def paste(text):
        field('text').fill(text)
        preview()
        open_editor()
    try:
        p.evaluate('qa126.random()')
        before='  März 🌗  \nUnverändert\n\tJuli\t\nEnde'
        write(src,before)
        p.wait_for_timeout(300)
        original=p.evaluate('qa126.docs()')
        p.evaluate('qa126.flow()')
        field('source').select_option('code126')
        preview()
        shot('flow')
        open_editor()
        expect(changes).to_have_count(2)
        changes.first.check()
        shot('code')
        write(edit,'Verwerfen')
        p.keyboard.press('Escape')
        expect(d).to_have_count(0)
        assert p.evaluate('qa126.code()')==before and p.evaluate('qa126.docs()')==original
        assert field('output').input_value()=='März 🌗\nUnverändert\nJuli\nEnde'
        open_editor()
        write(edit,'April 😀\nUnverändert\nJuli\nEnde')
        expect(d.locator('[data-list]')).to_contain_text('April')
        changes.first.check()
        apply.click()
        expect(d).to_have_count(0)
        assert p.evaluate('qa126.code()')=='April 😀\nUnverändert\n\tJuli\t\nEnde'
        p.evaluate('qa126.close()')
        src.focus();p.keyboard.press('Control+z')
        assert p.evaluate('qa126.code()')==before
        print('Code editor, partial commit, cancel, undo and 2,000 diff pairs passed',flush=True)
        p.evaluate('qa126.flow()')
        field('source').select_option('code126')
        preview();open_editor()
        changes.first.check()
        p.evaluate('qa126.conflict()')
        apply.click()
        expect(d.locator('[role=status]')).to_contain_text('geändert')
        assert p.evaluate('qa126.code()')=='Parallel · '+before
        d.locator('[data-discard]').click()
        field('source').select_option('paste')
        paste(before)
        changes.last.check()
        apply.click()
        expect(field('text')).to_have_value('  März 🌗  \nUnverändert\nJuli\nEnde')
        expect(button('preview')).to_be_disabled()
        paste('')
        write(edit,'Hallo 🏖️')
        changes.first.check()
        apply.click()
        expect(field('text')).to_have_value('Hallo 🏖️')
        paste('   ')
        changes.first.check()
        apply.click()
        expect(field('text')).to_have_value('')
        print('conflict, partial transfer to Flow, empty text both ways passed',flush=True)
        field('recipe').select_option('2')
        paste('Zink\nAluminium\nKupfer')
        expect(changes).to_have_count(1)
        expect(d.locator('[data-list]')).to_contain_text('Umsortiert')
        d.locator('[data-discard]').click()
        field("source").select_option("files")
        field('files').set_input_files([dict(name='eins.txt',mimeType='text/plain',buffer=b'Hallo'),dict(name='zwei.txt',mimeType='text/plain',buffer=b'A\nB\nC')])
        preview()
        field('result').select_option('1')
        field('write').check()
        open_editor()
        write(edit,'A1\nB\nC3')
        expect(changes).to_have_count(2)
        changes.last.check()
        p.set_viewport_size(dict(width=320,height=700))
        shot('small')
        assert d.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        apply.click()
        expect(field('output')).to_have_value('A\nB\nC3')
        expect(field('write')).not_to_be_checked()
        field('result').select_option('0')
        expect(field('output')).to_have_value('Hallo')
        p.set_viewport_size(dict(width=1366,height=850))
        p.goto(url+'?direct126#app=flow',timeout=90000)
        expect(field('source')).to_be_visible()
        paste('  Text  ')
        write(edit,'Andere Eingabe')
        p.keyboard.press('Control+z')
        expect(edit).to_contain_text('Text')
        d.locator('[data-discard]').click()
        expect(field('text')).to_have_value('  Text  ')
        flow.locator('summary').filter(has_text='Skript und Plugin').click()
        field('script').fill('{"version":1,"name":"Probe","permissions":["input"],"steps":[{"op":"trim"}]}')
        button('check').click()
        preview()
        expect(button('code126')).to_be_hidden()
        print('Flow direct load, draft undo, preview-only permissions passed',flush=True)
        assert not errors,errors[:2]
        print('sorted lines, file batch, 320px and grants passed',flush=True)
    finally:
        if errors:print(errors[:2],flush=True)
        shot('end')
        browser.close()
