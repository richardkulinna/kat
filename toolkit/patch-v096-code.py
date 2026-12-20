"""Incremental DOM commits in the opaque-origin Code live preview."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    anchor='function toolkitCodeSchedulePreview(delay = 120) {'
    edit(anchor,PREVIEW+'\n'+anchor)
    edit('if (lve.hasAttribute("srcdoc")) lve.removeAttribute("srcdoc");','closePreview96();')
    edit('if (lve.srcdoc !== markup) lve.srcdoc = markup;', 'updatePreview96(session,mode,markup);')
    edit('lve.removeAttribute("srcdoc");\n    }\n  };','closePreview96();\n    }\n  };')
    return header,bundle

PREVIEW=r"""
// The bootstrap is the only script in the preview. Document input never
// enters the bootstrap, its CSP or the host's document. U_ still sanitizes
// and isolates the preview through the existing format-specific adapters.
function codeFrame96(){
  function connect(event){
    if(event.source!==parent||event.data!=="kt-code-96"||!event.ports[0])return;
    removeEventListener("message",connect);
    const port=event.ports[0],parser=new DOMParser();
    let previous;
    function change(target,old,next){
      if(old.isEqualNode(next))return;
      if(old.nodeName!==next.nodeName||old.nodeType!==next.nodeType){
        target.replaceWith(next.cloneNode(true));
        return;
      }
      if(next.nodeType!==1){
        const a=old.data,b=next.data;
        let head=0,end=0,limit=Math.min(a.length,b.length);
        while(head<limit&&a[head]===b[head])head++;
        while(end<limit-head&&a[a.length-1-end]===b[b.length-1-end])end++;
        target.replaceData(head,a.length-head-end,b.slice(head,b.length-end));
        return;
      }
      for(const {name} of old.attributes)if(!next.hasAttribute(name))target.removeAttribute(name);
      for(const {name,value} of next.attributes)
        if(old.getAttribute(name)!==value)target.setAttribute(name,value);
      const a=old.childNodes,b=next.childNodes;
      let first=0,left=a.length,right=b.length;
      while(first<left&&first<right&&a[first].isEqualNode(b[first]))first++;
      while(left>first&&right>first&&a[left-1].isEqualNode(b[right-1])){left--;right--}
      const count=Math.min(left,right);
      for(let i=first;i<count;i++)change(target.childNodes[i],a[i],b[i]);
      for(let i=left;i>count;i--)target.childNodes[i-1].remove();
      if(right>count){
        const nodes=document.createDocumentFragment();
        for(let i=count;i<right;i++)nodes.append(b[i].cloneNode(true));
        target.insertBefore(nodes,target.childNodes[count]||null);
      }
    }
    port.onmessage=({data})=>{
      try{
        const next=parser.parseFromString(data,"text/html");
        const style=next.head.querySelector("style").textContent;
        const live=document.head.querySelector("style");
        if(live.textContent!==style)live.textContent=style;
        change(document.body,previous||document.body.cloneNode(true),next.body);
        previous=next.body;
        port.postMessage(true);
      }catch{port.postMessage(false)}
    };
  }
  addEventListener("message",connect);
}
let currentPreview96;
function closePreview96(replace=false){
  const view=currentPreview96;
  if(view){
    clearTimeout(view.timeout);
    view.port?.close();
    currentPreview96=undefined;
  }
  lve.onload=null;
  lve.setAttribute("sandbox","");
  if(!replace&&lve.hasAttribute("srcdoc"))lve.removeAttribute("srcdoc");
}
function updatePreview96(session,mode,markup){
  let view=currentPreview96;
  if(view&&view.session===session&&view.mode===mode){
    if(view.markup===markup)return;
    view.markup=markup;
    if(view.static)lve.srcdoc=markup;
    else if(view.port)view.port.postMessage(markup);
    return;
  }
  closePreview96(true);
  view=currentPreview96={session,mode,markup};
  function fallback(){
    if(currentPreview96!==view)return;
    closePreview96();
    currentPreview96={session,mode,markup:view.markup,static:true};
    lve.srcdoc=view.markup;
  }
  try{
    const nonce=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24))));
    // No allow-same-origin, navigation, downloads, popups or forms. Only
    // this fixed script is granted execution in the isolated document.
    const shell=U_("").replace(OSt,OSt+"; script-src 'nonce-"+nonce+"'; script-src-attr 'none'")
      .replace("</head>",'<script nonce="'+nonce+'">('+codeFrame96.toString()+')()<\/script></head>');
    lve.setAttribute("sandbox","allow-scripts");
    lve.onload=()=>{
      if(currentPreview96!==view||view.port)return;
      const pair=new MessageChannel();
      view.port=pair.port1;
      view.port.onmessage=({data})=>{clearTimeout(view.timeout);if(data!==true)fallback()};
      lve.contentWindow.postMessage("kt-code-96","*",[pair.port2]);
      view.port.postMessage(view.markup);
    };
    view.timeout=setTimeout(fallback,5000);
    lve.srcdoc=shell;
  }catch{fallback()}
}
"""
