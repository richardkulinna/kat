import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {withToolsSite} from './tools-site.mjs';

test('Study example has two references, editable document and matching PDF downloads',async()=>{
  const assets={};
  for(const ext of ['docx','pdf']) assets[ext+'101']=await readFile(new URL('./site-media/lernen101.'+ext,import.meta.url),'base64');
  const app=withToolsSite(null,assets);
  for(const ext of ['docx','pdf','ris']) for(const method of ['GET','HEAD']){
    const res=await app.fetch(new Request('https://tools.kulinna.art/muster/lernen.'+ext,{method}));
    assert.equal(res.status,200);
    assert.ok(res.headers.get('content-disposition').includes('Lernen.'+ext));
    if(method==='HEAD') assert.equal(await res.text(),'');
    else if(ext==='ris') assert.deepEqual((await res.text()).match(/^DO  - .+/gm),['DO  - 10.1111/j.1467-9280.2006.01693.x','DO  - 10.1126/science.1199327']);
    else assert.equal(Buffer.from(await res.arrayBuffer()).toString('base64'),assets[ext+'101']);
  }
});
