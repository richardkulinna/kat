import {readFileSync} from "node:fs";
import {strict as assert} from "node:assert";
import {randomUUID} from "node:crypto";
import {runInNewContext} from "node:vm";

const calls = [];
let listener = null, reply = [1,2,0];
const webview = {
  addEventListener(event,fn){assert.equal(event,"message"); listener=fn},
  removeEventListener(event,fn){assert.equal(listener,fn); listener=null},
  postMessage(message) {
    calls.push(message);
    if(reply === false) throw new Error("offline");
    listener({data:{...message, requestId:"unrelated", order:[] }});
    if (reply !== undefined) listener({data:{...message,order:reply}});
  }
};
const window={chrome:{webview}};
const localStorage={getItem:()=>null};
const read = runInNewContext(readFileSync(new URL("../../toolkit-v085-index.js", import.meta.url),"utf8")+
  "\ntoolkitIndex85", {window, crypto:{randomUUID}, localStorage,
  toolkitDocumentVersionScope:()=>"test",setTimeout,clearTimeout});
const files=[{id:"A",modified:100,blob:new Blob(["x"]),browserFileHandle:{}},
  {id:"B",modified:200,kind:"folder"},{id:"C",modified:200}];
async function check(){
  const result=await read(files);
  assert.equal(result.length,3);
  assert.equal(result[0],files[1]);
  assert.equal(result[1],files[2]);
  assert.equal(result[2],files[0]);
  assert.equal(listener,null);
}
await check();
assert.equal(calls.length,0);
window.toolkitNativeIndex85=true;
await check();
assert.equal(calls.length,1);
assert.deepEqual(JSON.parse(calls[0].payload),[["A",100],["B",200],["C",200]]);
for(reply of [null,[0,1,1],[9,9,9],[2,1,0],[1,2],false,undefined]) await check();
const count=calls.length;
localStorage.getItem=()=>"1";
await check();
assert.equal(calls.length,count);
console.log("Index bridge passed, including disabled, stale, malformed and timeout paths.");
