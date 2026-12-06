// Keep Setup downloads in the browser's own download manager and support resuming them.
export function patchToolkitDownloadProgress(source) {
  function replace(before, after) {
    if (!source.includes(before) || source.indexOf(before) !== source.lastIndexOf(before)) {
      throw new Error("The Toolkit Worker does not match the Windows download route.");
    }
    source = source.replace(before, () => after);
  }
  replace('async function servePublic(request, env, url) {', String.raw`function toolkitValidAssetSize(size) {
  return Number.isSafeInteger(size) && size > 0 && size <= limit;
}

async function toolkitWindowsSetupSize(env, setup, release) {
  const name = assetNames(setup.tag)[1];
  const known = release?.tag_name === setup.tag && release.assets?.find(asset => asset.name === name)?.size;
  if (toolkitValidAssetSize(known)) return known;
  try {
    const {metadata, value} = await env.KT_STORE.getWithMetadata(assetKey(setup.tag, name), {type:"stream"});
    if (value) await value.cancel();
    return toolkitValidAssetSize(metadata?.size) ? metadata.size : 0;
  } catch { return 0; }
}

function toolkitSetupSizeLabel(size) {
  if (!size) return "";
  const [unit, divisor] = size >= 1e6 ? ["MB", 1e6] : size >= 1e3 ? ["kB", 1e3] : ["Byte", 1];
  return " · " + new Intl.NumberFormat("de-DE", {maximumFractionDigits:1}).format(size / divisor) + " " + unit;
}

async function servePublic(request, env, url) {`);
  replace('    const setup = await currentWindowsSetup(env, latest);\n    const browserTag = await currentBrowserTag(env, latest);',
    '    const setup = await currentWindowsSetup(env, latest);\n    const [browserTag, size] = await Promise.all([currentBrowserTag(env, latest), toolkitWindowsSetupSize(env, setup, latest)]);');
  replace('>Windows-Setup ${setup.tag.slice(1)}</a>', '>Windows-Setup ${setup.tag.slice(1)}${toolkitSetupSizeLabel(size)}</a>');
  replace('HTML-Datei ${browserTag.slice(1)}</a></div>`);',
    'HTML-Datei ${browserTag.slice(1)}</a></div><p>Den Fortschritt und die geschätzte Restzeit findest du im Downloadmanager deines Browsers.</p>`);');
  replace('async function serveAsset(request,env,tag,name,studio=false) {', String.raw`function toolkitWindowsByteRange(header, size) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start >= size || start > end ? false : {start, end};
}

function toolkitWindowsDownloadRange(input, start, end) {
  const reader = input.getReader();
  let offset = 0;
  const cut = new ReadableStream({
    async pull(controller) {
      for (;;) {
        const {value, done} = await reader.read();
        if (done) {
          controller.error(new Error("The stored installer ended before the requested byte range."));
          return;
        }
        const from = Math.max(0, start - offset);
        const to = Math.min(value.byteLength, end + 1 - offset);
        offset += value.byteLength;
        if (to > from) controller.enqueue(value.subarray(from, to));
        if (offset > end) {
          controller.close();
          await reader.cancel();
          return;
        }
        if (to > from) return;
      }
    },
    cancel(reason) { return reader.cancel(reason); },
  });
  return cut.pipeThrough(new FixedLengthStream(end - start + 1));
}

async function toolkitWindowsDownload(request, value, metadata, headers) {
  const {size, digest} = metadata;
  if (!toolkitValidAssetSize(size)) {
    await value.cancel();
    return json(request, {error:"Das Windows-Setup ist gerade nicht verfügbar."}, 503);
  }
  const etag = /^sha256:[a-f0-9]{64}$/.test(digest) ? '"' + digest + '"' : "";
  headers["accept-ranges"] = "bytes";
  headers["cache-control"] += ", no-transform";
  if (etag) headers.etag = etag;
  const match = request.headers.get("if-none-match");
  if (match && (match.trim() === "*" || etag && match.split(",").some(item => item.trim().replace(/^W\//, "") === etag))) {
    await value.cancel();
    delete headers["content-length"];
    return new Response(null, {status:304, headers});
  }
  if (request.method === "HEAD") {
    await value.cancel();
    return new Response(null, {headers});
  }
  const ifRange = request.headers.get("if-range");
  const range = !ifRange || etag && ifRange === etag ? toolkitWindowsByteRange(request.headers.get("range"), size) : null;
  if (range === false) {
    await value.cancel();
    delete headers["content-disposition"];
    headers["content-length"] = "0";
    headers["content-range"] = "bytes */" + size;
    headers["cache-control"] = "no-store";
    return new Response(null, {status:416, headers});
  }
  if (!range) return new Response(value.pipeThrough(new FixedLengthStream(size)), {headers});
  const {start, end} = range;
  headers["content-length"] = String(end - start + 1);
  headers["content-range"] = "bytes " + start + "-" + end + "/" + size;
  return new Response(toolkitWindowsDownloadRange(value, start, end), {status:206, headers});
}

async function serveAsset(request,env,tag,name,studio=false) {`);
  replace('  if (!studio && !name.endsWith(".gz")) headers["content-disposition"] = `attachment; filename="${name}"`;\n  return new Response(request.method === "HEAD" ? null : value,{headers});',
    '  if (!studio && !name.endsWith(".gz")) headers["content-disposition"] = `attachment; filename="${name}"`;\n  if (!studio && name.endsWith(".exe")) return toolkitWindowsDownload(request, value, metadata, headers);\n  return new Response(request.method === "HEAD" ? null : value,{headers});');
  return source;
}
