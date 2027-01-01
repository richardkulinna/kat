"""Reopen two or ten real IndexedDB checkpoints, defer some, reload and continue."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
needle='void toolkitLaunchView.then(()=>updateFocus87()'
assert source.count(needle)==1 and 'chooseSession129' in source
html=source.replace(needle,'''window.test129={
 ready:()=>toolkitLaunchView.then(()=>true),
 seed:async n=>{
   await toolkitLaunchView;
   await hk(); Swe=false;
   const rows=[],ops=[];
   for(let i=0;i<n;i++){
     const workspace="text", originalId="document-tab-"+crypto.randomUUID();
     const id=Aet(vh,workspace,originalId),title="Sternwarte "+(i+1)+".txt";
     const row={id,workspace,originalId,title,updated:Date.now(),dirty:n===10&&i===3,active:i===1,order:i+1};
     rows.push(row);
     ops.push({table:"decks",key:id,value:{...row,data:{name:title,mode:"plain",text:"Zeile "+(i+1)}}});
   }
   await dr([...ops,{table:"decks",key:bwe(vh),value:{slot:vh,workspace:"text",rows}}]);
 },
 state:async()=>{
   await hk();
   const entries=(await toolkitReadStartupDecks([bwe(vh)])).values.get(bwe(vh));
   return {issues:[...recovery119.keys()],saved:entries.rows.map(r=>r.title),text:wi.map(x=>x.state.doc.toString()),active:wh.text.documents().find(d=>d.active)?.title,delayed:later129.size};
 },
 backup:async()=>{
   const archived={id:"stored",workspace:"text",modified:123,title:"Original",filename:"Original.txt",blob:new Blob(["Lokale Sicherung"])};
   await dr([{table:"documents",key:archived.id,value:archived}]);
   const linked={...archived,browserFileHandle:{getFile:async()=>{throw new DOMException("Test","NotFoundError")}}};
   const file=await toolkitArchivedDocumentFile(linked);
   if(!toolkitOfflineArchiveFiles.has(file))throw Error("Offline copy still bound to original");
   await localFileActions129(linked,message=>{throw Error(message)}).find(item=>item.icon==="download").action();
   await dr([{table:"documents",key:archived.id}]);
 },
 reconnect:async()=>{
   let allowed=false;
   const record={id:"test",exists:false,browserFileHandle:{requestPermission:async()=>allowed?"granted":"denied",getFile:async()=>new File(["ok"],"Sternwarte.txt")}};
   let msg="";
   const item=reconnect129(record,text=>msg=text)[0];
   await item.action();
   if(!msg.includes("Zugriff"))return false;
   toolkitBrowserRecoveryLocations.set("test","missing");
   allowed=true;
   await item.action();
   return !toolkitBrowserRecoveryLocations.has("test");
 }
};'''+needle)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for count,width in [(2,320),(10,1366)]:
        p=browser.new_page(viewport={'width':width,'height':750})
        p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
        p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.set_default_timeout(25000)
        p.goto(url)
        p.evaluate('test129.ready()')
        assert p.evaluate('test129.reconnect()')
        with p.expect_download() as downloading:
            p.evaluate('test129.backup()')
        downloaded=downloading.value
        assert 'Sicherung' in downloaded.suggested_filename
        assert downloaded.path().read_bytes()==b'Lokale Sicherung'
        setting=p.locator('#choose-start129')
        assert not setting.is_checked()
        setting.evaluate('node=>node.click()')
        p.evaluate('n=>test129.seed(n)',count)
        p.reload()
        panel=p.locator('#session129')
        panel.wait_for()
        assert panel.evaluate('d=>d.scrollWidth<=d.clientWidth')
        if count==10:
            protected=panel.locator('input').nth(3)
            assert protected.is_checked() and protected.is_disabled()
        if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'-'+str(width)+'.png')
        panel.get_by_role('button',name='Auswahl öffnen',exact=False).click()
        p.evaluate('test129.ready()')
        state=p.evaluate('test129.state()')
        print(count,state,errors,flush=True)
        assert not errors and not state['issues']
        assert state['active']=='Sternwarte 2.txt'
        assert len(state['saved'])==count and state['delayed']==count-len(state['text'])>0
        assert sorted(state['text'])==(['Zeile 2'] if count==2 else ['Zeile 2','Zeile 4'])
        p.reload()
        panel.wait_for()
        panel.locator('#open-selected129').click()
        p.evaluate('test129.ready()')
        p.click('#later129')
        expect(p.locator('#later129')).to_have_count(0)
        state=p.evaluate('test129.state()')
        print(count,state,errors,flush=True)
        assert not errors and not state['issues'] and state['active']=='Sternwarte 2.txt'
        assert len(state['saved'])==count and not state['delayed']
        assert sorted(state['text'])==sorted(f'Zeile {i+1}' for i in range(count))
        setting.evaluate('node=>node.click()')
        p.reload()
        p.evaluate('test129.ready()')
        state=p.evaluate('test129.state()')
        print('Restore',count,round(p.evaluate('performance.now()')), 'ms incl. browser harness',flush=True)
        assert not errors and not state['delayed'] and len(state['text'])==count
        p.close()
    browser.close()
