import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rollOut} from './release.mjs';
for(const failure of ['activate','switch','check','none']){
  test('Worker and feed transaction: '+failure,async()=>{
    const calls=[];
    function step(name){
      calls.push(name);
      if(name===failure)throw Error(name);
    }
    const result=rollOut({
      activate:()=>step('activate'),
      switchChannels:()=>{step('switch');return ()=>step('undo')},
      check:()=>step('check'),
      restore:()=>step('restore')
    });
    if(failure==='none')await result;
    else await assert.rejects(result,AggregateError);
    assert.deepEqual(calls,{
      activate:['activate','restore'],
      switch:['activate','switch','restore'],
      check:['activate','switch','check','undo','restore'],
      none:['activate','switch','check']
    }[failure]);
  });
}
