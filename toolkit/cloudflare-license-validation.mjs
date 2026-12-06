// Layer this on the live Toolkit adapter after the release/entry point patches.
export function patchToolkitLicenseValidation(source) {
  function replace(before, after) {
    if (!source.includes(before) || source.indexOf(before) !== source.lastIndexOf(before)) {
      throw new Error("The Toolkit Worker does not match the license validation route.");
    }
    source = source.replace(before, () => after);
  }
  replace('  if (path !== api+"device/start" && path !== api+"device/status") return null;',
    '  if (path !== api+"device/start" && path !== api+"device/status" && path !== api+"license/check") return null;');
  replace('async function issueTicket(env) {\n  const license = await env.KT_STORE.get("license:owner","json");', `async function issueTicket(env, existingLicense) {
  const license = existingLicense ?? await env.KT_STORE.get("license:owner","json");`);
  replace('async function currentRelease(env) {', String.raw`const legacyLicensePublicKey = {
  kty:"EC", crv:"P-256", x:"loHLsC3nXePKEz3AjUoeEy3VtywR91y3RqysZzwbdng", y:"51CVqTeNe0TywHxBQ2dg8xbkf0LvmeeM5AsVv6vTMoM"
};

function decodeLicenseBytes(value) {
  return Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), char => char.charCodeAt(0));
}

async function presentedLicense(request, env) {
  const authorization = request.headers.get("authorization") || "";
  if (!authorization) return {status:"login-required"};
  const match = /^Bearer ([A-Za-z0-9_-]{1,1955})\.([A-Za-z0-9_-]{86})$/.exec(authorization);
  if (!match) return {status:"unverified"};
  try {
    const [,payload,signature] = match;
    const claims = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(decodeLicenseBytes(payload)));
    if (claims.product !== "kulinna-toolkit" || claims.permission !== "unmarked-output" ||
        typeof claims.subject !== "string" || !claims.subject || claims.subject.length > 200) return {status:"unverified"};
    const legacy = !Object.hasOwn(claims, "exp");
    const signingKey = legacy ? legacyLicensePublicKey : JSON.parse(env.KT_LICENSE_KEY);
    const {kty,crv,x,y} = signingKey;
    const key = await crypto.subtle.importKey("jwk", {kty,crv,x,y}, {name:"ECDSA",namedCurve:"P-256"}, false, ["verify"]);
    if (!await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"}, key, decodeLicenseBytes(signature),utf8.encode(payload))) {
      return {status:"unverified"};
    }
    if (!legacy && (!Number.isSafeInteger(claims.exp) || claims.exp <= now())) return {status:"expired"};
    return {status:"valid", subject:claims.subject, legacy, ticket:payload + "." + signature};
  } catch { return {status:"unverified"}; }
}

async function checkToolkitLicense(request, env, verify) {
  const origin = request.headers.get("origin");
  if (origin !== siteOrigin && !deviceCorsOrigin(request)) return json(request, null, 403);
  const reply = (status, code, ticket) => json(request, {protocol:1,status,...(ticket ? {ticket} : {})}, code);
  if (await limited(request, env, "license-check")) return reply("retry", 429);
  const browser = origin === siteOrigin && await ownerSession(request,env,verify);
  const provided = await presentedLicense(request, env);
  if (!browser && provided.status !== "valid") return reply(provided.status, 401);
  const license = await env.KT_STORE.get("license:owner","json");
  if (!license?.subject || typeof license.subject !== "string" || typeof license.enabled !== "boolean") return reply("retry", 503);
  if (!browser && provided.legacy && provided.subject !== license.subject) return reply("unverified", 401);
  if (!license.enabled || (!browser && provided.subject !== license.subject)) return reply("revoked", 403);
  if (provided.legacy && provided.subject === license.subject) return reply("valid", 200, provided.ticket);
  const ticket = await issueTicket(env, license);
  return ticket ? reply("valid", 200, ticket) : reply("retry", 503);
}

async function currentRelease(env) {`);
  replace('    if (path.startsWith(api)) {', `    if (path.startsWith(api)) {
      if (path === api+"license/check") {
        if (request.method === "OPTIONS" && deviceCorsOrigin(request)) {
          return new Response(null, {status:204, headers:{"access-control-allow-origin":deviceCorsOrigin(request),
            "access-control-allow-methods":"POST", "access-control-allow-headers":"Authorization",
            "access-control-max-age":"300", "cache-control":"no-store", vary:"Origin"}});
        }
        return request.method === "POST" ? checkToolkitLicense(request,env,verify) : json(request,null,405);
      }`);
  return source;
}
