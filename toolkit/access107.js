// The scan is local and on demand. No observers, archive queries or document writes on open.
const accessAdjustments107=new WeakMap();
function accessCheck107(root,app){
  if(!accessAdjustments107.has(root))accessAdjustments107.set(root,new Map());
  const adjusted=accessAdjustments107.get(root);
  if(!root?.isConnected || document.getElementById("access107"))return;
  const panel=document.createElement("dialog");
  document.getElementById("locate107")?.remove();
  panel.id="access107";
  panel.setAttribute("aria-labelledby","access107-heading");
  panel.innerHTML='<header><h2 id="access107-heading">Bedienung prüfen</h2></header><p class="scope"></p><p role="status"></p><ol aria-label="Hinweise"></ol><footer></footer>';
  const list=panel.querySelector("ol"),status=panel.querySelector("[role=status]");
  panel.querySelector(".scope").textContent=app+" · Lokale Prüfung der dargestellten Inhalte. Bilder, Verläufe und nicht geladene Seiten bleiben außen vor.";
  function button(parent,title,icon,action,compact=false){
    const b=document.createElement("button");
    b.type="button";b.innerHTML=_t(icon)||"";
    b.firstElementChild?.setAttribute("aria-hidden","true");
    if(compact){b.title=title;b.setAttribute("aria-label",title)}
    else b.append(title);
    b.onclick=action;parent.append(b);return b;
  }
  button(panel.querySelector("header"),"Schließen","x",()=>panel.close(),true);
  button(panel.querySelector("footer"),"Erneut prüfen","refresh-cw",scan);
  panel.addEventListener("close",()=>panel.remove(),{once:true});
  // Known flat backgrounds only. Blend alpha channels from the nearest opaque ancestor.
  function rgb(value){
    const match=value.match(/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/);
    return match?[+match[1],+match[2],+match[3],Number(match[4]??1)]:null;
  }
  function over(top,base){
    return top[3]===1?top:base&&base.slice(0,3).map((v,i)=>v+(top[i]-v)*top[3]);
  }
  function luminance(color){
    const [r,g,b]=color.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  function reveal(target){
    panel.close();
    if(!target.isConnected)return;
    target.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
    const focus=target.closest('button,input,textarea,select,a[href],[tabindex],[contenteditable="true"]');
    focus?.focus({preventScroll:true});
    // A separate outline keeps editor serialization and the undo history untouched.
    const box=document.createElement("div");
    box.id="locate107";box.setAttribute("aria-hidden","true");
    (root.closest("dialog")||document.body).append(box);
    const rect=target.getBoundingClientRect();
    Object.assign(box.style,{left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px"});
    setTimeout(()=>box.remove(),2000);
    window.addEventListener("scroll",()=>box.remove(),{capture:true,once:true,signal:AbortSignal.timeout(2100)});
  }
  function scan(){
    const hints=[],backgrounds=new WeakMap();
    let seen=0,partial=false;
    function background(node){
      if(!node)return null;
      if(backgrounds.has(node))return backgrounds.get(node);
      // Writer lays one transparent text stream over a separate paper plane.
      const surface=node.matches(".writer-paper")?node.querySelector(".writer-sheet")||node:node;
      const style=getComputedStyle(surface),color=rgb(style.backgroundColor);
      const base=color&&style.backgroundImage==="none"&&style.opacity==="1"?
        (color[3]===1?color:over(color,background(node.parentElement))):null;
      backgrounds.set(node,base);
      return base;
    }
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT,{acceptNode(node){
      return node.matches('script,style,svg,template,[hidden],[inert],dialog:not([open]),[aria-hidden=true]')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;
    }});
    for(let node;node=walker.nextNode();){
      if(++seen>6500 || hints.length>=60){partial=true;break}
      const control=node.matches('button,a[href],input:not([type=hidden]),textarea,select,[role=button],[role=link]');
      const text=Array.from(node.childNodes).find(t=>t.nodeType===3&&t.data.trim());
      if((!control&&!text)||node.matches(':disabled,[aria-disabled=true]')||!node.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
      const rect=node.getBoundingClientRect();
      if(!rect.width||!rect.height)continue;
      const label=(node.getAttribute("aria-label")||node.title||text?.data||node.textContent||"Element").trim().replace(/\s+/g," ").slice(0,62);
      if(control){
        if(node.tabIndex<0&&!node.closest('[role=tablist],[role=toolbar],[role=menu],[role=listbox],[role=grid]'))
          hints.push({node,label,reason:"Nicht mit Tab erreichbar",fix:"Tab zulassen",key:"tab"});
        if(Math.min(rect.width,rect.height)<23.95&&!node.matches("a"))
          hints.push({node,label,reason:"Kleine Zielfläche · "+Math.round(rect.width)+" × "+Math.round(rect.height)+" px",fix:"Vergrößern",key:"size"});
      }
      if(!text)continue;
      const style=getComputedStyle(node),bg=background(node),ink=rgb(style.color);
      if(!bg||!ink||!ink[3]||style.textShadow!=="none")continue;
      const back=luminance(bg),front=luminance(over(ink,bg));
      const ratio=(Math.max(back,front)+.05)/(Math.min(back,front)+.05);
      const min=parseFloat(style.fontSize)>=(parseInt(style.fontWeight)>=700?18.67:24)?3:4.5;
      if(ratio>=min)continue;
      const color=back>.179?"#000000":"#ffffff";
      const editor=root.id==="writer-workspace"?De?.editor:null;
      const writer=editor?.isEditable&&editor.view.dom.contains(text);
      hints.push({node,label,reason:"Kontrast "+ratio.toFixed(2).replace(".",",")+" ∶ 1 · Ziel "+String(min).replace(".",",")+" ∶ 1",
        key:writer?"writer":"color",fix:writer?"Textfarbe ändern":"Lesefarbe",color,...(writer?{text,editor}:{})});
    }
    for(const [node,fixes] of adjusted){
      if(!root.contains(node)){adjusted.delete(node);continue}
      for(const saved of fixes.values()){
        const duplicate=hints.findIndex(item=>item.node===node && item.key===saved.key);
        if(duplicate>=0)hints.splice(duplicate,1);
        hints.unshift(saved);
      }
    }
    list.replaceChildren();
    status.textContent=(partial?"Teilprüfung · ":"")+(hints.length?hints.length+(hints.length===1?" Hinweis. ":" Hinweise. ")+"Ansichtshilfen gelten bis zum Neuladen.":"Keine Auffälligkeiten in den geprüften Elementen.");
    for(const hint of hints){
      const {node,label,reason,key,color,text,editor}=hint;
      const row=document.createElement("li"),name=document.createElement("strong"),detail=document.createElement("span");
      name.textContent=label;detail.textContent=reason;
      const actions=document.createElement("div");
      row.append(name,detail,actions);list.append(row);
      const jump=button(actions,"Zeigen","target",()=>reveal(node));
      jump.setAttribute("aria-label","Zeigen · "+label);
      if(key==="writer"){
        detail.append(" · Ändert das Dokument. Strg+Z macht den Schritt rückgängig.");
        button(actions,hint.fix,"pen",()=>{
          if(editor!==De?.editor||!text.isConnected||!editor.view.dom.contains(text))return scan();
          const from=editor.view.posAtDOM(text,0),to=from+text.length;
          if(from<0||editor.state.doc.textBetween(from,to)!==text.data)return scan();
          panel.close();
          editor.chain().focus().setTextSelection({from,to}).setColor(color).scrollIntoView().run();
        });
        continue;
      }
      if(node.closest('[contenteditable=true],.ProseMirror'))continue;
      const attribute=key==="tab"?"tabindex":"data-check107-"+key;
      if(!Object.hasOwn(hint,"before"))hint.before=node.getAttribute(attribute);
      const before=hint.before;
      let active=!!adjusted.get(node)?.has(key);
      const change=button(actions,active?"Rückgängig":hint.fix,active?"undo":"check",()=>{
        if(!root.contains(node))return scan();
        active=!active;
        if(active){
          if(!adjusted.has(node))adjusted.set(node,new Map());
          adjusted.get(node).set(key,hint);
          node.setAttribute(attribute,key==="tab"?"0":color||"on");
        }else{
          const fixes=adjusted.get(node);
          fixes?.delete(key);
          if(!fixes?.size)adjusted.delete(node);
          if(before===null)node.removeAttribute(attribute);
          else node.setAttribute(attribute,before);
        }
        change.innerHTML=_t(active?"undo":"check")||"";
        change.firstElementChild?.setAttribute("aria-hidden","true");
        change.append(active?"Rückgängig":hint.fix);
        change.setAttribute("aria-pressed",String(active));
      });
      change.setAttribute("aria-pressed",String(active));
    }
  }
  scan();
  document.body.append(panel);
  panel.showModal();
}
