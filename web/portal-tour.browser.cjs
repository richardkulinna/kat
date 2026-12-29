// Run after portal-build.mjs. Pass an optional folder for section screenshots.
// The editor itself is covered by KULINNA_ALL_DEMOS=1 in portal-carousel.browser.cjs.
const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const {mkdir} = require('node:fs/promises');
const {join} = require('node:path');

const origin = 'https://tools.kulinna.art/';
const apps = ['writer', 'slides', 'data', 'references'];
const regions = ['#zusammenspiel', '.look-tour', '#starten'];
const screenshots = process.argv[2];

async function run() {
  const {withToolsSite} = await import('./tools-site.mjs');
  const {default:assets} = await import('./generated/portal-assets.mjs');
  const site = withToolsSite({fetch:()=>Response.json({version:assets.captureVersion})}, assets);
  if (screenshots) await mkdir(screenshots, {recursive:true});
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/chromium'});
  const errors = [];

  async function visit(width, height, javaScriptEnabled=true, reducedMotion='reduce') {
    const page = await browser.newPage({viewport:{width,height}, javaScriptEnabled, reducedMotion, hasTouch:width<=390});
    page.setDefaultTimeout(7000);
    page.on('pageerror', e=>errors.push(e.message));
    await page.route('**/*', async route=>{
      const url = route.request().url();
      if (!url.startsWith(origin)) return route.abort();
      // Keep this test local and isolate the website from the 20 MB release.
      if (url.startsWith(origin+'toolkit/vorschau/')) return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
      const response = await site.fetch(new Request(url));
      await route.fulfill({status:response.status, headers:Object.fromEntries(response.headers),
        body:Buffer.from(await response.arrayBuffer())});
    });
    await page.goto(origin);
    await page.evaluate(()=>document.fonts.ready);
    return page;
  }

  async function checkLayout(page, capture=true) {
    const {width} = page.viewportSize();
    const tour = page.locator('.showcase-home');
    assert.equal(await tour.locator('section.product-story').count(),4);
    assert(await tour.locator('#starten a[href="/toolkit/studio/"]').isVisible());
    assert.match(await tour.locator('#starten a[download]').getAttribute('href'), /Kulinna%20Toolkit%20Setup\.exe$/);
    const sections = [];
    for (const app of apps) {
      const section = tour.locator('section.product-story').filter({has:page.locator('a[data-tour-app="'+app+'"]')});
      const link = section.locator('a[data-tour-app="'+app+'"]');
      const shelf = tour.locator('.store-shelf [href*="#app='+app+'"]');
      assert(await link.isVisible(), app);
      assert.equal(await link.evaluate(a=>a.href),await shelf.evaluate(a=>a.href),app);
      sections.push([app,section]);
    }
    for (const selector of regions) sections.push([selector.slice(1),tour.locator(selector)]);
    for (const [name,section] of sections) {
      await section.scrollIntoViewIfNeeded();
      const clipped = await section.evaluate(root=>{
        const elements = [root,...root.querySelectorAll('h2,h3,p,a,button,input,select')];
        return elements.filter(el=>{
          if (!el.getClientRects().length || el.closest('[aria-hidden=true]')) return false;
          const {left,right} = el.getBoundingClientRect();
          return left < -1 || right > innerWidth+1;
        }).map(el=>el.tagName+' '+el.textContent.trim().slice(0,40));
      });
      assert.deepEqual(clipped,[],name+' at '+width);
      const moving = await section.evaluate(root=>root.getAnimations({subtree:true}).filter(animation=>
        animation.playState==='running' && animation.effect.getKeyframes().some(frame=>
          ['transform','translate','rotate','scale'].some(prop=>prop in frame))).length);
      assert.equal(moving,0,'Reduced motion in '+name);
      if (screenshots && capture) {
        await section.screenshot({path:join(screenshots,name+'-'+width+'.png')});
      }
    }
    // Data stays readable in brand green even when the slide changes.
    const palettes = new Set(), sheets = new Set();
    const slide = page.locator('.night-poster');
    for (const style of await tour.locator('.look-tour input[type=radio]').all()) {
      await style.check();
      palettes.add(await slide.evaluate(el=>getComputedStyle(el).backgroundImage));
      assert.equal(await slide.locator('.look-scene:visible').getAttribute('data-slide-scene'),await style.inputValue());
      sheets.add(await page.locator('.night-input thead tr:nth-child(2) th').first().evaluate(el=>[
        getComputedStyle(el).backgroundColor,getComputedStyle(el).fontFamily].join(' ')));
    }
    assert.equal(sheets.size,1);
    assert.equal(palettes.size,3,'Three distinct slide palettes');
    const sheet = tour.locator('.night-input table');
    assert.equal(await sheet.locator('th[scope=col]:visible').count(),4,'Four data columns at '+width);
    const clipped=await sheet.evaluate(table=>{
      const bounds=table.parentElement.getBoundingClientRect();
      return [...table.querySelectorAll('th,td')].filter(cell=>{
        const r=cell.getBoundingClientRect();
        return r.left<bounds.left-1 || r.right>bounds.right+1 || cell.scrollWidth>cell.clientWidth+1;
      }).map(cell=>cell.textContent.trim());
    });
    assert.deepEqual(clipped,[],'Complete Data cells at '+width);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), 'Page overflow at '+width);
    assert.equal(await page.locator('iframe[src*="/toolkit/vorschau/"]').count(),0);
  }

  try {
    for (const [width,height] of [[320,740],[390,844],[768,1024],[1024,768],[1440,960]]) {
      const page = await visit(width,height);
      await checkLayout(page);
      const dialog = page.locator('#werkzeuge dialog[open]');
      // A filtered-out app must still open from its own feature section.
      await page.locator('#werkzeuge input[type=search]').fill('Projektbudget');
      for (const app of apps) {
        const link = page.locator('a[data-tour-app="'+app+'"]');
        if (width<=390) await link.tap();
        else await link.press('Enter');
        await dialog.waitFor();
        const iframe = dialog.locator('iframe');
        assert.equal(await iframe.getAttribute('data-area'),app);
        assert.equal(new URL(await iframe.getAttribute('src'),origin).hash,'#demo='+app);
        assert.equal(await dialog.locator('.shot-footer a').evaluate(a=>a.href),await link.evaluate(a=>a.href));
        await page.keyboard.press('Escape');
        await dialog.waitFor({state:'hidden'});
        assert(await link.evaluate(el=>document.activeElement===el),'Return focus to '+app+' at '+width);
      }
      const field = page.locator('#night-guests');
      const slider = page.locator('#night-slider');
      const cells = page.locator('.night-input [data-guests]');
      const free = page.locator('.night-input [data-free]');
      const used = page.locator('.night-input [data-occupancy]');
      const labels = page.locator('.night-chart span');
      for (const column of [cells,free,used]) assert.equal(await column.count(),3);
      if (width > 940) {
        const tops=await page.locator('.night-example h3 img').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().top));
        assert(Math.abs(tops[0]-tops[1])<1,'Data and Present share a baseline');
      }
      const bars = page.locator('.night-chart i');
      const aligned = await bars.evaluateAll(nodes => nodes.map(el=>el.getBoundingClientRect().left));
      assert(Math.max(...aligned)-Math.min(...aligned)<1,'Aligned chart origins');
      for (const [i,value] of ['0','200','100'].entries()) {
        await cells.nth(i).fill(value);
        assert.equal(await labels.nth(i).textContent(),value);
        assert.equal(await field.inputValue(),value);
        assert.equal(await slider.inputValue(),value);
        assert.equal(await free.nth(i).inputValue(),String(200-Number(value)));
        assert.equal(await used.nth(i).inputValue(),String(Number(value)/2));
      }
      const widths = await bars.evaluateAll(nodes => nodes.map(el=>el.getBoundingClientRect().width));
      assert(widths[0]===0 && widths[1]>0 && Math.abs(widths[1]-2*widths[2])<1,'Consistent 0–200 scale');
      // Sunday is still selected, with the handle at the midpoint.
      await slider.scrollIntoViewIfNeeded();
      const rect=await slider.boundingBox();
      if(width<=390){
        await slider.tap({position:{x:rect.width*.75,y:rect.height/2}});
      }else{
        await slider.hover();
        await page.mouse.down();
        await page.mouse.move(rect.x+rect.width*.75,rect.y+rect.height/2,{steps:5});
        await page.mouse.up();
      }
      const moved=Number(await slider.inputValue());
      assert(moved>100 && moved<200,'Slider changes the selected day at '+width);
      assert.equal(await field.inputValue(),String(moved));
      assert.equal(await cells.last().inputValue(),String(moved));
      assert.deepEqual(await labels.allTextContents(),['0','200',String(moved)]);
      const changed=await bars.last().evaluate(el=>el.getBoundingClientRect().width);
      assert(Math.abs(changed-widths[1]*moved/200)<1,'Sunday bar follows slider');
      const percent=used.last();
      if(width<=390) await percent.tap();
      else await percent.click();
      assert.equal(await percent.evaluate(el=>document.activeElement===el),true);
      await percent.fill('38,5');
      assert.equal(await cells.last().inputValue(),'77');
      assert.equal(await free.last().inputValue(),'123');
      assert.equal(await slider.inputValue(),'77');
      assert.equal(await labels.last().textContent(),'77');
      await free.last().fill('99');
      assert.equal(await percent.inputValue(),'50,5');
      assert.equal(await slider.inputValue(),'101');
      assert.equal(await labels.last().textContent(),'101');
      await field.fill('99');
      assert.equal(await cells.last().inputValue(),'99');
      await cells.last().fill('201');
      assert.equal(await labels.last().textContent(),'99','Reject overflow');
      await cells.last().blur();
      assert.equal(await cells.last().inputValue(),'99','Restore valid value on blur');
      for (const i of [2,1,0]) await cells.nth(i).fill(['120','180','90'][i]);
      await free.first().fill('136');
      assert.equal(await page.locator('.night-chart span').first().textContent(),'64');
      assert.equal(await page.locator('#werkzeuge input[type=search]').inputValue(),'Projektbudget');
      for (const [source,destination] of [['#zusammenspiel','#diagramm'],['.look-tour','#marke']]) {
        await page.locator(source+' a[href="'+destination+'"]').first().click();
        await page.locator(destination).waitFor();
        if (destination==='#diagramm') {
          const inputs=page.locator('.portal-counts input');
          assert.equal(await inputs.first().inputValue(),'64');
          assert.equal(await page.locator('[data-chart-total]').textContent(),'334');
          await inputs.nth(1).fill('77');
          await inputs.first().fill('101');
        }
        await page.goBack();
        await page.locator(source).waitFor();
        assert.equal(await slider.inputValue(),'101');
        assert.equal(await free.first().inputValue(),'99');
        assert.equal(await used.nth(1).inputValue(),'38,5');
        assert.equal(await page.locator('.night-chart span').nth(1).textContent(),'77');
      }
      await page.close();
      console.log(width+' px OK');
    }
    const basic = await visit(390,844,false);
    await checkLayout(basic,false);
    await basic.close();
    const motion = await visit(1440,960,true,'no-preference');
    for (const [selector,animation] of [['.night-chart','night-grow'],['.tour-bars','tour-grow']]) {
      const chart = motion.locator(selector);
      await chart.scrollIntoViewIfNeeded();
      await motion.waitForFunction(([selector,animation])=>
        document.querySelector(selector).getAnimations({subtree:true}).some(a=>a.animationName===animation),
        [selector,animation]);
    }
    await motion.locator('#guests-1').fill('140');
    await motion.locator('#guests-1').blur();
    assert.equal(await motion.locator('.night-chart').evaluate(el=>el.getAnimations({subtree:true}).some(a=>a.animationName==='night-grow')),false);
    for (const app of apps) {
      const link = motion.locator('a[data-tour-app="'+app+'"]');
      await link.click();
      await motion.locator('#werkzeuge dialog[open] iframe[data-area="'+app+'"]').waitFor({state:'attached'});
      await motion.keyboard.press('Escape');
      await motion.locator('#werkzeuge dialog').waitFor({state:'hidden'});
    }
    await motion.close();
    assert.deepEqual(errors,[]);
    console.log('Product tour, filtered search, demo targets, keyboard, touch, focus, motion settings and static links OK');
  } finally {await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
