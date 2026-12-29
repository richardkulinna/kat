"""Navigate real open editors and verify selection, zoom, focus and undo."""
from pathlib import Path
import runpy,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).parent
html=Path(sys.argv[1]).read_text()
if 'function places118()' not in html:
    first,bundle=html.split('</head>',1)
    first,bundle=runpy.run_path(str(root/'patch-v118-history.py'))['apply'](first+'</head>',bundle)
    html=first+bundle
needle='void toolkitLaunchView.then(()=>updateFocus87()'
assert html.count(needle)==1
html=html.replace(needle,'''window.testPlace118={
 ready:()=>toolkitLaunchView.then(()=>true),
 writer:()=>{De.editor.commands.setTextSelection({from:2,to:5});iA(130)},
 text:()=>{zn.dispatch({selection:{anchor:2,head:6}});bB=150;Cve()},
 data:()=>{ve.anchor={row:1,column:1};L1(2,2,true);snn(1,{percent:120})},
 slides:()=>{Cy(1);R3(75)},
 place:()=>keepPlace118(),
 move:()=>{De.editor.commands.setTextSelection({from:1,to:1});iA(100);zn.dispatch({selection:{anchor:0}});bB=100;Cve();L1(0,0);snn(1,{percent:100});Cy(0);R3(90)},
 read:()=>[_u,De.editor.state.selection.anchor,De.editor.state.selection.head,kh,zn.state.selection.main.anchor,zn.state.selection.main.head,bB,ve.anchor.row,ve.anchor.column,ve.selected.row,ve.selected.column,Oh,Jr,c0],
 debug:()=>marks118
};'''+needle)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1366,'height':810})
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html;charset=utf-8') if r.request.url==url else r.abort())
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(url,timeout=90000)
    p.evaluate('testPlace118.ready()')
    p.set_default_timeout(12000)
    for area in ['writer','text','data','slides']:
        p.evaluate('area => window.atExample(area)',area)
        p.wait_for_timeout(500)
        p.evaluate('area=>testPlace118[area]()',area)
        p.evaluate('testPlace118.place()')
    p.wait_for_timeout(200)
    print(p.evaluate('testPlace118.read()'),errors,flush=True)
    p.evaluate('testPlace118.move()')
    for area,index,expect in [('writer',1,[2,5,130]),('text',4,[2,6,150]),('data',7,[1,1,2,2,120]),('slides',12,[1,75])]:
        p.keyboard.press('Alt+F8')
        dialog=p.locator('#places118')
        dialog.wait_for()
        if area=='writer':
            print(dialog.inner_text(),errors,flush=True)
            if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'-desktop.png')
        entries=p.evaluate('testPlace118.debug()')
        i=next(i for i,e in enumerate(entries) if e['area']==area and e['zoom']==expect[-1])
        dialog.locator('.locations118 button').nth(i).click()
        p.wait_for_timeout(360)
        state=p.evaluate('testPlace118.read()')
        print(state,errors,flush=True)
        assert state[0]==area and state[index:index+len(expect)]==expect,state
        if area in ('writer','text'):
            assert p.evaluate("document.activeElement.matches('.ProseMirror,.cm-content')")
    p.set_viewport_size({'width':320,'height':640})
    p.keyboard.press('Alt+F8')
    dialog.wait_for()
    if len(sys.argv)>2:p.screenshot(path=sys.argv[2]+'-narrow.png')
    assert dialog.evaluate('e=>e.scrollWidth<=e.clientWidth')
    dialog.get_by_role('button',name='Liste leeren').click()
    assert p.evaluate('testPlace118.debug()')==[]
    assert not errors,errors
    browser.close()
