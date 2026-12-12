import test from 'node:test';
import assert from 'node:assert/strict';
import {validate,checkReview,checkBytes,repo,branch,workflow} from './candidate.mjs';
const sha='a'.repeat(40), repository={full_name:repo};
const run={id:42,run_attempt:1,repository,head_repository:repository,head_sha:sha,
  head_branch:branch,event:'push',path:workflow,status:'completed',conclusion:'success'};
const artifact={id:3,name:'web-'+sha+'-1',expired:false,workflow_run:{id:42,head_sha:sha},digest:'sha256:'+'1'.repeat(64)};
const get=(r=run,a=artifact)=>validate(r,a,sha,42,1);
test('bind reviewed build to exact artifact',()=>checkReview(get(),structuredClone(get())));
for(const key of Object.keys(run))test('require run '+key,()=>assert.throws(()=>get({...run,[key]:null})));
for(const key of Object.keys(artifact))test('require artifact '+key,()=>assert.throws(()=>get(run,{...artifact,[key]:null})));
for(const key of Object.keys(get()))test('bind review '+key,()=>assert.throws(()=>checkReview(get(),{...get(),[key]:null})));
for(const key of ['id','head_sha'])test('bind artifact origin '+key,()=>assert.throws(()=>get(run,{...artifact,workflow_run:{...artifact.workflow_run,[key]:null}})));
for(const args of [['',42,1],[sha,0,1],[sha,42,0]])test('validate identity '+args.join('-'),()=>assert.throws(()=>validate(run,artifact,...args)));
test('require exact content',()=>assert.throws(()=>checkBytes(Buffer.from('fixture'))));
test('reject extra approval fields',()=>assert.throws(()=>checkReview(get(),{...get(),extra:true})));
test('known synthetic hash',()=>checkBytes(Buffer.alloc(0),'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'));
test('ignore unrelated build metadata',()=>assert.deepEqual(get({...run,number:8}),get()));
