/* Run after portal-build.mjs with the packed stylesheet and JavaScript. */
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
  const {withToolsSite}=await import('./tools-site.mjs');
  const {default:assets}=await import('./generated/portal-assets.mjs');
  const app=withToolsSite({fetch:()=>Response.json({version:'0.107.0'})},assets);
  const out=process.argv[2]||'/tmp/web107';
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
    await page.addInitScript(()=>{
      window.saved=[];
      const blobs=new Map();
      const create=URL.createObjectURL.bind(URL);
      URL.createObjectURL=blob=>{const url=create(blob);blobs.set(url,blob);return url};
      const original=HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click=function() {
        if(this.download && this.href.startsWith('blob:')) {
          window.saved.push(blobs.get(this.href).text());
        } else original.call(this);
      };
    });
    for(const width of [320,390,1280]){
      await page.setViewportSize({width,height:900});
      await page.goto('https://tools.kulinna.art/?width='+width+'#projekte97');
      const box=page.locator('#projekte97');
      const trial=box.locator('.trial107');
      await box.locator('.choose97 button').first().click();
      assert(await box.locator('.metrics97').first().isHidden());
      await trial.locator('summary').press('Enter');
      await trial.locator('[data-consent107]').press('Enter');
      for(const [i,input] of [['9b','Nordtor'],['Eine Probe','Eine Frage'],['100','1,50']].entries()){
        if(i)await box.locator('.choose97 button').nth(i).press('Enter');
        const panel=box.locator('.case97').nth(i);
        const fields=panel.locator('input,textarea');
        if(i===2){
          await fields.first().fill('0');
          assert(await panel.locator('[data-export97]').isDisabled());
        }
        for(const [j,value] of input.entries())await fields.nth(j).fill(value);
        await panel.locator('summary').first().click();
        await panel.locator('[data-export97]').press('Enter');
        if(i===2)await box.screenshot({style:'.portal-header,.portal-skip {visibility:hidden}',path:path.join(out,'aufgaben-'+width+'.png')});
        assert(await box.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      }
      await trial.locator('[data-report107]').click();
      const [school,uni,cost,report]=await page.evaluate(()=>Promise.all(window.saved));
      assert(school.includes('9b')&&school.includes('Nordtor'));
      assert(uni.includes('Eine Probe')&&uni.includes('Eine Frage'));
      assert(cost.includes('Rest;;;125,00'));
      assert(!/Eine Probe|Nordtor|9b|125,00/.test(report));
      assert.equal(report.split('\n').length,4);
      await trial.locator('[data-consent107]').press('Enter');
      assert(await trial.locator('[data-report107]').isHidden());
      assert.equal(await trial.locator('[data-progress107]').innerText(),'');
    }
    assert.deepEqual(errors,[]);
    console.log("9 inhaltlich geprüfte Exporte, Einwilligung, lokaler Bericht und Widerruf OK");
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
