import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const bundle = new URL('./updated-bundle.js',import.meta.url);
test('CSV filter cache maintains source order, exact decimals and edit invalidation',{skip:!existsSync(bundle)},()=>{
  const text=readFileSync(bundle,'utf8');
  const begin=text.indexOf('function workerCSV93(){');
  const end=text.indexOf('\n}',begin);
  assert.notEqual(begin,-1);
  let result;
  const self={postMessage(obj,transfer){result=structuredClone(obj,{transfer})}};
  runInNewContext(text.slice(begin,end+2)+'; workerCSV93();',{self});
  let id=0;
  function filter(query,extra={}){
    self.onmessage({data:{id:++id,col:0,query,direction:0,...extra}});
    assert.equal(result.id,id);
    return [[...result.indexes],result.total];
  }
  const rows=[['211','Beleg'],['21','Beleg'],['-0,01','A'],['0,03','B']];
  assert.deepEqual(filter('2',{rows,direction:1}),[[1,0],'232']);
  assert.deepEqual(filter('21'),[[0,1],'232']);
  assert.deepEqual(filter('2'),[[0,1],'232']);
  assert.deepEqual(filter('211'),[[0],'211']);
  assert.deepEqual(filter('2',{change:{row:0,col:0,value:'31'}}),[[1],'21']);
  assert.deepEqual(filter(''),[[0,1,2,3],'52,02']);
  assert.deepEqual(filter('be',{col:1}),[[0,1],'0']);
  assert.deepEqual(filter('2',{rows:[['2']]}),[[0],'2']);
});
