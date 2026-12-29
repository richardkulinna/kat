// Rebuild both example PDFs after changing the source sheets or document styles.
const {chromium} = require('playwright-core');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

async function create() {
  const {pdfSheets110} = await import('./tools-site.mjs');
  const css = (await fs.readFile(path.join(__dirname,'portal.css'),'utf8')).split('/* sheet110-start */')[1].split('/* sheet110-end */')[0];
  const type = [];
  for (const [family,weight,file] of [
    ['Inter',400,'site-media/fonts/inter-400.woff2'],
    ['Inter',700,'site-media/fonts/inter-700.woff2'],
    ['Kulinna',800,'../assets/fonts/kulinna-extrabold.woff2']
  ]) {
    const encoded = await fs.readFile(path.join(__dirname,file),'base64');
    type.push(`@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${encoded}) format('woff2')}`);
  }
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/chromium'});
  try {
    const page = await browser.newPage({viewport:{width:656,height:460}});
    await page.emulateMedia({media:'print'});
    for (const id of ['a','b']) {
      const sheets = pdfSheets110(id==='b').filter(Boolean);
      await page.setContent(`<!doctype html><html lang="de"><head><meta charset="utf-8">
        <title>Sternennacht · Fassung ${id.toUpperCase()}</title>
        <style>${type.join('')} ${css}
          @page{size:656px 460px;margin:0}body{margin:0;-webkit-print-color-adjust:exact}
        </style></head><body>${sheets.join('')}</body></html>`);
      await page.evaluate(()=>document.fonts.ready);
      assert(await page.locator('.sheet110').evaluateAll(nodes=>nodes.every(el=>el.scrollHeight<=el.clientHeight)));
      await page.pdf({printBackground:true,preferCSSPageSize:true,tagged:true,
        path:path.join(__dirname,'site-media','sternennacht-'+id+'.pdf')});
    }
  } finally {await browser.close()}
}
create().catch(error=>{console.error(error);process.exitCode=1});
