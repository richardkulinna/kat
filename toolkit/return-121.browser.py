"""Test source save, cancellation, backwards selection and lazy context rows."""
from pathlib import Path
import runpy,sys
from playwright.sync_api import sync_playwright,expect
source=Path(sys.argv[1]).read_text()
if 'function resumeSource121(' not in source:
 h,t=source.split('</head>',1)
 source=''.join(runpy.run_path(str(Path(__file__).with_name('patch-v121-return.py')))['apply'](h+'</head>',t))
mark='function Kot(){toolkitWriter'
assert source.count(mark)==1
source=source.replace(mark, r"""
window.check121=async()=>{
  await UY.references;await Ll();
  const id=crypto.randomUUID();
  const csl={id,type:'book',title:'Die Reise',author:[{family:'Hermann'}],issued:{'date-parts':[[2000]]}};
  ou.set(id,_s({id,csl,annotations:[]}));
  const content=Array.from({length:30},(_,i)=>({type:"paragraph",content:[
    {type:"text",text:"Die Auswahl bleibt an ihrem Platz. "},
    {type:"citation",attrs:pc({sourceId:id,fallback:csl,locator:String(i+1)})}
  ]}));
  const editor=De.editor;
  editor.commands.setContent({type:"doc",content});
  const {state,view}=editor;
  view.dispatch(state.tr.setSelection(jt.create(state.doc,12,5)));
  window.current121=()=>[jZ(editor),editor.state.selection.anchor,editor.state.selection.head,editor.view.hasFocus(),_u,hi(_n(id))];
  document.dispatchEvent(new CustomEvent("kulinna:workspace",{detail:{workspace:"references",sourceId:id}}));
}
"""+mark)
url="https://tools.kulinna.art/toolkit/studio/"
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport={'width':1366,'height':768})
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.route('**/*',lambda r:r.fulfill(body=source,content_type='text/html;charset=UTF-8') if r.request.url.split('#')[0]==url else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.goto(url,timeout=60000)
 p.evaluate("window.atExample('writer')")
 p.locator('.writer-paper .ProseMirror:visible').first.click()
 p.evaluate('check121()')
 title=p.locator('#refs-form [name=title]')
 expect(title).to_have_value('Die Reise')
 title.fill('Reisebericht')
 for action in ['Abbrechen','Übernehmen']:
  p.locator('#refs-save').click()
  d=p.locator('#source-impact109')
  expect(d).to_be_visible()
  expect(d.locator('li')).to_have_count(24)
  d.get_by_text('Weitere Fundstellen (6)').click()
  expect(d.locator('li')).to_have_count(30)
  if action=='Abbrechen':p.screenshot(path=sys.argv[2]+'-proof.png')
  expect(d.get_by_text(action,exact=True)).to_be_in_viewport()
  d.get_by_text(action,exact=True).click()
  expect(d).to_have_count(0)
  p.wait_for_timeout(350)
  print(p.evaluate('current121()'),errors,flush=True)
  if action=='Abbrechen':assert p.evaluate('current121()')[4:] == ['references','Die Reise']
 p.wait_for_function('current121()[4]==="writer"',timeout=3000)
 assert p.evaluate('current121()')==['Auswahl',12,5,True,'writer','Reisebericht']
 assert not errors,errors
 p.screenshot(path=sys.argv[2]+'-selection.png')
 b.close()
