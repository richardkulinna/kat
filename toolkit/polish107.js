/* Native dialogs restore a node. Toolbars sometimes replace that node while
   the dialog is up. Keep a stable identity and only repair a lost focus. */
(()=>{
  const controls='button,a[href],input,select,textarea,[role=button],[role=menuitem],[role=tab],[tabindex]';
  let activating,serial=0;
  function remember(event){
    if(event.type==='keydown' && event.key!=='Enter' && event.key!==' ')return;
    const node=event.target.closest?.(controls);
    if(!node || !event.isTrusted && document.activeElement!==document.body)return;
    activating=node;
    setTimeout(()=>{if(activating===node)activating=null},0);
  }
  document.addEventListener('keydown',remember,true);
  document.addEventListener('click',remember,true);
  document.addEventListener('beforetoggle',event=>{
    const modal=event.target;
    if(!(modal instanceof HTMLDialogElement)||event.newState!=='open')return;
    if(!modal.hasAttribute('aria-label')&&!modal.hasAttribute('aria-labelledby')){
      const title=modal.querySelector('h1,h2,h3,[role=heading]');
      if(title){
        if(!title.id)title.id='dialog-title-107-'+(++serial);
        modal.setAttribute('aria-labelledby',title.id);
      }
    }
    const node=activating||document.activeElement;
    if(!node||node===document.body||modal.contains(node))return;
    const {id}=node;
    const go=node.dataset.go;
    const root=node.closest('dialog,[role=toolbar],#at-rail,#at-bar');
    const area=document.body.dataset.activeWorkspace;
    modal.addEventListener('close',()=>{
      requestAnimationFrame(()=>{
        if(modal.open||document.body.dataset.activeWorkspace!==area)return;
        // Never steal focus after another dialog, a command or direct input.
        if(document.activeElement!==document.body&&!modal.contains(document.activeElement))return;
        const target=node.isConnected?node:
          (id && document.getElementById(id)) ||
          (go && root?.querySelector('[data-go="'+CSS.escape(go)+'"]'));
        if(!target||target.closest('[inert],[hidden],dialog:not([open])')||
           target.matches(':disabled,[aria-disabled=true]')||!target.getClientRects().length)return;
        target.focus({preventScroll:true});
      });
    },{once:true});
  },true);
})();
