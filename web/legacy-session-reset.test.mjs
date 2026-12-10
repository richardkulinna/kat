import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withLegacySessionReset } from './legacy-session-reset.mjs';

const cutoff = 1796925000;
const day = 86400;
const url = 'https://tools.kulinna.art';
const browserCookie = expiration =>
  `__Host-kat-session=${expiration}.e5baf85f-6f74-4417-ade6-85d821c2345a.${'a'.repeat(64)}`;
const signedShape = claims =>
  Buffer.from(JSON.stringify(claims)).toString('base64url') + '.' + 'b'.repeat(86);
const env = {KT_COMPONENTS: {get: async () => String(cutoff)}};

test('sends old browser sessions through anonymously and still forwards new ones for verification', async () => {
  const service = withLegacySessionReset({fetch: request => new Response(request.headers.get('cookie'))});
  const oldCookie = browserCookie(cutoff + day / 2);
  const newCookie = browserCookie(cutoff + day / 2 + 1);
  const request = cookie => new Request(url + '/konto/art', {headers: {cookie: 'prefs=light; ' + cookie}});
  assert.equal(await (await service.fetch(request(oldCookie), env)).text(), 'prefs=light');
  assert.equal(await (await service.fetch(request(newCookie), env)).text(), 'prefs=light; ' + newCookie);
});

test('rejects native tickets issued before reset, including perpetual tickets, and honors CORS', async () => {
  let forwarded = 0;
  const service = withLegacySessionReset({fetch: () => { forwarded++; return new Response('origin'); }});
  const request = exp => new Request(url + '/api/toolkit/license/check', {method:'POST',
    headers:{origin:'null', authorization:'Bearer ' + signedShape({exp})}});
  for (const exp of [cutoff + 30 * day, undefined]) {
    const reply = await service.fetch(request(exp), env);
    assert.equal(reply.status, 403);
    assert.equal(reply.headers.get('access-control-allow-origin'), 'null');
    assert.deepEqual(await reply.json(), {protocol:1, status:'revoked'});
  }
  assert.equal(await (await service.fetch(request(cutoff + 30 * day + 1), env)).text(), 'origin');
  assert.equal(forwarded, 1);
});

test('prevents old pairing results from signing a client in again and advertises the cutoff', async () => {
  const service = withLegacySessionReset({
    fetch: () => Response.json({ticket:signedShape({exp:cutoff + 30 * day - 1})}),
  });
  const reply = await service.fetch(new Request(url + '/api/toolkit/device/status?code=example'), env);
  assert.equal(reply.status, 410);
  const policy = await service.fetch(new Request(url + '/api/toolkit/account/session-policy'), env);
  assert.deepEqual(await policy.json(), {protocol:1, legacy:true, legacyIssuedAfter:cutoff});
  assert.equal(policy.headers.get('cache-control'), 'private, no-store');
});
