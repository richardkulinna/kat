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
  const app=withToolsSite({fetch:()=>Response.json({version:'0.112.0'})},assets);
  const updates=await (await app.fetch(new Request(origin+'/toolkit/updates/'))).text();
  assert.match(updates,/v0\.112\.0\/Kulinna%20Toolkit%20Setup\.exe/);
  assert.match(updates,/href="\/toolkit\/beispiele\/#zeitsteuerung"/);
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try {
    const errors=[];
    const page=await browser.newPage({reducedMotion:'no-preference'});
    page.setDefaultTimeout(5000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',async r=>{
      const url=r.request().url();
      if (!url.startsWith(origin+'/')) return r.abort();
      const response=await app.fetch(new Request(url));
      await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
    });
    const demo=page.locator('#zeitsteuerung');
    const slide=demo.locator('#cue104');
    const play=demo.locator('[data-auto104]');
    const fast=demo.locator('[data-gap112="300"]');
    const slow=demo.locator('[data-gap112="1800"]');
    const status=demo.locator('[role=status]');
    const effects=()=>slide.evaluate(e=>e.getAnimations({subtree:true}).map(a=>[a.playState,a.effect.getTiming().delay]));
    const idle=async()=>{
      assert.deepEqual(await effects(),[]);
      assert.equal(await slide.locator('span:visible').count(),1);
      assert.equal(await status.innerText(),'0 von 2');
    };
    const finish=async()=>slide.evaluate(e=>Promise.all(e.getAnimations({subtree:true}).map(a=>a.finished)));
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:900});
      await page.goto(origin+'/toolkit/beispiele/');
      await page.locator('#entdecken a[href="#zeitsteuerung"]').click();
      await fast.waitFor();
      await idle();
      await slow.click();
      assert.equal(await slow.getAttribute('aria-pressed'),'true');
      await idle();
      assert(await demo.evaluate(e=>e.clientWidth>=e.scrollWidth && document.documentElement.scrollWidth<=innerWidth),'overflow at '+width);
      await play.click();
      assert.deepEqual(await effects(),[['running',0],['running',1800]]);
      await play.click();
      assert.deepEqual(await effects(),[['paused',0],['paused',1800]]);
      assert.match(await status.innerText(),/Mai/);
      if(out)await demo.screenshot({path:path.join(out,'rehearsal-'+width+'.png')});
      await fast.press('Enter');
      await idle();
      await play.press('Space');
      assert.deepEqual(await effects(),[['running',0],['running',300]]);
      if(width!==1440) continue;
      await finish();
      const end=await slide.innerText();
      assert.match(end,/Juni/);
      await slow.click();
      await play.click();
      await play.click();
      await page.waitForTimeout(1850);
      assert.match(await status.innerText(),/Mai/);
      await play.click();
      await finish();
      assert.equal(await slide.innerText(),end);
      assert.match(await status.innerText(),/Juni/);
      await play.click();
      await page.locator('.spotlight-back:visible').click();
      await page.goBack();
      await fast.waitFor();
      await idle();
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.waitForFunction(()=>document.querySelector('[data-still104]').checked);
      await play.click();
      assert.deepEqual(await effects(),[]);
      assert.equal(await slide.innerText(),end);
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
