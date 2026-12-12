const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const {join} = require('node:path');
const {chromium} = require('playwright-core');

const origin = 'https://tools.kulinna.art';
const assetFile = (name, encoding) => readFile(join(__dirname, name), encoding);

async function run() {
  const {withToolsSite} = await import('./tools-site.mjs');
  const {portalApps} = await import('./portal-apps.mjs');
  const showcase = Object.fromEntries(await Promise.all(portalApps.map(async ({asset}) => [asset, {
    screenshot: await assetFile(`site-media/apps/${asset}.webp`, 'base64'),
    icon: await assetFile(`../toolkit/app-icons/original/${asset}.svg`, 'utf8'),
  }])));
  const assets = {
    css: await assetFile('portal.css', 'utf8'), motion: await assetFile('portal-motion.mjs', 'utf8'),
    logo: await assetFile('site-media/toolkit-logo.svg', 'utf8'), previewBase64: await assetFile('site-media/apps/write.webp', 'base64'),
    showcase,
  };
  const worker = withToolsSite({fetch: () => Response.json({version:'0.52.0'})}, assets);
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  const errors = [];
  try {
    async function open(preferences) {
      const context = await browser.newContext(preferences);
      await context.route('**/*', async route => {
        if (!route.request().url().startsWith(origin)) return route.abort();
        const result = await worker.fetch(new Request(route.request().url()));
        await route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body:Buffer.from(await result.arrayBuffer())});
      });
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(origin);
      const section = page.locator('.portal-apps');
      const track = section.getByRole('list', {name:'App-Vorschauen'});
      const current = name => section.locator('[data-app-current]').getByRole('link', {name:`${name} im Browser öffnen`, exact:true}).waitFor();
      const previous = section.getByRole('button', {name:'Vorherige App'});
      const next = section.getByRole('button', {name:'Nächste App'});
      return {context,page,section,track,previous,next,current};
    }

    const finderPage = await open({viewport:{width:1366,height:768},reducedMotion:'reduce'});
    const finder = finderPage.page.locator('.portal-finder');
    const query = finder.getByRole('searchbox');
    const results = finder.getByRole('link');
    const screenshot = process.env.KULINNA_FINDER_SCREENSHOT;
    if (screenshot) await finderPage.page.screenshot({path:screenshot});
    assert.equal(await results.count(),10);
    await query.fill('präsentation');
    assert.equal(await results.count(),1);
    await query.press('ArrowDown');
    assert.equal(await finderPage.page.evaluate(() => document.activeElement.hash),'#app=slides&editor=1');
    await finderPage.page.keyboard.press('Escape');
    assert.equal(await query.inputValue(),'');
    await query.fill('zzzz');
    assert.match(await finder.getByRole('status').innerText(),/Kein Treffer/);
    await finder.getByRole('button').click();
    assert.equal(await results.count(),10);
    await query.fill('Brief schreiben');
    assert.equal(await results.count(),1);
    await query.press('Enter');
    await finderPage.page.waitForURL('**/studio/#app=writer&editor=1');
    await finderPage.context.close();

    const desktop = await open({viewport:{width:1440,height:940},reducedMotion:'no-preference'});
    const {page,track,previous,next,current,section} = desktop;
    await current('Docs');
    assert.equal(await section.getByRole('button').count(),2);
    assert.equal(await section.locator('output').count(),0);
    assert.equal(await track.locator(':scope > [inert][aria-hidden=true]').count(),2);
    await section.scrollIntoViewIfNeeded();
    await section.evaluate(element => {
      if (element.getAnimations().length) element.getAnimations()[0].finish();
    });
    const arrows = [await previous.boundingBox(),await next.boundingBox()];
    assert(Math.abs(arrows[0].y-arrows[1].y)<1 && arrows[1].x-arrows[0].x>1000);
    await next.hover();
    const peak = await next.evaluate(button => {
      getComputedStyle(button).scale;
      const animation = button.getAnimations().find(animation => animation.transitionProperty === 'scale');
      const duration = animation.effect.getComputedTiming().duration;
      animation.pause();
      animation.currentTime = duration * .75;
      const scaleAtPeak = Number(getComputedStyle(button).scale);
      animation.finish();
      return {duration,scaleAtPeak,settled:Number(getComputedStyle(button).scale)};
    });
    assert.equal(peak.duration,300);
    assert(peak.scaleAtPeak > peak.settled && peak.settled > 1);
    await page.mouse.move(0,0);
    assert.equal(await next.evaluate(button => getComputedStyle(button).getPropertyValue('--portal-state-duration').trim()),'200ms');
    await page.evaluate(() => {
      const track = document.getElementById('portal-app-track');
      window.appScroll = [];
      track.addEventListener('scroll', () => appScroll.push(track.scrollLeft / track.clientWidth));
    });
    await previous.click();
    await current('Rechnungen');
    const backward = await page.evaluate(() => appScroll.splice(0));
    assert(backward.some(value => value > .12 && value < .88), 'Previous moves one viewport to the left before wrapping');
    assert(backward.every(value => value < 1.03 || value > 9.95), 'Previous skips the intervening apps');
    await next.click();
    await current('Docs');
    const forward = await page.evaluate(() => appScroll.splice(0));
    assert(forward.some(value => value > 10.12 && value < 10.88), 'Next moves one viewport to the right before wrapping');
    assert(forward.every(value => value > 9.95 || value < 1.03), 'Next skips the intervening apps');

    await track.focus();
    await track.press('ArrowRight');
    await current('Write');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('href')),'/toolkit/studio/#app=writer');
    await track.press('End');
    await current('Rechnungen');
    await page.mouse.move(0,0);
    await track.press('Space');
    await page.waitForTimeout(7200);
    await current('Rechnungen');
    await track.evaluate(element => element.blur());
    await current('Docs');
    if (process.env.KULINNA_CAROUSEL_SCREENSHOT) await page.screenshot({path:process.env.KULINNA_CAROUSEL_SCREENSHOT});
    await desktop.context.close();

    const mobile = await open({viewport:{width:390,height:844},colorScheme:'dark',hasTouch:true,reducedMotion:'reduce'});
    if (screenshot) await mobile.page.screenshot({path:screenshot+'.mobile.png'});
    await mobile.current('Docs');
    await mobile.section.scrollIntoViewIfNeeded();
    assert.equal(await mobile.next.evaluate(button => getComputedStyle(button).transitionDuration),'0s');
    const visibleShot = mobile.track.locator('[data-app-current] .portal-app-screen');
    await visibleShot.waitFor();
    const box = await visibleShot.boundingBox();
    const y = box.y + box.height * .6;
    const cdp = await mobile.context.newCDPSession(mobile.page);
    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x:48,y}]});
    for (const x of [85,130,180,230,282,339]) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await mobile.current('Rechnungen');
    await mobile.next.tap();
    await mobile.current('Docs');
    assert(await mobile.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await mobile.context.close();

    const staticPage = await open({javaScriptEnabled:false,viewport:{width:320,height:844}});
    assert.equal(await staticPage.track.getByRole('link').count(),10);
    await staticPage.context.close();
    assert.deepEqual(errors,[]);
    console.log('Infinite wrap in both directions, auto wrap, focus pause, keyboard link, touch wrap, reduced motion and script-free links.');
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
