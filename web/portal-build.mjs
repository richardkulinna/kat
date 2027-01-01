import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { portalCaptures as portalApps } from './portal-apps.mjs';

const directory = new URL('./generated/', import.meta.url);
await mkdir(directory, { recursive: true });
const inputs = {
  inter400: ['site-media/fonts/inter-400.woff2','base64'],
  inter700: ['site-media/fonts/inter-700.woff2','base64'],
  montserrat400: ['site-media/fonts/montserrat-400.woff2','base64'],
  brand800: ['../assets/fonts/kulinna-extrabold.woff2','base64'],
  review92: ['site-media/sternwarte.pdf', 'base64'],
  firstPage92: ['site-media/sternwarte-1.webp', 'base64'],
  compare110a: ['site-media/sternennacht-a.pdf','base64'],
  compare110b: ['site-media/sternennacht-b.pdf','base64'],
  docx101: ['site-media/lernen101.docx', 'base64'],
  pdf101: ['site-media/lernen101.pdf', 'base64'],
  docx91: ['site-media/sample91.docx', 'base64'],
  pdf91: ['site-media/sample91.pdf', 'base64'],
  css: ['portal.css', 'utf8'],
  motion: ['portal-motion.mjs', 'utf8'],
  preview: ['portal-preview.mjs', 'utf8'],
  previewBridge: ['portal-preview-bridge.js', 'utf8'],
  previewStyles: ['portal-preview.css', 'utf8'],
  originalPreviewStyles: ['portal-original-preview.css', 'utf8'],
  previewIndexedDB: ['site-media/vendor/fake-indexeddb.js', 'utf8'],
  previewModels: ['portal-preview-models.json', 'utf8'],
  logo: ['site-media/toolkit-logo.svg', 'utf8'],
};
const assets = Object.fromEntries(await Promise.all(Object.entries(inputs).map(async ([key, [path, encoding]]) => [
  key, await readFile(new URL(path, import.meta.url), encoding),
])));
// A real, read-only KTF1 fixture. It contains only fictional meeting notes.
function sample115() {
  const files=[
    ['Einladungen','Treffpunkt.txt','Treffpunkt am Nordtor um 20 Uhr.'],
    ['Einladungen','Anfahrt.txt','Die Buslinie 5 hält vor dem Nordtor.'],
    ['Einladungen','Kontakt.txt','Bitte im Sekretariat der Sternwarte melden.'],
    ['Programm','Führung.txt','Um 21 Uhr öffnet sich die Kuppel.'],
    ['Programm','Vortrag.txt','Sternbilder im Herbst, Beginn um 20 Uhr.'],
    ['Presse','Kurzmeldung.txt','Die Sternwarte lädt zur offenen Nacht ein.']
  ];
  const enc=new TextEncoder();
  const sha=data=>createHash('sha256').update(data).digest('hex');
  const list=items=>['l',items];
  const obj=fields=>['o',Object.entries(fields)];
  const sizes={},parts=[],rows=[];
  for(const id of new Set(files.map(([folder])=>folder))) {
    rows.push(list([id,obj({id,kind:'folder',name:id,parent:''})]));
  }
  for(const [folder,filename,content] of files) {
    const data=enc.encode(content),hash=sha(data),path='Daten/'+hash;
    sizes[path]=[data.length,hash];
    parts.push(data);
    const id='probe115-'+parts.length;
    const modified=Date.parse('2026-09-10T12:00:00Z');
    rows.push(list([id,obj({id,folder,filename,title:filename.slice(0,-4),workspace:'text',destination:'library',
      modified,blob:['b',path,'text/plain',filename,modified]})]));
  }
  const stores={
    'kulinna-toolkit':obj({documents:list(rows),sources:list([]),pdfs:list([]),decks:list([]),fileLocations:list([])}),
    'kulinna-writer':obj({session:list([])}),'kulinna-toolkit-code':obj({workspaces:list([])}),
    'kulinna-medien':obj({images:list([])}),'kulinna-toolkit-project-files':obj({contents:list([]),records:list([])})
  };
  const manifest=enc.encode(JSON.stringify({format:'kulinna-transfer-1',version:'0.115.0',created:'2026-09-10T12:00:00Z',
    settings:[],documents:rows.length,stores,sizes}));
  const header='KTF1'+String(manifest.length).padStart(12,'0')+sha(manifest);
  return Buffer.concat([Buffer.from(header),manifest,...parts]).toString('base64');
}

assets.sample115=sample115();
const viewport = await readFile(new URL('../toolkit/viewport-102.js', import.meta.url), 'utf8');
// The portal's CSP allows only external stylesheets. Keep the shared animation
// but serve its highlight rule from portal.css instead of injecting a style tag.
const fallSource = await readFile(new URL('../toolkit/fall109.js',import.meta.url),'utf8');
const fall109 = fallSource.replace('document.head.append(css);','');
if (fall109 === fallSource || !assets.css.includes('::highlight(fall109)')) {
  throw new Error('Das externe Stylesheet für die Buchstabenanimation fehlt oder die Einbindung hat sich geändert.');
}
const fall129 = await readFile(new URL('../toolkit/fall129.js',import.meta.url),'utf8');
assets.motion = [viewport,fall109,fall129,assets.motion].join('\n');
const capture = JSON.parse(await readFile(new URL('site-media/apps/manifest.json', import.meta.url), 'utf8'));
if (!/^\d+\.\d+\.\d+$/.test(capture.version)) throw new Error('Ungültige Version der Bildschirmaufnahmen.');
if (process.env.KULINNA_VERIFY_CAPTURE) {
  const source = await readFile(process.env.KULINNA_VERIFY_CAPTURE);
  if (createHash('sha256').update(source).digest('hex') !== capture.sourceSha256 ||
      !source.includes(`<meta name="kulinna-version" content="${capture.version}">`)) {
    throw new Error('Das Toolkit wurde geändert. Erzeuge die Bilder mit web/capture-toolkit-apps.mjs erneut.');
  }
}
assets.captureVersion = capture.version;
// Resize once during the release build. Never transform a capture at the edge.
// ImageMagick 7 uses magick, 6 uses convert. Keep the original lossless capture.
const run = promisify(execFile);
const tool = await run('magick',['-version']).then(()=>'magick',()=> 'convert');
async function thumbnail(asset, width) {
  const file = fileURLToPath(new URL(`site-media/apps/${asset}.webp`, import.meta.url));
  const {stdout} = await run(tool, ['-limit','thread','1', file, '-filter','Lanczos',
    '-resize', String(width), '-strip','-quality','85', 'webp:-'], {encoding:'buffer'});
  return stdout.toString('base64');
}
assets.showcase = Object.fromEntries(await Promise.all(portalApps.map(async ({asset}) => {
  const [screenshot, icon] = await Promise.all([
    readFile(new URL(`site-media/apps/${asset}.webp`, import.meta.url), 'base64'),
    readFile(new URL(`../toolkit/app-icons/glass/${asset==="documents"?"kulinna-toolkit":asset==="explorer"?"documents":asset}.svg`, import.meta.url), 'utf8'),
  ]);
  const hash = createHash('sha256').update(screenshot, 'base64').digest('hex');
  if (capture.images[asset]?.sha256 !== hash) throw new Error(`Bildschirmaufnahme für ${asset} passt nicht zum Manifest.`);
  const small = await thumbnail(asset,768);
  const large = await thumbnail(asset,1440);
  return [asset, {screenshot, icon, 768:small, 1440:large}];
})));
assets.revision = createHash('sha256').update(JSON.stringify(assets)).digest('hex').slice(0, 12);
await writeFile(new URL('portal-assets.mjs', directory), `export default ${JSON.stringify(assets)};\n`);

const provider = await readFile(new URL('../toolkit/toolkit-v035-reference-provider.js', import.meta.url), 'utf8');
await writeFile(new URL('managed-reference-provider.mjs', directory),
  provider + '\nexport { toolkitReferenceWebSearch };\n');
