    function blocks126(body){
      const pre=body.firstElementChild;
      if(body.childNodes.length!==1||pre?.tagName!=="PRE"||pre.childElementCount)return;
      const text=pre.textContent;
      if(text.length<48000)return;
      const parts=[],pattern=/\n/g;
      let start=0,lines=0,end;
      function emit(to){
        const block=pre.ownerDocument.createElement("span");
        block.dataset.part126=String(parts.length);
        block.textContent=text.slice(start,to);
        // Keep all searchable text. The browser only lays out nearby
        // sections. Newlines belong to the preceding section, never to both.
        block.style.cssText="display:block;content-visibility:auto;contain-intrinsic-block-size:auto "+Math.max(1,lines)+"lh";
        parts.push(block);
        lines=0;start=to;
      }
      while((end=pattern.exec(text))){
        if(++lines===96)emit(end.index+1);
      }
      if(start>0){
        if(start<text.length){lines++;emit(text.length)}
        pre.replaceChildren(...parts);
      }
    }
