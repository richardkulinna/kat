// After portal-build.mjs. Use the actual site, with a controlled browser clock
// so that pauses and the five-second interval can be checked without sleeps.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const origin = 'https://tools.kulinna.art/';

async function run(){
  const {withToolsSite}=await import('./tools-site.mjs');
  const {default:assets}=await import('./generated/portal-assets.mjs');
  const site=withToolsSite({fetch:()=>Response.json({version:assets.captureVersion})},assets);
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium'});
  const errors=[];
  try {
    for (const touch of [false,true]) {
      const page=await browser.newPage({viewport:{width:touch?390:1440,height:960},hasTouch:touch});
      page.setDefaultTimeout(4500);
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',async route=>{
        const url=route.request().url();
        if(!url.startsWith(origin)||url.startsWith(origin+'toolkit/vorschau/')){
          errors.push('Unexpected request '+url);
          return route.abort();
        }
        const response=await site.fetch(new Request(url));
        await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),
          body:Buffer.from(await response.arrayBuffer())});
      });
      await page.addInitScript(()=>{
        const connection=Object.assign(new EventTarget(),{effectiveType:'4g',saveData:false});
        Object.defineProperty(navigator,'connection',{value:connection});
      });
      await page.clock.install({time:new Date('2026-01-01T10:00:00Z')});
      await page.clock.pauseAt(new Date('2026-01-01T10:00:01Z'));
      await page.goto(origin);
      const stage=page.locator('.product-stage');
      const control=area=>stage.locator('[data-cover="'+area+'"]');
      const expectCover=async area=>{
        await stage.locator('[data-cover="'+area+'"][aria-pressed=true]').waitFor();
        assert.equal(await stage.locator('[aria-pressed=true]').count(),1);
        const name=await control(area).locator('strong').innerText();
        assert.equal(await control(area).getAttribute('aria-label'),name);
        assert.equal(await stage.locator('.stage-demo').getAttribute('aria-label'),name+' – Demo starten');
        assert.equal(await page.locator('.portal-preview-screen iframe').getAttribute('src'),null);
      };
      const hold=async area=>{
        await page.clock.fastForward(6000);
        await expectCover(area);
        assert.equal(await stage.locator('[aria-busy=true]').count(),0);
      };
      const advance=async (from,to)=>{
        await page.clock.fastForward(4999);
        await expectCover(from);
        assert.equal(await stage.locator('[aria-busy=true]').count(),0);
        await page.clock.fastForward(1);
        await expectCover(to);
      };
      const scroll=async visible=>stage.evaluate((region,show)=>new Promise(resolve=>{
        if(show) region.scrollIntoView({block:'center',behavior:'instant'});
        else window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
        const observer=new IntersectionObserver(([entry])=>{
          if((entry.intersectionRatio>=.4)===show){observer.disconnect();resolve()}
        },{threshold:.4});
        observer.observe(region.querySelector('.stage-demo'));
      }),visible);
      assert.equal(await stage.locator('.stage-cycle').count(),0);
      await scroll(true);
      await expectCover('slides');
      if(touch){
        await control('writer').tap();
        await expectCover('writer');
        await advance('writer','slides');
        await page.close();
        continue;
      }
      await advance('slides','data');
      await stage.locator('.stage-demo').hover();
      await hold('data');
      await control('writer').click();
      await expectCover('writer');
      // Hover the margin around the picker, away from the links and image.
      const area=await stage.boundingBox(),buttons=await stage.locator('.stage-picker').boundingBox();
      const cover = await stage.locator('.stage-demo').boundingBox();
      const gap = (buttons.x + buttons.width + cover.x) / 2;
      assert(gap > area.x && gap < cover.x);
      await page.mouse.move(gap,buttons.y+buttons.height/2);
      await hold('writer');
      await page.mouse.move(1,1);
      await advance('writer','slides');
      await page.keyboard.press('Tab');
      assert(await stage.evaluate(el=>el.contains(document.activeElement)));
      await page.keyboard.press('Home');
      await expectCover('writer');
      await page.keyboard.press('ArrowDown');
      await expectCover('slides');
      assert(await control('slides').evaluate(el=>el===document.activeElement));
      await page.keyboard.press('ArrowUp');
      await expectCover('writer');
      assert(await control('writer').evaluate(el=>el===document.activeElement));
      await page.keyboard.press('End');
      await expectCover('references');
      await hold('references');
      await page.keyboard.press('Tab');
      assert(await stage.locator('.stage-demo').evaluate(el=>el===document.activeElement));
      await hold('references');
      await page.keyboard.press('Tab');
      assert(await stage.evaluate(el=>!el.contains(document.activeElement)));
      await scroll(true);
      await advance('references','writer');
      await page.emulateMedia({reducedMotion:'reduce'});
      await hold('writer');
      await control('slides').click();
      await page.mouse.move(1,1);
      await expectCover('slides');
      assert.equal(await stage.locator('.stage-demo img').evaluate(img=>img.getAnimations().length),0);
      await page.emulateMedia({reducedMotion:'no-preference'});
      const network=async options=>page.evaluate(change=>{
        Object.assign(navigator.connection,change).dispatchEvent(new Event('change'));
      },options);
      await network({saveData:true});
      await hold('slides');
      await network({saveData:false,effectiveType:'slow-2g'});
      await hold('slides');
      await network({effectiveType:'4g'});
      await advance('slides','data');
      const hide=hidden=>page.evaluate(value=>{
        Object.defineProperty(document,'hidden',{value,configurable:true});
        document.dispatchEvent(new Event('visibilitychange'));
      },hidden);
      await hide(true);
      await hold('data');
      await hide(false);
      await scroll(false);
      await hold('data');
      await scroll(true);
      // An automatic decode settling after manual selection must not win.
      await page.evaluate(()=>{
        const original=HTMLImageElement.prototype.decode;
        HTMLImageElement.prototype.decode=function(){
          HTMLImageElement.prototype.decode=original;
          return new Promise(resolve=>{window.finishCover=resolve});
        };
      });
      await page.clock.fastForward(5000);
      await stage.locator('[aria-busy=true]').waitFor();
      await control('slides').click();
      await expectCover('slides');
      await page.evaluate(()=>window.finishCover());
      await hold('slides');
      await page.mouse.move(1,1);
      await advance('slides','data');
      await page.close();
    }
    assert.deepEqual(errors,[]);
    console.log('Cover · 5 s, hover, keyboard, touch, motion, data saver, visibility and late decode OK');
  } finally {await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
