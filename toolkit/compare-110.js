// The viewer owns its second reader. First-reader lifetime belongs to the editor.
// No comparison file is added to the workspace, history, or autosave.
(() => {
  const button = Pe("compare110");
  const modal = Po("dialog");
  modal.id = "pdf-compare110";
  modal.setAttribute("aria-labelledby","compare110-title");
  modal.innerHTML = `
    <div class="compare110-head">
      <h2 id="compare110-title">PDF-Fassungen vergleichen</h2>
      <button type="button" data-close aria-label="Vergleich schließen"></button>
    </div>
    <div data-pick>
      <p>Vergleiche die geöffneten PDF-Seiten mit einer zweiten Fassung. Lokale Bearbeitungen werden erst nach dem PDF-Export sichtbar.</p>
      <input type="file" accept=".pdf,application/pdf" hidden>
      <button type="button" data-file>PDF auswählen</button>
      <div data-tabs></div>
    </div>
    <div data-view hidden>
      <div class="compare110-tools">
        <button type="button" data-prev aria-label="Vorheriges Seitenpaar"></button>
        <select aria-label="Seitenpaar" data-pairs></select>
        <button type="button" data-next aria-label="Nächstes Seitenpaar"></button>
        <select aria-label="Vergleichszoom" data-scale>
          <option value="1">Breite</option><option value="1.5">150 %</option>
          <option value="2">200 %</option><option value="3">300 %</option>
        </select>
        <button type="button" data-switch>Fassung wechseln</button>
      </div>
      <div class="compare110-panes">${["A","B"].map(key=>`
        <section>
          <button type="button" data-side><b>${key}</b><span></span><strong></strong></button>
          <div class="compare110-port" role="region" tabindex="0" aria-label="Fassung ${key}">
            <div class="compare110-paper"></div>
          </div>
        </section>`).join("")}</div>
      <div class="compare110-bottom"><label>Textstelle <select data-line></select></label>
        <button type="button" data-again>Andere PDF</button></div>
    </div>
    <p data-hint role="status"></p>`;
  document.body.append(modal);
  const get = selector=>modal.querySelector(selector);
  const many = selector=>Array.from(modal.querySelectorAll(selector));
  const controls = get("[data-view]"), choose = get("[data-pick]"), file = get("[type=file]");
  const pairs = get("[data-pairs]"), zoom = get("[data-scale]"), linePick = get("[data-line]");
  const hint = get("[data-hint]"), ports = many(".compare110-port"), sideButtons = many("[data-side]");
  const papers = many(".compare110-paper");
  for (const [selector,icon] of [["close","x"],["prev","chevron-left"],["next","chevron-right"],
      ["switch","arrow-left-right"],["again","folder-open"],["file","folder-open"]]) {
    get("[data-"+selector+"]").prepend(kv(icon));
  }

  const normalize = value=>value.toLocaleLowerCase("de").normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu," ").trim();
  // Unique lines vote for matching page pairs even when page numbers or a
  // footnote have changed. Take a monotone subsequence, then align gaps by order.
  function align(a,b) {
    const index = new Map(), anchors = [], tails = [], matches = [];
    b.forEach((page,i)=>{
      for(const key of page.keys) index.set(key,index.has(key)?-1:i);
    });
    a.forEach((page,i)=>{
      const votes = new Map();
      for(const key of page.keys) {
        const j=index.get(key);
        if(j>=0) votes.set(j,(votes.get(j)||0)+((key===page.lines[0]?.key&&key===b[j].lines[0]?.key)?90:Math.min(key.length,80)));
      }
      const top=[...votes].sort((x,y)=>y[1]-x[1]||Math.abs(i-x[0])-Math.abs(i-y[0]))[0];
      if(!top)return;
      const j=top[0];
      let lo=0,hi=tails.length;
      while(lo<hi){const mid=(lo+hi)>>1;if(tails[mid].j<j)lo=mid+1;else hi=mid;}
      if(tails[lo]?.j===j&&tails[lo].votes>=top[1])return;
      tails[lo]={i,j,prev:tails[lo-1],votes:top[1]};
    });
    for(let n=tails.at(-1);n;n=n.prev)anchors.push(n);
    let ai=0,bi=0;
    for(const {i,j} of [...anchors.reverse(),{i:a.length,j:b.length}]) {
      while(ai<i||bi<j)matches.push([ai<i?ai++:null,bi<j?bi++:null]);
      if(i<a.length)matches.push([ai++,bi++]);
    }
    return matches;
  }
  async function extract(doc, pages, signal) {
    const result=[];
    for (const {source,rotation} of pages) {
      signal.throwIfAborted();
      const page=await doc.getPage(source+1);
      const angle=(page.rotate+rotation)%360;
      const view=page.getViewport({scale:1,rotation:angle});
      const {items,styles}=await page.getTextContent();
      const lines=[];
      for(const part of items) {
        const text=part.str?.trim();
        if(!text)continue;
        // Compose PDF text and viewport transforms. Measure advance along the
        // resulting baseline and ascent in its perpendicular direction.
        const [a,b,c,d,e,f]=part.transform;
        const [x,y]=view.convertToViewportPoint(e,f);
        const [bx,by]=view.convertToViewportPoint(e+a,f+b);
        const [hx,hy]=view.convertToViewportPoint(e+c,f+d);
        const h=Math.max(1,Math.hypot(hx-x,hy-y));
        const font=styles[part.fontName];
        const angle=Math.atan2(by-y,bx-x)+(font?.vertical?Math.PI/2:0);
        const ux=Math.cos(angle),uy=Math.sin(angle);
        const advance=(font?.vertical?part.height:part.width)*view.scale;
        const ascent=h*(font?.ascent || .82), descent=h*Math.max(.18,-(font?.descent || 0));
        const ex=x+ux*advance,ey=y+uy*advance;
        const left=Math.min(x,ex)+Math.min(uy*ascent,-uy*descent);
        const right=Math.max(x,ex)+Math.max(uy*ascent,-uy*descent);
        const top=Math.min(y,ey)+Math.min(-ux*ascent,ux*descent);
        const bottom=Math.max(y,ey)+Math.max(-ux*ascent,ux*descent);
        const prev=lines.at(-1);
        const dx=x-(prev?.ex||0),dy=y-(prev?.ey||0);
        if(prev&&!prev.break&&ux*prev.ux+uy*prev.uy>.999&&
           Math.abs(dx*uy-dy*ux)<h*.35&&Math.abs(dx*ux+dy*uy)<2*h) {
          prev.left=Math.min(left,prev.left);prev.right=Math.max(right,prev.right);
          prev.top=Math.min(top,prev.top);prev.bottom=Math.max(bottom,prev.bottom);
          prev.ex=ex;prev.ey=ey;prev.text+=" "+text;prev.break=part.hasEOL;
        } else lines.push({text,left,right,top,bottom,ux,uy,ex,ey,y,break:part.hasEOL});
      }
      for(const l of lines)l.key=normalize(l.text);
      result.push({source,angle,lines,keys:new Set(lines.map(l=>l.key).filter(Boolean)),width:view.width,height:view.height});
      if(result.length%12===0)await new Promise(r=>setTimeout(r,0));
    }
    return result;
  }

  let state, selectedBefore, entry;
  const nearest = (collection,score)=>collection.reduce((best,row)=>!best||score(row)<score(best)?row:best,null);
  function counterpart(anchor,page) {
    if(!anchor||!page)return null;
    const identical=page.lines.filter(l=>l.key&&l.key===anchor.key);
    if(identical.length)return nearest(identical,l=>Math.abs(l.y-anchor.y));
    // For reflowed text, require at least half the words on the shorter line.
    const words=new Set(anchor.key.split(" ").filter(Boolean));
    let best=null,high=0;
    for(const l of page.lines){
      const tokens=l.key.split(" ").filter(Boolean);
      const common=new Set(tokens.filter(w=>words.has(w))).size;
      const score=common/(tokens.length+words.size);
      if(common>=2&&common*2>=Math.min(tokens.length,words.size)&&score>high){high=score;best=l;}
    }
    return best;
  }
  function release() {
    if (!state)return;
    const old=state;
    state=null;
    old.abort.abort();
    old.tasks.forEach(t=>t.cancel());
    old.reader?.close();
    papers.forEach(el=>el.replaceChildren());
    pairs.replaceChildren();linePick.replaceChildren();
    controls.hidden=true;
    sideButtons.forEach(el=>{el.querySelector("span").textContent="";});
  }
  function pick() {
    release();
    choose.hidden=false;file.value="";zoom.value="1";
    hint.textContent="Die zweite Datei bleibt nur für diesen Vergleich geöffnet.";
    const tabs=get("[data-tabs]");
    tabs.replaceChildren();
    for(const t of gm)if(t!==entry&&t.file){
      const tab=Po("button",t.project.title||t.file.name);
      tab.type="button";tab.prepend(kv("file"));
      tab.onclick=()=>load(t.file,t.project.pages,t.project.title);
      tabs.append(tab);
    }
    if(tabs.children.length)tabs.prepend(Po("p","Oder eine geöffnete Fassung wählen"));
  }
  async function load(other,otherPages,name) {
    if(!other||!entry||!modal.open)return;
    release();
    choose.hidden=true;hint.textContent="Textstellen und Seiten werden abgeglichen …";
    const s=state={abort:new AbortController(),reader:new Tc(),tasks:[],turn:0,side:0,preferred:0,anchors:[],names:[entry.project.title,name||other.name]};
    try {
      const [ok,n]=await Promise.all([vL,s.reader.open(other)]);
      if(state!==s)return;
      if(!ok||!n||entry!==Be)throw Error();
      const {signal}=s.abort;
      s.docs=await Promise.all([wv,s.reader].map(async r=>(await r.chapters77()).doc));
      s.pages=await Promise.all([
        extract(s.docs[0],entry.project.pages,signal),
        extract(s.docs[1],otherPages||Array.from({length:n},(_,source)=>({source,rotation:0})),signal)
      ]);
      if(s!==state)return;
      s.rows=align(...s.pages);
      const choices=document.createDocumentFragment();
      for(const [i,pair] of s.rows.entries()) {
        const [a,b]=pair;
        choices.append(new Option(a===null?"B "+(b+1)+" · Eingefügt":b===null?"A "+(a+1)+" · Entfernt":
          "A "+(a+1)+"  /  B "+(b+1),i));
      }
      pairs.append(choices);
      controls.hidden=false;
      const at=s.rows.findIndex(([a])=>a===entry.page);
      const before=selectedBefore?counterpart({key:normalize(selectedBefore),y:0},s.pages[0][entry.page]):null;
      await show(Math.max(0,at),before);
      if(state===s)pairs.focus();
    } catch {
      if(s===state){pick();hint.textContent="Vergleich nicht möglich. Wähle eine lesbare, unverschlüsselte PDF-Datei.";}
    }
  }
  function position(port,x,y) {
    const delta=port.scrollHeight-port.clientHeight;
    port.scrollTop=Math.max(0,Math.min(delta,y));
    port.scrollLeft=x;
    port.dataset.target110=port.scrollTop+"/"+port.scrollLeft;
  }
  function chooseLine(line,center=true) {
    const s=state;
    if(!s?.current)return;
    const side=s.side;
    s.anchors[side]=line;
    s.anchors[1-side]=counterpart(line,s.current[1-side]);
    // A selected footnote can move onto an inserted page. Follow it only
    // when unique, never infer a destination from repeated headers.
    s.moved=null;
    if(line?.key.length>=8&&line.key!==s.anchors[1-side]?.key) {
      let found=null;
      for(const [pageNumber,page] of s.pages[1-side].entries()) {
        if(!page.keys.has(line.key))continue;
        const hits=page.lines.filter(l=>l.key===line.key);
        if(found||hits.length!==1){found=null;break;}
        found={index:s.rows.findIndex(pair=>pair[1-side]===pageNumber),line:hits[0],pageNumber};
      }
      if(found&&found.index!==s.index){s.moved=found;s.anchors[1-side]=null;}
    }
    get("[data-switch]").disabled=s.current.includes(null)&&!s.moved;
    const options=document.createDocumentFragment();
    options.append(new Option("Textzeile anklicken",""));
    const lines=s.current[side]?.lines||[];
    lines.forEach((l,i)=>options.append(new Option(l.text.slice(0,100),i)));
    linePick.replaceChildren(options);
    linePick.disabled=!lines.length;
    linePick.value=line?String(lines.indexOf(line)):"";
    papers.forEach((paper,i)=>{
      paper.querySelector("mark")?.remove();
      const a=s.anchors[i],page=s.current[i];
      if(!page||!a)return;
      const mark=Po("mark");
      const x=Math.max(0,a.left/page.width), y=Math.max(0,a.top/page.height);
      const width=Math.min(1,a.right/page.width)-x,height=Math.min(1,a.bottom/page.height)-y;
      if(width<=0||height<=0)return;
      Object.assign(mark.style,{left:x*100+"%",top:y*100+"%",width:width*100+"%",height:height*100+"%"});
      paper.append(mark);
      if(center)position(ports[i],paper.clientWidth*x-ports[i].clientWidth*.16,paper.clientHeight*y-ports[i].clientHeight*.4);
    });
    const [a,b]=s.rows[s.index];
    const total=s.rows.filter(row=>row[0]===null).length;
    hint.textContent=s.moved?"Textstelle verschoben. Mit „Fassung wechseln“ zu Seite "+(s.moved.pageNumber+1)+" springen.":a===null?"Eingefügte Seite in B.":b===null?"Diese Seite fehlt in B.":!lines.length?
      "Kein auslesbarer Text. Zuordnung nach Seitenfolge.":line&&!s.anchors[1-side]?
      "Die Textstelle ist in der anderen Fassung nicht eindeutig zu finden.":line?
      "Beide Fassungen zeigen die gewählte Textstelle.":(total?total+" eingefügte Seite"+(total>1?"n":"")+" in B. ":"")+"Klicke auf eine Textzeile, um sie in beiden Fassungen zu finden.";
  }
  function setSide(side,focus=false) {
    const s=state;
    if(!s?.current?.[side])return;
    s.side=side;
    if(!s.current.includes(null))s.preferred=side;
    modal.dataset.side=String(side);
    sideButtons.forEach((el,i)=>el.setAttribute("aria-pressed",String(i===side)));
    if(focus)ports[side].focus({preventScroll:true});
  }
  function swap(i) {
    const s=state;
    if(s?.moved&&i!==s.side){
      s.preferred=i;
      show(s.moved.index,s.moved.line);
      ports[i].focus({preventScroll:true});
      return;
    }
    if(!s?.current?.[i])return;
    setSide(i,true);
    chooseLine(s.anchors[i]||null,!!s.anchors[i]);
  }
  async function show(index,initial=null) {
    const s=state;
    if(!s?.rows?.[index])return;
    const turn=++s.turn;
    s.tasks.forEach(t=>t.cancel());s.tasks=[];
    s.index=index;s.current=s.rows[index].map((p,i)=>p===null?null:s.pages[i][p]);
    s.anchors=[];
    s.side=s.current[s.preferred]?s.preferred:1-s.preferred;
    setSide(s.side);
    pairs.value=String(index);
    get("[data-prev]").disabled=index===0;
    get("[data-next]").disabled=index===s.rows.length-1;
    get("[data-switch]").disabled=s.current.includes(null);
    papers.forEach((paper,i)=>{
      const page=s.current[i],tab=sideButtons[i];
      tab.disabled=!page;
      tab.querySelector("span").textContent=s.names[i];
      tab.querySelector("strong").textContent=page?"S. "+(s.rows[index][i]+1):"—";
      paper.style.width=Number(zoom.value)*100+"%";
      paper.style.aspectRatio=page?page.width+"/"+page.height:"auto";
      paper.textContent=page?"":i?"Entfernt":"Eingefügt";
      position(ports[i],0,0);
    });
    chooseLine(initial);
    try {
      await Promise.all(s.current.map(async (meta,i)=>{
        if(!meta)return;
        const page=await s.docs[i].getPage(meta.source+1);
        if(s!==state||turn!==s.turn)return;
        const scale=Math.min(2200/meta.width,2600/meta.height,Math.max(1.5,1600/meta.width)*Math.sqrt(+zoom.value));
        const viewport=page.getViewport({scale,rotation:meta.angle});
        const canvas=Po("canvas");
        canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
        const task=page.render({canvas,canvasContext:canvas.getContext("2d"),viewport});
        s.tasks.push(task);await task.promise;
        if(s===state&&turn===s.turn)papers[i].prepend(canvas);
      }));
    } catch {if(state===s&&turn===s.turn)hint.textContent="Diese Seite kann nicht angezeigt werden.";}
  }
  papers.forEach((paper,i)=>{
    sideButtons[i].onclick=()=>swap(i);
    paper.onclick=event=>{
      const s=state,page=s?.current?.[i];
      if(!page)return;
      const bounds=paper.getBoundingClientRect();
      const x=(event.clientX-bounds.left)/bounds.width*page.width;
      const y=(event.clientY-bounds.top)/bounds.height*page.height;
      setSide(i);
      chooseLine(nearest(page.lines,l=>Math.hypot(Math.max(0,l.left-x,x-l.right),Math.max(0,l.top-y,y-l.bottom))));
    };
    ports[i].onscroll=()=>{
      if(!state?.current?.[1-i])return;
      const from=ports[i],to=ports[1-i];
      if(from.dataset.target110===from.scrollTop+"/"+from.scrollLeft)return;
      delete from.dataset.target110;
      const a=state.anchors[i],b=state.anchors[1-i];
      const offset=a&&b?(b.y/state.current[1-i].height-a.y/state.current[i].height)*papers[1-i].clientHeight:0;
      position(to,from.scrollLeft,from.scrollTop/Math.max(1,from.scrollHeight-from.clientHeight)*(to.scrollHeight-to.clientHeight)+offset);
    };
  });
  linePick.onchange=()=>chooseLine(linePick.value===""?null:state.current[state.side].lines[+linePick.value]);
  get("[data-switch]").onclick=()=>swap(1-state.side);
  get("[data-prev]").onclick=()=>show(state.index-1);
  get("[data-next]").onclick=()=>show(state.index+1);
  pairs.onchange=()=>show(+pairs.value);
  zoom.onchange=()=>show(state.index,state.anchors[state.side]);
  get("[data-again]").onclick=pick;
  get("[data-close]").onclick=()=>modal.close();
  get("[data-file]").onclick=()=>file.click();
  file.onchange=()=>load(file.files[0]);
  modal.onkeydown=event=>{
    if(event.target.matches("select,input")||!state?.rows)return;
    if(["ArrowLeft","ArrowRight"].includes(event.key)){
      event.preventDefault();event.stopPropagation();
      show(state.index+(event.key==="ArrowLeft"?-1:1));
    }
  };
  modal.onclose=()=>{
    release();
    if(entry&&entry===Be)button.focus({preventScroll:true});
    entry=null;
  };
  button.onpointerdown=()=>{selectedBefore=window.getSelection()?.toString().trim().slice(0,150)||"";};
  button.onclick=()=>{
    if(!Be||modal.open)return;
    entry=Be;
    pick();modal.showModal();
  };
})();
