const day = 86400;
const webCookie = "__Host-kat-session";
const oldLicenseCheck = "/api/toolkit/license/check";
const oldDeviceStatus = "/api/toolkit/device/status";
const policyPath = "/api/toolkit/account/session-policy";

function browserIssuedAfter(token, cutoff) {
  const match = /^(\d{10})\.[\da-f-]{36}\.[\da-f]{64}$/u.exec(token);
  return Boolean(match && Number(match[1]) > cutoff + day / 2);
}

function licenseIssuedAfter(ticket, cutoff) {
  const token = /^(?:Bearer )?([\w-]{1,2048})\.[\w-]{86}$/u.exec(ticket);
  if (!token) return false;
  try {
    const claims = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(
      Uint8Array.from(atob(token[1].replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0))));
    return Number.isSafeInteger(claims.exp) && claims.exp > cutoff + 30 * day;
  } catch { return false; }
}

function status(request, code, body) {
  const headers = {
    "content-type":"application/json; charset=utf-8",
    "cache-control":"private, no-store",
    vary:"Origin, Cookie",
  };
  const origin = request.headers.get("origin");
  if (origin === "null" || origin === "https://toolkit.kulinna.invalid") headers["access-control-allow-origin"] = origin;
  return new Response(JSON.stringify(body), {status:code, headers});
}

function withoutOldCookie(request, cutoff) {
  const pieces = (request.headers.get("cookie") || "").split(/;\s*/u);
  const old = pieces.some(part => part.startsWith(webCookie + "=") && !browserIssuedAfter(part.slice(webCookie.length + 1), cutoff));
  if (!old) return request;
  const headers = new Headers(request.headers);
  const kept = pieces.filter(part => !part.startsWith(webCookie + "=") || browserIssuedAfter(part.slice(webCookie.length + 1), cutoff));
  if (kept.length) headers.set("cookie", kept.join("; "));
  else headers.delete("cookie");
  return new Request(request, {headers});
}

export function withLegacySessionReset(origin) {
  return {
    async fetch(request, env, ctx) {
      const url = new URL(request.url);
      const watched = [oldLicenseCheck, oldDeviceStatus, policyPath].includes(url.pathname);
      if (url.hostname !== "tools.kulinna.art" || !env.KT_COMPONENTS ||
          (!watched && !request.headers.get("cookie")?.includes(webCookie + "="))) return origin.fetch(request, env, ctx);

      const cutoff = Number(await env.KT_COMPONENTS.get("account:legacy-signout-after"));
      if (!Number.isSafeInteger(cutoff) || cutoff <= 0) return origin.fetch(request, env, ctx);

      if (url.pathname === policyPath && request.method === "GET") {
        return status(request, 200, {protocol:1, legacy:true, legacyIssuedAfter:cutoff});
      }
      const forwarded = withoutOldCookie(request, cutoff);
      const bearer = request.headers.get("authorization");
      if (url.pathname === oldLicenseCheck && request.method === "POST" && bearer && !licenseIssuedAfter(bearer, cutoff)) {
        return status(request, 403, {protocol:1, status:"revoked"});
      }
      const result = await origin.fetch(forwarded, env, ctx);
      if (url.pathname !== oldDeviceStatus || request.method !== "GET" || result.status !== 200) return result;
      let body;
      try { body = await result.clone().json(); } catch { return result; }
      return typeof body?.ticket === "string" && !licenseIssuedAfter(body.ticket, cutoff) ?
        status(request, 410, {error:"Die Anmeldung ist abgelaufen. Melde dich neu an."}) : result;
    }
  };
}
