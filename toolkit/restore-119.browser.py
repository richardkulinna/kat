"""Reopen a real IndexedDB session with an absent and a corrupted entry."""
from pathlib import Path
import runpy,sys
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).parent
html=Path(sys.argv[1]).read_text()
if 'function openRecovery119()' not in html:
    first,bundle=html.split('</head>',1)
    first,bundle=runpy.run_path(str(root/'patch-v119-restore.py'))['apply'](first+'</head>',bundle)
    html=first+bundle
needle='void toolkitLaunchView.then(()=>updateFocus87()'
assert html.count(needle)==1
html=html.replace(needle,'''window.test119={
 ready:()=>toolkitLaunchView.then(()=>true),
 seed:async()=>{
   await toolkitLaunchView;
   await hk(); Swe=false;
   const rows=[],ops=[];
   for(const name of ["Fehlt","Alpha","Defekt","Beta"]){
     const writer=name==="Defekt";
     const workspace=writer?"writer":"text";
     const originalId=(writer?"":"document-tab-")+crypto.randomUUID();
     const id=Aet(vh,workspace,originalId);
     const title=name+(writer?".kwrite":".txt");
     const row={id,workspace,originalId,title,updated:Date.now(),dirty:false,active:!rows.length,order:rows.length+1};
     rows.push(row);
     if(name==="Fehlt")continue;
     const data=writer?new File(["broken"],title):{name:title,mode:"plain",text:name+" test"};
     ops.push({table:"decks",key:id,value:{...row,data}});
   }
   await dr([...ops,{table:"decks",key:bwe(vh),value:{slot:vh,workspace:"text",rows}}]);
 },
 restoreMissing:async()=>{
   const row=[...recovery119.values()].find(e=>e.row.title==="Fehlt.txt").row;
   await dr([{table:"decks",key:row.id,value:{...row,data:{name:row.title,mode:"plain",text:"Wieder da"}}}]);
 },
 state:async()=>{
   await hk();
   const entries=(await toolkitReadStartupDecks([bwe(vh)])).values.get(bwe(vh));
   return {issues:[...recovery119.values()].map(e=>e.row.title),saved:entries.rows.map(r=>r.title),text:wi.map(x=>x.state.doc.toString()),titles:wh.text.documents().map(d=>d.title),write:wh.writer.documents().map(d=>d.title)};
 }
};'''+needle)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':810})
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(40000)
    p.goto(url,timeout=90000)
    p.evaluate('test119.seed()')
    p.reload()
    p.evaluate('test119.ready()')
    state=p.evaluate('test119.state()')
    print(state,errors,flush=True)
    assert sorted(state['text'])==['Alpha test','Beta test']
    assert len(state['saved'])==4 and len(state['issues'])==2
    p.reload()
    p.evaluate('test119.ready()')
    assert len(p.evaluate('test119.state()')['issues'])==2
    p.click('#recovery119')
    panel=p.locator('#repair119')
    panel.wait_for()
    if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'-desktop.png')
    missing=panel.locator('section').filter(has_text='Fehlt.txt')
    retry=missing.get_by_role('button',name='Erneut versuchen')
    retry.click()
    expect(missing.get_by_role('status')).to_contain_text('fehlt')
    p.evaluate('test119.restoreMissing()')
    retry.click()
    expect(missing).to_have_count(0,timeout=15000)
    p.set_viewport_size({'width':320,'height':610})
    if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'-narrow.png')
    assert panel.evaluate('d=>d.scrollWidth<=d.clientWidth')
    item=panel.locator('section').filter(has_text='Defekt.kwrite')
    item.locator('input').set_input_files({'name':'Wrong.pdf','mimeType':'application/pdf','buffer':b'wrong'})
    expect(item.get_by_role('status')).to_contain_text('passende Datei')
    print(p.evaluate('test119.state()'),errors,flush=True)
    item.locator('input').set_input_files({'name':'Bestaetigt.kwrite','mimeType':'application/json','buffer':b'{"format":"kulinna-writer","version":1,"title":"Bestaetigt","content":{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Repariert"}]}]}}'})
    expect(panel).to_have_count(0,timeout=20000)
    state=p.evaluate('test119.state()')
    print(state,errors,flush=True)
    assert sorted(state['text'])==['Alpha test','Beta test','Wieder da']
    assert not state['issues'] and len(state['write'])==1 and not errors
    p.reload()
    p.evaluate('test119.ready()')
    state=p.evaluate('test119.state()')
    print(state,errors,flush=True)
    assert not state['issues'] and len(state['text'])==3 and not errors
    browser.close()
