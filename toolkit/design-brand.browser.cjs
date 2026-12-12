const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const {resolve} = require('node:path');
const {readFile} = require('node:fs/promises');

async function run() {
  const bundle = await readFile(resolve(process.argv[2] || 'toolkit/kulinna-toolkit.html'),'utf8');
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  try {
    const page = await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(()=>{ if(window===window.top) localStorage.setItem('kulinna-tour-v1','done'); });
    const origin='https://tools.kulinna.art/toolkit/studio/';
    await page.route('**/*', route=>route.request().url().startsWith(origin)
      ?route.fulfill({body:bundle,contentType:'text/html'}):route.abort());
    const profile={font:'Georgia',accent:'#bb3355',paper:'#f8f0dd',ink:'#222233',second:'#ffaa00'};
    await page.goto(origin+'#'+new URLSearchParams({app:'design',editor:'1',brand:JSON.stringify(profile)}));
    const lab=page.locator('.kt-design-lab');
    const open=()=>page.locator('#design-brand').click();
    const action=name=>lab.locator('[data-action='+name+']').click();
    const board=page.locator('#design-artboard');
    await open();
    assert.equal(await lab.locator('[name=accent]').inputValue(),profile.accent);
    await lab.locator('[name=name]').fill('Kultur');
    await action('save');
    const [download]=await Promise.all([page.waitForEvent('download'),action('css')]);
    assert.match(await readFile(await download.path(),'utf8'),/--brand-accent: #bb3355/);
    await action('proof');
    const count=()=>board.locator('[data-layer]').count();
    assert.equal(await count(),4);
    await open();
    await lab.locator('[name=componentName]').fill('Sommerfest');
    await action('record');
    await action('place');
    assert.equal(await count(),8);
    await page.keyboard.press('Control+z');
    assert.equal(await count(),4);
    await page.locator('[data-design-add=rectangle]').first().click();
    await open();
    await action('mesh');
    await board.locator('pattern image').first().waitFor({state:'attached'});
    await open();
    await lab.locator('[name=mask]').selectOption('ellipse');
    await action('effects');
    await board.locator('clipPath ellipse').first().waitFor({state:'attached'});
    await open();
    await action('variant');
    assert.equal(await count(),5);
    await page.setViewportSize({width:390,height:844});
    await page.locator('#design-brand').evaluate(button=>button.click());
    assert(await lab.locator('.kt-design-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth));
    assert.deepEqual(errors,[]);
    console.log('Brand handoff, CSS export, reusable component, undo, mesh, mask, variant and narrow dialog passed.');
  } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
