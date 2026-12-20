from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
s=Path(sys.argv[1]).read_text()
k="function Kot(){toolkitWriter"
s=s.replace(k,"window.test96=()=>({design:()=>Re,slides:()=>ze,motion:()=>Ue,select:()=>Ho().map(x=>x.id),writer:()=>De});"+k)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 url='https://tools.kulinna.art/toolkit/studio/'
 p=b.new_page(viewport=dict(width=1366,height=850))
 p.set_default_timeout(12000)
 p.route("**/*",lambda r:r.fulfill(body=s,content_type='text/html; charset=utf-8') if r.request.url.startswith(url) else r.abort())
 p.add_init_script("if(window===top)localStorage.setItem('kulinna-tour-v1','done')")
 p.on('pageerror',lambda e: print(e,flush=True))
 p.goto(url,timeout=45000)
 errors=[];p.on("pageerror",lambda e: errors.append(str(e)))
 for app in ("design","slides","motion","writer"):
  p.evaluate("a=>window.atExample(a)",app)
  p.wait_for_timeout(650)
  expected=p.evaluate("""a=>{
    const d=test96()[a]();
    if(a==='writer'){
      const editor=d.editor;
      editor.view.dispatch(editor.state.tr.addMark(1,5,editor.schema.marks.textStyle.create({fontFamily:'Missing96'})));
      return 1;
    }
    const l=a==='slides'?d.slides[0].objects:a==='motion'?d.project.layers:d.document.layers;
    if(a==='slides')return l.find(o=>o.entrance.preset!=='none').id;
    if(a==='motion')return l.find(o=>o.keyframes.length||o.effect!=='none').id;
    const target=l.find(o=>o.type==='text');
    target.font='Missing96';target.x=-180;
    l.push({...target,id:'broken96',type:'image',src:'data:image/png;base64,QQ==',title:'Unlesbares Bild',x:10});
    return target.id;
  }""",app)
  p.click('#'+app+('-menu-file' if app=='writer' else '-tab-file'))
  p.click(f'[data-toolkit-save={app}][data-save-mode=export]')
  dialog=p.locator('dialog.toolkit-export-dialog:visible')
  target=dict(design='svg',writer='docx',slides='pptx',motion='png')[app]
  dialog.locator('[name=format]').select_option(target)
  dialog.locator('[data-check-state="advisory"]').wait_for()
  lines=dialog.locator('.toolkit-export-check-results li')
  print(app,lines.all_text_contents()[:4],flush=True)
  if app=='design':
   for text in ['Schrift nicht verfügbar','Bild nicht lesbar','Objekt ragt über den Rand']:
    assert lines.filter(has_text=text).count()
  p.screenshot(path='/tmp/pre96-'+app+'.png')
  line=lines.filter(has_text=dict(design='Objekt ragt',writer='Schrift nicht',slides='Objektanimationen fehlen',motion='Bewegung wird')[app]).first
  line.locator('button').click()
  p.wait_for_timeout(450)
  actual=p.evaluate("""a=>{
    const d=test96()[a]();
    return a==='slides'?test96().select()[0]:a==='motion'?d.selectedId:a==='design'?d.selected[0]:d.editor.state.selection.from;
  }""",app)
  assert expected==actual,(expected,actual)
  print(app,'OK',flush=True)
 assert not errors,errors
