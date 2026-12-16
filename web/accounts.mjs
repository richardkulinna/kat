import { pbkdf2, scrypt } from "node:crypto";
import { accountPage, allToolkitTools, artisticTools, dashboardPath, dashboardView, loginView, pairingView, setupView, toolkitTools } from "./account-pages.mjs";
import { toolkitIsSyncedPreference } from "./toolkit-preferences-schema.mjs";

const base = "/api/toolkit/account/";
const legacyApiPrefix = "/api/toolkit/";
const legacyRoutes = new Set(["device/start", "device/status", "license", "license/check"].map(route => legacyApiPrefix + route));
const legacyCookie = "__Host-kat-session";
const passwordCutover = "require-password-accounts-2026-12";
const initializedAccounts = new WeakSet();
const nullOrigin = new Set(["https://toolkit.kulinna.invalid", "null"]);
const sessionCookie = "__Host-kulinna-account";
const installationCookie = "__Host-kulinna-browser";
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const shortCode = /^[A-HJ-NP-Z2-9]{8}$/;
const userPattern = /^[a-z0-9][a-z0-9._-]{2,39}$/;
const owner = "richardkulinna";
const issuer = "kulinna-accounts-v1";
const site = "https://tools.kulinna.art";
const toolkit = 1, artistic = 2;
const browserLifetime = 7 * 86400;
const deviceLifetime = 45 * 86400;
const legacyIterations = 600_000;
const scryptOptions = { N:32_768, r:8, p:3, maxmem:48 * 1024 * 1024 };
const utf8 = new TextEncoder();
const privateHeaders = {"cache-control":"private, no-store","vary":"Cookie","x-content-type-options":"nosniff","referrer-policy":"same-origin"};

const now = () => Math.floor(Date.now() / 1000);
const bytes = size => crypto.getRandomValues(new Uint8Array(size));
const encode = value => btoa(String.fromCharCode(...value)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
const decode = value => Uint8Array.from(atob(value.replaceAll("-","+").replaceAll("_","/")), c => c.charCodeAt(0));
const hash = async value => encode(new Uint8Array(await crypto.subtle.digest("SHA-256", utf8.encode(value))));
const date = value => Math.floor(value / 60) * 60;
const cookieFlags = "; Path=/; Secure; HttpOnly; SameSite=Strict";
const cookieValue = (name, value, maxAge) => name + "=" + value + "; Max-Age=" + maxAge + cookieFlags;

function cookie(request, name) {
  const part = (request.headers.get("cookie") || "").split(/;\s*/).find(value => value.startsWith(name + "="));
  const result = part?.slice(name.length + 1);
  return tokenPattern.test(result || "") ? result : "";
}
function redirect(path, status = 303, cookies = []) {
  const headers = new Headers({...privateHeaders, location:path});
  for (const value of cookies) headers.append("set-cookie", value);
  return new Response(null,{status,headers});
}
function reply(status, message = null) {
  return new Response(message,{status,headers:{...privateHeaders,"content-type":"text/plain; charset=utf-8"}});
}
function apiResponse(request, status, value, extra = {}) {
  const origin = request.headers.get("origin");
  const headers = new Headers({...privateHeaders,"content-type":"application/json; charset=utf-8",vary:"Origin, Cookie",...extra});
  if (nullOrigin.has(origin)) headers.set("access-control-allow-origin",origin);
  return new Response(status === 204 ? null : JSON.stringify(value),{status,headers});
}
function safeNext(value) {
  if (!value?.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020\u007f]/u.test(value)) return "/konto/";
  try {
    const url = new URL(value, site);
    if (url.origin !== site || url.pathname.startsWith("//") || /%(?:2f|5c)/iu.test(url.pathname) ||
        ["/login", "/logout", "/konto/einrichten/"].includes(url.pathname)) return "/konto/";
    return url.pathname + url.search + url.hash;
  } catch { return "/konto/"; }
}
function loginRedirect(path) {
  return redirect("/login?next=" + encodeURIComponent(safeNext(path)),302);
}
function mustChangeRedirect(path) {
  return redirect("/konto/?next=" + encodeURIComponent(safeNext(path)),302);
}
const isRead = request => request.method === "GET" || request.method === "HEAD";
const isPost = request => request.method === "POST";
function sameOrigin(request) {
  return request.headers.get("origin") === new URL(request.url).origin;
}
function name(value) {
  const canonical = value?.trim().toLowerCase() || "";
  return userPattern.test(canonical) ? canonical : "";
}
function optionalEmail(value) {
  const address = value?.trim() || "";
  if (!address) return null;
  const separator = address.lastIndexOf("@");
  if (address.length > 254 || separator < 1 || separator > 64 ||
      !/^[^\s@<>"\u0000-\u001f\u007f]+@[a-z\d](?:[a-z\d.-]*[a-z\d])?\.[a-z\d]{2,63}$/iu.test(address)) return undefined;
  return address;
}
function validPassword(password) {
  return typeof password === "string" && password.length > 0 && password.length <= 160;
}
function constantEqual(left,right) {
  let diff = left.length ^ right.length;
  for (let i=0;i<Math.max(left.length,right.length);i++) diff |= (left[i] || 0) ^ (right[i] || 0);
  return diff === 0;
}
function derivePassword(password, salt, scheme = "scrypt-v1") {
  const input = utf8.encode(password);
  return new Promise((resolve, reject) => {
    const finished = (error, digest) => {
      if (error) reject(error);
      else resolve(digest);
    };
    if (scheme === "pbkdf2-v1") pbkdf2(input, salt, legacyIterations, 32, "sha256", finished);
    // This scrypt profile fits the Workers cost cap (N*r*p <= 2^20) while
    // retaining an OWASP-recommended memory-hard password work factor.
    else scrypt(input, salt, 32, scryptOptions, finished);
  });
}
async function passwordHash(password) {
  const salt = bytes(16);
  return "scrypt-v1." + encode(salt) + "." + encode(await derivePassword(password,salt));
}
async function passwordValid(password, stored) {
  if (!validPassword(password)) return false;
  const [scheme, salt, digest] = (stored || "").split(".");
  const valid = (scheme === "scrypt-v1" || scheme === "pbkdf2-v1") && /^[A-Za-z0-9_-]{22}$/.test(salt) && tokenPattern.test(digest);
  const proof = await derivePassword(password,valid ? decode(salt) : new Uint8Array(16),valid ? scheme : undefined);
  return valid && constantEqual(proof,decode(digest));
}

async function parseForm(request, maxBytes = 4096) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/x-www-form-urlencoded" || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let length = 0, output = "";
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) return new URLSearchParams(output + decoder.decode());
      length += value.byteLength;
      if (length > maxBytes) { await reader.cancel(); return null; }
      output += decoder.decode(value,{stream:true});
    }
  } finally { reader.releaseLock(); }
}
function query(env, sql,...args) {
  const statement = env.KT_ACCOUNTS.prepare(sql);
  return args.length ? statement.bind(...args) : statement;
}
async function applyPasswordCutover(env) {
  const store = env.KT_ACCOUNTS;
  if (initializedAccounts.has(store)) return;
  const applied = await query(env,"SELECT 1 FROM kulinna_account_events WHERE name=?",passwordCutover).first();
  if (!applied) {
    // All clients, including the owner, must sign in again exactly once. Existing accounts and grants stay intact.
    const notApplied = "NOT EXISTS (SELECT 1 FROM kulinna_account_events WHERE name=?)";
    await store.batch([
      query(env,"DELETE FROM kulinna_sessions WHERE " + notApplied,passwordCutover),
      query(env,"DELETE FROM kulinna_pairings WHERE " + notApplied,passwordCutover),
      query(env,"INSERT OR IGNORE INTO kulinna_account_events (name,completed_at) VALUES (?,?)",passwordCutover,now()),
    ]);
  }
  initializedAccounts.add(store);
}

function gc(env, ctx) {
  if (bytes(1)[0] > 4) return;
  const time = now();
  const work = env.KT_ACCOUNTS.batch([
    query(env,"DELETE FROM kulinna_sessions WHERE expires <= ?",time),
    query(env,"DELETE FROM kulinna_pairings WHERE expires <= ?",time),
    query(env,"DELETE FROM kulinna_account_limits WHERE expires <= ?",time),
  ]).catch(() => undefined);
  ctx?.waitUntil?.(work);
}
async function rateLimited(request, env, action, threshold = 10, extra = "") {
  const address = request.headers.get("cf-connecting-ip") || "unknown";
  const key = action + ":" + await hash(address + "\n" + extra);
  if (env.KT_AUTH_LIMIT && !extra && action !== "pair-poll") {
    const {success} = await env.KT_AUTH_LIMIT.limit({key});
    return !success;
  }
  const time = date(now()), reset = time + 60;
  const row = await query(env,`INSERT INTO kulinna_account_limits (key,hits,expires) VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN expires <= ? THEN 1 ELSE MIN(hits + 1, ?) END,
      expires=MAX(expires,excluded.expires) RETURNING hits`,key,reset,time,threshold+1).first();
  return row.hits > threshold;
}

async function createBrowserSession(request, env, account) {
  const id = encode(bytes(32)), credential = encode(bytes(32));
  const installation = cookie(request,installationCookie) || encode(bytes(32));
  const time = now();
  const previous = cookie(request,sessionCookie);
  const actions = [
    query(env,`INSERT INTO kulinna_sessions (id,token_hash,username,password_version,kind,installation,created_at,expires)
      SELECT ?,?,username,password_version,'browser',?,?,? FROM kulinna_accounts WHERE username=? AND password_version=? AND active=1`,
    id, await hash(credential), installation,time,time+browserLifetime,account.username,account.password_version),
  ];
  if (previous) actions.push(query(env,"DELETE FROM kulinna_sessions WHERE token_hash=?",await hash(previous)));
  const [result] = await env.KT_ACCOUNTS.batch(actions);
  if (result.meta.changes !== 1) return [];
  return [cookieValue(sessionCookie,credential,browserLifetime),cookieValue(installationCookie,installation,90*86400),cookieValue(legacyCookie,"",0)];
}

const sessionFields = `a.username,a.role,a.products,a.email,a.artistic_tools,a.toolkit_apps,a.watermark_free,a.managed_reference_ai,a.must_change,a.password_version,s.id AS sessionId,s.kind,s.expires,s.installation`;
const sessionJoin = `FROM kulinna_sessions s JOIN kulinna_accounts a
  ON a.username=s.username AND a.password_version=s.password_version WHERE a.active=1`;
export async function readKulinnaAccount(request,env) {
  if (!env.KT_ACCOUNTS) return null;
  const token = cookie(request,sessionCookie);
  if (!token) return null;
  await applyPasswordCutover(env);
  return await query(env,`SELECT ${sessionFields} ${sessionJoin} AND s.kind='browser' AND s.token_hash=? AND s.expires>?`,
    await hash(token),now()).first();
}

async function handleLogin(request, env, url) {
  if (isRead(request)) {
    const next = safeNext(url.searchParams.get("next"));
    const account = await readKulinnaAccount(request,env);
    if (account) return account.must_change ? mustChangeRedirect(next) : redirect(next);
    const response = loginView(request,{next});
    const names = new Set((request.headers.get("cookie") || "").split(/;\s*/).map(value => value.split("=")[0]));
    for (const name of [legacyCookie,sessionCookie]) {
      if (names.has(name)) response.headers.append("set-cookie",cookieValue(name,"",0));
    }
    return response;
  }
  if (!isPost(request)) return reply(405);
  if (!sameOrigin(request)) return reply(403);
  if (await rateLimited(request,env,"login")) return loginView(request,{status:429,note:"Zu viele Versuche. Warte kurz und versuche es erneut."});
  const data = await parseForm(request);
  if (!data) return reply(400);
  const username = name(data.get("username")), next = safeNext(data.get("next"));
  if (username && await rateLimited(request,env,"login-account",8,username)) {
    return loginView(request,{next,username,status:429,note:"Zu viele Versuche. Warte kurz und versuche es erneut."});
  }
  const row = username ? await query(env,"SELECT * FROM kulinna_accounts WHERE username=?",username).first() : null;
  const valid = await passwordValid(data.get("password"),row?.password);
  if (!row?.active || !valid) return loginView(request,{next,username,status:401,note:"Nutzername oder Passwort stimmt nicht."});
  const cookies = await createBrowserSession(request,env,row);
  return cookies.length ? redirect(row.must_change ? "/konto/?next=" + encodeURIComponent(next) : next,303,cookies) : reply(409);
}
async function handleSetup(request, env) {
  const bootstrap = env.KT_OWNER_BOOTSTRAP;
  if (!tokenPattern.test(bootstrap || "") || await query(env,"SELECT 1 FROM kulinna_accounts WHERE role='owner'").first()) return reply(404);
  if (isRead(request)) return setupView(request);
  if (!isPost(request)) return reply(405);
  if (!sameOrigin(request)) return reply(403);
  if (await rateLimited(request,env,"owner-setup",5)) return setupView(request,{status:429,note:"Warte kurz, bevor du es erneut versuchst."});
  const data = await parseForm(request);
  if (!data) return reply(400);
  const code = data.get("setup") || "", password = data.get("password");
  const valid = tokenPattern.test(code) && constantEqual(utf8.encode(code),utf8.encode(bootstrap));
  if (!valid) return setupView(request,{status:403,note:"Der Einrichtungscode stimmt nicht."});
  if (!validPassword(password) || password !== data.get("confirmation") || password === code)
    return setupView(request,{status:400,note:"Gib ein Passwort mit bis zu 160 Zeichen ein und prüfe die Wiederholung."});
  const result = await query(env,`INSERT OR IGNORE INTO kulinna_accounts (username,password,role,products,managed_reference_ai,created_at) VALUES (?,?,'owner',3,1,?)`,
    owner,await passwordHash(password),now()).run();
  if (result.meta.changes !== 1) return reply(404);
  return redirect("/login");
}
async function handleLogout(request, env) {
  if (!isPost(request)) return reply(405);
  if (!sameOrigin(request)) return reply(403);
  const token = cookie(request,sessionCookie);
  if (token) await query(env,"DELETE FROM kulinna_sessions WHERE token_hash=?",await hash(token)).run();
  return redirect("/login",303,[cookieValue(sessionCookie,"",0),cookieValue(legacyCookie,"",0)]);
}

function grants(form) {
  return (form.get("toolkit") === "1" ? toolkit : 0) | (form.get("artistic") === "1" ? artistic : 0);
}
const referenceTool = toolkitTools.find(tool=>tool.id === "references");
function appMask(form,tools) {
  return tools.reduce((mask,tool)=>mask | (form.get(tool.field) === "1" ? tool.flag : 0),0);
}
export function toolkitAppsForAccount(account) {
  if (!account || !(account.products & toolkit)) return [];
  return toolkitTools.filter(tool=>(account.toolkit_apps ?? allToolkitTools) & tool.flag).map(tool=>tool.id);
}
function accountAccess(form, current = null) {
  const products = grants(form);
  const hasAccessFields = form.has("access_fields"), hasToolkitPolicy = form.has("toolkit_policy");
  const selectedTools = hasAccessFields ? appMask(form,artisticTools) : current?.artistic_tools ?? 7;
  const selectedApps = hasToolkitPolicy ? appMask(form,toolkitTools) : current?.toolkit_apps ?? allToolkitTools;
  const references = hasAccessFields ? form.get("managed_reference_ai") === "1" : current?.managed_reference_ai === 1;
  return {products, selectedTools, selectedApps,
    watermarkFree:hasToolkitPolicy ? Number(form.get("watermark") !== "1") : current?.watermark_free ?? 1,
    managedReferenceAI:Number(Boolean(products & toolkit) && Boolean(selectedApps & referenceTool.flag) && references)};
}
const actorAllows = `EXISTS (SELECT 1 FROM kulinna_accounts actor JOIN kulinna_sessions current ON current.username=actor.username AND current.password_version=actor.password_version
    WHERE current.id=? AND current.kind='browser' AND current.expires>? AND actor.active=1 AND actor.must_change=0 AND
      (actor.role='owner' OR (actor.role='admin' AND ?='member')))`;
async function administer(env, session, action, form) {
  if (session.role === "member" || session.must_change) return [403,"Dieses Konto kann keine Freigaben ändern."];
  const username = name(form.get("username"));
  if (!username || action === "create" && (username === owner || username === session.username))
    return [400,"Dieser Nutzername kann hier nicht bearbeitet werden."];
  if (username === session.username) {
    if (!form.has("access_fields")) return [400,"Öffne die eigenen Freigaben und speichere sie erneut."];
    const access = accountAccess(form,session);
    // Product and app rights are independent of the administrator's role and identity.
    const updated = await query(env,`UPDATE kulinna_accounts SET products=?,artistic_tools=?,toolkit_apps=?,watermark_free=?,managed_reference_ai=?
      WHERE username=? AND role IN ('owner','admin') AND ${actorAllows}`,
      access.products,access.selectedTools,access.selectedApps,access.watermarkFree,access.managedReferenceAI,
      session.username,session.sessionId,now(),"member").run();
    return updated.meta.changes === 1 ? [200,"Eigene Freigaben gespeichert."] : [409,"Deine Sitzung hat sich geändert. Lade die Seite neu."];
  }
  if (username === owner) return [400,"Dieser Nutzername kann hier nicht bearbeitet werden."];
  const password = form.get("password") || "";
  if ((action === "create" || password) && !validPassword(password)) return [400,"Gib ein temporäres Passwort mit bis zu 160 Zeichen ein."];
  const role = form.get("admin") === "1" ? "admin" : "member";
  if (role === "admin" && session.role !== "owner") return [403,"Nur der Inhaber kann Adminrechte vergeben."];
  const email = optionalEmail(form.get("email"));
  if (email === undefined) return [400,"Prüfe die E-Mail-Adresse, zum Beispiel name@beispiel.de."];
  if (action === "create") {
    const access = accountAccess(form);
    const result = await query(env,`INSERT OR IGNORE INTO kulinna_accounts
      (username,password,role,products,email,artistic_tools,toolkit_apps,watermark_free,managed_reference_ai,must_change,created_at)
      SELECT ?,?,?,?,?,?,?,?,?,1,? WHERE ${actorAllows}`,username,await passwordHash(password),role,access.products,email,
      access.selectedTools,access.selectedApps,access.watermarkFree,access.managedReferenceAI,now(),session.sessionId,now(),role).run();
    return result.meta.changes === 1 ? [200,"Konto angelegt."] : [409,"Das Konto konnte nicht angelegt werden. Prüfe, ob der Nutzername bereits vergeben ist."];
  }
  const current = await query(env,"SELECT role,email,artistic_tools,toolkit_apps,watermark_free,managed_reference_ai FROM kulinna_accounts WHERE username=?",username).first();
  if (!current || (current.role !== "member" && session.role !== "owner")) return [403,"Dieses Konto kann hier nicht bearbeitet werden."];
  const active = form.get("active") === "1" ? 1 : 0;
  const access = accountAccess(form,current);
  const replacement = password ? await passwordHash(password) : "";
  const result = await query(env,`UPDATE kulinna_accounts SET role=?,products=?,active=?,email=?,artistic_tools=?,toolkit_apps=?,watermark_free=?,managed_reference_ai=?,
    password=CASE WHEN ?='' THEN password ELSE ? END,
    must_change=CASE WHEN ?='' THEN must_change ELSE 1 END,
    password_version=password_version+CASE WHEN ?<>'' OR (?=0 AND active=1) OR role<>? THEN 1 ELSE 0 END
    WHERE username=? AND role=? AND ${actorAllows}`,role,access.products,active,form.has("email") ? email : current.email,
    access.selectedTools,access.selectedApps,access.watermarkFree,access.managedReferenceAI,replacement,replacement,replacement,replacement,active,role,
    username,current.role,session.sessionId,now(),current.role).run();
  return result.meta.changes === 1 ? [200,"Freigaben gespeichert."] : [409,"Die Freigaben wurden zwischenzeitlich geändert. Lade die Seite neu."];
}

function adminQuery(env,filters,offset) {
  const statements = [], values = [];
  if (filters.name) { statements.push("instr(username,?)>0"); values.push(filters.name); }
  const toolkitTool = toolkitTools.find(tool=>tool.field === filters.tool);
  const artisticTool = artisticTools.find(tool=>tool.field === filters.tool);
  const tool = toolkitTool ?? artisticTool;
  if (tool && filters.access) {
    const mask = toolkitTool ? toolkit : artistic;
    const column = toolkitTool ? "toolkit_apps" : "artistic_tools";
    statements.push(`(CASE WHEN (products & ?)=? AND (${column} & ?)=? THEN 'ja' ELSE 'nein' END)=?`);
    values.push(mask,mask,tool.flag,tool.flag,filters.access);
  }
  if (filters.ai) {
    statements.push("((products & 1)=1 AND (toolkit_apps & ?)=? AND managed_reference_ai=1)=?");
    values.push(referenceTool.flag,referenceTool.flag,Number(filters.ai === "ja"));
  }
  return query(env,`SELECT username,role,products,email,artistic_tools,toolkit_apps,watermark_free,managed_reference_ai,active
    FROM kulinna_accounts ${statements.length ? "WHERE "+statements.join(" AND ") : ""}
    ORDER BY username LIMIT 26 OFFSET ?`,...values,offset).all();
}
const filterChoice = value => ["ja","nein"].includes(value) ? value : "";
function parseFilters(params) {
  const requested = params.get("werkzeug");
  const tool = [...toolkitTools,...artisticTools].some(item=>item.field === requested) ? requested : "";
  return {name:(params.get("name") || "").trim().toLowerCase().slice(0,40),tool,
    access:tool ? filterChoice(params.get("freigabe")) || "ja" : "",ai:filterChoice(params.get("ki"))};
}
async function showDashboard(request, env, account, page, options) {
  const rawPage = Number(page);
  const current = Number.isSafeInteger(rawPage) ? Math.min(10000, Math.max(1,rawPage)) : 1;
  const empty = {results:[]};
  const {section,filters} = options;
  const [accounts,devices] = await Promise.all([
    section === "konten" && account.role !== "member" && !account.must_change ? adminQuery(env,filters,(current-1)*25) : empty,
    section === "sicherheit" && !account.must_change ? query(env,`SELECT s.id,s.kind,s.created_at ${sessionJoin}
     AND s.username=? AND s.expires>? ORDER BY s.created_at DESC LIMIT 50`,account.username,now()).all() : empty,
  ]);
  return dashboardView(request,{account,accounts:accounts.results.slice(0,25),hasMore:accounts.results.length>25,
    devices:devices.results,page:current,...options});
}
async function handleDashboard(request,env,url) {
  const params = url.searchParams, page = params.get("seite");
  const account = await readKulinnaAccount(request,env);
  if (!account) return isRead(request) ? loginRedirect(url.pathname + url.search) : reply(401);
  const next = params.has("next") || account.must_change ? safeNext(params.get("next")) : dashboardPath("sicherheit");
  const selected = params.get("bereich") || (params.has("referenzsuche") ? "konten" : "produkte");
  const allowedAdmin = !account.must_change && account.role !== "member";
  const section = ["kontakt","sicherheit"].includes(selected) || selected === "konten" && allowedAdmin ? selected : "produkte";
  const filters = parseFilters(params), options = {section,filters};
  if (isRead(request)) return showDashboard(request,env,account,page,{...options,next,referenceAction:params.get("referenzsuche"),
    ...(selected === "konten" && !allowedAdmin && !account.must_change ? {status:403,note:"Nur Administratoren können die Kontoverwaltung öffnen."} : {})});
  if (!isPost(request)) return reply(405);
  if (!sameOrigin(request)) return reply(403);
  const data = await parseForm(request);
  if (!data) return reply(400);
  const action = data.get("action"), returnTo = data.has("next") ? safeNext(data.get("next")) : dashboardPath("sicherheit");
  const actionSection = action === "profile" ? "kontakt" : ["password","revoke"].includes(action) ? "sicherheit" : "konten";
  const finish = (status,note,identity = account) => showDashboard(request,env,identity,page,{
    section:actionSection === "konten" && !allowedAdmin ? section : actionSection,filters,status,note,next:returnTo,
  });
  if (action === "password") {
    if (await rateLimited(request,env,"password",8)) return finish(429,"Bitte warte einen Moment.");
    const password = data.get("password");
    if (!validPassword(password) || password !== data.get("confirmation") || password === data.get("current"))
      return finish(400,"Gib ein neues Passwort mit bis zu 160 Zeichen ein und prüfe die Wiederholung.");
    const row = await query(env,"SELECT password FROM kulinna_accounts WHERE username=? AND password_version=?",account.username,account.password_version).first();
    if (!await passwordValid(data.get("current"),row?.password)) return finish(401,"Das aktuelle Passwort stimmt nicht.");
    const update = await query(env,`UPDATE kulinna_accounts SET password=?,password_version=password_version+1,must_change=0
      WHERE username=? AND password_version=? AND active=1
      RETURNING username,password_version`,await passwordHash(password),account.username,account.password_version).first();
    const cookies = update && await createBrowserSession(request,env,update);
    return cookies?.length ? redirect(returnTo,303,cookies) : loginRedirect(returnTo);
  }
  if (account.must_change) return finish(403,"Lege zuerst dein persönliches Passwort fest.");
  if (action === "profile") {
    const email = optionalEmail(data.get("email"));
    if (email === undefined || !data.has("email")) return finish(400,"Prüfe die E-Mail-Adresse, zum Beispiel name@beispiel.de.");
    const update = await query(env,`UPDATE kulinna_accounts SET email=? WHERE username=? AND password_version=? AND active=1
      AND EXISTS (SELECT 1 FROM kulinna_sessions WHERE id=? AND username=? AND kind='browser' AND expires>?)`,
      email,account.username,account.password_version,account.sessionId,account.username,now()).run();
    if (update.meta.changes !== 1) return loginRedirect("/konto/");
    return finish(200,"Kontaktdaten gespeichert.",{...account,email});
  }
  if (action === "revoke") {
    const id = data.get("session") || "";
    if (!tokenPattern.test(id) || id === account.sessionId) return finish(400,"Das Gerät kann hier nicht getrennt werden.");
    await query(env,"DELETE FROM kulinna_sessions WHERE id=? AND username=?",id,account.username).run();
    return redirect(dashboardPath("sicherheit"));
  }
  if (!["create","update"].includes(action)) return reply(400);
  if (await rateLimited(request,env,"admin",15)) return finish(429,"Bitte warte einen Moment.");
  const [status,message] = await administer(env,account,action,data);
  const fresh = status === 200 && data.get("username") === account.username ? await readKulinnaAccount(request,env) : null;
  return finish(status,message,fresh || account);
}

let signingMaterial, signingKeys;
function accountKeys(env) {
  if (env.KT_ACCOUNT_SIGNING_KEY !== signingMaterial || !signingKeys) {
    const jwk = JSON.parse(env.KT_ACCOUNT_SIGNING_KEY || "null");
    if (jwk?.kty !== "EC" || jwk.crv !== "P-256" || typeof jwk.d !== "string") throw new Error("Missing account signer");
    const {kty,crv,x,y} = jwk, options = {name:"ECDSA",namedCurve:"P-256"};
    signingMaterial = env.KT_ACCOUNT_SIGNING_KEY;
    signingKeys = Promise.all([
      crypto.subtle.importKey("jwk",{kty,crv,x,y,d:jwk.d},options,false,["sign"]),
      crypto.subtle.importKey("jwk",{kty,crv,x,y},options,false,["verify"]),
    ]);
  }
  return signingKeys;
}
const signatureOptions = {name:"ECDSA",hash:"SHA-256"};
function unrestrictedLicense(account) {
  return account?.watermark_free !== 0 && toolkitAppsForAccount(account).length === toolkitTools.length;
}
async function accountTicket(env,account) {
  return env.KT_ACCOUNT_SIGNING_KEY && unrestrictedLicense(account) ? issueTicket(env,account) : undefined;
}
async function issueTicket(env, account) {
  const [key] = await accountKeys(env);
  const claims = {product:"kulinna-toolkit",permission:"unmarked-output",iss:issuer,subject:account.username,
    sid:account.sessionId,exp:Math.min(account.expires,now()+30*86400),
    toolkitApps:toolkitAppsForAccount(account),watermarkFree:true};
  const payload = encode(utf8.encode(JSON.stringify(claims)));
  return payload + "." + encode(new Uint8Array(await crypto.subtle.sign(signatureOptions,key,utf8.encode(payload))));
}
async function parseTicket(request, env) {
  const match = /^Bearer ([A-Za-z0-9_-]{1,1400})\.([A-Za-z0-9_-]{86})$/.exec(request.headers.get("authorization") || "");
  if (!match) return null;
  try {
    const [,payload,signature] = match;
    const claims = JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(decode(payload)));
    if (claims.iss !== issuer || claims.product !== "kulinna-toolkit" || claims.permission !== "unmarked-output" ||
      !tokenPattern.test(claims.sid) || !userPattern.test(claims.subject) || !Number.isSafeInteger(claims.exp)) return null;
    const [,key] = await accountKeys(env);
    return await crypto.subtle.verify(signatureOptions,key,decode(signature),utf8.encode(payload)) ? claims : null;
  } catch { return null; }
}
async function readTicketAccount(env,claims,request) {
  const installation = request.headers.get("x-kulinna-installation");
  if (!claims || !tokenPattern.test(installation || "")) return null;
  return await query(env,`SELECT ${sessionFields} ${sessionJoin} AND s.id=? AND s.username=? AND s.expires>? AND s.kind='toolkit' AND s.installation=?`,
    claims.sid,claims.subject,now(),installation).first();
}
const hasToolkit = account => account && !account.must_change && Boolean(account.products & toolkit);

function pairingBearer(request) {
  return /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.get("authorization") || "")?.[1] || "";
}

async function readPairedSession(request, env) {
  const token = pairingBearer(request);
  const installation = request.headers.get("x-kulinna-installation");
  if (!env.KT_ACCOUNTS || !token || !tokenPattern.test(installation || "")) return null;
  await applyPasswordCutover(env);
  return await query(env,`SELECT ${sessionFields} ${sessionJoin} AND s.kind='toolkit'
    AND s.token_hash=? AND s.installation=? AND s.expires>?`,await hash(token),installation,now()).first();
}

export async function readPairedKulinnaAccount(request, env) {
  if (!env.KT_ACCOUNTS) return null;
  const paired = await readPairedSession(request,env);
  if (paired) return hasToolkit(paired) ? paired : null;
  const claims = await parseTicket(request,env);
  if (!claims || claims.exp <= now()) return null;
  await applyPasswordCutover(env);
  const signed = await readTicketAccount(env,claims,request);
  return hasToolkit(signed) ? signed : null;
}

const linkedAccount = account => ({
  protocol:1, linked:true,username:account.username,expiresAt:account.expires,
  toolkitApps:toolkitAppsForAccount(account),watermarkFree:Boolean(account.products & toolkit) && account.watermark_free !== 0,
});

async function syncToolkitPreferences(request, env, url, json) {
  const origin = request.headers.get("origin");
  if (!origin) return json(403,null);
  const account = origin === url.origin ? await readKulinnaAccount(request,env) : await readPairedKulinnaAccount(request,env);
  if (!hasToolkit(account)) return json(403,null);
  const form = await parseForm(request, 256 * 1024);
  if (!form) return json(400,null);
  if (form.get("account") !== account.username) return json(409,null);
  let changes;
  try { changes = JSON.parse(form.get("changes")); }
  catch { return json(400,null); }
  if (!changes || Array.isArray(changes) || typeof changes !== "object") return json(400,null);
  const entries = Object.entries(changes);
  if (entries.length > 24 || entries.some(([name, entry]) => !entry || !Number.isSafeInteger(entry.base) ||
      entry.base < 0 || !toolkitIsSyncedPreference(name,entry.value))) return json(400,null);
  if (entries.length) {
    if (await rateLimited(request,env,"toolkit-preferences",90,account.username)) return json(429,null);
    const source = origin === "https://toolkit.kulinna.invalid" && account.kind === "toolkit" ? "desktop" : "web";
    await env.KT_ACCOUNTS.batch(entries.map(([name, entry]) => query(env,`INSERT INTO kulinna_toolkit_preferences (username,preference,value,revision,source)
      SELECT ?,?,?,1,? WHERE EXISTS (
        SELECT 1 FROM kulinna_sessions AS s JOIN kulinna_accounts AS a ON a.username=s.username
        WHERE s.id=? AND s.username=? AND s.expires>? AND a.password_version=s.password_version
          AND a.active=1 AND a.must_change=0 AND (a.products & 1)=1
      )
      ON CONFLICT(username,preference) DO UPDATE SET value=excluded.value,source=excluded.source,
        revision=kulinna_toolkit_preferences.revision+1
      WHERE (kulinna_toolkit_preferences.value<>excluded.value OR excluded.source='desktop' AND kulinna_toolkit_preferences.source='web')
        AND (excluded.source='desktop' OR kulinna_toolkit_preferences.source='web' OR kulinna_toolkit_preferences.revision<=?)`,
      account.username,name,JSON.stringify(entry.value),source,account.sessionId,account.username,now(),entry.base)));
  }
  const rows = await query(env,
    "SELECT preference,value,revision FROM kulinna_toolkit_preferences WHERE username=?",account.username).all();
  const values = {};
  for (const row of rows.results) {
    const value = JSON.parse(row.value);
    if (toolkitIsSyncedPreference(row.preference,value) && Number.isSafeInteger(row.revision))
      values[row.preference] = {value, revision: row.revision};
  }
  return json(200,{protocol:1,account:account.username,values});
}

async function toolkitLogin(request, env, url) {
  const route = url.pathname.slice(base.length);
  const validRoutes = ["device/start","device/status","device/session","access","license","license/check","logout","session-policy","preferences"];
  if (!validRoutes.includes(route)) return apiResponse(request,404,null);
  const origin = request.headers.get("origin");
  const native = nullOrigin.has(origin);
  if (origin && origin !== url.origin && !native) return apiResponse(request,403,null);
  if (request.method === "OPTIONS") {
    if (!native) return apiResponse(request,403,null);
    return apiResponse(request,204,null,{"access-control-allow-methods":"GET, POST",
      "access-control-allow-headers":"Authorization, X-Kulinna-Installation","access-control-max-age":"300"});
  }
  const json = (status,value,extra) => apiResponse(request,status,value,extra);
  if (route === "preferences" && isPost(request)) return syncToolkitPreferences(request,env,url,json);
  if (route === "session-policy" && request.method === "GET") return json(200,{protocol:1,legacy:false});
  if (route === "device/start" && isPost(request)) {
    if (!origin || await rateLimited(request,env,"pair-start",10)) return json(429,{error:"Bitte warte einen Moment."});
    const installation = request.headers.get("x-kulinna-installation");
    if (!tokenPattern.test(installation || "")) return json(400,{error:"Gerätekennung fehlt."});
    const deviceCode = encode(bytes(32));
    const userCode = Array.from(bytes(8), n => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32]).join("");
    const expiresIn = 600;
    await query(env,"INSERT INTO kulinna_pairings(code,proof,installation,expires) VALUES (?,?,?,?)",
      userCode,await hash(deviceCode),installation,now()+expiresIn).run();
    return json(200,{deviceCode,verificationUrl:url.origin+"/toolkit/verbinden?code="+userCode,expiresIn});
  }
  if (route === "device/status" && isPost(request)) {
    const code = pairingBearer(request);
    const installation = request.headers.get("x-kulinna-installation");
    // Older signed clients polled without the installation header. Only their signed ticket is returned.
    const legacyPoll = !installation && Boolean(env.KT_ACCOUNT_SIGNING_KEY);
    if (!code || !legacyPoll && !tokenPattern.test(installation || "")) return json(400,null);
    if (await rateLimited(request,env,"pair-poll",35)) return json(429,{error:"Bitte warte einen Moment."});
    const record = await query(env,`SELECT p.expires AS pairing_expiry,p.session_id,p.installation,s.id,s.username,s.expires,
      a.products,a.toolkit_apps,a.watermark_free,a.must_change,a.active,a.password_version AS version,s.password_version AS session_version
      FROM kulinna_pairings p LEFT JOIN kulinna_sessions s ON s.id=p.session_id LEFT JOIN kulinna_accounts a ON a.username=s.username WHERE p.proof=?`,
      await hash(code)).first();
    if (!record || record.pairing_expiry <= now()) return json(410,null);
    if (!legacyPoll && record.installation !== installation) return json(403,null);
    if (!record.session_id) return json(202,{});
    if (record.expires <= now() || !record.active || record.version !== record.session_version || !hasToolkit(record)) return json(403,null);
    const ticket = await accountTicket(env,{...record,sessionId:record.id});
    if (legacyPoll && !ticket) return json(403,{error:"Aktualisiere Kulinna Toolkit für diese Freigaben."});
    return json(200,legacyPoll ? {ticket} : {...linkedAccount(record),ticket});
  }
  if (route === "device/session" && isPost(request)) {
    if (!origin) return json(403,null);
    if (await rateLimited(request,env,"pair-session",40)) return json(429,null);
    const account = await readPairedSession(request,env);
    if (!account || account.must_change) return json(403,null);
    return json(hasToolkit(account) ? 200 : 403,linkedAccount(account));
  }
  if (route === "access" && (request.method === "GET" || isPost(request))) {
    let account;
    if (request.method === "GET") {
      if (native) return json(403,null);
      account = await readKulinnaAccount(request,env);
    } else {
      if (!origin) return json(403,null);
      account = await readPairedSession(request,env);
      if (!account) {
        const claims = await parseTicket(request,env);
        if (claims?.exp > now()) account = await readTicketAccount(env,claims,request);
      }
    }
    if (!account || account.must_change) return json(request.method === "GET" ? 401 : 403,null);
    if (!hasToolkit(account)) return json(403,linkedAccount(account));
    return json(200,{...linkedAccount(account),ticket:await accountTicket(env,account)});
  }
  if (route === "license" && request.method === "GET") {
    if (!env.KT_ACCOUNT_SIGNING_KEY) return json(503,{protocol:1,status:"retry"});
    const account = native ? null : await readKulinnaAccount(request,env);
    if (!account) return json(401,null);
    const ticket = hasToolkit(account) ? await accountTicket(env,account) : undefined;
    return ticket ? json(200,{ticket}) : json(403,null);
  }
  if (route === "license/check" && isPost(request)) {
    if (!origin) return json(403,null);
    if (!env.KT_ACCOUNT_SIGNING_KEY) return json(503,{protocol:1,status:"retry"});
    if (await rateLimited(request,env,"account-license",30)) return json(429,{protocol:1,status:"retry"});
    const browser = native ? null : await readKulinnaAccount(request,env);
    const claims = await parseTicket(request,env);
    const account = browser || await readTicketAccount(env,claims,request);
    if (!account) {
      if (claims) return json(403,{protocol:1,status:"revoked"});
      return json(401,{protocol:1,status:request.headers.has("authorization") ? "unverified" : "login-required"});
    }
    if (!browser && claims.exp <= now()) return json(401,{protocol:1,status:"expired"});
    if (!hasToolkit(account) || !unrestrictedLicense(account)) return json(403,{protocol:1,status:"revoked"});
    return json(200,{protocol:1,status:"valid",ticket:await issueTicket(env,account)});
  }
  if (route === "logout" && isPost(request)) {
    if (!origin) return json(403,null);
    const browser = native ? null : await readKulinnaAccount(request,env);
    const claims = await parseTicket(request,env);
    const device = await readPairedSession(request,env) || await readTicketAccount(env,claims,request);
    if (!browser && !device) return json(401,null);
    if (browser) await query(env,"DELETE FROM kulinna_sessions WHERE id=?",browser.sessionId).run();
    if (device) await query(env,"DELETE FROM kulinna_sessions WHERE id=?",device.sessionId).run();
    return json(204,null,browser ? {"set-cookie":cookieValue(sessionCookie,"",0)} : {});
  }
  return json(405,null);
}
async function handleConnect(request,env,url) {
  const code = url.searchParams.get("code") || "";
  if (!shortCode.test(code)) return pairingView(request,{status:410,message:"Der Code ist abgelaufen. Starte die Anmeldung im Toolkit erneut."});
  const account = await readKulinnaAccount(request,env);
  const destination = url.pathname + url.search;
  if (!account) return isRead(request) ? loginRedirect(destination) : reply(401);
  if (account.must_change) return isRead(request) ? mustChangeRedirect(destination) : reply(403);
  if (!hasToolkit(account)) return pairingView(request,{account,status:403,message:"Für dieses Konto ist Kulinna Toolkit nicht freigegeben."});
  const record = await query(env,"SELECT session_id,expires FROM kulinna_pairings WHERE code=?",code).first();
  if (!record || record.expires <= now() || record.session_id) return pairingView(request,{account,status:410,message:"Der Code ist abgelaufen oder wurde bereits benutzt."});
  if (isRead(request)) return pairingView(request,{account,code});
  if (!isPost(request)) return reply(405);
  if (!sameOrigin(request)) return reply(403);
  if (await rateLimited(request,env,"pair-link",10)) return reply(429);
  const id = encode(bytes(32)), time = now();
  const [claimed] = await env.KT_ACCOUNTS.batch([
    query(env,`UPDATE kulinna_pairings SET session_id=? WHERE code=? AND session_id IS NULL AND expires>?
      AND EXISTS (SELECT 1 ${sessionJoin} AND s.id=? AND s.expires>? AND a.must_change=0 AND (a.products & 1)=1)`,id,code,time,account.sessionId,time),
    query(env,`INSERT INTO kulinna_sessions(id,token_hash,username,password_version,kind,installation,created_at,expires)
      SELECT ?,p.proof,a.username,a.password_version,'toolkit',p.installation,?,? FROM kulinna_pairings p,kulinna_accounts a
      WHERE p.code=? AND p.session_id=? AND a.username=?`,id,time,time+deviceLifetime,code,id,account.username),
  ]);
  return claimed.meta.changes === 1 ? pairingView(request,{account,completed:true}) :
    pairingView(request,{account,status:410,message:"Die Verbindung wurde bereits bestätigt oder ist abgelaufen."});
}

function retiredToolkitLogin(request,url) {
  const origin = request.headers.get("origin");
  const native = nullOrigin.has(origin);
  if (origin && origin !== url.origin && !native) return apiResponse(request,403,null);
  if (request.method === "OPTIONS") {
    return native ? apiResponse(request,204,null,{"access-control-allow-methods":"GET, POST",
      "access-control-allow-headers":"Authorization","access-control-max-age":"300"}) : apiResponse(request,403,null);
  }
  if (url.pathname === legacyApiPrefix + "license/check" && isPost(request)) {
    return request.headers.has("authorization") ? apiResponse(request,403,{protocol:1,status:"revoked"})
      : apiResponse(request,401,{protocol:1,status:"login-required"});
  }
  if (url.pathname === legacyApiPrefix + "license" && request.method === "GET") return apiResponse(request,401,null);
  if ((url.pathname === legacyApiPrefix + "device/start" && isPost(request)) ||
      (url.pathname === legacyApiPrefix + "device/status" && request.method === "GET")) {
    return apiResponse(request,410,{error:"Aktualisiere Kulinna Toolkit und melde dich mit deinem Nutzernamen und Passwort erneut an."});
  }
  return apiResponse(request,405,null);
}

function deniedProduct(request,account,product) {
  return accountPage(request,"Zugang fehlt",
    `<p>Für dieses Konto fehlt die Freigabe für ${product}.</p><p><a href="/konto/">Zum Konto</a></p>`,{account,status:403});
}

const referenceSettingsPath = "/toolkit/einstellungen/api/";
async function referenceSettings(request,env) {
  if (!isRead(request)) return reply(405);
  const account = await readKulinnaAccount(request,env);
  return account ? redirect("/konto/") : loginRedirect("/konto/");
}

const artisticPath = path => path === "/artistic-tools/" || path === "/artistic-tools" ||
  path === "/colors" || path.startsWith("/colors/") || path === "/studio" || path.startsWith("/studio/");
const publicArtisticAsset = path => ["/styles.css","/assets/fonts/kulinna-extrabold.woff2","/assets/tools-portal/motion.mjs"].includes(path);
const contentTypes = {html:"text/html; charset=utf-8",css:"text/css; charset=utf-8",mjs:"text/javascript; charset=utf-8",woff2:"font/woff2"};
const assetHeaders = {"content-security-policy":"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"};

async function artisticAssets(request,env,url,files) {
  if (!isRead(request)) return reply(405);
  const {pathname:path,search} = url;
  let session;
  if (!publicArtisticAsset(path)) {
    session = await readKulinnaAccount(request,env);
    if (!session) return loginRedirect(path+search);
    if (session.must_change) return mustChangeRedirect(path+search);
    if (!(session.products & artistic)) return deniedProduct(request,session,"Kulinna Artistic Tools");
    const entry = artisticTools.find(tool => tool.path === path ||
      tool.path === "/colors/index.html" && (path === "/colors" || path.startsWith("/colors/")));
    if (entry && !(session.artistic_tools & entry.flag)) return deniedProduct(request,session,entry.label);
    const studioRights = artisticTools.filter(tool => tool.path.startsWith("/studio/")).some(tool=>session.artistic_tools & tool.flag);
    if (!entry && path.startsWith("/studio/") && !studioRights) return deniedProduct(request,session,"die Studio-Werkzeuge");
  }
  if (path === "/colors" || path === "/artistic-tools") return redirect(path+"/"+search,308);
  const target = {"/colors/":"/colors/index.html","/artistic-tools/":"/index.html"}[path] || path;
  if (!Object.hasOwn(files,target)) return reply(404);
  const type = target.split(".").pop();
  let asset = files[target];
  if (target === "/index.html") {
    asset = asset.replace(/\b(href|src)="\.\//g, '$1="/');
    asset = asset.replace(/<a class="tool-link" href="(\/colors\/index\.html|\/studio\/(?:type|grid)\.html)">[\s\S]*?<\/a>/g,
      (link, href) => session.artistic_tools & artisticTools.find(tool=>tool.path===href).flag ? link : "");
    if (!session.artistic_tools) {
      asset = asset.replace("</main>",'<p>Für dieses Konto ist aktuell kein einzelnes Werkzeug freigegeben.</p></main>');
    }
  }
  if (type === "woff2") asset = Uint8Array.from(atob(asset),c=>c.charCodeAt(0));
  return new Response(request.method === "HEAD" ? null : asset,{headers:{...privateHeaders,...assetHeaders,"content-type":contentTypes[type]}});
}

export function withKulinnaAccounts(origin,{files = {}, hostname = site} = {}) {
  return {async fetch(request,env,ctx) {
    const url = new URL(request.url);
    if (url.origin !== hostname) return origin.fetch(request,env,ctx);
    const path = url.pathname;
    const accountRoute = path === "/login" || path === "/logout" || path === "/konto" || path === "/konto/" ||
      path === "/konto/einrichten/" || path === "/toolkit/verbinden" || path.startsWith(base) || legacyRoutes.has(path) ||
      path === referenceSettingsPath || path === referenceSettingsPath.slice(0,-1);
    if (!accountRoute && !artisticPath(path) && !(publicArtisticAsset(path) && Object.hasOwn(files,path))) {
      return origin.fetch(request,env,ctx);
    }
    if (!env.KT_ACCOUNTS) return reply(503,"Der Kontodienst ist vorübergehend nicht verfügbar.");
    try {
      if (accountRoute) {
        await applyPasswordCutover(env);
        gc(env,ctx);
      }
      if (legacyRoutes.has(path)) return retiredToolkitLogin(request,url);
      if (path === "/login") return await handleLogin(request,env,url);
      if (path === "/logout") return await handleLogout(request,env);
      if (path === "/konto/einrichten/") return await handleSetup(request,env);
      if (path === "/konto") return redirect("/konto/"+url.search,308);
      if (path === "/konto/") return await handleDashboard(request,env,url);
      if (path === referenceSettingsPath || path === referenceSettingsPath.slice(0,-1)) return await referenceSettings(request,env);
      if (path === "/toolkit/verbinden") return await handleConnect(request,env,url);
      if (path.startsWith(base)) return await toolkitLogin(request,env,url);
      return await artisticAssets(request,env,url,files);
    } catch {
      return path.startsWith(base) ? apiResponse(request,503,{protocol:1,status:"retry"})
        : reply(503,"Der Kontodienst ist vorübergehend nicht verfügbar.");
    }
  }};
}
