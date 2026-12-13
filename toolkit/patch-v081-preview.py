"""Decode and resize raster previews outside the UI thread, bounded by demand."""


def apply(header, bundle):
    def edit(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f"Unexpected preview anchor {old[:80]}")
        bundle = bundle.replace(old, new, 1)

    # These are upper bounds, not preallocations.
    edit("const limit = 64 * 1024 * 1024;\n  if (bytes > limit / 2) return;",
         "const limit = 128 * 1024 * 1024;\n  if (bytes > limit / 2) return;")
    edit("toolkitDocumentPeekCache.size > 512", "toolkitDocumentPeekCache.size > 1024")
    edit("toolkitWarmThumbnails.size>40", "toolkitWarmThumbnails.size>80")

    anchor = "async function toolkitDocumentMediaFrame(file, type, signal) {"
    edit(anchor, r"""
// Self-contained so the single-file client works offline and in WebView2.
function toolkitPreviewRasterWorker() {
  self.onmessage = async ({data}) => {
    let source;
    try {
      source = await createImageBitmap(data);
      const ratio = Math.min(1, 960 / Math.max(source.width, source.height));
      const canvas = new OffscreenCanvas(Math.max(1, Math.round(source.width * ratio)),
                                         Math.max(1, Math.round(source.height * ratio)));
      canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
      const bitmap = canvas.transferToImageBitmap();
      self.postMessage(bitmap, [bitmap]);
    } catch {
      self.postMessage(null);
    } finally {
      source?.close();
    }
  };
}

const toolkitRasterPreview81 = (() => {
  const slots = new Set(), queue = new Set();
  const max = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1));
  let disabled = !globalThis.Worker || !globalThis.OffscreenCanvas || !globalThis.createImageBitmap;

  function discard(slot) {
    clearTimeout(slot.timer);
    slots.delete(slot);
    slot.worker.terminate();
  }

  function complete(job, bitmap, retire = false) {
    job.signal.removeEventListener("abort", job.cancel);
    const slot = job.slot;
    if (slot) {
      slot.job = null;
      clearTimeout(slot.timer);
      if (retire) discard(slot);
      else slot.timer = setTimeout(() => discard(slot), 15000);
    }
    queue.delete(job);
    job.resolve(bitmap);
    queueMicrotask(pump);
  }

  function createSlot() {
    const script = "(" + toolkitPreviewRasterWorker.toString() + ")()";
    const url = URL.createObjectURL(new Blob([script], {type:"text/javascript"}));
    try {
      const slot = {worker:new Worker(url), job:null};
      slot.worker.onmessage = ({data}) => {
        if (slot.job) complete(slot.job, data);
        else data?.close();
      };
      slot.worker.onerror = slot.worker.onmessageerror = event => {
        event.preventDefault();
        disabled = true;
        if (slot.job) complete(slot.job, null, true);
        else discard(slot);
      };
      slots.add(slot);
      return slot;
    } finally { URL.revokeObjectURL(url); }
  }

  function pump() {
    for (const job of queue) {
      if (disabled) { complete(job, null); continue; }
      let slot = [...slots].find(item => !item.job);
      if (!slot && slots.size >= max) return;
      try {
        slot ??= createSlot();
        clearTimeout(slot.timer);
        job.slot = slot;
        slot.job = job;
        queue.delete(job);
        slot.timer = setTimeout(() => complete(job, null, true), 3500);
        slot.worker.postMessage(job.blob);
      } catch {
        disabled = true;
        complete(job, null, true);
      }
    }
  }

  return async (blob, signal) => {
    signal.throwIfAborted();
    if (disabled) return null;
    const bitmap = await new Promise(resolve => {
      const job = {blob, signal, resolve, cancel:() => complete(job, null, true)};
      signal.addEventListener("abort", job.cancel, {once:true});
      queue.add(job);
      pump();
    });
    try {
      signal.throwIfAborted();
      if (!bitmap) return null;
      const canvas = Po("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext("2d").drawImage(bitmap, 0, 0);
      return canvas;
    } finally { bitmap?.close(); }
  };
})();

""" + anchor + """
  if (type.startsWith("image/") && type !== "image/svg+xml") {
    const frame = await toolkitRasterPreview81(new Blob([file], {type}), signal);
    signal.throwIfAborted();
    if (frame) return frame;
  }""")
    return header, bundle
