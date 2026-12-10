import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { scryptSync } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { readKulinnaAccount, withKulinnaAccounts } from "./accounts.mjs";

const schema = await readFile(new URL("./account-schema.sql",import.meta.url),"utf8");
const native = "https://toolkit.kulinna.invalid";
const site = "https://tools.kulinna.art";
const setupCode = "Q".repeat(43);
const password = "owner fixture passphrase!";
const temporary = "temporary fixture passphrase!";
const personal = "personal fixture passphrase!";
const browserInstallation = "I".repeat(43);

function sql() {
  const database = new DatabaseSync(":memory:");
  database.exec(schema);
  const statement = (code,args = []) => ({
    bind(...bound) { return statement(code,bound); },
    first: async () => database.prepare(code).get(...args) ?? null,
    all: async () => ({results:database.prepare(code).all(...args)}),
    run: async () => ({meta:database.prepare(code).run(...args)}),
    runInBatch: () => ({meta:database.prepare(code).run(...args)}),
  });
  const binding = {
    prepare: code => statement(code),
    async batch(statements) {
      database.exec("BEGIN TRANSACTION");
      try {
        const results = statements.map(item=>item.runInBatch());
        database.exec("COMMIT");
        return results;
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
  };
  return {binding,database};
}
const modules = {"/index.html":"<link href=\"./styles.css\"><a href=\"./studio/type.html\">Artistic</a>",
  "/studio/type.html":"<h1>Typostudio</h1>","/studio/studio.mjs":"export const type = true;","/styles.css":"main{}"};
const origin = {async fetch() { return new Response("legacy origin"); }};
function cookies(response) {
  return response.headers.getSetCookie().map(value=>value.split(";")[0]).join("; ");
}
function request(path,{method = "GET", data, jar, origin = site, headers = {}} = {}) {
  const body = data ? new URLSearchParams(data) : undefined;
  const normalized = new Headers(headers);
  if (method === "POST" || method === "OPTIONS") normalized.set("Origin",origin);
  if (jar) normalized.set("Cookie",jar);
  return new Request(site+path,{method,headers:normalized,body});
}
const api = "/api/toolkit/account/";
async function signClaims(key,ticket) {
  const [claims,signature] = ticket.split(".");
  const options = {name:"ECDSA",hash:"SHA-256"};
  return crypto.subtle.verify(options,key,Buffer.from(signature,"base64url"),new TextEncoder().encode(claims));
}

test("sign-in accepts an existing Web Crypto password record", async t => {
  const {binding,database} = sql();
  t.after(() => database.close());
  const encoder = new TextEncoder();
  const credential = "record fixture phrase ü";
  const salt = Uint8Array.from({length:16}, (_,index) => index);
  const key = await crypto.subtle.importKey("raw",encoder.encode(credential),"PBKDF2",false,["deriveBits"]);
  const digest = await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",iterations:600_000,salt},key,256);
  const record = "pbkdf2-v1." + Buffer.from(salt).toString("base64url") + "." + Buffer.from(digest).toString("base64url");
  database.prepare("INSERT INTO kulinna_accounts(username,password,role,created_at) VALUES (?,?,?,?)")
    .run("record-fixture",record,"member",Math.floor(Date.now()/1000));
  const main = withKulinnaAccounts(origin);
  const signIn = password => main.fetch(request("/login",{
    method:"POST",data:{username:"record-fixture",password},
  }),{KT_ACCOUNTS:binding});
  assert.equal((await signIn("wrong fixture phrase")).status,401);
  const signedIn = await signIn(credential);
  assert.equal(signedIn.status,303);
  assert.equal(signedIn.headers.get("location"),"/konto/");
  assert.match(cookies(signedIn),/__Host-kulinna-account=[A-Za-z0-9_-]{43}/);
});

test("sign-in accepts a provisioned, standard scrypt password record", async t => {
  const {binding,database} = sql();
  t.after(() => database.close());
  const credential = "record fixture phrase ü";
  const salt = Uint8Array.from({length:16}, (_,index) => index);
  const digest = scryptSync(credential,salt,32,{N:32_768,r:8,p:3,maxmem:48*1024*1024});
  const record = "scrypt-v1." + Buffer.from(salt).toString("base64url") + "." + digest.toString("base64url");
  database.prepare("INSERT INTO kulinna_accounts(username,password,role,created_at) VALUES (?,?,?,?)")
    .run("record-fixture",record,"member",Math.floor(Date.now()/1000));
  const main = withKulinnaAccounts(origin);
  const send = options => main.fetch(request("/login",options),{KT_ACCOUNTS:binding});
  assert.equal((await send({method:"POST",data:{username:"record-fixture",password:"synthetic mismatch"}})).status,401);
  const loggedIn = await send({method:"POST",data:{username:"record-fixture",password:credential}});
  assert.equal(loggedIn.status,303);
  assert.match(cookies(loggedIn),/__Host-kulinna-account=[A-Za-z0-9_-]{43}/);
});

test("owner bootstrap, role and product grants, personal passwords, bound devices and revocation", async t => {
  const {binding,database} = sql();
  t.after(() => database.close());
  const signing = await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"]);
  const env = {
    KT_ACCOUNTS:binding,KT_OWNER_BOOTSTRAP:setupCode,
    KT_ACCOUNT_SIGNING_KEY:JSON.stringify(await crypto.subtle.exportKey("jwk",signing.privateKey)),
  };
  const main = withKulinnaAccounts(origin,{files:modules});
  const send = (path,options) => main.fetch(request(path,options),env);
  const post = (path,data,jar,extra) => send(path,{method:"POST",data,jar,...extra});
  const signIn = (username,pw,next) => post("/login",{username,password:pw,next:next||"/konto/"});
  const grant = (username,extra,jar) => post("/konto/",{action:"create",username,password:temporary,...extra},jar);
  const ownPassword = (jar,current,newPassword) => post("/konto/",{action:"password",current,password:newPassword,confirmation:newPassword},jar);

  const first = "/konto/einrichten/";
  assert.equal((await send(first)).status,200);
  assert.equal((await post(first,{setup:"invalid",password,confirmation:password})).status,403);
  const simultaneous = await Promise.all([
    post(first,{setup:setupCode,password,confirmation:password}),
    post(first,{setup:setupCode,password,confirmation:password}),
  ]);
  assert.deepEqual(simultaneous.map(item=>item.status).sort(),[303,404]);
  assert.equal((await send(first)).status,404);
  assert.equal(database.prepare("SELECT COUNT(*) AS count FROM kulinna_accounts WHERE role='owner'").get().count,1);
  assert.match(database.prepare("SELECT password FROM kulinna_accounts").get().password,/^scrypt-v1\./);

  assert.equal((await signIn("richardkulinna","failing fixture credential")).status,401);
  assert.equal((await send("/studio/type.html")).status,302);
  assert.equal((await post("/login",{username:"richardkulinna",password},null,{origin:"https://another.example"})).status,403);
  const ownerLogin = await signIn("RichardKulinna",password,"//attacker.example/");
  assert.equal(ownerLogin.status,303);
  assert.equal(ownerLogin.headers.get("location"),"/konto/");
  for (const header of ownerLogin.headers.getSetCookie()) assert.match(header,/Secure; HttpOnly; SameSite=Strict$/);
  const owner = cookies(ownerLogin);
  const ownerState = await readKulinnaAccount(request("/konto/",{jar:owner}),env);
  assert.equal(ownerState.role,"owner");
  assert.match(await (await send("/konto/",{jar:owner})).text(),/href="#admin"[^>]*>Konten verwalten/);
  assert.equal((await send("/toolkit/einstellungen/api/",{jar:owner})).headers.get("location"),"/toolkit/studio/?einstellungen=quellenfinder");
  assert.equal(await (await send("/toolkit/updates/latest.json")).text(),"legacy origin");
  const ownerArtistic = await (await send("/artistic-tools/",{jar:owner})).text();
  assert.match(ownerArtistic,/href="\/styles\.css"/);
  assert.match(ownerArtistic,/href="\/studio\/type\.html"/);

  assert.equal((await grant("helper",{admin:"1",toolkit:"1"},owner)).status,200);
  assert.equal((await grant("writer-user",{toolkit:"1"},owner)).status,200);
  assert.equal((await grant("richardkulinna",{admin:"1"},owner)).status,400);
  const helperFirst = cookies(await signIn("helper",temporary));
  assert.match(await (await send("/konto/",{jar:helperFirst})).text(),/>Passwort festlegen</);
  assert.equal((await grant("too-soon",{},helperFirst)).status,403);
  assert.equal((await send(api+"license",{jar:helperFirst})).status,403);
  const helper = cookies(await ownPassword(helperFirst,temporary,personal));
  assert(await readKulinnaAccount(request("/konto/",{jar:helper}),env));
  assert.equal(await readKulinnaAccount(request("/konto/",{jar:helperFirst}),env),null);
  assert.equal((await grant("shadow-admin",{admin:"1"},helper)).status,403);
  assert.equal((await grant("artistic-user",{artistic:"1"},helper)).status,200);
  assert.equal((await post("/konto/",{action:"update",username:"richardkulinna"},helper)).status,400);

  const writerFirst = cookies(await signIn("writer-user",temporary));
  const writer = cookies(await ownPassword(writerFirst,temporary,personal));
  const writerDash = await (await send("/konto/",{jar:writer})).text();
  assert.match(writerDash,/>Mein Konto</);
  assert.doesNotMatch(writerDash,/>Konten und Freigaben</);
  assert.equal((await grant("intruder",{toolkit:"1"},writer)).status,403);
  assert.equal((await send("/studio/type.html",{jar:writer})).status,403);
  assert.equal((await send("/studio/studio.mjs",{jar:writer})).status,403);
  const browserTicket = (await (await send(api+"license",{jar:writer})).json()).ticket;
  assert(await signClaims(signing.publicKey,browserTicket));

  const artFirst = cookies(await signIn("artistic-user",temporary));
  const art = cookies(await ownPassword(artFirst,temporary,personal));
  assert.equal((await send("/studio/type.html",{jar:art})).status,200);
  assert.equal((await send(api+"license",{jar:art})).status,403);
  assert.equal(await (await send("/toolkit/studio/",{jar:art})).text(),"legacy origin");
  assert.equal(await (await send("/toolkit/studio/")).text(),"legacy origin");

  const cross = await send(api+"device/start",{method:"OPTIONS",origin:native});
  assert.equal(cross.status,204);
  assert.equal(cross.headers.get("access-control-allow-origin"),native);
  assert.equal((await send(api+"device/start",{method:"OPTIONS",origin:"https://another.example"})).status,403);
  const started = await send(api+"device/start",{method:"POST",origin:native,headers:{"X-Kulinna-Installation":browserInstallation}});
  assert.equal(started.status,200);
  const {deviceCode,verificationUrl} = await started.json();
  const url = new URL(verificationUrl), pair = url.pathname + url.search;
  const poll = () => post(api+"device/status",null,null,{origin:native,headers:{Authorization:"Bearer "+deviceCode}});
  assert.equal((await poll()).status,202);
  assert.equal((await send(pair)).headers.get("location"),"/login?next="+encodeURIComponent(pair));
  assert.equal((await post(pair,null,art)).status,403);
  assert.match(await (await send(pair,{jar:writer})).text(),/toolkit\/verbinden\?code=/);
  const link = await Promise.all([post(pair,null,writer),post(pair,null,writer)]);
  assert.deepEqual(link.map(item=>item.status).sort(),[200,410]);
  const ticket = (await (await poll()).json()).ticket;
  assert(await signClaims(signing.publicKey,ticket));
  const renew = installation => post(api+"license/check",null,null,{origin:native,
    headers:{"X-Kulinna-Installation":installation,Authorization:"Bearer "+ticket}});
  assert.equal((await renew("M".repeat(43))).status,403);
  assert.equal((await renew(browserInstallation)).status,200);

  const {sid} = JSON.parse(Buffer.from(ticket.split(".")[0],"base64url"));
  assert.match(await (await send("/konto/",{jar:writer})).text(), new RegExp(sid));
  assert.equal((await post("/konto/",{action:"revoke",session:sid},art)).status,303);
  assert.equal((await renew(browserInstallation)).status,200);
  assert.equal((await post("/konto/",{action:"revoke",session:sid},writer)).status,303);
  assert.equal((await (await renew(browserInstallation)).json()).status,"revoked");
  assert.equal((await poll()).status,403);

  const demote = await post("/konto/",{action:"update",username:"writer-user",active:"1",artistic:"1"},owner);
  assert.equal(demote.status,200);
  assert.equal((await send(api+"license",{jar:writer})).status,403);
  assert.equal((await send("/studio/type.html",{jar:writer})).status,200);
  const logout = await post("/logout",null,writer);
  assert.match(logout.headers.get("set-cookie"),/Max-Age=0/);
  assert.equal((await send("/konto/",{jar:writer})).status,302);
});

test("the password rollout signs all sessions out once and retires legacy sign-in routes", async t => {
  const state = sql();
  t.after(() => state.database.close());
  const env = {KT_ACCOUNTS:state.binding,KT_OWNER_BOOTSTRAP:setupCode};
  const main = withKulinnaAccounts(origin,{files:modules});
  const send = (path,options) => main.fetch(request(path,options),env);
  const old = "/api/toolkit/";
  const legacySession = "__Host-kat-session=old-fixture-cookie";
  const stamp = Math.floor(Date.now()/1000);
  state.database.prepare(`INSERT INTO kulinna_accounts
    (username,password,role,products,created_at) VALUES ('richardkulinna','fixture','owner',3,?)`).run(stamp);
  state.database.prepare(`INSERT INTO kulinna_sessions
    (id,token_hash,username,password_version,kind,installation,created_at,expires)
    VALUES ('pre-rollout-owner','old-hash','richardkulinna',1,'browser','old-installation',?,?)`).run(stamp,stamp+1800);
  state.database.prepare(`INSERT INTO kulinna_pairings (code,proof,installation,expires)
    VALUES ('OLDPAIRA','old-proof','old-installation',?)`).run(stamp+600);

  const concurrent = await Promise.all([
    send("/konto/",{jar:legacySession}),
    send("/login",{jar:legacySession}),
    send(old+"license/check",{method:"POST",origin:native,headers:{Authorization:"Bearer legacy-fixture"}}),
  ]);
  assert.equal(concurrent[0].status,302);
  assert.match(concurrent[1].headers.get("set-cookie"),/__Host-kat-session=; Max-Age=0/);
  assert.deepEqual(await concurrent[2].json(),{protocol:1,status:"revoked"});
  assert.equal(concurrent[2].status,403);
  assert.equal(concurrent[2].headers.get("access-control-allow-origin"),native);
  assert.equal(state.database.prepare("SELECT COUNT(*) AS count FROM kulinna_sessions").get().count,0);
  assert.equal(state.database.prepare("SELECT COUNT(*) AS count FROM kulinna_pairings").get().count,0);
  assert.equal(state.database.prepare("SELECT COUNT(*) AS count FROM kulinna_account_events").get().count,1);
  assert.equal(state.database.prepare("SELECT COUNT(*) AS count FROM kulinna_accounts WHERE role='owner'").get().count,1);
  assert.equal((await send(old+"device/start",{method:"POST",origin:native})).status,410);
  assert.equal((await send(old+"license",{jar:legacySession})).status,401);
  assert.equal((await send("/toolkit/verbinden?code=OLDPAIRA",{jar:legacySession})).status,410);
  assert.deepEqual(await (await send(api+"session-policy")).json(),{protocol:1,legacy:false});
  assert.equal(await (await send("/toolkit/updates/latest.json")).text(),"legacy origin");

  state.database.prepare(`INSERT INTO kulinna_sessions
    (id,token_hash,username,password_version,kind,installation,created_at,expires)
    VALUES ('after-rollout-owner','new-hash','richardkulinna',1,'browser','new-installation',?,?)`).run(stamp,stamp+1800);
  const newIsolate = withKulinnaAccounts(origin,{files:modules});
  assert.equal((await newIsolate.fetch(request("/login"),{...env,KT_ACCOUNTS:{...state.binding}})).status,200);
  assert.equal(state.database.prepare("SELECT COUNT(*) AS count FROM kulinna_sessions").get().count,1);
});
