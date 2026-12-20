import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {withToolsSite} from './tools-site.mjs';

test('Review page loads separately and the inline and downloadable PDF are identical',async()=>{
  const read=name=>readFile(new URL('./site-media/'+name,import.meta.url));
  const pdf=await read('sternwarte.pdf'), image=await read('sternwarte-1.webp');
  const app=withToolsSite(null,{review92:pdf.toString('base64'),firstPage92:image.toString('base64')});
  for(const [path,type,disposition,expected] of [
    ['sternwarte-1.webp','image/webp','inline',image],
    ['sternwarte.pdf','application/pdf','inline',pdf],
    ['sternwarte.pdf?download=1','application/pdf','attachment',pdf],
  ]){
    const res=await app.fetch(new Request('https://tools.kulinna.art/muster/'+path));
    assert.equal(res.headers.get('content-type'),type);
    assert.equal(res.headers.get('content-disposition'),disposition+'; filename="'+path.split('?')[0]+'"');
    assert.deepEqual(Buffer.from(await res.arrayBuffer()),expected);
  }
});
