// Run with Playwright, CHROME_BIN and optionally a screenshot directory.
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
  const app=withToolsSite({fetch:()=>Response.json({version:'0.109.0'})},{
    ...assets,css:await fs.readFile(path.join(__dirname,'portal.css'),'utf8'),
    motion:assets.motion,
  });
  const updates=await (await app.fetch(new Request(origin+'/toolkit/updates/'))).text();
  assert.match(updates,/v0\.109\.0\/Kulinna%20Toolkit%20Setup\.exe/);
  assert.match(updates,/href="\/toolkit\/beispiele\/#arbeit91"/);
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try{
    const errors=[];
    for (const [width,section,js] of [[320,'beispiele',true],[390,'beispiele',true],[768,'beispiele',true],[1440,'beispiele',true],[390,'beispiele',false]]){
      const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<500,javaScriptEnabled:js,reducedMotion:'reduce'});
      page.setDefaultTimeout(4500);
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',async r=>{
        const url=r.request().url();
        if (!url.startsWith(origin+'/')) return r.abort();
        const response=await app.fetch(new Request(url));
        await r.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:Buffer.from(await response.arrayBuffer())});
      });
      const base=origin+'/toolkit/'+section+'/';
      await page.goto(base);
      await page.locator('.lesson-index [href="#arbeit91"]').click();
      const f=page.locator('.proof109');
      if(js){
        await f.waitFor();
        for(const box of await f.locator('input').all())await box.check();
        assert.equal(await f.locator('output').innerText(),'3 von 3 erledigt');
        assert.equal(await f.locator('[data-resolved]').count(),3);
        if(out)await page.screenshot({path:path.join(out,'review'+width+'.png')});
        await f.locator('button').click();
        assert.equal(await f.locator('output').innerText(),'0 von 3 erledigt');
      }
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      for(const ext of ['docx','pdf']){
        const href='/muster/lernen.'+ext;
        assert(await page.locator('#arbeit91 a[href="'+href+'"]').isVisible());
        const res=await app.fetch(new Request(origin+href));
        assert(Buffer.from(await res.arrayBuffer()).equals(await fs.readFile(path.join(__dirname,'site-media/lernen101.'+ext))));
      }
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
