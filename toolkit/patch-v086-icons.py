"""Reconcile native and WebView icon packs when another window changes the selection."""
def apply(header, bundle):
    anchor = 'let toolkitSentNativeStyle81;'
    assert bundle.count(anchor) == 1
    return header, bundle.replace(anchor, anchor + '''
window.addEventListener("storage", event => {
  if (event.key !== "kulinna-toolkit-preferences-v1" || !event.newValue) return;
  let latest;
  try { latest = JSON.parse(localStorage.getItem(event.key)); } catch { return; }
  const style = latest?.appIconStyle;
  if (["original","glass","symbols"].includes(style) && style !== document.body.dataset.appIconStyle)
    toolkitApplyAppIconStyle(style);
});''')
