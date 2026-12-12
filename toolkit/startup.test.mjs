import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {runInNewContext} from "node:vm";

test("startup reads pending checkpoints together and applies them before snapshots", async () => {
  const calls = [];
  const docs = [{id:"a"},{id:"b"},{id:"c",active:true}];
  const context = {
    wh:{home:{},text:{documents:()=>docs,applyPending:(id,data)=>calls.push([id,data])}},
    Aet:(slot,area,id)=>[slot,area,id].join(":"),
    jG:async (area,id)=>{calls.push(["snapshot",id]);return {title:id}},
    Kv:async ()=>({transaction:()=>{calls.push(["transaction"]);return {objectStore:()=>({
      get(key){
        const req={result:key.endsWith("b")?undefined:{data:"changes"}};
        queueMicrotask(()=>req.onsuccess());
        return req;
      }
    })}}})
  };
  const src=await readFile(new URL("toolkit-v029-startup.js",import.meta.url),"utf8");
  const collect=runInNewContext(src+"\ntoolkitCollectStartupDrafts",context);
  const rows=["a","b","absent"].map((id,order)=>({id:"main:text:"+id,pending:true,order}));
  const result=await collect({rows});
  assert.deepEqual(calls,[["transaction"],["a","changes"],["snapshot","a"],["snapshot","b"],["snapshot","c"]]);
  assert.equal(result.main.rows[2].id,"main:text:absent");
  assert.equal(result.live.size,3);
  assert.equal(result.main.rows.at(-1).active,true);
  calls.length=0;
  await collect({rows:[]});
  assert.ok(calls.every(([kind])=>kind==="snapshot"));
});
