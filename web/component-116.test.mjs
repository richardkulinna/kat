import test from 'node:test';
import assert from 'node:assert/strict';
import {withComponentUpdates} from './component-updates.mjs';

test('immutable component ranges, stale resume and chunk boundaries',async()=>{
  const worker=withComponentUpdates({});
  const sha='a'.repeat(64),tag='"'+sha+'"';
  const env={KT_COMPONENTS:{getWithMetadata:()=>({
    metadata:{size:10,digest:'sha256:'+sha},
    value:new ReadableStream({start(c){
      for(const s of ['012','34','56789'])c.enqueue(new TextEncoder().encode(s));
      c.close();
    }})
  })}};
  const fetch=(range,guard,method='GET')=>worker.fetch(new Request(
    'https://tools.kulinna.art/toolkit/components/v0.116.0/from-0.115.0.gz',
    {method,headers:{Range:range,...guard&&{'If-Range':guard}}}),env);
  for(const [range,expected] of [['bytes=3-','3456789'],['bytes=2-6','23456'],['bytes=-3','789'],['bytes=0-0','0']]){
    const res=await fetch(range,tag);
    assert.equal(res.status,206);
    assert.equal(res.headers.get('Content-Length'),String(expected.length));
    assert.equal(res.headers.get('ETag'),tag);
    assert.equal(await res.text(),expected);
  }
  assert.equal((await fetch('bytes=10-')).status,416);
  assert.equal((await fetch('bytes=5-3')).status,416);
  const old=await fetch('bytes=6-','"old"');
  assert.equal(old.status,200);
  assert.equal(await old.text(),'0123456789');
  assert.equal((await fetch('bytes=5-',tag,'HEAD')).status,200);
});
