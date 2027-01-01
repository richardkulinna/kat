// Run against the built site. Pass KULINNA_MANIFEST_118 for the real release.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const origin='https://tools.kulinna.art';
async function run(){
  const {default:assets}=await import('./generated/portal-assets.mjs');
  const {default:worker}=await import('./portal-worker.mjs');
  const version=process.env.PORTAL_TEST_VERSION || assets.captureVersion;
  const n=Number(version.split('.')[1]);
  const out=process.argv[2];
  if(out) await fs.mkdir(out,{recursive:true});
  const sources=['0.89.1',...Array.from({length:n-81},(_,i)=>'0.'+(81+i)+'.0')];
  const hash='b'.repeat(64);
  const fixture={version,bridge:5,htmlSize:8901001,fullSize:2236123,htmlSha:hash,fullSha:hash,
    patches:sources.map((from,i)=>({from,sha:hash,baseSha:hash,size:8730+i*1293}))};
  const real=process.env['KULINNA_MANIFEST_'+n];
  const release=real?JSON.parse(await fs.readFile(real,'utf8')):fixture;
  const env={TOOLS_ORIGIN:{fetch:()=>Response.json({version})},KT_COMPONENTS:{getWithMetadata(key){
    assert.equal(key,'component:v'+version+':manifest.json');
    return {value:new Blob([JSON.stringify(release)]).stream()};
  }}};
  const get=url=>worker.fetch(new Request(url),env,{});
  const updates=await (await get(origin+'/toolkit/updates/')).text();
  assert(updates.includes('v'+version+'/Kulinna%20Toolkit%20Setup.exe'));
  assert(updates.includes('Bridge 5 · '+sources.length+' Versionen ab 0.81'));
  if(n===118)assert(updates.includes('/toolkit/beispiele/#dokumentenpaar'));
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try {
    const errors=[];
    for(const [width,zoom] of [[1440,1],[320,1],[390,1],[768,1],[1024,1],[640,2]]) {
      const page=await browser.newPage({viewport:{width,height:960},hasTouch:width<500,reducedMotion:width===1440?'no-preference':'reduce'});
      page.setDefaultTimeout(16000);
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',m=>{if(m.text().includes('Content Security Policy')) errors.push(m.text())});
      await page.route('**/*',async r=>{
        const url=r.request().url();
        if (!url.startsWith(origin+'/')||r.request().method()!=='GET') {
          errors.push('Unexpected request '+url);
          return r.abort();
        }
        const response=await get(url);
        await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
      });
      const open=async path=>{
        await page.goto(origin+path);
        if(zoom!==1)await page.evaluate(z=>document.body.style.zoom=z,zoom);
        await page.evaluate(()=>document.fonts.ready);
      };
      const check=async (sel,label)=>{
        const root=page.locator(sel);
        await root.scrollIntoViewIfNeeded();
        await page.waitForTimeout(170);
        if(out)await root.screenshot({path:out+'/'+label+'-'+width+'.png'});
        const outside=await root.evaluate(panel=>[...panel.querySelectorAll('h2,h3,label,input,button,time,select,textarea,a,output')].filter(el=>{
          const r=el.getBoundingClientRect();
          return r.width && (r.left < -1 || r.right > innerWidth+1);
        }).map(el=>el.id||el.textContent.trim().slice(0,40)));
        assert.deepEqual(outside,[],label+' @ '+width);
      };
      if(n>=128){
        if(n===128)assert(updates.includes('/toolkit/beispiele/#wechsel128'));
        let queries=0;
        page.on('request',req=>{if(req.url().endsWith('/muster/quelle-128.json'))queries++});
        await open('/toolkit/beispiele/#wechsel128');
        const panel=page.locator('#wechsel128'),action=panel.locator('button'),text=panel.locator('textarea'),source=panel.locator('article');
        const point=()=>text.evaluate(t=>[t.selectionStart,t.selectionEnd,t.selectionDirection,t.scrollTop,t.value]);
        await check('#wechsel128','writing');
        await text.evaluate(t=>{t.focus({preventScroll:true});t.value+='\n'.repeat(20);const i=t.value.indexOf('[…]');t.setSelectionRange(i,i+3,'backward');t.scrollTop=34});
        const point1=await point();
        assert.equal(queries,0);
        const box=await action.boundingBox();
        await page.keyboard.down('F9');
        await source.locator('cite').waitFor();
        assert.match(await source.textContent(),/einer Woche/);
        assert.equal(queries,1);
        assert.deepEqual(await action.boundingBox(),box);
        await check('#wechsel128','citation');
        await page.keyboard.up('F9');
        assert(await text.evaluate(t=>t===document.activeElement));
        assert.deepEqual(await point(),point1);
        await page.keyboard.down('F9');
        await page.keyboard.press('Enter');
        await page.keyboard.up('F9');
        assert(await source.isVisible());
        await page.keyboard.press('Escape');
        assert.deepEqual(await point(),point1);
        await page.keyboard.type('einer Woche');
        assert((await text.inputValue()).includes('Nach einer Woche'));
        const tap=()=>width<500?action.tap():action.click();
        await tap();
        assert(await source.isVisible());
        await tap();
        assert(await text.isVisible());
        await action.hover();
        await page.mouse.down();
        assert(await source.isVisible());
        await page.waitForTimeout(360);
        await page.mouse.up();
        assert(await text.isVisible());
        assert.equal(queries,1);
        await open('/toolkit/beispiele/#ausschnitt113');
        const controls=page.locator('.focal113-controls'),zoomField=controls.locator('input').last();
        await zoomField.waitFor();
        assert.equal(await controls.locator('input[type=range]').count(),0);
        assert.equal(await dragNumber(zoomField,17),'117');
        await zoomField.press('ArrowDown');
        assert.equal(await zoomField.inputValue(),'116');
        await zoomField.fill('0');
        await zoomField.blur();
        assert.equal(await zoomField.inputValue(),'116');
        await check('.focal113-controls','focal');
      }
      if(n>=127){
        if(n===127)assert(updates.includes('/toolkit/beispiele/#praxis117'));
        await open('/toolkit/beispiele/#praxis117');
        const plan=page.locator('#praxis117'), guide=page.locator('.guide127');
        const consent=plan.locator('.practice117-progress input');
        const saved=()=>page.evaluate(()=>sessionStorage.getItem('kulinna.practice127'));
        assert.equal(await saved(),null);
        await consent.check();
        await plan.locator('select').first().selectOption('help');
        assert.equal(await saved(),null);
        await plan.locator('[data-mode127]').click();
        const item=plan.locator('[data-task117]').first();
        await item.press('Enter');
        await guide.waitFor();
        assert.equal(await guide.locator('p').textContent(),'Wähle „Schule“.');
        await guide.locator('[data-next127]').press('Enter');
        assert.match(await guide.locator('p').textContent(),/Nordtor/);
        assert.deepEqual(JSON.parse(await saved()),{task:0,step:1,guided:true});
        await check('.guide127','step-after');
        await page.locator('.spotlight-back:visible').click();
        await plan.waitFor();
        await page.reload();
        if(zoom!==1)await page.evaluate(z=>document.body.style.zoom=z,zoom);
        await plan.locator('[data-resume127]').waitFor();
        assert.equal(await consent.isChecked(),false);
        assert.equal(await plan.locator('select').first().inputValue(),'open');
        await check('#praxis117','practice-after');
        await plan.locator('[data-resume127]').click();
        await guide.waitFor();
        assert.match(await guide.locator('p').textContent(),/Nordtor/);
        await guide.locator('[data-prev127]').click();
        assert.equal(await guide.locator('p').textContent(),'Wähle „Schule“.');
        await guide.locator('[data-view127]').click();
        assert.match(await guide.locator('p').textContent(),/Schule.*Nordtor.*TXT/);
        await page.locator('.spotlight-back:visible').click();
        await plan.locator('[data-forget127]').click();
        assert.equal(await saved(),null);
        assert(await plan.locator('[data-resume127]').isHidden());
      }
      if(n>=126){
        if(n===126)assert(updates.includes('/toolkit/beispiele/#material126'));
        await open('/toolkit/beispiele/#material126');
        const panel=page.locator('#material126');
        const note=panel.locator('textarea'), start=panel.locator('[data-start126]');
        const after=panel.locator('ol li');
        const original=await note.inputValue();
        await start.click();
        assert.deepEqual(await after.allTextContents(),['Akku','Kamera','Ladekabel','Stativ']);
        const keep=panel.getByRole('button',{name:'Löschung verwerfen · Stativ'});
        await keep.press('Space');
        const expected=['Akku','Kamera','Ladekabel','Stativ','Stativ'];
        assert.deepEqual(await after.allTextContents(),expected);
        assert.equal(await note.inputValue(),original);
        await check('#material126','materials');
        await panel.locator('[data-cancel126]').click();
        assert.equal(await note.inputValue(),original);
        assert.equal(await after.count(),0);
        await start.click();
        await keep.click();
        await panel.locator('[data-apply126]').click();
        assert.equal(await note.inputValue(),expected.join('\n'));
        await start.click();
        await note.fill('<img src=x>\nKabel 10\nKabel 2');
        assert(await panel.locator('[data-apply126]').isHidden());
        await start.click();
        assert.deepEqual(await after.allTextContents(),['<img src=x>','Kabel 2','Kabel 10']);
        assert.equal(await after.locator('img').count(),0);
        await panel.locator('[data-reset126]').click();
        assert.equal(await note.inputValue(),original);
      }
      async function dragNumber(field,dx){
        await field.scrollIntoViewIfNeeded();
        const b=await field.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
        await page.mouse.move(x,y);
        await page.mouse.down();
        await page.mouse.move(x+dx,y,{steps:4});
        await page.mouse.up();
        return field.inputValue();
      }
      if(n>=125){
        if(n===125)assert(updates.includes('/toolkit/beispiele/#vorlagen125'));
        await open('/toolkit/beispiele/#vorlagen125');
        const panel=page.locator('#vorlagen125');
        const buttons=panel.locator('.layouts125 button');
        await panel.locator('[role=status]').filter({hasText:'Jede PNG'}).waitFor();
        const title=panel.locator('.style125>label input');
        await title.fill('W'.repeat(100));
        await panel.locator('[role=status]').filter({hasText:'Bitte prüfe'}).waitFor();
        assert.equal(await panel.locator('.layouts125 button:disabled').count(),3);
        await title.fill('Sternennacht');
        await panel.locator('select').selectOption({index:1});
        await panel.locator('input[type=radio]').nth(2).check();
        await panel.locator('[role=status]').filter({hasText:'Jede PNG'}).waitFor();
        await check('#vorlagen125','templates');
        if([1440,320].includes(width)) {
          for(const [index,name] of ['Design','Present','Rechnungen'].entries()){
            const [file]=await Promise.all([page.waitForEvent('download'),buttons.nth(index).click()]);
            assert.equal(file.suggestedFilename(),name+'-Vorlage.png');
            const preview=await panel.locator('canvas').nth(index).evaluate(c=>c.toDataURL().split(',')[1]);
            assert.equal((await fs.readFile(await file.path())).toString('base64'),preview);
            if(out)await file.saveAs(out+'/'+file.suggestedFilename());
          }
        }
        await panel.locator('.style125 button').click();
      }
      if(n>=124){
        if(n===124)assert(updates.includes('/toolkit/beispiele/#probe124'));
        await open('/toolkit/beispiele/#probe124');
        const rehearsal=page.locator('#probe124');
        const stage=rehearsal.locator('.stage124');
        const parts=rehearsal.locator('.parts124 button');
        const tracks=rehearsal.locator('.tracks124 span');
        const moving=()=>stage.evaluate(el=>el.getAnimations({subtree:true}).length);
        await stage.dblclick({delay:33});
        assert.equal(await moving(),width===1440?2:0);
        const first=await tracks.allTextContents();
        assert.match(await rehearsal.locator('.result124').textContent(),/Überlappung/);
        await parts.last().click();
        await stage.press('Space');
        await stage.press('Space');
        const second=await tracks.allTextContents();
        await parts.first().click();
        assert.deepEqual(await tracks.allTextContents(),first);
        await rehearsal.locator('[data-arm124]').click();
        await stage.click();
        await parts.last().click();
        assert.deepEqual(await tracks.allTextContents(),second);
        await parts.first().click();
        assert.deepEqual(await tracks.allTextContents(),first);
        await rehearsal.locator('[data-arm124]').click();
        await stage.click();
        await page.waitForTimeout(170);
        await stage.click();
        assert.notDeepEqual(await tracks.allTextContents(),first);
        await parts.last().click();
        assert.deepEqual(await tracks.allTextContents(),second);
        await rehearsal.locator('[data-play124]').click();
        assert.equal(await moving(),width===1440?2:0);
        if(width===1440)await page.waitForTimeout(1050);
        await check('#probe124','rehearsal');
        assert.equal(await stage.locator('[hidden]').count(),0);
      }
      if(n>=123){
        if(n===123)assert(updates.includes('/toolkit/beispiele/#preise123'));
        await open('/toolkit/beispiele/#preise123');
        const prices=page.locator('#preise123');
        const checks=prices.locator('input[type=checkbox]');
        const save=prices.locator('[data-save123]');
        const amount=async n=>(await prices.locator('tbody tr td:nth-child('+n+')').allTextContents()).map(s=>s.split('€')[0].trim());
        if(n>=125&&[1440,320].includes(width)){
          const field=prices.locator('#price123-0');
          assert.equal(await dragNumber(field,17),'2,52');
          assert.equal(await dragNumber(field,-17),'2,50');
        }
        const baseline=['50,00','162,00','212,00','40,28','252,28'];
        const preview=['58,00','162,00','220,00','41,80','261,80'];
        assert(await save.isDisabled());
        await prices.locator('[data-propose123]').click();
        await checks.first().press('Space');
        assert.deepEqual(await amount(2),baseline);
        assert.deepEqual(await amount(3),preview);
        await check('#preise123','prices');
        await save.click();
        assert.deepEqual(await amount(2),preview);
        assert(await checks.first().isDisabled());
        assert(await checks.last().isEnabled());
        await prices.locator('[data-undo123]').click();
        assert.deepEqual(await amount(2),baseline);
        await prices.locator('#price123-0').fill('99,99');
        await prices.locator('#price123-1').fill('99.99');
        for(const box of await checks.all())await box.check();
        assert.equal((await amount(3)).at(-1),'16.658,33');
        await save.click();
        await check('#preise123','prices-large');
        assert.equal(await prices.locator('article').evaluate(el=>el.scrollWidth>el.clientWidth+1),false);
        assert.equal(await prices.evaluate(el=>el.scrollWidth>el.clientWidth+1),false);
        await prices.locator('#price123-1').fill('0.009');
        assert(await save.isDisabled());
        await prices.locator('[data-reset123]').click();
        assert.deepEqual(await amount(3),baseline);
      }
      if(n>=122) {
        if(n===122)assert(updates.includes('/toolkit/beispiele/#kommentare122'));
        await open('/toolkit/beispiele/#kommentare122');
        const pdf=page.locator('#kommentare122');
        const save=pdf.locator('[data-save122]');
        assert(await save.isDisabled());
        await pdf.locator('input').first().press('Space');
        for(const [index,group,y] of [[0,'Schulgruppe',565],[1,'Abendgruppe',303]]){
          if(index)await pdf.locator('input').first().press('ArrowDown');
          assert((await pdf.locator('p:has(.picked122) b').textContent()).includes(group));
          assert((await pdf.locator('[role=status]').textContent()).includes(group));
          const [result]=await Promise.all([page.waitForEvent('download'),save.click()]);
          assert.equal(result.suggestedFilename(),'Sternennacht-Kommentare.pdf');
          const bytes=await fs.readFile(await result.path(),'latin1');
          assert(bytes.startsWith('%PDF-1.7'));
          assert.equal(bytes.split('/Subtype /Highlight').length,3);
          assert(bytes.includes('/IRT 7 0 R /RT /R'));
          assert(bytes.includes('/Rect [52 '+y+' 208.74 '));
          assert(bytes.includes('/QuadPoints [52 449 '));
          if(out)await result.saveAs(out+'/'+group+'.pdf');
        }
        await check('#kommentare122','comments');
        await pdf.locator('[data-reset122]').click();
        assert(await save.isDisabled());
        assert.equal(await pdf.locator('.picked122').count(),0);
      }
      if(n>=121){
        if(n===121)assert(updates.includes('/toolkit/beispiele/#auszug121'));
        await open('/toolkit/beispiele/#auszug121');
        const excerpt=page.locator('#auszug121');
        const save=excerpt.locator('[data-save121]');
        assert(await save.isDisabled());
        await excerpt.locator('input').last().press('ArrowUp');
        assert.equal(await excerpt.locator('[data-cite121]').textContent(),'(Roediger & Karpicke, 2006)');
        assert.equal(await excerpt.locator('.source121:visible a').textContent(),'10.1111/j.1467-9280.2006.01693.x');
        await check('#auszug121','excerpt');
        const [result]=await Promise.all([page.waitForEvent('download'),save.click()]);
        assert.equal(result.suggestedFilename(),'Lernforschung-Auszug.html');
        const text=await fs.readFile(await result.path(),'utf8');
        assert.match(text,/Roediger &amp; Karpicke, 2006/);
        assert.match(text,/Test-Enhanced Learning/);
        assert.match(text,/https:\/\/doi.org\/10.1111/);
        assert.match(text,/href="#note"/);
        assert.match(text,/href="#ref"/);
        assert.match(text,/ohne Blick in die Vorlage/);
        assert.doesNotMatch(text,/Blunt|2011|<script| hidden/);
        if(out)await result.saveAs(out+'/Lernforschung-Auszug.html');
        await excerpt.locator('[data-reset121]').click();
        assert(await save.isDisabled());
        assert.match(await excerpt.locator('[data-cite121]').textContent(),/2011/);
      }
      if(n>=120){
        if(n===120)assert(updates.includes('/toolkit/beispiele/#einzeldatei120'));
        await open('/toolkit/beispiele/#einzeldatei120');
        const restore=page.locator('#einzeldatei120');
        const create=restore.locator('[data-create120]');
        const files=restore.locator('input');
        await files.first().waitFor();
        assert.equal(await files.count(),3);
        assert(await files.nth(2).isDisabled());
        assert(await create.isDisabled());
        const retained=await restore.locator('label').allTextContents();
        await restore.locator('label').nth(1).click();
        assert.match(await restore.locator('[role=status]').textContent(),/Treffpunkt \(Sicherung\)/);
        await restore.locator('[data-reset120]').click();
        assert(await create.isDisabled());
        await page.keyboard.press('Space');
        assert(await files.first().isChecked());
        await check('#einzeldatei120','select');
        await create.click();
        assert.equal(await restore.locator('[data-saved120]').count(),1);
        assert.equal(await restore.evaluate(el=>[...CSS.highlights?.get('fall109')||[]].some(range=>el.contains(range.startContainer))),false);
        assert.match(await restore.locator('label').first().textContent(),/Anfahrt \(Sicherung\).*Buslinie 5/);
        assert.deepEqual((await restore.locator('label').allTextContents()).slice(1),retained.slice(1));
        await check('#einzeldatei120','selected');
        await restore.locator('[data-reset120]').click();
        assert.deepEqual(await restore.locator('label').allTextContents(),retained);
      }
      if(n>=119 && [320,1440,640].includes(width)){
        await open('/toolkit/updates/#updatewege116');
        const host=page.locator('[data-host116]'),from=page.locator('[data-from116]');
        const demo=page.locator('#recovery119'),status=demo.locator('[data-step119]');
        await demo.locator('summary').click();
        await from.selectOption('0.81.0');
        await host.selectOption('resume');
        await demo.locator('[data-retry119]').click();
        assert.match(await status.textContent(),/40 %/);
        await demo.locator('[data-broken119]').click();
        assert((await status.textContent()).includes(release.fullSize.toLocaleString('de-DE')+' Byte'));
        await host.selectOption('older');
        assert.match(await status.textContent(),/Windows-Setup/);
        await from.selectOption('current');
        assert.match(await status.textContent(),/aktuell/);
        await host.selectOption('supported');
        await from.selectOption('0.89.1');
        await demo.locator('[data-retry119]').click();
        assert.match(await status.textContent(),/erneut/);
        if(n>=129){
          const drive=demo.locator('[data-drive129]');
          await drive.click();
          assert.match(await demo.locator('[data-drive-status129]').textContent(),/wieder erreichbar/);
          await drive.click();
          assert.match(await demo.locator('[data-drive-status129]').textContent(),/nicht erreichbar/);
        }
        await demo.locator('[data-again119]').click();
        await demo.locator('[data-locate119]').click();
        await demo.locator('[data-other119]').click();
        assert.match(await demo.locator('[data-state119]').textContent(),/unverändert/);
        await check('#recovery119','recovery');
        await demo.locator('[data-match119]').click();
        assert.match(await demo.locator('[data-state119]').textContent(),/Alle drei/);
        await demo.locator('[data-reset119]').click();
        assert(await demo.locator('[data-locate119]').isVisible());
        assert.equal(await demo.locator('progress').getAttribute('value'),'60');
      }
      await open('/');
      assert.equal(await page.locator('.portal-hero + .observatory-tour #zusammenspiel').count(),1);
      await check('#zusammenspiel','example');
      if(n>=128){
        const field=page.locator('#night-guests');
        assert.equal(await field.getAttribute('type'),'number');
        assert.equal(await dragNumber(field,17),'122');
        assert.equal(await dragNumber(field,-17),'120');
        await field.hover();
        await page.mouse.down();
        const b=await field.boundingBox();
        await page.mouse.move(b.x+b.width/2-9,b.y+b.height/2);
        assert.equal(await field.inputValue(),'119');
        await page.keyboard.press('Escape');
        await page.mouse.up();
        assert.equal(await field.inputValue(),'120');
        await field.fill('222');
        await field.blur();
        assert.equal(await field.inputValue(),'120');
        await page.mouse.move(2,2);
      }
      const table=page.locator('.night-input');
      const sheet=()=>table.evaluate(t=>[...t.querySelectorAll('table,th,td,label,input,output')].map(e=>{
        const s=getComputedStyle(e);
        return [s.backgroundColor,s.color,s.fontFamily,s.fontSize,s.accentColor,e.value];
      }));
      if(n>=125&&[1440,320].includes(width)){
        const field=page.locator('#guests-0');
        const start=Number(await field.inputValue());
        assert.equal(await dragNumber(field,25),String(start+3));
        assert.equal(await page.locator('.night-chart span').first().textContent(),String(start+3));
        assert.equal(await dragNumber(field,-25),String(start));
        await field.click();
        await field.press('Control+a');
        await page.keyboard.type('155');
        assert.equal(await field.inputValue(),'155');
        await field.fill(String(start));
        await field.blur();
        await page.mouse.move(2,2);
      }
      const current=await sheet();
      const poster=page.locator('.night-poster');
      const slider=table.locator('#night-slider');
      assert.equal(await table.locator('input[type=range]').count(),1);
      assert.equal(await page.locator('.night-scroll,.night-track,[data-reset118]').count(),0);
      assert.deepEqual(await slider.evaluate(el=>[el.type,el.min,el.max,el.step]),['range','0','200','1']);
      assert(await slider.evaluate(el=>el.getBoundingClientRect().top>=el.closest('.night-input').querySelector('table').getBoundingClientRect().bottom));
      // Focus all nine cells. The range and its visible rail must retain identical geometry.
      const railState=await table.evaluate(panel=>{
        const slider=panel.querySelector('#night-slider'),meter=panel.querySelector('.night-meter');
        const rect=el=>{
          const {x,y,width,height}=el.getBoundingClientRect();
          return [x,y,width,height];
        };
        return [...panel.querySelectorAll('tbody input')].map(input=>{
          input.focus({preventScroll:true});
          const geometry=[rect(slider),rect(meter)];
          const durations=meter.getAnimations({subtree:true}).map(a=>a.effect.getTiming().duration);
          const state={geometry,durations,step:slider.step,max:slider.max,value:slider.valueAsNumber,
            current:panel.querySelector('[data-current]').id,heading:panel.querySelector('#night-day').textContent};
          meter.getAnimations({subtree:true}).forEach(a=>a.finish());
          return state;
        });
      });
      const days=['Freitag','Samstag','Sonntag'];
      for (const [i,state] of railState.entries()) {
        const d=Math.floor(i/3),col=i%3,guests=[120,180,90][d];
        assert.deepEqual(state.geometry,railState[0].geometry,'Rail moved on '+state.current+' at '+width);
        assert.equal(state.current,['guests','free','occupancy'][col]+'-'+d);
        assert.equal(state.heading,['Gäste','Freie Plätze','Auslastung'][col]+' am '+days[d]);
        assert.equal(state.value,[guests,200-guests,guests/2][col]);
        assert.equal(state.max,col===2?'100':'200');
        assert.equal(state.step,col===2?'0.5':'1');
        if(width!==1440)assert.deepEqual(state.durations,[]);
      }
      if(width===1440)assert.deepEqual(railState[1].durations,[200,200]);
      await slider.press('ArrowRight');
      assert.equal(await slider.inputValue(),'45.5');
      assert.equal(await page.locator('#occupancy-2').inputValue(),'45,5');
      assert.equal(await page.locator('#guests-2').inputValue(),'91');
      assert.equal(await page.locator('#free-2').inputValue(),'109');
      assert.equal(await page.locator('#night-guests').inputValue(),'45,5');
      assert.equal(await slider.getAttribute('aria-valuetext'),'45,5 %');
      await page.locator('#night-guests').fill('45');
      assert.equal(await slider.inputValue(),'45');
      await page.locator('#guests-0').focus();
      await page.locator('#guests-0').blur();
      const colors=new Set(),fonts=new Set();
      assert.equal(await page.locator('#slide-font,#slide-date').count(),0);
      assert.equal(await table.locator('#night-guests').evaluate(el=>getComputedStyle(el).color),'rgb(4, 222, 166)');
      for(const tone of ['sun','ice','blue']){
        await page.locator('[name=look-style][value='+tone+']').check();
        colors.add(await poster.evaluate(el=>getComputedStyle(el).backgroundImage));
        fonts.add(await poster.locator('b').evaluate(el=>{
          const s=getComputedStyle(el);
          return [s.fontFamily,s.fontWeight,s.fontStyle].join(' ');
        }));
        assert.deepEqual(await poster.locator('.look-scene:visible').evaluateAll(nodes=>nodes.map(el=>el.dataset.slideScene)),[tone]);
        assert.equal(await poster.locator('time').getAttribute('datetime'),'2027-09-10T20:00');
        assert.equal(await poster.locator('time').textContent(),'10.–12. September 2027 · 20 Uhr');
        assert.deepEqual(await sheet(),current);
      }
      assert.equal(colors.size,3); assert.equal(fonts.size,3);
      await page.locator('.night-chart button').nth(1).click();
      assert.equal(await page.evaluate(()=>document.activeElement.id),'guests-1');
      assert.equal(await table.getByRole('slider',{name:'Gäste am Samstag'}).count(),1);
      assert.equal(await slider.inputValue(),'180');
      await page.locator('#night-guests').fill('94');
      assert.equal(await slider.inputValue(),'94');
      assert.equal(await page.locator('#guests-1').inputValue(),'94');
      assert.equal(await table.locator('[data-occupancy]').nth(1).inputValue(),'47');
      for(const [key,value] of [['ArrowRight',95],['End',200],['Home',0],['ArrowLeft',0]]){
        await slider.press(key);
        assert.equal(await slider.inputValue(),String(value));
        assert.equal(await page.locator('#night-guests').inputValue(),String(value));
        assert.equal(await page.locator('#guests-1').inputValue(),String(value));
        assert.equal(await table.locator('[data-free]').nth(1).inputValue(),String(200-value));
        assert.equal(await table.locator('[data-occupancy]').nth(1).inputValue(),String(value/2).replace('.',','));
        assert.deepEqual(await poster.locator('.night-chart span').allTextContents(),['120',String(value),'90']);
      }
      await page.locator('#guests-1').press('Enter');
      await page.keyboard.type('77');
      assert.equal(await table.getByRole('slider',{name:'Gäste am Sonntag'}).count(),1);
      assert.equal(await slider.inputValue(),'77');
      assert.equal(await page.locator('.night-chart span').last().textContent(),'77');
      assert.equal(await table.locator('[data-free]').last().inputValue(),'123');
      await page.locator('#guests-2').fill('999');
      await page.locator('#guests-2').blur();
      assert.equal(await page.locator('#guests-2').inputValue(),'77');
      const percent=table.locator('#occupancy-2'),free=table.locator('#free-2');
      assert.equal(await percent.inputValue(),'38,5');
      await percent.fill('72.5');
      assert.equal(await free.inputValue(),'55');
      assert.equal(await slider.inputValue(),'72.5');
      assert.equal(await table.locator('input[data-current]').getAttribute('id'),'occupancy-2');
      assert.equal(await dragNumber(percent,17),'72.5','Focused field supports selection without dragging the number');
      await percent.blur();
      assert.equal(await percent.inputValue(),'72,5');
      assert.equal(await dragNumber(percent,9),'73');
      assert.equal(await slider.inputValue(),'73');
      await percent.fill('60,3');
      assert.equal(await percent.getAttribute('aria-invalid'),'true');
      assert.equal(await slider.inputValue(),'73');
      await percent.blur();
      assert.equal(await percent.inputValue(),'73');
      await free.fill('201');
      assert.equal(await free.getAttribute('aria-invalid'),'true');
      await free.blur();
      assert.equal(await free.inputValue(),'54');
      await free.fill('123');
      assert.equal(await slider.inputValue(),'123');
      await slider.press('ArrowRight');
      assert.equal(await free.inputValue(),'124');
      assert.equal(await page.locator('#guests-2').inputValue(),'76');
      assert.equal(await percent.inputValue(),'38');
      assert.equal(await poster.locator('.night-chart span').last().textContent(),'76');
      await free.press('Shift+Enter');
      assert.equal(await page.evaluate(()=>document.activeElement.id),'free-1');
      await table.locator('#free-1').blur();
      const bars=await page.locator('.night-chart i').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().left));
      assert(Math.max(...bars)-Math.min(...bars)<1);
      await check('#zusammenspiel','styled');
      await open('/toolkit/beispiele/#dokumentenpaar');
      const editor=page.locator('#dokumentenpaar');
      await editor.locator('#invite108').fill('Einladung');
      await editor.locator('#invite108').press('F8');
      await page.keyboard.type('X');
      await editor.locator('.back118 output').filter({hasText:/Code.*ms/}).waitFor();
      await editor.locator('#web108').press('F8');
      await page.keyboard.type('Y');
      await editor.locator('#notes118').press('F8');
      const jump=editor.locator('.back118 button');
      for(const [id,index] of [['notes118',1],['web108',1],['invite108',9]]){
        await jump.click();
        assert.deepEqual(await page.evaluate(()=>[document.activeElement.id,document.activeElement.selectionStart]),[id,index]);
      }
      await check('#dokumentenpaar','return');
      assert(await jump.isDisabled());
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(width+' px · '+zoom+'x passed');
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
