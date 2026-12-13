const root = "/toolkit/components/";
const route = /^v(\d{1,5}\.\d{1,5}\.\d{1,5})\/(manifest\.json|interface\.gz|from-\d{1,5}\.\d{1,5}\.\d{1,5}\.gz)$/;

const protocol = "X-Toolkit-Protocol";
const bridgeHeader = "X-Toolkit-Bridge";
const fromHeader = "X-Toolkit-From";
const nativeHeader = "X-Toolkit-Native";
const vary = [protocol,bridgeHeader,fromHeader,nativeHeader].join(", ");
const sha = value => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
const validVersion = value => typeof value === "string" &&
  /^(?:0|[1-9]\d{0,4})(?:\.(?:0|[1-9]\d{0,4})){2}$/.test(value) &&
  value.split(".").every(n => Number(n) <= 65535);
const compareKey = value => value.split(".").reduce((n,part) => n * 65536 + Number(part),0);

async function negotiated(request, kv, version, item) {
  const headers = {"Cache-Control":"private, no-store", Vary:vary, "X-Content-Type-Options":"nosniff"};
  const reject = status => new Response(null,{status,headers});
  const from = request.headers.get(fromHeader);
  const bridgeText = request.headers.get(bridgeHeader);
  if (!validVersion(version) || !validVersion(from) || compareKey(from) >= compareKey(version) ||
      !/^[1-9]\d{0,2}$/.test(bridgeText)) return reject(400);
  const bridge = Number(bridgeText);
  let release;
  try { release = await new Response(item.value).json(); }
  catch { return reject(502); }
  if (release?.version !== version || !sha(release.htmlSha) || !sha(release.fullSha) ||
      !Number.isSafeInteger(release.fullSize) || release.fullSize <= 0 || release.fullSize > 40 * 1024 ** 2 ||
      !Number.isSafeInteger(release.htmlSize) || release.htmlSize <= 0 || release.htmlSize > 80 * 1024 ** 2)
    return reject(502);
  if (release.bridge !== bridge && !(Array.isArray(release.compatibleBridges) &&
      release.compatibleBridges.includes(bridge))) return reject(409);

  const usable = p => p?.from === from && Number.isSafeInteger(p.size) && p.size > 0 &&
    p.size < release.fullSize && sha(p.sha) && sha(p.baseSha);
  let patch = Array.isArray(release.patches) && release.patches.find(usable);
  if (!patch) {
    // Overflow entries never select a new target or URL. A missing or damaged
    // entry still leaves the independently verified full interface available.
    try {
      const extra = await kv.get(`component:v${version}:bridge${bridge}:from-${from}.json`,{type:"json",cacheTtl:60});
      if (extra?.htmlSha === release.htmlSha && usable(extra)) patch = extra;
    } catch { /* full interface fallback */ }
  }
  const {fullSize,fullSha,htmlSize,htmlSha} = release;
  const patches = patch ? [{from,size:patch.size,sha:patch.sha,baseSha:patch.baseSha}] : [];
  const result = {version,bridge,fullSize,fullSha,htmlSize,htmlSha,patches};
  if (request.headers.get(nativeHeader) === "1" && release.nativeSetup != null) {
    const {size,sha:digest,commit} = release.nativeSetup;
    if (!Number.isSafeInteger(size) || size <= 0 || size > 256 * 1024 ** 2 ||
        !sha(digest) || typeof commit !== "string" || !/^[0-9a-f]{40}$/.test(commit)) return reject(502);
    result.nativeSetup = {size,sha:digest,commit};
  }
  const body = JSON.stringify(result);
  headers["Content-Type"] = "application/json; charset=utf-8";
  headers["Content-Length"] = String(new TextEncoder().encode(body).length);
  return new Response(request.method === "HEAD" ? null : body,{headers});
}

export function withComponentUpdates(origin) {
  return {
    async fetch(request, env, ctx) {
      const {pathname} = new URL(request.url);
      if (!pathname.startsWith(root)) return origin.fetch(request, env, ctx);
      const target = route.exec(pathname.slice(root.length));
      if (!target || !env.KT_COMPONENTS) return new Response(null, {status:404});
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response(null, {status:405, headers:{Allow:"GET, HEAD"}});
      }

      const [,version,file] = target;
      const key = `component:v${version}:${file}`;
      const item = await env.KT_COMPONENTS.getWithMetadata(key, {type:"stream", cacheTtl:60});
      if (!item.value) return new Response(null, {status:404, headers:{"Cache-Control":"no-store"}});
      const manifest = file === "manifest.json";
      if (manifest && request.headers.get(protocol) === "1")
        return negotiated(request,env.KT_COMPONENTS,version,item);
      const size = item.metadata?.size;
      const headers = {
        "Content-Type": manifest ? "application/json; charset=utf-8" : "application/gzip",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": manifest ? "public, max-age=60" : "public, max-age=31536000, immutable",
      };
      if (manifest) headers.Vary = vary;
      if (Number.isSafeInteger(size) && size > 0) headers["Content-Length"] = String(size);
      return new Response(request.method === "HEAD" ? null : item.value, {headers});
    }
  };
}
