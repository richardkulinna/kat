// Run with Playwright and CHROME_BIN as in portal-carousel.browser.cjs.
const assert = require('node:assert/strict');
const {readFile,mkdir} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright-core');
const origin = 'https://tools.kulinna.art';
const file = (name,encoding='utf8') => readFile(join(__dirname,name),encoding);

async function check() {
  const {withToolsSite} = await import('./tools-site.mjs');
  const pdf=await file('site-media/sternwarte.pdf','base64');
  const version='0.100.0', hash='a'.repeat(64);
  const patches=['0.89.1', ...Array.from({length:19},(_,i)=>'0.'+(81+i)+'.0')].map(from=>({from,sha:hash,baseSha:hash,size:10}));
  const app=withToolsSite({fetch:request=>request.url.endsWith('manifest.json')
    ? Response.json({version,patches,bridge:5,htmlSize:1900,fullSize:900,htmlSha:hash,fullSha:hash})
    : Response.json({version})}, {
    css:await file('portal.css'), motion:await file('portal-motion.mjs'),
    review92:pdf, firstPage92:await file('site-media/sternwarte-1.webp','base64'),
    revision:'test', captureVersion:'0.100.0', showcase:{}
  });
  const output=process.env.QA_DIR;
  if(output) await mkdir(output,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
  try {
    for (const [width,mode] of [[1440,'mouse'],[390,'touch'],[320,'keyboard'],[768,'contrast'],[390,'offline-image'],[390,'no-js'],[375,'short'],[820,'zoom']]) {
      const context=await browser.newContext({viewport:{width,height:mode==='short'?600:1180},hasTouch:['touch','short'].includes(mode),
        forcedColors:mode==='contrast'?'active':'none',reducedMotion:width<500?'reduce':'no-preference',javaScriptEnabled:mode!=='no-js'});
      const requests=[],errors=[];
      await context.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.origin!==origin) return route.abort();
        if(url.pathname.startsWith('/muster/sternwarte')) requests.push(url.pathname+url.search);
        if(mode==='offline-image' && url.pathname.endsWith('.webp'))return route.abort();
        const response=await app.fetch(new Request(url));
        await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
      });
      const page=await context.newPage();
      page.setDefaultTimeout(5000);
      page.on('pageerror',err=>errors.push(err.message));
      await page.goto(origin+'/#kommentare92');
      const section=page.locator('#kommentare92');
      if(mode==='zoom')await page.evaluate(()=>document.documentElement.style.fontSize='200%');
      await section.scrollIntoViewIfNeeded();
      await section.locator('img').evaluate(img=>img.decode().catch(()=>{}));
      const snap=async name=>{if(output&&mode!=='short')await section.screenshot({path:join(output,`${mode}-${width}-${name}.png`),animations:'disabled'})};
      await snap('initial');

      if(mode==='offline-image') assert(await section.locator('.review-page100 img').isHidden());
      assert(requests.includes('/muster/sternwarte-1.webp'));
      assert(!requests.some(r=>r.includes('.pdf')),requests);
      const mark=page.locator('#treffpunkt100'),note=page.locator('#frage100');
      for (const [from,to] of [[mark,note],[note,mark]]) {
        if(['touch','short'].includes(mode)) await from.tap();
        else if(mode==='keyboard') {await from.focus();await page.keyboard.press('Enter');}
        else await from.click();
        assert(await to.evaluate(el=>el===document.activeElement),mode+' focus');
        if (to===note) await snap('note');
        assert(await to.evaluate(el=>{const box=el.getBoundingClientRect();return box.top>=0&&box.bottom<=innerHeight}),mode+' target');
        assert(!requests.some(r=>r.includes('.pdf')),requests);
      }
      assert(await section.evaluate(el=>el.scrollWidth<=el.clientWidth+1),mode+' overflow');
      await snap('mark');
      assert(await mark.evaluate(el=>el.getBoundingClientRect().height>=44));
      const download=page.waitForEvent('download');
      await section.getByText('PDF herunterladen').click();
      assert.equal((await download).suggestedFilename(),'sternwarte.pdf');
      assert.deepEqual(requests.filter(r=>r.includes('.pdf')),['/muster/sternwarte.pdf?download=1']);
      if(['mouse','touch','keyboard'].includes(mode)) {
        await page.goto(origin+'/toolkit/updates/');
        assert.match(await page.locator('#update-heading').locator('..').textContent(),/20 Versionen/);
        if(output)await page.screenshot({path:join(output,`${mode}-downloads.png`),fullPage:true});
        await page.locator('a[href="/#kommentare92"]').click();
        await section.waitFor();
        assert.equal(await page.evaluate(()=>location.hash),'#kommentare92');
      }
      assert.deepEqual(errors,[]);
      await context.close();
      console.log(mode,width,'OK');
    }
  } finally {await browser.close()}
}
check().catch(error=>{console.error(error);process.exitCode=1;});
