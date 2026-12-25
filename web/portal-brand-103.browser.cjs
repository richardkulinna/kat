/* Run after portal-build.mjs with the packed stylesheet and JavaScript. */
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
  const {withToolsSite}=await import('./tools-site.mjs');
  const {default:assets}=await import('./generated/portal-assets.mjs');
  const app=withToolsSite({fetch:()=>Response.json({version:'0.103.0'})},assets);
  const out=process.argv[2]||'/tmp/web103';
  await fs.mkdir(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try {
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async r=>{
      const url=r.request().url();
      if(!url.startsWith('https://tools.kulinna.art/'))return r.abort();
      const response=await app.fetch(new Request(url));
      await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
    });
    await page.goto('https://tools.kulinna.art/#vorlage95');
    const section=page.locator('#vorlage95');
    const stage=section.locator('.stage95');
    await section.locator('[data-surfaces]').waitFor();
    // The other views now load their typefaces on demand.
    await page.evaluate(async()=>{
      await Promise.all(['800 16px Kulinna','400 16px Montserrat','700 16px Inter','400 16px Inter']
        .map(font=>document.fonts.load(font)));
      await document.fonts.ready;
    });
    assert.ok(await page.evaluate(()=>['800 16px Kulinna','400 16px Montserrat','700 16px Inter','400 16px Inter'].every(font=>document.fonts.check(font))));
    assert.ok(await page.locator('svg[data-action105][aria-hidden=true]').count()>=10);
    for(const [width,height] of [[1440,900],[390,844],[320,760],[850,744],[1920,1080],[3840,2160]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      await page.waitForTimeout(200);
      await page.screenshot({path:path.join(out,'site'+width+'.png')});
      await section.scrollIntoViewIfNeeded();
      const bounds=await stage.boundingBox();
      for(const mode of ['dark','light','print']) {
        await section.locator('button[data-surface='+mode+']').click();
        assert.equal(await stage.getAttribute('data-surface'),mode);
        for(const format of ['slide95','letter95','film95']) {
          await section.locator('[aria-controls='+format+']').click();
          assert.equal(await stage.getAttribute('data-current'),format);
          assert.deepEqual(await stage.boundingBox(),bounds);
          assert.ok(await stage.locator('#'+format).isVisible());
          assert.equal(await stage.evaluate(e=>e.getAnimations({subtree:true}).length),0);
          assert.ok(await section.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1&&[...e.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)),width+' '+mode+' '+format);
          if(width===1440||width===390)await section.screenshot({path:path.join(out,mode+'-'+format+'-'+width+'.png')});
        }
      }
    }
    await page.emulateMedia({reducedMotion:'no-preference'});
    await section.locator('button[data-surface=light]').click();
    assert.equal(await stage.evaluate(e=>e.getAnimations({subtree:true}).length),3);
    await section.locator('button[data-surface=print]').click();
    assert.equal(await stage.evaluate(e=>e.getAnimations({subtree:true}).length),0);
    assert.deepEqual(errors,[]);
    console.log("54 combinations incl. reduced motion, fonts, classic icons and print OK");
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
