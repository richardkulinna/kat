import { mkdir, readFile, writeFile } from 'node:fs/promises';

const directory = new URL('./generated/', import.meta.url);
await mkdir(directory, { recursive: true });
const inputs = {
  css: ['portal.css', 'utf8'],
  motion: ['portal-motion.mjs', 'utf8'],
  preview: ['portal-preview.mjs', 'utf8'],
  previewStyles: ['portal-preview.css', 'utf8'],
  indexedDB: ['site-media/vendor/fake-indexeddb.js', 'utf8'],
  indexedDBLicense: ['site-media/vendor/fake-indexeddb.LICENSE', 'utf8'],
  logo: ['site-media/toolkit-logo.svg', 'utf8'],
  previewBase64: ['site-media/write.webp', 'base64'],
};
const assets = Object.fromEntries(await Promise.all(Object.entries(inputs).map(async ([key, [path, encoding]]) => [
  key, await readFile(new URL(path, import.meta.url), encoding),
])));
await writeFile(new URL('portal-assets.mjs', directory), `export default ${JSON.stringify(assets)};\n`);
