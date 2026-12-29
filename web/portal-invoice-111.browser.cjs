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
  const app=withToolsSite({fetch:()=>Response.json({version:'0.111.0'})},assets);
  const updates=await (await app.fetch(new Request(origin+'/toolkit/updates/'))).text();
  assert.match(updates,/v0\.111\.0\/Kulinna%20Toolkit%20Setup\.exe/);
  assert.match(updates,/href="\/toolkit\/beispiele\/#abschlag111"/);
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try{
    const errors=[];
    for (const [width,js] of [[320,true],[390,true],[768,true],[1440,true],[390,false]]) {
      const page=await browser.newPage({viewport:{width,height:960},hasTouch:width<500,javaScriptEnabled:js,reducedMotion:'reduce'});
      page.setDefaultTimeout(5000);
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',async r=>{
        const url=r.request().url();
        if (!url.startsWith(origin+'/')) return r.abort();
        const response=await app.fetch(new Request(url));
        await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
      });
      await page.goto(origin+'/toolkit/beispiele/');
      await page.locator('.lesson-index [href="#abschlag111"]').click();
      const f=page.locator('#abschlag111');
      await f.waitFor();
      const card=f.locator('article');
      const prices=f.locator('input');
      const status=f.locator('[role=status]');
      const review=f.locator('[data-review]');
      const checkLayout=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);
      await checkLayout();
      if (js) {
        const total=async()=> (await card.locator('dd').last().textContent()).replace(/\s/g,'');
        await f.locator('[type=submit]').click();
        assert.equal(await total(),'166,60€');
        await prices.nth(1).fill('1,50');
        assert.equal(await total(),'166,60€');
        assert.match(await status.textContent(),/177,31/);
        assert(await review.isVisible());
        await checkLayout();
        if(out)await f.screenshot({path:path.join(out,'invoice-'+width+'.png')});
        await f.locator('[data-revert]').click();
        assert.equal(await prices.nth(1).inputValue(),'1,35');
        assert(await review.isHidden());
        await prices.nth(1).fill('1.50');
        await f.locator('[data-approve111]').click();
        assert.equal(await total(),'177,31€');
        assert(await review.isHidden());
        await prices.first().fill('0,001');
        assert.equal(await prices.first().getAttribute('aria-invalid'),'true');
        assert.equal(await total(),'177,31€');
        assert(await review.isHidden());
        for (const field of await prices.all()) await field.fill('9999,99');
        assert(await review.isVisible());
        await checkLayout();
        await f.locator('[data-approve111]').click();
        await checkLayout();
        await f.locator('[type=reset]').click();
        assert.equal(await prices.nth(1).inputValue(),'1,35');
        assert(await card.isHidden());
      } else {
        assert.match(await f.innerText(),/166,60/);
        assert(await f.locator('form').isHidden());
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
