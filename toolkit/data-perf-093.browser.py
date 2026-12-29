"""Measure actual renderer and worker for a 100k row spreadsheet."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
src=Path(sys.argv[1]).read_text()
key="function csv93(){"
src=src.replace(key,'window.test93=csv93;window.evaluate93=eb;'+key)
url='https://tools.kulinna.art/toolkit/studio/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport={'width':1280,'height':900})
 p.on('pageerror',lambda error:print(str(error)))
 p.route('**/*',lambda r:r.fulfill(body=src,content_type='text/html; charset=utf-8') if r.request.url.startswith(url) else r.abort())
 p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
 p.goto(url)
 p.evaluate("window.atExample('data')")
 p.wait_for_function('()=>!!window.test93')
 p.evaluate("""()=>{
 const cells=new Map([[0,'1'],[1,'=A1+1'],[2,'=B1+1'],[3,'=F1+1'],[4,'=1+1']]);
 const read=evaluate93(cells,{local93:true});
 if(read(0,2)!==3||read(0,4)!==2)throw Error('initial');
 cells.set(0,'99');cells.set(4,'=2+2');
 read.invalidate93([{key:0}]);
 if(read(0,2)!==101||read(0,4)!==2)throw Error('incremental');
 read.invalidate93([{key:4}]);
 if(read(0,4)!==4)throw Error('invalidation');
 test93();
 }""")
 rows='Zahl;Ort\n'+'\n'.join(f'{i};Stadt {i%80}' for i in range(100000))
 p.locator('#csv93 input[type=file]').set_input_files({'name':'test.csv','mimeType':'text/csv','buffer':rows.encode()})
 p.wait_for_timeout(1200);print(p.locator('#csv93 [role=status]').text_content())
 p.wait_for_function("()=>document.querySelector('#csv93 [role=status]').textContent.includes('4.999.950.000')")
 print(p.evaluate("""async rounds=>{
 const panel=document.querySelector('#csv93');
 const times=[];
 const steps=Array.from({length:rounds},()=>[['input[type=search]','99'],['input[type=search]','']]).flat();
 steps.push(['select:last-of-type','-1']);
 for(const [sel,value] of steps){
 const node=Array.from(panel.querySelectorAll(sel)).at(-1);
 const t=performance.now();
 node.value=value;
 node.dispatchEvent(new Event('input',{bubbles:true}));
 const results=panel.querySelector('[role=status]');
 const visible=await new Promise(r=>requestAnimationFrame(()=>r(performance.now()-t)));
 while(panel.querySelector('[aria-busy]'))await new Promise(r=>requestAnimationFrame(r));
 if(!results.textContent.includes(value==='99'?'233.552.709':'4.999.950.000'))throw Error('wrong filtered total');
 times.push([visible,performance.now()-t,results.textContent]);
 }
 return times;
 }""",15 if '--repeat' in sys.argv else 1))
 assert p.locator('#csv93 [role=cell]').first.text_content()=='99999'
 assert p.locator('#csv93 [role=row]').count()<=23
 if len(sys.argv)>2 and sys.argv[2]!='--repeat':p.screenshot(path=sys.argv[2])
 p.locator('#csv93 [role=table]').evaluate('t=>t.scrollTop=t.scrollHeight')
 p.wait_for_timeout(250)
 assert p.locator('#csv93 [role=cell]').nth(-2).text_content()=='0'
 b.close()
