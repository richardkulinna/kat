const root = "/toolkit/components/";
const route = /^v(\d{1,5}\.\d{1,5}\.\d{1,5})\/(manifest\.json|interface\.gz|from-\d{1,5}\.\d{1,5}\.\d{1,5}\.gz)$/;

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
      const size = item.metadata?.size;
      const headers = {
        "Content-Type": manifest ? "application/json; charset=utf-8" : "application/gzip",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": manifest ? "public, max-age=60" : "public, max-age=31536000, immutable",
      };
      if (Number.isSafeInteger(size) && size > 0) headers["Content-Length"] = String(size);
      return new Response(request.method === "HEAD" ? null : item.value, {headers});
    }
  };
}
