// The opaque iframe can only activate built-in examples. Keep the existing
// document-transfer channel separate and never accept selectors from messages.
(() => {
  const parentOrigin = 'https://tools.kulinna.art';
  const samples = new Set(['writer', 'slides', 'references', 'data']);
  let pending;
  function show() {
    const active = document.body?.dataset.activeWorkspace;
    if (!active || active === 'home' || document.documentElement.hasAttribute('data-toolkit-booting')) return;
    if (pending) {
      const button = document.querySelector('.workspace-switch [data-workspace="' + pending + '"]');
      if (!button) return;
      pending = null;
      button.click();
    }
    parent.postMessage({type:'kulinna:sample-active', area: document.body.dataset.activeWorkspace}, parentOrigin);
  }
  window.addEventListener('message', event => {
    if (event.source !== parent || event.origin !== parentOrigin ||
        event.data?.type !== 'kulinna:show-sample' || !samples.has(event.data.area)) return;
    pending = event.data.area;
    show();
  });
  document.addEventListener('DOMContentLoaded', () => {
    const observer = new MutationObserver(show);
    observer.observe(document.body, {attributes:true, attributeFilter:['data-active-workspace']});
    observer.observe(document.documentElement, {attributes:true, attributeFilter:['data-toolkit-booting']});
    show();
  });
})();
