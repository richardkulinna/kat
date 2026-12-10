const aliases = new Set(["toolkit.kulinna.art", "tool.kulinna.art"]);

export default {
  fetch(request) {
    const target = new URL(request.url);
    if (!aliases.has(target.hostname)) return new Response("Not found", {status:404});
    target.protocol = "https:";
    target.host = "tools.kulinna.art";
    return Response.redirect(target, 308);
  }
};
