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
  const app=withToolsSite({fetch:()=>Response.json({version:'0.108.0'})},{
    ...assets,css:await fs.readFile(path.join(__dirname,'portal.css'),'utf8'),
    motion:await fs.readFile(path.join(__dirname,'portal-motion.mjs'),'utf8'),
  });
  const updates=await (await app.fetch(new Request(origin+'/toolkit/updates/'))).text();
  assert.match(updates,/v0\.108\.0\/Kulinna%20Toolkit%20Setup\.exe/);
  assert.match(updates,/href="\/toolkit\/beispiele\/#dokumentenpaar"/);
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  try{
    const errors=[];
    for (const [width,section,js] of [[320,'beispiele',true],[390,'rundgang',true],[768,'beispiele',true],[1440,'rundgang',true],[390,'beispiele',false]]){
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
      await page.locator('[href="#dokumentenpaar"]').click();
      const pair=page.locator('#dokumentenpaar');
      const write=pair.locator('#invite108'),code=pair.locator('#web108');
      await write.waitFor();
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(!js){
        assert(await code.isVisible());
        await page.close();
        continue;
      }
      if(out) await page.screenshot({path:path.join(out,'pair-'+width+'.png')});
      await write.fill('Neue Uhrzeit');
      await write.press('Home');
      await write.press('F8');
      await page.keyboard.type('X');
      assert((await code.inputValue()).startsWith('X'));
      await code.press('Shift+F8');
      await page.keyboard.type('Y');
      assert.equal(await write.inputValue(),'YNeue Uhrzeit');
      const button=pair.getByRole('button',{name:'Code'});
      if(width<500) await button.tap(); else await button.click();
      await page.keyboard.type('Z');
      assert((await code.inputValue()).startsWith('XZ'));
      await pair.locator('summary').click();
      assert(await pair.getByText('Ladezeit',{exact:true}).isVisible());
      await page.locator('.spotlight-back:visible').click();
      await page.locator('[href="#dokumentenpaar"]').click();
      assert((await code.inputValue()).startsWith('XZ'));
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Write/Code, F8, immediate input, pointer, touch, return path, no-JS and installer OK');
  } finally {await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
