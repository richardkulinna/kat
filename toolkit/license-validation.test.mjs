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

test("authenticated browser policy applies scoped grants and changes watermark status without a signer", async () => {
  const policy = {protocol:1, linked:true, username:"member", expiresAt:Math.floor(Date.now()/1000)+3600,
    toolkitApps:["writer","text"], watermarkFree:true};
  const marker = new Map(), requests = [];
  let response = policy;
  const context = vm.createContext({
    crypto, AbortSignal, Event, setTimeout: () => 1, clearTimeout() {},
    location:{origin:site}, navigator:{onLine:true}, sessionStorage:{getItem:()=>null}, Q6:"", Eb:0, _u:"writer",
    document:{documentElement:{toggleAttribute(key,value) { marker.set(key,value); }},dispatchEvent() {}},
    fetch: async (url, options) => {
      requests.push({url,options});
      return Response.json(response);
    },
  });
  const runtime = vm.runInContext(scheduleCode + `\n({
    guest:()=>!toolkitAccountAttached(),
    allows:toolkitAccountHasAccess,
    unmarked:toolkitCanExportUnmarked,
    refresh:toolkitRefreshAccountAccess,
    logout:()=>toolkitSetAccountPolicy(null),
    setPaired:(token, installation, expiresAt)=>toolkitSetPairedAccount({token,installation,expiresAt,username:"member"}),
    legacy:()=>{Q6="verified-legacy-fixture";},
  })`, context);
  assert.equal(runtime.guest(),true);
  assert.equal(runtime.allows("slides"),true);
  assert.equal(runtime.unmarked(),false);
  runtime.setPaired("x".repeat(43), "y".repeat(43), policy.expiresAt);
  assert.equal(runtime.unmarked(),false, "A stored pairing credential alone is not a watermark entitlement");
  await runtime.refresh();
  assert.equal(requests[0].url,site+"/api/toolkit/account/access");
  assert.equal(requests[0].options.method,"POST");
  assert.equal(requests[0].options.credentials,"omit");
  assert.equal(requests[0].options.headers.Authorization,"Bearer "+"x".repeat(43));
  assert.equal(runtime.guest(),false);
  assert.equal(runtime.allows("writer"),true);
  assert.equal(runtime.allows("slides"),false);
  assert.equal(runtime.allows("home"),true);
  assert.equal(runtime.unmarked(),true);
  assert.equal(runtime.unmarked("text"),true);
  assert.equal(runtime.unmarked("pdf"),false);
  assert.equal(marker.get("data-account-active"),true);
  response = {...policy,toolkitApps:["writer"],watermarkFree:false};
  await runtime.refresh({force:true});
  assert.equal(runtime.allows("writer"),true);
  assert.equal(runtime.allows("text"),false);
  assert.equal(runtime.unmarked(),false);
  assert.equal(marker.get("data-account-active"),false);
  runtime.setPaired("", "", 0);
  await runtime.refresh({force:true});
  assert.equal(requests.at(-1).options.method,"GET");
  assert.equal(requests.at(-1).options.credentials,"same-origin");
  runtime.logout();
  runtime.legacy();
  assert.equal(runtime.unmarked(),true, "The existing verified signed session retains its offline entitlement");
});

test("a confirmed scope change retires signed output rights without losing desktop authentication", async () => {
  const ticket = Buffer.from(JSON.stringify({iss:"kulinna-accounts-v1",subject:"member",
    exp:Math.floor(Date.now()/1000)+3600})).toString("base64url") + ".signed-fixture";
  const stored = {};
  const context = vm.createContext({crypto,TextEncoder,Event, Q6:ticket, Eb:0, V6:null,
    pae:new TextDecoder(),fae:value=>Buffer.from(value,"base64url"),
    changeTicket(value) { context.Q6 = value; }, state:stored,
    gae: async () => stored,
  });
  const runtime = vm.runInContext(scheduleCode + `\n
    toolkitLicenseTransaction = async update => update(state);
    W6 = changeTicket;
    ({retire:toolkitRetireAccountTicket, allowed:toolkitStoredAccountAllowed,
      getCredential:()=>toolkitAccountCredential, unmarked:toolkitCanExportUnmarked,
      forgetCredential:()=>{toolkitAccountCredential="";}})`, context);
  assert.equal(runtime.unmarked(),true);
  await runtime.retire(ticket, 0);
  assert.equal(runtime.unmarked(),false);
  runtime.forgetCredential();
  assert.equal(await runtime.allowed(ticket, 1),false);
  assert.equal(runtime.getCredential(),ticket);
});

const pairedVaultCode = await readFile(new URL("./toolkit-paired-account-vault.js", import.meta.url), "utf8");
const pairedAccountFixture = suffix => ({username:"member", token:suffix.repeat(43),
  installation:"i".repeat(43), expiresAt:Math.floor(Date.now()/1000)+3600});

function pairedVaultFixture({origin = "https://toolkit.local", supportsNative = true, state = {}} = {}) {
  let native = null;
  const calls = [];
  let writeFails = false;
  const runtime = vm.runInNewContext(pairedVaultCode + `\n({load:toolkitLoadPairedCredential,
    save:toolkitSavePairedCredential, remove:toolkitDeletePairedCredential})`, {
    crypto, TextEncoder, TextDecoder, location:{origin}, toolkitLicenseSite:site, toolkitPairedAccount:null,
    toolkitLicenseTransaction:async mutate=>mutate(state), toolkitIsPairedAccount:account=>account?.expiresAt * 1000 > Date.now(),
    IT:()=>({}), Lz:async (action, input)=>{
      calls.push(action);
      if (!supportsNative) return "";
      if (action === "paired-write" || action === "paired-import" && !native) {
        if (writeFails) throw new Error("Windows vault unavailable");
        native = JSON.parse(input);
      }
      if (action === "paired-remove" && (!input || input === native?.token)) native = null;
      return "1:" + JSON.stringify(native);
    },
  });
  return {runtime,calls, failWrites:()=>{writeFails = true;}};
}

test("Windows verifies migration before deleting plaintext and revocation targets the previous credential", async () => {
  const original = pairedAccountFixture("a"), next = pairedAccountFixture("b");
  const state = {pairedAccount: original};
  const {runtime,calls} = pairedVaultFixture({state});
  assert.equal((await runtime.load()).token,original.token);
  assert.deepEqual(calls,["paired-read","paired-import"]);
  assert.equal(Object.hasOwn(state,"pairedAccount"),false);
  assert.equal(Object.hasOwn(state,"encryptedPairing"),false);
  await runtime.save(next,()=>true);
  await runtime.remove(original.token);
  assert.equal((await runtime.load()).token,next.token);
  await runtime.remove();
  assert.equal(await runtime.load(),null);
  const pending = {pairedAccount:original};
  const failed = pairedVaultFixture({state:pending});
  failed.failWrites();
  await assert.rejects(failed.runtime.load(),/vault unavailable/);
  assert.equal(pending.pairedAccount,original);
});

test("older hosts encrypt local credentials and the hosted web app keeps only its server session", async () => {
  const account = pairedAccountFixture("a");
  const state = {pairedAccount:account};
  const {runtime,calls} = pairedVaultFixture({state,supportsNative:false});
  assert.equal((await runtime.load()).token,account.token);
  assert.equal(Object.hasOwn(state,"pairedAccount"),false);
  assert.equal(state.encryptedPairing.key.extractable,false);
  assert.ok(state.encryptedPairing.cipher.byteLength > 0);
  assert.deepEqual(calls,["paired-read"]);
  assert.equal((await runtime.load()).token,account.token);
  await runtime.remove(account.token);
  assert.equal(await runtime.load(),null);
  const webState = {pairedAccount:account};
  const web = pairedVaultFixture({state:webState,origin:site});
  assert.equal(await web.runtime.load(),null);
  await web.runtime.save(account,()=>true);
  assert.equal(Object.hasOwn(webState,"pairedAccount"),false);
  assert.equal(Object.hasOwn(webState,"encryptedPairing"),false);
  assert.deepEqual(web.calls,[]);
});
