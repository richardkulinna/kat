// Invoked only inside the opaque-origin, nonce-protected preview iframe.
let last106;
function patch106({changes,count,article}){
  const root=article?document.body.firstElementChild:document.body;
  const former=article?previous.firstElementChild:previous;
  if(root.childElementCount!==count||former.childElementCount!==count)throw Error();
  for(const [index,html] of changes){
    const block=parser.parseFromString('<!doctype html><body>'+html,"text/html").body;
    if(block.childNodes.length!==1||!block.firstElementChild)throw Error();
    const next=block.firstElementChild;
    const old=former.children[index];
    change(root.children[index],old,next);
    old.replaceWith(next);
    last106=root.children[index];
  }
}
