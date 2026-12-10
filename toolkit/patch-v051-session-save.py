"""Schedule routine session writes around active editing."""

def apply(header, bundle):
    anchors = {
        'function hk(){return clearTimeout(rB),rB=void 0,': '''let toolkitSessionFirstChange, toolkitSessionIdle;
const toolkitQueueSessionIdle = globalThis.requestIdleCallback?.bind(globalThis) ??
  (run => setTimeout(run, 0));
const toolkitCancelSessionIdle = globalThis.cancelIdleCallback?.bind(globalThis) ?? clearTimeout;
function hk(){return clearTimeout(rB),toolkitCancelSessionIdle(toolkitSessionIdle),rB=toolkitSessionIdle=toolkitSessionFirstChange=void 0,''',
        'function _S(){Swe&&(kwe++,Cwe=Object.values(wh).some(t=>t.documents().some(e=>e.dirty)),!rB&&(rB=setTimeout(()=>{rB=void 0,hk()},240)))}': '''function _S(){
  if (!Swe) return;
  kwe++;
  Cwe ||= Object.values(wh).some(workspace => workspace.documents().some(record => record.dirty));
  const now = performance.now();
  toolkitSessionFirstChange ??= now;
  const remaining = 1800 - (now - toolkitSessionFirstChange);
  if (remaining <= 0 && (rB !== undefined || toolkitSessionIdle !== undefined)) return;
  clearTimeout(rB);
  toolkitCancelSessionIdle(toolkitSessionIdle);
  toolkitSessionIdle = undefined;
  rB = setTimeout(() => {
    rB = undefined;
    toolkitSessionIdle = toolkitQueueSessionIdle(() => hk(), {timeout: 200});
  }, Math.max(0, Math.min(480, remaining)));
}''',
    }
    for old, new in anchors.items():
        if bundle.count(old) != 1:
            raise ValueError(f"Session save patch expected one match: {old[:80]}")
        bundle = bundle.replace(old, new, 1)
    return header, bundle
