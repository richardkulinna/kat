import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { withManagedReferenceAI } from './managed-reference-ai.mjs';

const origin = 'https://tools.kulinna.art';
const finder = '/api/toolkit/account/reference-ai';
const settings = '/konto/referenzsuche/';
const exampleKey = 'sk-proj-testfixture0123456789';

test('managed reference search requires a grant and keeps the central key encrypted', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(readFileSync(new URL('./account-managed-reference-schema.sql', import.meta.url), 'utf8'));
  db.exec('CREATE TABLE kulinna_account_limits (key TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL)');
  const env = {
    KT_REFERENCE_ENCRYPTION_KEY: Buffer.alloc(32, 64).toString('base64url'),
    KT_ACCOUNTS: {prepare(sql) {
      const query = db.prepare(sql);
      const wrap = parameters => ({
        first: () => query.get(...parameters),
        run: () => query.run(...parameters),
        bind: (...values) => wrap(values),
      });
      return wrap([]);
    }},
  };
  const accounts = {
    owner: {role:'owner', username:'owner', products:1, managed_reference_ai:1},
    allowed: {role:'member', username:'allowed', products:1, managed_reference_ai:1},
    denied: {role:'member', username:'denied', products:1, managed_reference_ai:0},
    artisticOnly: {role:'member', username:'artisticOnly', products:2, managed_reference_ai:1},
    otherApp: {role:'member', username:'otherApp', products:1, managed_reference_ai:1},
  };
  const searches = [];
  const worker = withManagedReferenceAI({fetch: () => new Response('fallback')},{
    readBrowser: req => accounts[req.headers.get('cookie')],
    readPaired: req => req.headers.get('x-kulinna-installation') === 'test-device' &&
      req.headers.get('authorization') === 'Bearer allowed' ? accounts.allowed : null,
    canUseReferences: account => account.username !== 'otherApp',
    search: input => { if(input.context.csl?.title==='Budget test') throw Object.assign(new Error(),{code:'budget'}); searches.push(input); return {title:'Matched test source'}; },
  });
  const call = (path, method, headers = {}, body) => worker.fetch(new Request(origin+path,{
    method, headers, body,
  }),env);
  const form = name => ({origin,cookie:name,'content-type':'application/x-www-form-urlencoded'});
  const api = name => ({origin,cookie:name,'content-type':'application/json'});
  const query = JSON.stringify({csl:{title:'Matched test source'}, model:'ignored'});
  assert.equal((await call(settings,'POST',{...form('owner'),origin:'https://elsewhere.test'},'key='+exampleKey)).status,403);
  assert.equal((await call(settings,'POST',form('allowed'),'key='+exampleKey)).status,403);
  assert.equal((await call(finder,'POST',api('allowed'),query)).status,503);
  assert.match((await call(settings,'POST',form('owner'),'key='+exampleKey)).headers.get('location'),/gespeichert/);
  const saved = db.prepare('SELECT nonce,ciphertext FROM kulinna_reference_settings').get();
  assert.equal(Buffer.from(saved.nonce,'base64url').length,12);
  assert.ok(!JSON.stringify(saved).includes(exampleKey));
  assert.deepEqual(await (await call(finder,'GET',api('owner'))).json(),{available:true});
  for (const name of ['denied','artisticOnly','otherApp']) assert.equal((await call(finder,'POST',api(name),query)).status,403);
  assert.equal((await call(finder,'POST',api('guest'),query)).status,401);

  const local = {origin:'https://toolkit.kulinna.invalid',authorization:'Bearer allowed','content-type':'application/json'};
  assert.equal((await call(finder,'OPTIONS',local)).status,204);
  assert.equal((await call(finder,'POST',local,query)).status,401);
  const matched = await call(finder,'POST',{...local,'x-kulinna-installation':'test-device'},query);
  assert.equal(matched.status,200);
  assert.equal(matched.headers.get('access-control-allow-origin'),local.origin);
  assert.deepEqual(await matched.json(),{title:'Matched test source'});
  assert.equal(searches[0].apiKey,exampleKey);
  assert.equal(searches[0].model,undefined);
  for (let i=0;i<5;i++) assert.equal((await call(finder,'POST',api('allowed'),query)).status,200);
  assert.equal((await call(finder,'POST',api('allowed'),query)).status,429);
  assert.equal(searches.length,6);
  const limited=await call(finder,'POST',api('owner'),JSON.stringify({csl:{title:'Budget test'}}));
  assert.equal(limited.status,422);
  assert.deepEqual(await limited.json(),{code:'budget'});
  assert.match((await call(settings,'POST',form('owner'),'action=remove')).headers.get('location'),/ungueltig/);
  assert.match((await call(settings,'POST',form('owner'),'key=')).headers.get('location'),/ungueltig/);
  assert.deepEqual(db.prepare('SELECT nonce,ciphertext FROM kulinna_reference_settings').get(),saved);
  accounts.owner.managed_reference_ai = 0;
  assert.equal((await call(finder,'GET',api('owner'))).status,403);
  assert.deepEqual(await (await call(finder,'GET',api('allowed'))).json(),{available:true});
  assert.equal(await (await call('/','GET')).text(),'fallback');
});
