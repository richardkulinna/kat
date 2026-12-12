;(() => {
  // Observe field groups only. Editor mutations can involve thousands of nodes.
  const region = 'dialog, #toolkit-preferences, #refs-form, #invoice-workspace, form[data-kt-fields]';
  const observed = new WeakSet();
  function labelField(label) {
    if (label.classList.contains('kt-inset') || label.closest('[contenteditable=true],.invoice-editorial-paper,#kt-tour,.kt-tour-confirm')) return;
    const field = label.querySelector(':scope > :is(input:not([type]),input[type=text],input[type=email],input[type=tel],input[type=url],input[type=password],textarea)');
    if (!field || field.readOnly || field.hidden || field.hasAttribute('list')) return;
    let caption = label.querySelector(':scope > span');
    if (!caption && label.children.length===1 && label.textContent.trim()) {
      caption=document.createElement('span');
      caption.textContent=label.textContent.trim();
      for (const node of [...label.childNodes]) if(node.nodeType===3)node.remove();
      label.prepend(caption);
    }
    if (!caption || caption.children.length || label.children.length!==2 || !caption.textContent.trim()) return;
    label.classList.add('kt-inset');
    if(!caption.title)caption.title=caption.textContent.trim();
    if(!field.title)field.title=caption.textContent.trim();
    field.placeholder=' ';
  }
  function scan(root) {
    if (root.matches('label')) labelField(root);
    for(const label of root.querySelectorAll('label'))labelField(label);
  }
  function watch(root) {
    if(observed.has(root))return;
    observed.add(root);
    scan(root);
    new MutationObserver(records=>{
      for(const row of records)for(const el of row.addedNodes)if(el.nodeType===1)scan(el);
    }).observe(root,{childList:true,subtree:true});
  }
  document.querySelectorAll(region).forEach(watch);
  new MutationObserver(records=>{
    for(const row of records)for(const el of row.addedNodes)if(el.nodeType===1 && el.matches(region))watch(el);
  }).observe(document.body,{childList:true});
})();
