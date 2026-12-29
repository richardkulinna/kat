// Run after web/build.mjs and web/portal-build.mjs with playwright-core on NODE_PATH.
// To replay a staged release pass its local manifest as KULINNA_MANIFEST_117.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const origin='https://tools.kulinna.art';
const version='0.117.0';
const hash='b'.repeat(64);
const sources=['0.89.1',...Array.from({length:36},(_,i)=>'0.'+(81+i)+'.0')];
const fixture={version,bridge:5,htmlSize:8901001,fullSize:2236123,htmlSha:hash,fullSha:hash,
  patches:sources.map((from,i)=>({from,sha:hash,baseSha:hash,size:8730+i*1293}))};
async function run(){
  const {default:worker}=await import('./portal-worker.mjs');
  const out=process.argv[2];
  if(out) await fs.mkdir(out,{recursive:true});
  const release=process.env.KULINNA_MANIFEST_117?JSON.parse(await fs.readFile(process.env.KULINNA_MANIFEST_117,'utf8')):fixture;
  const env={
    TOOLS_ORIGIN:{fetch:()=>Response.json({version})},
    KT_COMPONENTS:{getWithMetadata(key){
      assert.equal(key,'component:v'+version+':manifest.json');
      return {value:new Blob([JSON.stringify(release)]).stream()};
    }}
  };
  const pageUrl=origin+'/toolkit/beispiele/#praxis117';
  const get=url=>worker.fetch(new Request(url),env,{});
  const updates=await (await get(origin+'/toolkit/updates/')).text();
  assert.match(updates,/v0\.117\.0\/Kulinna%20Toolkit%20Setup\.exe/);
  assert.match(updates,/Signatur · Nicht signiert/);
  assert.match(updates,/Bridge 5 · 37 Versionen ab 0.81/);
  assert.match(updates,/href="\/toolkit\/beispiele\/#praxis117"/);
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try {
    const errors=[];
    for(const [width,zoom] of [[320,1],[390,1],[768,1],[1440,1],[640,2]]) {
      const page=await browser.newPage({viewport:{width,height:960},hasTouch:width<500,reducedMotion:width<500?'reduce':'no-preference'});
      page.setDefaultTimeout(5000);
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',m=>{if(m.text().includes('Content Security Policy')) errors.push(m.text())});
      const requests=[];
      await page.route('**/*',async r=>{
        const url=r.request().url();
        if (!url.startsWith(origin+'/')||r.request().method()!=='GET') {
          errors.push('Unexpected request '+url);
          return r.abort();
        }
        requests.push(url);
        const response=await get(url);
        await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
      });
      if(width===1440){
        await page.goto(origin+'/toolkit/updates/#updatewege116');
        const choices=page.locator('[data-from116]');
        await page.locator('[data-host116]').selectOption('supported');
        for(const patch of release.patches){
          await choices.selectOption(patch.from);
          assert((await page.locator('[data-result116]').innerText()).includes(patch.size.toLocaleString('de-DE')+' Byte'));
        }
      }
      await page.goto(origin+'/toolkit/hilfe/');
      await page.locator('.help-shortcuts a[href$="#praxis117"]').click();
      await page.waitForURL(pageUrl);
      const demo=page.locator('#praxis117');
      const groups=demo.locator('.practice117-group');
      const consent=demo.locator('input');
      const answers=demo.locator('select');
      const status=demo.locator('[aria-live]');
      await consent.waitFor();
      if(zoom!==1)await page.evaluate(z=>document.documentElement.style.zoom=z,zoom);
      const checkLayout=async()=>assert(await demo.evaluate(e=>e.clientWidth>=e.scrollWidth && document.documentElement.scrollWidth<=innerWidth+1),'overflow at '+width);
      assert.equal(await groups.count(),3);
      assert.equal(await answers.count(),9);
      assert(await answers.first().isHidden());
      await checkLayout();
      const before=await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]));
      const requestCount=requests.length;
      await consent.press('Space');
      await answers.first().selectOption('alone');
      assert.match(await status.textContent(),/1 ohne Hilfe.*8 offen/);
      assert.equal(before,await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage])));
      assert.equal(requests.length,requestCount,'feedback made a request');
      for(let i=0;i<3;i++){
        const group=groups.nth(i);
        const summary=group.locator('summary');
        if(!await group.evaluate(el=>el.open)) await summary.press('Enter');
        const tasks=group.locator('a');
        assert.equal(await tasks.count(),3);
        if(width===320||width===1440){
          for(let k=0;k<3;k++){
            const start=tasks.nth(k);
            const hash=await start.getAttribute('href');
            await start.press('Enter');
            await page.locator(hash).waitFor();
            const back=page.locator('.spotlight-back:visible');
            assert.match(await back.innerText(),/Zum Übungsplan/);
            await back.press('Enter');
            await demo.waitFor();
            await page.waitForFunction(()=>document.activeElement?.hasAttribute('data-task117'));
            assert(await start.evaluate(el=>el===document.activeElement));
          }
        }
        await group.locator('select').nth(1).selectOption('help');
        await checkLayout();
      }
      if(out) {
        await page.setViewportSize({width,height:zoom===2?3200:1800});
        await demo.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
        await demo.screenshot({path:path.join(out,'practice-'+width+'-'+zoom+'.png')});
      }
      assert.match(await status.textContent(),/1 ohne Hilfe.*3 mit Hilfe.*5 offen/);
      await consent.uncheck();
      assert(await answers.evaluateAll(fields=>fields.every(field=>field.value==='open')));
      assert.equal(await status.textContent(),'');
      await demo.locator('.practice117-report summary').click();
      assert.match(await demo.innerText(),/0 von 5/);
      assert.match(await demo.innerText(),/zwei physischen Windows-Geräten/);
      await checkLayout();
      await consent.check();
      if(width===1440){
        await groups.last().locator('select').first().selectOption('help');
        await page.reload();
        await consent.waitFor();
        assert.equal(await consent.isChecked(),false);
        assert(await answers.evaluateAll(fields=>fields.every(field=>field.value==='open')));
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
