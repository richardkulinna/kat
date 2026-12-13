import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname, join, resolve} from 'node:path';
import {promisify} from 'node:util';
import {portalApps} from './portal-apps.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.KULINNA_PLAYWRIGHT_MODULE || 'playwright-core');
const [htmlPath = 'toolkit/kulinna-toolkit.html', directory = 'web/site-media/apps'] = process.argv.slice(2);
const appUrl = 'https://tools.kulinna.art/toolkit/studio/';
const viewport = {width: 1920, height: 1080};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const waits = {
  documents: '#home-workspace[data-docs-explorer] #docs-back', home: '#home-workspace #docs-template', writer: '#writer-workspace .writer-document.ProseMirror',
  slides: '#slides-stage .slide-object', data: '#data-workspace .data-grid-cell:not(.data-current-cell)',
  pdf: '#pdf-viewer canvas', text: '#text-workspace .cm-content', references: '#refs-form',
  design: '#design-viewport', motion: '#motion-viewport', invoice: '#invoice-editor .invoice-editorial-paper text',
};

// Reuse the site's real application templates from the exact release bundle in a fresh browser profile.
const anchor = 'const toolkitWebsiteOpenedSamples = new Set();';
const fixture = String.raw`
window.toolkitPortalCapture = async (area) => {
  await toolkitLaunchView;
  const open = async module => {
    toolkitWebsiteOpenSample(module);
    await toolkitWebsiteSampleQueue;
    if (!toolkitWebsiteOpenedSamples.has(module)) throw new Error('Das Beispiel konnte nicht geöffnet werden.');
  };
  if (area === 'documents') {
    const rows = [];
    for (const workspace of ['writer','slides','data','pdf','text']) {
      const file = await toolkitWebsiteTemplateFile(workspace,toolkitWebsiteSamples[workspace]);
      const id='demo-'+workspace;
      rows.push({table:'documents',key:id,value:{id,workspace,filename:file.name,title:file.name,
        destination:'library',folder:'',blob:file,modified:Date.now()-rows.length*60000}});
    }
    await dr(rows);
    toolkitOpenHub(true,true);
    document.dispatchEvent(new Event('kulinna:archive-changed'));
  } else if (area === 'home') {
    us('home', {focus:false});
  } else if (area === 'invoice') {
    const form = toolkitInvoiceTemplateForm('service');
    Object.assign(form, {
      issuerName:'Studio Westkai', issuerAddress:'Hafenstraße 4\n20457 Hamburg', taxNumber:'DE123456789',
      recipientName:'Kulturwerk am Kai', recipientAddress:'Werftweg 12\n20457 Hamburg',
      service:'Gestaltung und Reinzeichnung', due:'2026-12-30',
    });
    await UY.invoice;
    const file = toolkitInvoiceDraftFile('Kulturwerk · Gestaltung', form);
    if (await Ls.invoice.openFile(file) === false) throw new Error('Die Beispielrechnung konnte nicht geöffnet werden.');
    us('invoice', {focus:false});
  } else await open(area);
  document.activeElement?.blur();
};`;

const encode = promisify(execFile);
const webp = `
from PIL import Image, ImageChops
import sys
with Image.open(sys.argv[1]) as source:
    rgb = source.convert('RGB')
    if rgb.size != (1920, 1080):
        raise ValueError(f'Unexpected screenshot size: {rgb.size}')
    rgb.save(sys.argv[2], lossless=True, method=6)
    with Image.open(sys.argv[2]) as output:
        if ImageChops.difference(rgb, output.convert('RGB')).getbbox() is not None:
            raise ValueError('WebP conversion changed the screenshot.')
`;

async function prepare(page, area) {
  await page.evaluate(area => window.toolkitPortalCapture(area), area);
  await page.waitForFunction(area => document.body.dataset.activeWorkspace === area, area==='documents'?'home':area);
  if(area==='documents') await page.locator('#home-archived-documents .home-document').nth(4).waitFor();
  await page.locator(waits[area] + ':visible').first().waitFor();
  if (area === 'text') await page.frameLocator('#code-preview-frame').getByRole('heading').first().waitFor();
  if (area === 'motion') {
    const ruler = page.locator('#motion-ruler');
    const {width, height} = await ruler.boundingBox();
    await ruler.click({position: {x: width * .65, y: height / 2}});
  }
  if (area === 'data') {
    await page.locator('#data-tab-charts').click();
    const toggle = page.locator('#data-chart-toggle');
    await toggle.waitFor();
    if (!await toggle.isEnabled()) throw new Error('Das Diagramm der Data-Vorlage fehlt.');
    if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
  }
  if (area === 'pdf') await page.waitForFunction(() => document.querySelector('#pdf-viewer canvas')?.width > 100);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(image => image.offsetWidth && image.currentSrc)
      .map(image => image.decode().catch(() => {})));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.mouse.move(viewport.width - 1, viewport.height - 1);
}

async function capture(browser, html, stage, {area, asset}) {
  const context = await browser.newContext({locale: 'de-DE', colorScheme: 'dark', reducedMotion: 'reduce', viewport, deviceScaleFactor: 1});
  try {
    await context.addInitScript(() => {
      if (window !== window.top) return;
      localStorage.setItem('kulinna-tour-v1', 'done');
      localStorage.setItem('kulinna-toolkit-preferences-v1', JSON.stringify({uiZoom:'110', appIconStyle:'glass'}));
    });
    await context.route('**/*', route => route.request().url() === appUrl
      ? route.fulfill({body: html, contentType: 'text/html; charset=utf-8'}) : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.setFixedTime(new Date('2026-12-11T12:00:00Z'));
    await page.goto(appUrl, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => !document.documentElement.hasAttribute('data-toolkit-booting'));
    await prepare(page, area);
    const png = join(stage, asset + '.png');
    const image = join(stage, asset + '.webp');
    await page.screenshot({path:png, animations:'disabled', caret:'hide'});
    assert.deepEqual(errors, [], `Browserfehler bei ${asset}`);
    await encode(process.env.KULINNA_PYTHON || 'python3', ['-c', webp, png, image]);
    const bytes = await readFile(image);
    console.log(`${asset}.webp · ${bytes.length} Byte`);
    return [asset, {sha256:sha256(bytes), bytes:bytes.length}];
  } catch (error) {
    throw new Error(`Bildschirmaufnahme für ${asset} fehlgeschlagen.`, {cause:error});
  } finally {
    await context.close();
  }
}

assert.deepEqual(portalApps.map(app => app.area).sort(), Object.keys(waits).sort(), 'Jede App braucht eine Aufnahme.');
assert.equal(new Set(portalApps.map(app => app.asset)).size, portalApps.length);
const output = resolve(directory);
const source = await readFile(htmlPath);
const html = source.toString('utf8');
const version = /<meta name="kulinna-version" content="(\d+\.\d+\.\d+)">/.exec(html)?.[1];
if (!version || html.split(anchor).length !== 2) throw new Error('Das gebaute Toolkit mit Website-Vorlagen wird benötigt.');
const instrumented = html.replace(anchor, anchor + fixture);

await mkdir(dirname(output), {recursive:true});
const stage = await mkdtemp(join(dirname(output), '.toolkit-app-capture-'));
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROME_BIN || process.env.KULINNA_CHROMIUM, args:['--no-sandbox']});
  const images = [];
  for (let index = 0; index < portalApps.length; index += 3) {
    const batch = await Promise.allSettled(portalApps.slice(index, index + 3).map(app => capture(browser, instrumented, stage, app)));
    for (const result of batch) {
      if (result.status === 'rejected') throw result.reason;
      images.push(result.value);
    }
  }
  await writeFile(join(stage, 'manifest.json'), JSON.stringify({version, sourceSha256:sha256(source), ...viewport, images:Object.fromEntries(images)}, null, 2) + '\n');
  await mkdir(output, {recursive:true});
  for (const filename of [...portalApps.map(({asset}) => asset + '.webp'), 'manifest.json']) {
    await rename(join(stage, filename), join(output, filename));
  }
  console.log(`Toolkit ${version} · ${images.length} Bildschirmaufnahmen · ${output}`);
} finally {
  await browser?.close();
  await rm(stage, {recursive:true, force:true});
}
