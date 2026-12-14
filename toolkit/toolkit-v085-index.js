// Bundle-independent fallback for browsers, older Windows hosts and a disabled
// or unavailable native catalogue. Never reconstruct Blob or handle objects.
async function toolkitIndex85(rows) {
  const modified = row => Number.isSafeInteger(row.modified) ? row.modified : 0;
  const local = () => rows.slice().sort((a,b) => modified(b)-modified(a));
  const bridge = window.chrome?.webview;
  if (!window.toolkitNativeIndex85 || !bridge || rows.length > 20000) return local();
  try {
    if (localStorage.getItem("toolkit.index85.disabled") === "1") return local();
    const scope = toolkitDocumentVersionScope();
    const payload = JSON.stringify(rows.map(row => [String(row.id),modified(row)]));
    if (payload.length > 970000) return local();
    const requestId = crypto.randomUUID();
    const request = {type:"kulinna.index85",requestId,scope,payload};
    if (JSON.stringify(request).length > 1048576) return local();
    const order = await new Promise(resolve => {
      const finish = result => {
        clearTimeout(timer);
        bridge.removeEventListener("message",receive);
        resolve(result);
      };
      const receive = ({data}) => {
        if (data?.type === request.type && data.requestId === requestId) finish(data.order);
      };
      const timer = setTimeout(() => finish(null),120);
      bridge.addEventListener("message",receive);
      try { bridge.postMessage(request); } catch { finish(null); }
    });
    if (!Array.isArray(order) || order.length !== rows.length || scope !== toolkitDocumentVersionScope()) return local();
    // Require a stable permutation of this exact snapshot, even after corruption.
    let last = -1;
    for (const pos of order) {
      if (!Number.isInteger(pos) || pos < 0 || pos >= rows.length) return local();
      if (last >= 0 && (modified(rows[last]) < modified(rows[pos]) ||
          (modified(rows[last]) === modified(rows[pos]) && last >= pos))) return local();
      last = pos;
    }
    return order.map(pos => rows[pos]);
  } catch { return local(); }
}
