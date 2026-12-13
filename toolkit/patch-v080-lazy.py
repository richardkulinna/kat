"""Defer offscreen gallery posters. Bound only immutable template images."""

def apply(header, bundle):
    def edit(anchor, replacement):
        nonlocal bundle
        if bundle.count(anchor) != 1:
            raise ValueError(f"Unexpected template preview anchor {anchor!r}")
        bundle = bundle.replace(anchor, replacement)

    anchor = "function toolkitGalleryPreview(button, area, record, signal) {"
    edit(anchor, """
// Share observation within one gallery lifetime. Defer assigning even data URLs
// so invisible templates incur no image parsing, decoding, or rasterization.
const toolkitPosterGroups = new WeakMap();
function toolkitObservePoster(button, media, area, record, signal) {
  const show = () => toolkitMountTemplatePoster(media, area, record, signal);
  if (signal.aborted || record.custom) return;
  if (typeof IntersectionObserver !== "function") return show();
  let group = toolkitPosterGroups.get(signal);
  if (!group) {
    const pending = new WeakMap();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) pending.get(entry.target)?.();
      }
    }, {rootMargin:"240px 160px"});
    group = {observer, pending};
    toolkitPosterGroups.set(signal, group);
    signal.addEventListener("abort", () => {
      observer.disconnect();
      toolkitPosterGroups.delete(signal);
    }, {once:true});
  }
  function load() {
    group.observer.unobserve(button);
    group.pending.delete(button);
    button.removeEventListener("focus", load);
    button.removeEventListener("pointerenter", load);
    show();
  }
  group.pending.set(button, load);
  button.addEventListener("focus", load, {signal});
  button.addEventListener("pointerenter", load, {signal});
  group.observer.observe(button);
}
""" + anchor)
    edit("  toolkitMountTemplatePoster(media, area, record, signal);",
         "  toolkitObservePoster(button, media, area, record, signal);")

    anchor = "function toolkitTemplateAsset(record, key, build) {"
    edit(anchor, """
// In-memory only. Mutable user templates bypass this cache. Identical concurrent
// requests share the same promise. Failed renders are immediately retryable.
const toolkitPreviewAssets = new Map();
let toolkitPreviewAssetBytes = 0;
function toolkitImageAsset(assets, key, build) {
  const hit = assets.get(key);
  if (hit) {
    if (toolkitPreviewAssets.has(hit)) {
      const entry = toolkitPreviewAssets.get(hit);
      toolkitPreviewAssets.delete(hit);
      toolkitPreviewAssets.set(hit, entry);
    }
    return hit;
  }
  const promise = Promise.resolve().then(build).then(result => {
    const source = result?.source ?? result;
    const bytes = typeof source === "string" ? source.length * 2 : source?.size;
    const limit = 12 * 1024 * 1024;
    if (!Number.isFinite(bytes) || bytes <= 0 || bytes > limit / 2) {
      assets.delete(key);
      return result;
    }
    toolkitPreviewAssets.set(promise, {assets, key, bytes});
    toolkitPreviewAssetBytes += bytes;
    while (toolkitPreviewAssets.size > 48 || toolkitPreviewAssetBytes > limit) {
      const [old, entry] = toolkitPreviewAssets.entries().next().value;
      toolkitPreviewAssets.delete(old);
      toolkitPreviewAssetBytes -= entry.bytes;
      entry.assets.delete(entry.key);
    }
    return result;
  }).catch(error => {
    assets.delete(key);
    throw error;
  });
  assets.set(key, promise);
  return promise;
}
""" + anchor)
    anchor = "  const assets = toolkitTemplatePreviewCache.get(record);"
    edit(anchor, anchor + """
  if (key === "cover-image" || key === "pdf-file" || key.startsWith("pdf-page-"))
    return toolkitImageAsset(assets, key, build);""")
    return header, bundle
