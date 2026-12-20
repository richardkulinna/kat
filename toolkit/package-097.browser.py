"""Cross-runner .kproject UI regression on unmodified HTML, network blocked.

Use --out project.kproject on the source runner, --check project.kproject on
the target, or neither option for both phases in isolated browser contexts.
"""
import argparse
import json
from pathlib import Path
import struct
import sys
import tempfile

from playwright.sync_api import expect, sync_playwright


URL = 'https://tools.kulinna.art/toolkit/studio/'
PROJECT = 'Sternwarte 97'
COPIED = b'<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12"><circle r="4" cx="6" cy="6"/></svg>'
DOC = '<p>Beobachtung</p><a href="../Beleg.ris">Quelle</a>'
SOURCE = 'TY  - BOOK\nTI  - Astronomie im Winter\nER  - \n'
PANE = '#home-projects-pane'
NOTICE = PANE + ' .toolkit-project-feedback'
ACCEPT = 'dialog#pack97 button[data-confirm]'
OPEN = """async name=>new Promise((ok,fail)=>{
   const r=indexedDB.open(name);
   r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);
})"""
SEED = """async ([name,doc,source,sourceProfile])=>{
 const db=await (OPEN)('kulinna-toolkit');
 const tx=db.transaction('documents','readwrite'),rows=tx.objectStore('documents');
 const add=row=>rows.put(row,row.id);
 add({id:'projekt97',kind:'folder',project:true,name,parent:''});
 if(sourceProfile){
   add({id:'ordner97',kind:'folder',name:'Texte',parent:'projekt97'});
   for(const [id,folder,filename,workspace,data,type] of [
       ['text97','ordner97','Abend.html','text',doc,'text/html'],
       ['quelle97','projekt97','Beleg.ris','references',source,'application/x-research-info-systems']])
     add({id,folder,filename,workspace,title:filename.split('.')[0],destination:'library',
          modified:Date.now(),blob:new File([data],filename,{type})});
 }
 await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=()=>fail(tx.error)});
 db.close();
 document.dispatchEvent(new Event('kulinna:archive-changed'));
}""".replace('OPEN',OPEN)
READ = """async name=>{
 const db=await (OPEN)(name);
 const table=name==='kulinna-toolkit'?'documents':'contents';
 const rows=await new Promise((ok,fail)=>{
   const r=db.transaction(table).objectStore(table).getAll();
   r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error);
 });
 db.close();
 return Promise.all(rows.map(async x=>x instanceof Blob ? x.text() :
   [x.id,x.parent,x.folder,x.project,x.name,x.filename,x.workspace,x.blob?await x.blob.text():null]));
}""".replace('OPEN',OPEN)


def workspace(browser, html, source):
    context = browser.new_context(accept_downloads=True, service_workers='block', offline=True,
                                  viewport={'width':1366,'height':850})
    page = context.new_page()
    page.set_default_timeout(20000)
    page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8')
               if r.request.url == URL else r.abort())
    page.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    page.goto(URL,timeout=45000)
    page.wait_for_function('!!window.atExample')
    page.evaluate(SEED,[PROJECT,DOC,SOURCE,source])
    page.click('#at-explorer')
    page.click('#home-tab-projects')
    page.click(PANE+' button[data-project-id=projekt97]')
    return page


def verify_wire(raw):
    assert raw.startswith(b'KPROJECT\x00\x01')
    end = 14 + struct.unpack_from('>I',raw,10)[0]
    directory = json.loads(raw[14:end])
    assert directory['metadata']['name'] == PROJECT
    assert {d['name'] for d in directory['documents']} == {'Abend.html','Beleg.ris'},directory
    assert [r['name'] for r in directory['records']] == ['Mond.svg']
    assert all(x in raw[end:] for x in (COPIED,DOC.encode(),SOURCE.encode()))


def export(browser, html, output):
    p = workspace(browser,html,True)
    with p.expect_file_chooser() as picker:
        p.get_by_role('button',name='Kopie ablegen').click()
    picker.value.set_files(dict(name='Mond.svg',mimeType='image/svg+xml',buffer=COPIED))
    expect(p.locator(NOTICE)).to_contain_text('Kopie abgelegt',timeout=15000)
    p.click('#pack97-export')
    with p.expect_download() as save:
        p.click(ACCEPT)
    result = save.value
    assert result.suggested_filename.endswith('.kproject')
    result.save_as(output)
    p.context.close()
    verify_wire(output.read_bytes())
    print('Offline project export and binary payload OK',flush=True)


def restore(browser, html, path):
    raw = path.read_bytes()
    verify_wire(raw)
    p = workspace(browser,html,False)
    pick = p.locator(PANE+' input[accept=".kproject"]')
    pick.set_input_files(dict(name='defekt.kproject',mimeType='application/octet-stream',
                              buffer=raw[:-1]+bytes([raw[-1]^1])))
    expect(p.locator(NOTICE)).to_contain_text('Prüfsumme',timeout=15000)
    assert not p.locator(ACCEPT).is_visible()
    assert len(p.evaluate(READ,'kulinna-toolkit')) == 1
    pick.set_input_files(str(path))
    p.click(ACCEPT)
    expect(p.locator(PANE+' button[data-project-id]')).to_have_count(2,timeout=15000)
    p.reload(timeout=45000)
    p.wait_for_function('!!window.atExample')
    rows = p.evaluate(READ,'kulinna-toolkit')
    projects = {r[4]:r[0] for r in rows if r[3]}
    assert projects[PROJECT]=='projekt97' and len(projects)==2,projects
    imported = next(x for x in projects.values() if x!='projekt97')
    folder = next(r[0] for r in rows if r[4]=='Texte' and r[1]==imported)
    docs = {r[5]:(r[2],r[6],r[7]) for r in rows if r[5]}
    assert docs == {'Abend.html':(folder,'text',DOC),'Beleg.ris':(imported,'references',SOURCE)},docs
    assert p.evaluate(READ,'kulinna-toolkit-project-files') == [COPIED.decode()]
    p.context.close()
    print('Offline project integrity, conflict, nested paths, source, copy and reload OK',flush=True)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('html',type=Path)
    opt = cli.add_mutually_exclusive_group()
    opt.add_argument('--out',type=Path)
    opt.add_argument('--check',type=Path)
    args = cli.parse_args()
    with tempfile.TemporaryDirectory() as work, sync_playwright() as pw:
        browser = pw.chromium.launch(**({'channel':'msedge'} if sys.platform=='win32'
                                        else {'executable_path':'/usr/bin/chromium'}))
        dest = args.out or args.check or Path(work)/'project.kproject'
        html = args.html.read_bytes()
        if not args.check:
            export(browser,html,dest)
        if not args.out:
            restore(browser,html,dest)
        browser.close()
