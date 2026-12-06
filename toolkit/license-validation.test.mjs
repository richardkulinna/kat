import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";
import vm from "node:vm";
import {patchToolkitLicenseValidation} from "./cloudflare-license-validation.mjs";

const site = "https://tools.kulinna.art";
const native = "https://toolkit.kulinna.invalid";
const endpoint = `${site}/api/toolkit/license/check`;
const encoder = new TextEncoder();
const base64 = data => Buffer.from(data).toString("base64url");
const signedKey = await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"}, true, ["sign", "verify"]);
const config = await crypto.subtle.exportKey("jwk", signedKey.privateKey);
const expires = () => Math.floor(Date.now() / 1000) + 3600;

async function sign({product = "kulinna-toolkit", permission = "unmarked-output", subject = "owner", exp = expires()} = {}) {
  const payload = base64(encoder.encode(JSON.stringify({product,permission,subject,exp})));
  return payload + "." + base64(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"}, signedKey.privateKey, encoder.encode(payload)));
}

const fixture = `const api = "/api/toolkit/", nativeOrigin = "${native}", siteOrigin = "${site}";
const utf8 = new TextEncoder();
const now = () => Math.floor(Date.now()/1000);
const ownerSession = (request,env,verify) => env.KAT_PASSWORD && verify(request,env.KAT_PASSWORD);
function deviceCorsOrigin(request) {
  const path = new URL(request.url).pathname;
  if (path !== api+"device/start" && path !== api+"device/status") return null;
  const origin = request.headers.get("origin");
  return origin === nativeOrigin || origin === "null" ? origin : null;
}
function json(request, body, status = 200) {
  const headers = {"content-type":"application/json; charset=utf-8", "cache-control":"no-store", vary:"Origin"};
  const origin = deviceCorsOrigin(request);
  if (origin) headers["access-control-allow-origin"] = origin;
  return new Response(JSON.stringify(body), {status,headers});
}
async function issueTicket(env) {
  const license = await env.KT_STORE.get("license:owner","json");
  if (!license?.subject || license.enabled !== true || !env.KT_LICENSE_KEY) return null;
  return env.sign({subject:license.subject});
}
async function currentRelease(env) {}
async function limited(request, env) { return !env.allow; }
export function withToolkit(base, verify) {
  return {async fetch(request,env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith(api)) {
      return json(request,null,404);
    }
    return base.fetch(request,env);
  }};
}`;
const workerSource = process.env.KULINNA_TOOLKIT_WORKER_FIXTURE
  ? await readFile(process.env.KULINNA_TOOLKIT_WORKER_FIXTURE, "utf8")
  : fixture;
const {withToolkit} = await import("data:text/javascript;base64," + Buffer.from(patchToolkitLicenseValidation(workerSource)).toString("base64"));
const worker = withToolkit({fetch: () => new Response(null, {status:404})}, (req, password) =>
  password === "test" && req.headers.get("cookie") === "fixture=active");

function send({origin = native, ticket, activeBrowser = false, method = "POST", allow = true, license = {enabled:true, subject:"owner"}, signingKey = config} = {}) {
  const request = new Request(endpoint, {method, headers:{origin,
    ...(ticket ? {authorization:"Bearer " + ticket} : {}), ...(activeBrowser ? {cookie:"fixture=active"} : {}),
  }});
  return worker.fetch(request, {
    allow, sign, KAT_PASSWORD:"test", KT_LICENSE_KEY: JSON.stringify(signingKey),
    KT_AUTH_LIMIT:{limit: async () => ({success:allow})},
    KT_STORE:{get: async key => { assert.equal(key,"license:owner"); return license; }},
  });
}

async function assertStatus(response, code, status) {
  assert.equal(response.status, code);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const data = await response.json();
  assert.equal(data.protocol, 1);
  assert.equal(data.status, status);
  return data;
}

test("same-origin website login renews its license while an expired or missing cookie is guest", async () => {
  const guest = await send({origin:site});
  await assertStatus(guest, 401, "login-required");
  const owner = await assertStatus(await send({origin:site, activeBrowser:true}), 200,"valid");
  assert.equal(JSON.parse(Buffer.from(owner.ticket.split(".")[0], "base64url")).subject, "owner");
  await assertStatus(await send({origin:site, ticket:await sign(), activeBrowser:false}), 200,"valid");
});

test("native and downloaded HTML require a valid paired credential and receive restricted CORS", async () => {
  const token = await sign();
  const preflight = await send({method:"OPTIONS"});
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get("access-control-allow-headers"),"Authorization");
  const paired = await send({ticket:token});
  assert.equal(paired.headers.get("access-control-allow-origin"),native);
  await assertStatus(paired,200,"valid");
  await assertStatus(await send({origin:"null",ticket:token}),200,"valid");
  await assertStatus(await send({activeBrowser:true}),401,"login-required");
  const foreign = await send({origin:"https://example.test", ticket:token});
  assert.equal(foreign.status,403);
  assert.equal(foreign.headers.get("access-control-allow-origin"),null);
  assert.equal(await foreign.json(),null);
});

test("only an authenticated license record can explicitly revoke a previously valid session", async () => {
  const token = await sign();
  await assertStatus(await send({ticket:token, license:{enabled:false, subject:"owner"}}),403,"revoked");
  await assertStatus(await send({ticket:token, license:{enabled:true, subject:"changed"}}),403,"revoked");
  await assertStatus(await send({ticket:token, license:null}),503,"retry");
  await assertStatus(await send({ticket:token, allow:false}),429,"retry");
  await assertStatus(await send({ticket:await sign({exp:1})}),401,"expired");
  await assertStatus(await send({ticket:await sign({product:"other-product"})}),401,"unverified");
  await assertStatus(await send({ticket:await sign({permission:"other-permission"})}),401,"unverified");
  const prefix = token.slice(0, token.indexOf(".") + 1);
  await assertStatus(await send({ticket:prefix + "A".repeat(86)}),401,"unverified");
});

const scheduleCode = await readFile(new URL("./toolkit-v032-license.js", import.meta.url), "utf8");
const schedule = vm.runInNewContext(scheduleCode + "\n({slot:toolkitLicenseSlot, claim:toolkitLicenseClaim, minute:toolkitLicenseMinute})", {crypto});

test("one persisted random local minute, a shared lease, and online catch-up after a missed day", () => {
  const state = {};
  const longAbsence = {days:{"2026-12-03":{checked:true,minute:80}}};
  const local = (day, hour, minute) => new Date(2026, 11, day, hour, minute).getTime();
  const argument = {ticket:"fixture", online:true, allowBrowser:false, force:false};
  assert.equal(schedule.slot(state, local(4,0,1), ()=>1439).slot.minute, 1439);
  assert.equal(schedule.slot(state, local(4,2,2), ()=>3).slot.minute, 1439);
  assert.equal(schedule.claim(state,local(4,23,58),argument).claim,undefined);
  const plan = schedule.claim(state,local(4,23,59),argument);
  assert.ok(plan.claim);
  assert.equal(schedule.claim(state,local(4,23,59),argument).claim,undefined);
  state.days["2026-12-04"].checked = true;
  delete state.claim;
  assert.equal(schedule.slot(state,local(5,0,0),()=>1000).slot.catchUp,false);
  assert.equal(schedule.claim(state,local(5,21,0),{...argument,online:false}).claim,undefined);
  const next = schedule.slot(state,local(6,0,1),()=>1350);
  assert.equal(next.slot.minute,1350);
  assert.equal(next.slot.catchUp,true);
  assert.ok(schedule.claim(state,local(6,0,1),argument).claim);
  assert.equal(schedule.slot(longAbsence,local(6,0,1),()=>1350).slot.catchUp,true);
  assert.ok(schedule.claim(longAbsence,local(6,0,1),argument).claim);
  delete longAbsence.claim;
  longAbsence.days["2026-12-06"].retryAt = local(6,0,23);
  assert.equal(schedule.claim(longAbsence,local(6,0,2),{...argument,force:true}).claim,undefined);
  assert.equal(schedule.claim(longAbsence,local(6,0,3),{...argument,online:false}).claim,undefined);
  assert.ok(schedule.claim(longAbsence,local(6,0,4),{...argument,force:true}).claim);
  delete longAbsence.claim;
  assert.equal(schedule.claim(longAbsence,local(6,0,4),{...argument,force:true}).claim,undefined);
  for (let count = 0; count < 3000; count++) {
    const minute = schedule.minute();
    assert.ok(Number.isInteger(minute) && minute >= 0 && minute < 1440);
  }
});
