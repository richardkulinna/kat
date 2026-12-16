import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { scryptSync } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { readKulinnaAccount, readPairedKulinnaAccount, withKulinnaAccounts } from "./accounts.mjs";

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
const modules = {"/index.html":'<main><link href="./styles.css"><a class="tool-link" href="./studio/type.html">Typostudio</a><a class="tool-link" href="./studio/grid.html">Rasterstudio</a><a class="tool-link" href="./colors/index.html">Colors</a></main>',
  "/studio/type.html":"<h1>Typostudio</h1>","/studio/grid.html":"<h1>Rasterstudio</h1>","/colors/index.html":"<h1>Colors</h1>",
  "/studio/studio.mjs":"export const type = true;","/styles.css":"main{}"};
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

test("owner setup, temporary resets and personal passwords accept exact nonempty values", async t => {
  const {binding,database} = sql();
  t.after(() => database.close());
  const main = withKulinnaAccounts(origin,{files:modules});
  const env = {KT_ACCOUNTS:binding,KT_OWNER_BOOTSTRAP:setupCode};
  const post = (path,data,jar) => main.fetch(request(path,{method:"POST",data,jar}),env);
  const login = (username,password) => post("/login",{username,password});
  const setup = password => post("/konto/einrichten/",{setup:setupCode,password,confirmation:password});
  assert.equal((await setup("")).status,400);
  assert.equal((await setup("x".repeat(161))).status,400);
  assert.equal((await setup("a")).status,303);
  const ownerLogin = await login("richardkulinna","a");
  assert.equal(ownerLogin.status,303);
  const owner = cookies(ownerLogin);
  const username = "short-password-user";
  const change = (jar,current,password) => post("/konto/",{action:"password",current,password,confirmation:password},jar);
  const create = password => post("/konto/",{action:"create",username,password,toolkit:"1"},owner);
  const edit = password => post("/konto/",{action:"update",username,password,active:"1",toolkit:"1"},owner);
  assert.equal((await create("")).status,400);
  assert.equal((await create("b")).status,200);
  const firstLogin = await login(username,"b");
  assert.equal(firstLogin.status,303);
  const first = cookies(firstLogin);
  assert.equal((await change(first,"b","")).status,400);
  assert.equal((await change(first,"b","x".repeat(161))).status,400);
  const personalLogin = await change(first,"b","é");
  assert.equal(personalLogin.status,303);
  const personal = cookies(personalLogin);
  assert.equal((await login(username,"é")).status,303);
  assert.equal((await edit("")).status,200);
  assert(await readKulinnaAccount(request("/konto/",{jar:personal}),env));
  assert.equal((await edit(" ")).status,200);
  assert.equal(await readKulinnaAccount(request("/konto/",{jar:personal}),env),null);
  assert.equal((await login(username,"")).status,401);
  const resetLogin = await login(username," ");
  assert.equal(resetLogin.status,303);
  assert.match(resetLogin.headers.get("location"),/^\/konto\/\?next=/);
  assert.equal((await change(cookies(resetLogin)," ","x".repeat(160))).status,303);
  assert.equal((await login(username,"x".repeat(160))).status,303);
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
  assert.match(await (await send("/login")).text(),/mailto:richard@kulinna\.art\?subject=/);
  assert.equal((await send("/studio/type.html")).status,302);
  assert.equal((await post("/login",{username:"richardkulinna",password},null,{origin:"https://another.example"})).status,403);
  const ownerLogin = await signIn("RichardKulinna",password,"//attacker.example/");
  assert.equal(ownerLogin.status,303);
  assert.equal(ownerLogin.headers.get("location"),"/konto/");
  for (const header of ownerLogin.headers.getSetCookie()) assert.match(header,/Secure; HttpOnly; SameSite=Strict$/);
  const owner = cookies(ownerLogin);
  const ownerState = await readKulinnaAccount(request("/konto/",{jar:owner}),env);
  assert.equal(ownerState.role,"owner");
  const ownerDash = await (await send("/konto/?referenzsuche=gespeichert",{jar:owner})).text();
  assert.match(ownerDash,/href="\/konto\/\?bereich=konten"[^>]* aria-current="page"[\s\S]*?Konten verwalten/);
  assert.match(ownerDash,/action="\/konto\/referenzsuche\/"[^>]*>[\s\S]*name="key" type="password"/);
  assert.match(ownerDash,/>Schlüssel gespeichert\.</);
  assert.doesNotMatch(ownerDash,/Schlüssel entfernen|id="passwort"|id="kontakt"|id="produkte"/);
  const ownEdit = ownerDash.match(/Eigene Freigaben bearbeiten[\s\S]*?<\/details><\/li>/)?.[0];
  assert(ownEdit);
  assert.doesNotMatch(ownEdit,/name="admin"|name="active"|name="password"/);
  assert.equal((await send("/toolkit/einstellungen/api/",{jar:owner})).headers.get("location"),"/konto/");
  assert.equal(await (await send("/toolkit/updates/latest.json")).text(),"legacy origin");
  const ownerArtistic = await (await send("/artistic-tools/",{jar:owner})).text();
  assert.match(ownerArtistic,/href="\/styles\.css"/);
  assert.match(ownerArtistic,/href="\/studio\/type\.html"/);

  assert.equal((await grant("helper",{admin:"1",toolkit:"1"},owner)).status,200);
  assert.equal(database.prepare("SELECT email FROM kulinna_accounts WHERE username='helper'").get().email,null);
  assert.equal((await grant("invalid-email",{email:"bad address",toolkit:"1"},owner)).status,400);
  assert.equal((await grant("writer-user",{toolkit:"1",email:"writer@example.test",access_fields:"1",managed_reference_ai:"1"},owner)).status,200);
  assert.equal((await grant("richardkulinna",{admin:"1"},owner)).status,400);
  const helperFirst = cookies(await signIn("helper",temporary));
  assert.match(await (await send("/konto/",{jar:helperFirst})).text(),/>Passwort festlegen</);
  assert.equal((await grant("too-soon",{},helperFirst)).status,403);
  assert.equal((await send(api+"license",{jar:helperFirst})).status,403);
  const helper = cookies(await ownPassword(helperFirst,temporary,personal));
  assert(await readKulinnaAccount(request("/konto/",{jar:helper}),env));
  assert.equal(await readKulinnaAccount(request("/konto/",{jar:helperFirst}),env),null);
  assert.equal((await grant("shadow-admin",{admin:"1"},helper)).status,403);
  assert.equal((await grant("artistic-user",{artistic:"1",access_fields:"1",artistic_type:"1",managed_reference_ai:"1"},helper)).status,200);
  assert.equal((await post("/konto/",{action:"update",username:"richardkulinna"},helper)).status,400);

  const writerFirst = cookies(await signIn("writer-user",temporary));
  const writer = cookies(await ownPassword(writerFirst,temporary,personal));
  const writerDash = await (await send("/konto/",{jar:writer})).text();
  assert.match(writerDash,/>Mein Konto</);
  assert.doesNotMatch(writerDash,/>Konten und Freigaben</);
  assert.doesNotMatch(writerDash,/name="key"|Quellenfinder einstellen/);
  assert.doesNotMatch(writerDash,/writer@example\.test/);
  assert.match(writerDash,/aria-current="page"[^>]*>[\s\S]*?>Produkte<\/a>/);
  const contactDash = await (await send("/konto/?bereich=kontakt",{jar:writer})).text();
  assert.match(contactDash,/writer@example\.test/);
  assert.doesNotMatch(contactDash,/id="passwort"|id="produkte"|id="admin"/);
  const securityDash = await (await send("/konto/?bereich=sicherheit",{jar:writer})).text();
  assert.match(securityDash,/Verbunden[e] Geräte/);
  assert.doesNotMatch(securityDash,/id="kontakt"|id="produkte"|id="admin"/);
  assert.equal((await send("/konto/?bereich=konten",{jar:writer})).status,403);
  assert.equal((await readKulinnaAccount(request("/konto/",{jar:writer}),env)).managed_reference_ai,1);
  assert.equal((await post("/konto/",{action:"profile",email:"broken address"},writer)).status,400);
  const profile = await post("/konto/",{action:"profile",email:"writer+new@example.test"},writer);
  assert.equal(profile.status,200);
  assert.match(await profile.text(),/Kontaktdaten gespeichert\./);
  assert.equal((await readKulinnaAccount(request("/konto/",{jar:writer}),env)).email,"writer+new@example.test");
  assert.equal((await grant("intruder",{toolkit:"1"},writer)).status,403);
  assert.equal((await send("/studio/type.html",{jar:writer})).status,403);
  assert.equal((await send("/studio/studio.mjs",{jar:writer})).status,403);
  const browserTicket = (await (await send(api+"license",{jar:writer})).json()).ticket;
  assert(await signClaims(signing.publicKey,browserTicket));

  const artFirst = cookies(await signIn("artistic-user",temporary));
  const art = cookies(await ownPassword(artFirst,temporary,personal));
  assert.equal((await send("/studio/type.html",{jar:art})).status,200);
  assert.equal((await send("/studio/studio.mjs",{jar:art})).status,200);
  assert.equal((await send("/studio/grid.html",{jar:art})).status,403);
  assert.equal((await send("/colors/",{jar:art})).status,403);
  const artHub = await (await send("/artistic-tools/",{jar:art})).text();
  assert.match(artHub,/href="\/studio\/type\.html"/);
  assert.doesNotMatch(artHub,/href="\/(?:studio\/grid\.html|colors\/index\.html)"/);
  assert.equal((await readKulinnaAccount(request("/konto/",{jar:art}),env)).managed_reference_ai,0);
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

  const legacySession = {origin:native,headers:{"X-Kulinna-Installation":browserInstallation,Authorization:"Bearer "+ticket}};
  assert.equal((await post(api+"access",null,null,legacySession)).status,200);
  const ownPolicy = await post("/konto/?bereich=konten",{
    action:"update",username:"richardkulinna",access_fields:"1",toolkit_policy:"1",toolkit:"1",toolkit_writer:"1",
    watermark:"1",managed_reference_ai:"1",admin:"0",active:"0",password:"pretend setting",
  },owner);
  assert.equal(ownPolicy.status,200);
  const ownerAfter = await readKulinnaAccount(request("/konto/",{jar:owner}),env);
  assert.equal(ownerAfter.role,"owner");
  assert.equal(ownerAfter.managed_reference_ai,0);
  assert.equal(ownerAfter.password_version,ownerState.password_version);
  assert.equal(ownerAfter.products,1);
  assert.equal(ownerAfter.watermark_free,0);
  const ownerAccess = await (await send(api+"access",{jar:owner})).json();
  assert.deepEqual(ownerAccess.toolkitApps,["writer"]);
  assert.equal(ownerAccess.watermarkFree,false);
  assert.equal(ownerAccess.ticket,undefined);
  assert.equal((await send(api+"license",{jar:owner})).status,403);
  const filtered = await (await send("/konto/?bereich=konten&name=RICHARD&werkzeug=toolkit_writer&freigabe=ja&ki=nein",{jar:owner})).text();
  assert.match(filtered,/<h3>richardkulinna<\/h3>/);
  assert.doesNotMatch(filtered,/<h3>(helper|writer-user)<\/h3>/);
  const deniedFilter = await (await send("/konto/?bereich=konten&werkzeug=artistic_type&freigabe=nein&ki=nein",{jar:owner})).text();
  assert.match(deniedFilter,/<h3>richardkulinna<\/h3>/);
  assert.doesNotMatch(deniedFilter,/<h3>artistic-user<\/h3>/);
  const validCentralFilter = await (await send("/konto/?bereich=konten&ki=ja",{jar:owner})).text();
  assert.match(validCentralFilter,/<h3>writer-user<\/h3>/);
  assert.doesNotMatch(validCentralFilter,/<h3>richardkulinna<\/h3>/);
  const writerScoped = await post("/konto/?bereich=konten",{
    action:"update",username:"writer-user",active:"1",toolkit:"1",access_fields:"1",toolkit_policy:"1",toolkit_writer:"1",
  },owner);
  assert.equal(writerScoped.status,200);
  assert.equal((await (await renew(browserInstallation)).json()).status,"revoked");
  const narrowedDevice = await (await post(api+"access",null,null,legacySession)).json();
  assert.deepEqual(narrowedDevice.toolkitApps,["writer"]);
  assert.equal(narrowedDevice.watermarkFree,true);
  assert.equal(narrowedDevice.ticket,undefined);
  assert.equal((await poll()).status,403);
  assert.equal((await post(api+"access",null,null,{origin:native,
    headers:{"X-Kulinna-Installation":browserInstallation,Authorization:"Bearer "+deviceCode}})).status,200);

  const {sid} = JSON.parse(Buffer.from(ticket.split(".")[0],"base64url"));
  assert.match(await (await send("/konto/?bereich=sicherheit",{jar:writer})).text(), new RegExp(sid));
  assert.equal((await post("/konto/",{action:"revoke",session:sid},art)).status,303);
  assert.equal((await post(api+"access",null,null,legacySession)).status,200);
  assert.equal((await post("/konto/",{action:"revoke",session:sid},writer)).status,303);
  assert.equal((await (await renew(browserInstallation)).json()).status,"revoked");
  assert.equal((await poll()).status,403);

  const demote = await post("/konto/",{
    action:"update",username:"writer-user",active:"1",artistic:"1",access_fields:"1",artistic_type:"1",
  },owner);
  assert.equal(demote.status,200);
  const demotedAccount = await readKulinnaAccount(request("/konto/",{jar:writer}),env);
  assert.equal(demotedAccount.managed_reference_ai,0);
  assert.equal(demotedAccount.email,"writer+new@example.test");
  assert.equal((await send(api+"license",{jar:writer})).status,403);
  const withoutToolkit = await send(api+"access",{jar:writer});
  assert.equal(withoutToolkit.status,403);
  assert.deepEqual((await withoutToolkit.json()).toolkitApps,[]);
  assert.equal((await send("/studio/type.html",{jar:writer})).status,200);
  const logout = await post("/logout",null,writer);
  assert.match(logout.headers.get("set-cookie"),/Max-Age=0/);
  assert.equal((await send("/konto/",{jar:writer})).status,302);
});

test("pairs an account without a signer while keeping watermark licenses separate", async t => {
  const {binding,database} = sql();
  t.after(() => database.close());
  const env = {KT_ACCOUNTS:binding,KT_OWNER_BOOTSTRAP:setupCode};
  const worker = withKulinnaAccounts(origin,{files:modules});
  const send = (path,options) => worker.fetch(request(path,options),env);
  const post = (path,options) => send(path,{...options,method:"POST"});
  const setup = await post("/konto/einrichten/",{data:{setup:setupCode,password,confirmation:password}});
  assert.equal(setup.status,303);
  const browser = cookies(await post("/login",{data:{username:"richardkulinna",password}}));
  const start = await post(api+"device/start",{origin:native,headers:{"X-Kulinna-Installation":browserInstallation}});
  assert.equal(start.status,200);
  const {deviceCode,verificationUrl} = await start.json();
  const headers = {Authorization:"Bearer "+deviceCode,"X-Kulinna-Installation":browserInstallation};
  const device = {origin:native,headers};
  const pair = new URL(verificationUrl);
  const target = pair.pathname + pair.search;
  const protectedRequest = request("/api/ref/managed",{method:"POST",...device});
  assert.equal(await readPairedKulinnaAccount(protectedRequest,env),null);
  assert.equal((await post(api+"device/status",device)).status,202);
  assert.equal((await post(target,{jar:browser})).status,200);
  assert.equal((await post(api+"device/status",{origin:native,headers:{Authorization:headers.Authorization}})).status,400);
  assert.equal((await post(api+"device/status",{origin:native,headers:{...headers,"X-Kulinna-Installation":"M".repeat(43)}})).status,403);
  const linked = await (await post(api+"device/status",device)).json();
  assert.deepEqual(linked,{protocol:1,linked:true,username:"richardkulinna",expiresAt:linked.expiresAt,
    toolkitApps:["writer","slides","data","pdf","text","references","design","motion","invoice"],watermarkFree:true});
  assert.ok(linked.expiresAt > Date.now()/1000);
  assert.notEqual(database.prepare("SELECT token_hash FROM kulinna_sessions WHERE kind='toolkit'").get().token_hash,deviceCode);
  assert.equal((await readPairedKulinnaAccount(protectedRequest,env)).username,"richardkulinna");
  assert.equal(await readPairedKulinnaAccount(request("/api/ref/managed",{headers:{Authorization:headers.Authorization}}),env),null);
  assert.deepEqual(await (await post(api+"device/session",device)).json(),linked);
  assert.deepEqual(await (await post(api+"access",device)).json(),linked);
  const syncOptions = {jar:browser}, sync = (options,changes,account="richardkulinna") =>
    post(api+"preferences",{...options,data:{account,changes:JSON.stringify(changes)}});
  assert.equal((await sync({},{})).status,403);
  assert.equal((await sync({...syncOptions,origin:"https://another.example"},{})).status,403);
  assert.equal((await sync(syncOptions,{},"unrelated-user")).status,409);
  assert.equal((await sync(syncOptions,{apiKey:{base:0,value:"synthetic secret"}})).status,400);
  assert.equal((await sync(syncOptions,{uiZoom:{base:0,value:"999"}})).status,400);
  const setDesktop = await (await sync(device,{uiZoom:{base:0,value:"125"}})).json();
  assert.deepEqual(setDesktop.values.uiZoom,{value:"125",revision:1});
  const staleWeb = await (await sync(syncOptions,{
    uiZoom:{base:0,value:"150"}, density:{base:0,value:"compact"},
  })).json();
  assert.deepEqual(staleWeb.values.uiZoom,{value:"125",revision:1});
  assert.deepEqual(staleWeb.values.density,{value:"compact",revision:1});
  const seenWeb = await (await sync(syncOptions,{uiZoom:{base:1,value:"110"}})).json();
  assert.deepEqual(seenWeb.values.uiZoom,{value:"110",revision:2});
  const staleDesktop = await (await sync(device,{uiZoom:{base:1,value:"90"}})).json();
  assert.deepEqual(staleDesktop.values.uiZoom,{value:"90",revision:3});
  assert.deepEqual(staleDesktop.values.density,{value:"compact",revision:1});
  assert.deepEqual(await (await sync(syncOptions,{})).json(),staleDesktop);
  // The explicit settings transfer is larger than a login form. Both directions
  // accept editor settings, while rejecting duplicate apps and arbitrary keys.
  const layout = ["writer","separator:default","folder86:boards,flow,notes:Weitere"];
  const editors = {keys:{save:"Mod+Q"},code:{mono:true},appearance:{text:"light"},status:{},
    pairs:{text:["round"]},grid:{writer:{show:true,snap:false,size:24}},
    words:Array.from({length:420},(_,n)=>"Übertragungsprobe"+String.fromCharCode(65+n%26,65+Math.floor(n/26)))};
  assert.equal((await sync(device,{appLayout:{base:0,value:layout},editors88:{base:0,value:editors}})).status,200);
  const loaded=(await (await sync(syncOptions,{})).json()).values;
  assert.deepEqual(loaded.appLayout.value,layout);
  assert.deepEqual(loaded.editors88.value,editors);
  assert.equal((await sync(syncOptions,{editors88:{base:1,value:{...editors,code:{apiKey:"private"}}}})).status,400);
  assert.equal((await sync(syncOptions,{appLayout:{base:1,value:[...layout,"boards"]}})).status,400);
  assert.equal((await sync(syncOptions,{editors88:{base:1,value:{...editors,words:["NeuesWort"]}}})).status,200);
  assert.deepEqual((await (await sync(device,{})).json()).values.editors88.value.words,["NeuesWort"]);

  assert.equal((await send(api+"license",{jar:browser})).status,503);
  assert.equal((await post(api+"license/check",device)).status,503);
  database.prepare("UPDATE kulinna_accounts SET products=0 WHERE username='richardkulinna'").run();
  assert.equal(await readPairedKulinnaAccount(protectedRequest,env),null);
  assert.equal((await post(api+"device/session",device)).status,403);
  database.prepare("UPDATE kulinna_accounts SET products=3 WHERE username='richardkulinna'").run();
  assert.equal((await post(api+"logout",device)).status,204);
  assert.equal(await readPairedKulinnaAccount(protectedRequest,env),null);
  assert.equal((await sync(device,{uiZoom:{base:3,value:"150"}})).status,403);
  assert.equal((await post(api+"device/status",device)).status,403);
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
