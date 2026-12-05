// Adapt the Toolkit module of the existing Kulinna Tools Worker.
export function patchToolkitBrowserRelease(source) {
  function replace(before, after) {
    if (source.indexOf(before) < 0 || source.indexOf(before) !== source.lastIndexOf(before)) {
      throw new Error("The deployed Toolkit Worker does not match the expected release route.");
    }
    source = source.replace(before, () => after);
  }
  replace("async function servePublic(request, env, url) {", [
    "async function currentBrowserTag(env, nativeRelease) {",
    '  const release = await env.KT_STORE.get("release:browser", "json");',
    "  const browserTag = release?.tag_name;",
    "  const nativeTag = nativeRelease?.tag_name;",
    '  if (typeof browserTag !== "string" || !tagPattern.test(browserTag)) return nativeTag;',
    "  if (!nativeTag) return browserTag;",
    '  const candidate = browserTag.slice(1).split(".").map(Number);',
    '  const native = nativeTag.slice(1).split(".").map(Number);',
    "  const differing = candidate.findIndex((part, index) => part !== native[index]);",
    "  return differing >= 0 && candidate[differing] > native[differing] ? browserTag : nativeTag;",
    "}",
    "",
    "async function servePublic(request, env, url) {",
  ].join("\n"));
  replace("const [,setup,html] = latest.assets;", [
    "const [,setup] = latest.assets;",
    "    const browserTag = await currentBrowserTag(env, latest);",
  ].join("\n"));
  replace('<h1>Kulinna Toolkit ${latest.tag_name.slice(1)}</h1>', "<h1>Kulinna Toolkit</h1>");
  replace('>Windows-Setup</a>', '>Windows-Setup ${latest.tag_name.slice(1)}</a>');
  replace('href="${html.browser_download_url}" download>Kulinna Toolkit.html',
    'href="${root+browserTag+"/kulinna-toolkit.html"}" download>HTML-Datei ${browserTag.slice(1)}');
  replace('    if (!latest) return page(request,"Kulinna Toolkit",',
    '    const browserTag = await currentBrowserTag(env, latest);\n    if (!browserTag) return page(request,"Kulinna Toolkit",');
  replace('serveAsset(request,env,latest.tag_name,"kulinna-toolkit.html",true)',
    'serveAsset(request,env,browserTag,"kulinna-toolkit.html",true)');
  return source;
}

export function patchToolkitBrowserEntrypoints(source) {
  function replace(before, after) {
    if (source.indexOf(before) < 0 || source.indexOf(before) !== source.lastIndexOf(before)) {
      throw new Error("The Toolkit Worker does not match the expected entry point.");
    }
    source = source.replace(before, () => after);
  }

  replace('function rebrand(html, path, latest) {', 'function rebrand(html, path, latest, browserTag) {');
  replace('  const badge = latest ? "Version "+latest.tag_name.slice(1) : "Toolkit-Updates";', [
    '  const version = browserTag ? " " + browserTag.slice(1) : "";',
    '  const windows = latest ? "Windows-Setup " + latest.tag_name.slice(1) : "Toolkit-Updates";',
  ].join("\n"));
  replace('>Toolkit öffnen</a><a class="toolkit-version" href="/toolkit/updates/">${badge} für Windows</a>',
    '>Toolkit im Browser öffnen${version}</a><a class="toolkit-version" href="/toolkit/updates/">${windows}</a>');
  replace('    const html=rebrand(await response.text(),path,hasReleaseNote ? await currentRelease(env) : null);', [
    '    const latest = hasReleaseNote ? await currentRelease(env) : null;',
    '    const browserTag = hasReleaseNote ? await currentBrowserTag(env, latest) : null;',
    '    const html = rebrand(await response.text(), path, latest, browserTag);',
  ].join("\n"));
  replace('>Im Browser öffnen</a><a class="secondary" href=', '>Im Browser öffnen ${browserTag.slice(1)}</a><a class="secondary" href=');
  replace('    if (path.startsWith("/toolkit/_release/")) return releaseUpload(request,env,url);', [
    '    if (read && (path === "/toolkit" || path === "/toolkit/")) return Response.redirect(siteOrigin + "/toolkit/studio/", 302);',
    '    if (path.startsWith("/toolkit/_release/")) return releaseUpload(request,env,url);',
  ].join("\n"));
  return source;
}

export function patchToolkitWindowsDownload(source) {
  function replace(before, after) {
    const index = source.indexOf(before);
    if (index < 0 || index !== source.lastIndexOf(before)) throw new Error("Unexpected Toolkit download route.");
    source = source.replace(before, () => after);
  }
  replace(`  const browserTag = release?.tag_name;
  const nativeTag = nativeRelease?.tag_name;
  if (typeof browserTag !== "string" || !tagPattern.test(browserTag)) return nativeTag;
  if (!nativeTag) return browserTag;
  const candidate = browserTag.slice(1).split(".").map(Number);
  const native = nativeTag.slice(1).split(".").map(Number);
  const differing = candidate.findIndex((part, index) => part !== native[index]);
  return differing >= 0 && candidate[differing] > native[differing] ? browserTag : nativeTag;
}`, `  return newestTag(release?.tag_name, nativeRelease?.tag_name);
}

function newestTag(candidateTag, nativeTag) {
  if (typeof candidateTag !== "string" || !tagPattern.test(candidateTag)) return nativeTag;
  if (!nativeTag) return candidateTag;
  const candidate = candidateTag.slice(1).split(".").map(Number);
  const native = nativeTag.slice(1).split(".").map(Number);
  const differing = candidate.findIndex((part, index) => part !== native[index]);
  return differing >= 0 && candidate[differing] > native[differing] ? candidateTag : nativeTag;
}

async function currentWindowsSetup(env, nativeRelease) {
  const standalone = await env.KT_STORE.get("release:windows-setup", "json");
  const tag = newestTag(standalone?.tag_name, nativeRelease?.tag_name);
  return tag && {tag, browser_download_url: root + tag + "/" + assetNames(tag)[1]};
}`);
  replace('    const [,setup] = latest.assets;', '    const setup = await currentWindowsSetup(env, latest);');
  replace('>Windows-Setup ${latest.tag_name.slice(1)}</a>', '>Windows-Setup ${setup.tag.slice(1)}</a>');
  replace('function rebrand(html, path, latest, browserTag) {', 'function rebrand(html, path, setup, browserTag) {');
  replace('  const windows = latest ? "Windows-Setup " + latest.tag_name.slice(1) : "Toolkit-Updates";',
    '  const windows = setup ? "Windows-Setup " + setup.tag.slice(1) : "Toolkit-Updates";');
  replace('href="/toolkit/updates/">${windows}</a>',
    'href="${setup?.browser_download_url ?? "/toolkit/updates/"}">${windows}</a>');
  replace('    const html = rebrand(await response.text(), path, latest, browserTag);', [
    '    const setup = hasReleaseNote ? await currentWindowsSetup(env, latest) : null;',
    '    const html = rebrand(await response.text(), path, setup, browserTag);',
  ].join("\n"));
  return source;
}

export function patchToolkitNativeChannel(source) {
  const previous = '  const channel = version === "0.21.0" ? 6 : major > 0 || minor >= 21 ? 7 : 5;';
  const channel = '  const channel = major > 0 || minor >= 26 ? 8 : version === "0.21.0" ? 6 : minor >= 21 ? 7 : 5;';
  if (source.indexOf(previous) < 0 || source.indexOf(previous) !== source.lastIndexOf(previous)) {
    throw new Error("The Toolkit Worker does not match the expected native update route.");
  }
  return source.replace(previous, channel);
}

export function patchToolkitWindowsVersionNotice(source) {
  const anchor = '  if (path === root+"latest.json") {';
  if (source.indexOf(anchor) < 0 || source.indexOf(anchor) !== source.lastIndexOf(anchor)) {
    throw new Error("The Toolkit Worker does not match the existing updates route.");
  }
  return source.replace(anchor, [
    '  if (path === root+"windows.json") {',
    '    const setup = await currentWindowsSetup(env, await currentRelease(env));',
    '    return setup ? json(request, {version: setup.tag.slice(1)}) : json(request, {error: "Kein Windows-Setup verfügbar."}, 404);',
    '  }',
    anchor,
  ].join("\n"));
}

export function patchToolkitVersionAcrossPages(source) {
  function replace(before, after) {
    const index = source.indexOf(before);
    if (index < 0 || index !== source.lastIndexOf(before)) throw new Error("Unexpected Toolkit website release route.");
    source = source.replace(before, () => after);
  }

  const publicRoute = '  if (path === root+"windows.json") {';
  replace(publicRoute, `  if (path === root+"browser.json") {
    const tag = await currentBrowserTag(env, await currentRelease(env));
    const response = tag ? json(request, {version: tag.slice(1)}) : json(request, {error: "Keine Browser-Version verfügbar."}, 404);
    response.headers.set("access-control-allow-origin", "*");
    return response;
  }
${publicRoute}`);

  const entrypoint = 'export function withToolkit(base, verify) {';
  replace(entrypoint, `async function addToolkitReleaseLink(request, env, response, knownTag) {
  if (request.method === "HEAD" || !response.body || !response.headers.get("content-type")?.startsWith("text/html")) return response;
  const tag = knownTag ?? await currentBrowserTag(env, await currentRelease(env));
  if (!tag || !tagPattern.test(tag)) return response;
  const html = await response.text();
  const note = \`<div class="toolkit-subpage-release"><a href="/toolkit/updates/">Toolkit \${tag.slice(1)}</a></div>\`;
  const style = '<style>.toolkit-subpage-release{display:flex;justify-content:flex-end;padding:.42rem min(5vw,4rem);font:650 .83rem/1.35 Inter,Arial,sans-serif}.toolkit-subpage-release a{color:inherit;text-underline-offset:.18em}</style>';
  const marked = html.includes("</header>") ? html.replace("</header>", "</header>"+note) : html.replace("</body>", note+"</body>");
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("etag");
  headers.set("cache-control", "no-store");
  return new Response(marked.replace("</head>", style+"</head>"), {status:response.status,headers});
}

${entrypoint}`);
  replace('return read || request.method==="POST" ? configureOpenAI(request,env,verify) : json(request,null,405);',
    'return read || request.method==="POST" ? addToolkitReleaseLink(request,env,await configureOpenAI(request,env,verify)) : json(request,null,405);');
  replace('return read || request.method==="POST"?connect(request,env,url,verify):json(request,null,405);',
    'return read || request.method==="POST"?addToolkitReleaseLink(request,env,await connect(request,env,url,verify)):json(request,null,405);');

  const previous = `    const latest = hasReleaseNote ? await currentRelease(env) : null;
    const browserTag = hasReleaseNote ? await currentBrowserTag(env, latest) : null;
    const setup = hasReleaseNote ? await currentWindowsSetup(env, latest) : null;
    const html = rebrand(await response.text(), path, setup, browserTag);
    const headers=new Headers(response.headers);
    headers.delete("content-length");
    return new Response(html,{status:response.status,headers});`;
  replace(previous, `    const latest = await currentRelease(env);
    const browserTag = await currentBrowserTag(env, latest);
    const setup = hasReleaseNote ? await currentWindowsSetup(env, latest) : null;
    const html = rebrand(await response.text(), path, setup, browserTag);
    const headers=new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("etag");
    headers.set("cache-control", "no-store");
    const updated = new Response(html,{status:response.status,headers});
    return hasReleaseNote || !browserTag ? updated : addToolkitReleaseLink(request,env,updated,browserTag);`);
  return source;
}
