"""RIS and BibTeX enrichment, protected local corrections and jumping to repeated citations."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect

url = 'https://tools.kulinna.art/toolkit/studio/'
src = Path(sys.argv[1]).read_text()
out = Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
key='trigger.id="refs-audit";'
assert src.count(key)==1
src=src.replace(key,key+"""
    window.ref101={
      all:fa,importBatch:Vq,wait:()=>mye,
      cite(){
        const editor=writeEditor(),src=fa()[0], cite=()=>({type:'citation',attrs:pc({sourceId:src.id,fallback:src.csl,credit:'',locator:''})});
        editor.commands.setContent({type:'doc',content:[
          {type:'paragraph',content:[{type:'text',text:'Einleitung '},cite()]},
          {type:'paragraph',content:[{type:'text',text:'Fazit '},cite()]}]});
      },
      check(){
        const editor=writeEditor(),selected=editor.state.selection;
        return [selected.node?.attrs?.sourceId,selected.from,editor.state.doc.lastChild.type.name];
      },
      checkLookup(){
        const local=fa()[0];
        return enrich101(local,{title:'nicht verwenden','container-title':'Ersetzt',issue:'6'});
      },
      finder(){
        const row=fa()[0], changed={...row.csl,title:"Neuer Titel","container-title":"Neu"};
        const same=keepEdits101(row,changed);
        const other=keepEdits101(row,{...changed,DOI:"10.5555/other"});
        return [same,other,changed];
      }
    };
""")
ris='TY  - JOUR\r\nTI  - Der Sternenhimmel\r\nAU  - Wolff, Nora\r\nPY  - 2022\r\nJO  - Magazin für Sterne\r\nDO  - 10.1234/abc\r\nER  - \r\n'
bib='@article{ST,author={Wolff, Nora},title={Der Sternenhimmel},year={2022},journal={Journal},volume={5},doi={10.1234/ABC}}'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1280,'height':920},reduced_motion="reduce")
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.route('**/*',lambda r:r.fulfill(body=src,content_type='text/html; charset=utf-8') if r.request.url.startswith(url) else r.abort())
    p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
    p.set_default_timeout(14500)
    p.goto(url+'#app=writer&editor=1')
    p.locator('#writer-workspace .ProseMirror:visible').first.wait_for()
    p.evaluate('location.hash="app=references"')
    p.locator('#refs-audit').wait_for()
    def load(name,source):
        p.locator('#refs-import-file').set_input_files({'name':name,'mimeType':'text/plain','buffer':source.encode()})
        p.evaluate('ref101.wait()')
        return p.evaluate('ref101.all()')
    rows=load('journal.ris',ris)
    assert len(rows)==1 and rows[0]['csl']['container-title']=='Magazin für Sterne',rows
    p.locator('#refs-records [data-ref-source]').first.click()
    p.locator('#refs-form [name=title]').fill('Korrigierter Titel')
    if not p.locator('#refs-form [name=container-title]').is_visible():p.locator('#refs-form details.refs-publication summary').click()
    p.locator('#refs-form [name=container-title]').fill('')
    p.locator('#refs-form').evaluate('f=>f.requestSubmit()')
    p.wait_for_function('ref101.all()[0].csl.title==="Korrigierter Titel"')
    rows=load('journal.bib',bib)
    assert len(rows)==1 and rows[0]['csl']['title']=='Korrigierter Titel' and 'container-title' not in rows[0]['csl'] and rows[0]['csl']['volume']=='5',rows
    proposal=p.evaluate("ref101.checkLookup()")
    assert proposal['title']=='Korrigierter Titel' and 'container-title' not in proposal and proposal['issue']=='6',proposal
    same_work, different_work, after=p.evaluate('ref101.finder()')
    assert same_work and not different_work and after['title']=='Korrigierter Titel' and 'container-title' not in after
    def add(data,ext):
        return p.evaluate('([s,e])=>ref101.importBatch(s,e)',[data,ext])
    assert add(bib.replace('10.1234/ABC','10.1234/different'),'bib')['added']==1
    assert add(ris.replace('10.1234/abc','').replace('Der Sternenhimmel','Lange Nächte'),'ris')['added']==1
    matched=add(bib.replace('10.1234/ABC','').replace('Der Sternenhimmel','Lange Nächte').replace('journal={Journal},',''),'bib')
    assert matched['added']==0 and matched['match101']=='Titel, Autor und Jahr',matched
    pair='@article{a,title={Fotometrie},doi={10.8888/b}}\n@article{b,title={Fotometrie},doi={10.8888/b},volume={9}}'
    same=add(pair,'bib')
    assert same['added']==1 and same['restored']==1,same
    p.evaluate('ref101.cite()')
    p.locator('#refs-audit').click()
    panel=p.locator('#sources101')
    expect(panel.locator('li')).to_have_count(4)
    panel.locator('select').select_option('missing')
    expect(panel).to_contain_text('Fotometrie')
    panel.locator('select').select_option('all')
    p.screenshot(path=out/'quellen.png')
    panel.locator('[type=search]').fill('korrigiert')
    expect(panel.locator('li')).to_have_count(1)
    p.set_viewport_size({'width':390,'height':760})
    p.wait_for_timeout(250)
    p.screenshot(path=out/'mobil.png')
    assert panel.evaluate('p=>p.scrollWidth<=p.clientWidth+1')
    p.set_viewport_size({'width':1280,'height':920})
    panel.locator('.citations101 button').nth(1).click()
    p.wait_for_function("document.body.dataset.activeWorkspace==='writer'")
    selection=p.evaluate('ref101.check()')
    assert selection[0]==rows[0]['id'] and selection[1]>14 and selection[2]=='bibliography',selection
    isbn='@book{a,title={Grundlagen},isbn={0-306-40615-2}}\n@book{b,title={Grundlagen},isbn={9780306406157},publisher={Test}}'
    matched=add(isbn,'bib')
    assert matched['added']==1 and matched['match101']=='ISBN',matched
    assert not errors,errors
    print('Same-batch merge, DOI conflict, title-author-year match, manual field protection, responsive audit and second citation OK')
    browser.close()
