// Close transient search using the owning editor's normal exit path.
// Persistent toolbar filters only release focus, retaining their current value.
(() => {
  window.addEventListener("keydown", event => {
    if (event.isComposing || event.defaultPrevented || event.altKey || event.shiftKey ||
        !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "f") return;
    if (event.repeat) {event.preventDefault(); event.stopImmediatePropagation(); return;}
    const modal = document.querySelector("dialog:modal");
    if (modal && modal.id !== "slides-find-dialog") return;
    const close = document.querySelector(modal ? "#slides-find-dialog [data-slide-dialog-close]" :
      'body[data-active-workspace=writer] #writer-find [data-cmd=close-find],body[data-active-workspace=text] #editor .cm-search button[name=close]');
    const visible = close?.getClientRects().length;
    if (!visible && !event.target.matches?.('input:is(#pdf-search-query,#refs-search,#refs-pdf-search,#design-layer-search,#invoice-filter,#overview-document-search,#home-filter)')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (visible) close.click();
    else event.target.blur();
  }, true);
})();
