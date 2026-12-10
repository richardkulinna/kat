const site = "https://tools.kulinna.art";
const localOrigins = new Set(["null", "https://toolkit.kulinna.invalid"]);
const searchPath = "/api/toolkit/account/reference-ai";
const settingsPath = "/konto/referenzsuche/";
const encoding = new TextEncoder();
const context = encoding.encode("kulinna-managed-reference-v1");
const proofHeaders = {"cache-control":"private, no-store","x-content-type-options":"nosniff","vary":"Origin, Cookie"};
const providerKey = /^sk-[A-Za-z0-9_-]{12,500}$/u;

function pack(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/u,"");
}

function unpack(value) {
  return Uint8Array.from(atob(value.replaceAll("-","+").replaceAll("_","/")), c => c.charCodeAt(0));
}

function response(request, status, value, extra = {}) {
  const origin = request.headers.get("origin");
  const headers = {...proofHeaders,...extra};
  if (localOrigins.has(origin)) headers["access-control-allow-origin"] = origin;
  if (value !== null) headers["content-type"] = "application/json; charset=utf-8";
  return new Response(value === null ? null : JSON.stringify(value), {status, headers});
}

async function bodyText(request, limit) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decode = new TextDecoder("utf-8",{fatal:true});
  let chars = "", bytes = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) return chars + decode.decode();
      bytes += part.value.length;
      if (bytes > limit) { await reader.cancel(); return null; }
      chars += decode.decode(part.value,{stream:true});
    }
  } finally { reader.releaseLock(); }
}

function database(env, sql, ...parameters) {
  const query = env.KT_ACCOUNTS.prepare(sql);
  return parameters.length ? query.bind(...parameters) : query;
}

async function vault(env, use) {
  const encoded = env.KT_REFERENCE_ENCRYPTION_KEY;
  if (!/^[\w-]{43}$/u.test(encoded || "")) return null;
  return crypto.subtle.importKey("raw",unpack(encoded),"AES-GCM",false,[use]);
}

async function usableSettings(env) {
  if (!env.KT_REFERENCE_ENCRYPTION_KEY) return null;
  return await database(env,"SELECT nonce,ciphertext FROM kulinna_reference_settings WHERE id=1").first();
}

async function saveSettings(env, value) {
  const key = await vault(env,"encrypt");
  if (!key) return false;
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce,additionalData:context},key,encoding.encode(value)));
  await database(env,`INSERT INTO kulinna_reference_settings(id,nonce,ciphertext,updated_at)
    VALUES(1,?,?,unixepoch()) ON CONFLICT(id) DO UPDATE SET
    nonce=excluded.nonce,ciphertext=excluded.ciphertext,updated_at=excluded.updated_at`,pack(nonce),pack(ciphertext)).run();
  return true;
}

async function readKey(env, settings) {
  const key = await vault(env,"decrypt");
  if (!key) return null;
  const bytes = await crypto.subtle.decrypt({name:"AES-GCM",iv:unpack(settings.nonce),additionalData:context},key,unpack(settings.ciphertext));
  const value = new TextDecoder().decode(bytes);
  return providerKey.test(value) ? value : null;
}

function maySearch(account) {
  return account && !account.must_change && Boolean(account.products & 1) &&
    (account.role === "owner" || account.managed_reference_ai === 1);
}

async function takeLimit(env, subject, limit) {
  const now = Math.floor(Date.now()/1000);
  const record = await database(env,`INSERT INTO kulinna_account_limits (key,hits,expires) VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN expires<=? THEN 1 ELSE hits+1 END,
    expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING hits`,
    "managed-ref:"+subject,now+60,now,now).first();
  return Number(record?.hits) > 0 && record.hits <= limit;
}

export function withManagedReferenceAI(next, {readBrowser,readPaired,search}) {
  return {async fetch(request,env,ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    const isLocal = localOrigins.has(origin);
    const path = url.pathname;
    if (url.origin !== site || ![searchPath,settingsPath].includes(path)) return next.fetch(request,env,ctx);

    const json = (status,value,more) => response(request,status,value,more);
    try {
      if (path === settingsPath) {
        if (request.method !== "POST") return json(405,{code:"method"},{Allow:"POST"});
        if (origin !== site) return json(403,{code:"origin"});
        const owner = await readBrowser(request,env);
        if (!owner || owner.role !== "owner" || owner.must_change) return json(403,{code:"owner"});
        if (!await takeLimit(env,"settings",5)) return json(429,{code:"rate"});
        if (request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") {
          return json(415,{code:"form"});
        }
        const data = await bodyText(request,2048);
        if (data === null) return json(413,{code:"size"});
        const form = new URLSearchParams(data);
        let notice;
        if (form.get("action") === "remove") {
          await database(env,"DELETE FROM kulinna_reference_settings WHERE id=1").run();
          notice = "entfernt";
        } else {
          const key = (form.get("key") || "").trim();
          if (!providerKey.test(key)) notice = "ungueltig";
          else notice = await saveSettings(env,key) ? "gespeichert" : "nicht-verfuegbar";
        }
        return new Response(null,{status:303,headers:{...proofHeaders,location:"/konto/?referenzsuche="+notice+"#referenzsuche"}});
      }

      if (origin && origin !== site && !isLocal) return json(403,{code:"origin"});
      if (request.method === "OPTIONS") {
        return isLocal ? json(204,null,{"access-control-allow-methods":"GET, POST",
          "access-control-allow-headers":"Authorization, Content-Type, X-Kulinna-Installation",
          "access-control-max-age":"300"}) : json(403,{code:"origin"});
      }
      if (!["GET","POST"].includes(request.method)) return json(405,{code:"method"},{Allow:"GET, POST"});
      if (request.method === "POST" && !origin) return json(403,{code:"origin"});
      const account = isLocal ? await readPaired(request,env) : await readBrowser(request,env);
      if (!account) return json(401,{code:"account"});
      if (!maySearch(account)) return json(403,{code:"grant"});
      const settings = await usableSettings(env);
      if (request.method === "GET") return json(200,{available:Boolean(settings)});
      if (!settings) return json(503,{code:"settings"});
      if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return json(415,{code:"form"});
      const data = await bodyText(request,12000);
      if (data === null) return json(413,{code:"size"});
      let input;
      try { input = JSON.parse(data); } catch { return json(400,{code:"context"}); }
      if (!input || typeof input !== "object" || Array.isArray(input)) return json(400,{code:"context"});
      if (!await takeLimit(env,"user:"+account.username,6) || !await takeLimit(env,"all",30)) {
        return json(429,{code:"rate"});
      }
      const apiKey = await readKey(env,settings);
      if (!apiKey) return json(503,{code:"settings"});
      const model = env.KT_REFERENCE_MODEL || "gpt-5-mini";
      const result = await search({apiKey,model,context:input,signal:request.signal});
      return json(200,result);
    } catch (error) {
      if (error?.code === "context") return json(400,{code:"context"});
      return json(503,{code:"provider"});
    }
  }};
}
