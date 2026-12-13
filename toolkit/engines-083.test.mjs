import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const source=readFileSync(new URL('./src/engines/embedded.js',import.meta.url),'utf8');

test('offline factories create no caches on boot and reuse exports',()=>{
  let caches=0;
  const context={Map:class extends Map{constructor(){super();caches++}},
    WeakMap:class extends WeakMap{constructor(){super();caches++}}};
  runInNewContext(source,context,{contextCodeGeneration:{strings:false,wasm:false}});
  const engines=context.ToolkitRender83;
  assert.equal(caches,0);
  for(const name of ['write','data','design','motion','pdf','present','invoice','code']){
    assert.equal(engines[name](),engines[name]());
  }
  assert.equal(caches,2);
});
const engines=runInNewContext(source+'\nToolkitRender83',{document:{getSelection:()=>null}});
test('code invalidates on theme, close and external assets',()=>{
  const {render,release}=engines.code();
  const session={},doc={length:8};
  let calls=0;
  const run=(mode='json',theme='dark')=>render(session,doc,mode,theme,()=>({markup:String(++calls)}));
  assert.equal(run(),run());
  run('json','light');
  release(session);
  run('json','light');
  run('html');run('html');
  assert.equal(calls,5);
});
test('PDF prioritises visible sheets and preserves focused content',()=>{
  const frames=Array.from({length:9},(_,i)=>({offsetTop:i*100,offsetHeight:99,firstChild:{},
    contains:node=>node===i,querySelector:()=>null,replaceChildren(){this.firstChild=null}}));
  const cache=engines.pdf().sheetCache({scrollTop:400,clientHeight:100},{offsetTop:0},()=>0);
  assert.equal(cache.nextPage(new Set(frames)),frames[4]);
  frames.forEach(cache.park);
  cache.trim();
  assert.ok(frames[0].firstChild);
  assert.equal(frames[1].firstChild,null);
});
test('motion restores the canvas even if drawing a blurred layer fails',()=>{
  let saved=0;
  const ctx={save(){saved++},restore(){saved--},getTransform:()=>({a:1,b:0})};
  assert.throws(()=>engines.motion().draw(ctx,{fps:60},{},1,null,null,
    ()=>({scale:1,opacity:100,blur:2}),()=>{throw Error('draw failed')}),/draw failed/);
  assert.equal(saved,0);
});
