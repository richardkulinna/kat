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
