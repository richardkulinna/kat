// Run after portal-build.mjs with playwright-core on NODE_PATH.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const origin='https://tools.kulinna.art';

async function run(){
  const {withToolsSite}=await import('./tools-site.mjs');
  const {default:assets}=await import('./generated/portal-assets.mjs');
  const out=process.argv[2];
  if(out) await fs.mkdir(out,{recursive:true});
  const app=withToolsSite({fetch:()=>Response.json({version:'0.115.0'})},assets);
  const updates=await (await app.fetch(new Request(origin+'/toolkit/updates/'))).text();
  assert.match(updates,/v0\.115\.0\/Kulinna%20Toolkit%20Setup\.exe/);
  assert.match(updates,/href="\/toolkit\/beispiele\/#sicherung115"/);
  const packed=Buffer.from(assets.sample115,'base64');
  assert.equal(packed.subarray(0,4).toString(),'KTF1');
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try {
    const errors=[];
    for(const width of [320,390,768,1440]) {
      const touch=width<500;
      const page=await browser.newPage({viewport:{width,height:920},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
      page.setDefaultTimeout(5000);
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',m=>{if(m.text().includes('Content Security Policy')) errors.push(m.text())});
      let mode='normal',requests=0;
      await page.route('**/*',async r=>{
        const url=r.request().url();
        if (!url.startsWith(origin+'/')) return r.abort();
        const response=await app.fetch(new Request(url));
        const body=Buffer.from(await response.arrayBuffer());
        if(url.endsWith('.ktransfer')){
          requests++;
          if(mode==='corrupt') body[body.length-1]^=1;
          if(mode==='slow') await new Promise(resolve=>setTimeout(resolve,300));
        }
        await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body});
      });
      await page.goto(origin+'/toolkit/beispiele/');
      await page.locator('.lesson-index a[href="#sicherung115"]').click();
      const demo=page.locator('#sicherung115');
      const find=name=>demo.locator('[data-'+name+'115]');
      const checkLayout=async()=>assert(await demo.evaluate(e=>e.clientWidth>=e.scrollWidth && document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);
      const status=find('status');
      const fields=find('folder').locator('input');
      const after=find('after').locator('li');
      assert.equal(requests,0);
      await page.evaluate(()=>localStorage.setItem('test115','unverändert'));
      await find('open').click();
      await find('restore').waitFor();
      assert.equal(requests,1);
      assert.equal(await fields.count(),3);
      assert.equal(await after.count(),3);
      assert.match(await status.textContent(),/1 Namenskonflikt · 3 Dateien · \d+ Byte/);
      const initial=await find('before').locator('li').allTextContents();
      assert.deepEqual((await after.allTextContents()).slice(0,2),initial);
      assert.match(await after.last().textContent(),/Einladungen \(Kopie\).*Nordtor.*Kontakt.txt/);
      await checkLayout();
      if(out) {
        await demo.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
        await demo.screenshot({path:path.join(out,'restore-'+width+'.png')});
      }
      await find('copy').click();
      assert.match(await status.textContent(),/3 Dateien als Kopie/);
      assert(await demo.locator('h3 span').isHidden());
      assert(await fields.first().isDisabled());
      assert.deepEqual((await after.allTextContents()).slice(0,2),initial);
      await find('again').click();
      await find('open').click();
      await fields.nth(1).check();
      assert.match(await status.textContent(),/2 Namenskonflikte · 5 Dateien/);
      await find('rule').selectOption('skip');
      assert(await find('copy').isDisabled());
      assert.deepEqual(await after.allTextContents(),initial);
      await fields.last().check();
      assert.match(await status.textContent(),/2 Namenskonflikte · 1 Datei ·/);
      assert.match(await after.last().textContent(),/Presse.*Kurzmeldung/);
      await checkLayout();
      await find('cancel').click();
      assert.match(await status.textContent(),/Abgebrochen/);
      assert(await find('restore').isHidden());
      if(width===1440){
        mode='corrupt';
        await find('open').click();
        await find('open').waitFor();
        assert.match(await status.textContent(),/nicht prüfen/);
        mode='slow';
        await find('open').click();
        await find('cancel').click();
        await page.waitForTimeout(360);
        assert(await find('restore').isHidden());
        assert.match(await status.textContent(),/Abgebrochen/);
        mode='normal';
        await demo.locator('summary').click();
        const [download]=await Promise.all([page.waitForEvent('download'),demo.locator('a[download]').click()]);
        assert.equal(download.suggestedFilename(),'Sternwarte-Testarchiv.ktransfer');
        // With intercepted requests Chromium's download manager bypasses page
        // routing. Verify the served body from the identical handler directly.
        const href=await demo.locator('a[download]').getAttribute('href');
        const res=await app.fetch(new Request(origin+href));
        assert(res.headers.get('content-disposition').includes(download.suggestedFilename()));
        const payload=Buffer.from(await res.arrayBuffer());
        assert.deepEqual(payload,packed);
        if(out)await fs.writeFile(path.join(out,download.suggestedFilename()),payload);
      }
      assert.equal(await page.evaluate(()=>localStorage.getItem('test115')),'unverändert');
      await page.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
