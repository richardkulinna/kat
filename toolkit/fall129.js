// Display-only glyphs. The control keeps its real value, layout, accessible name and focus.
;(() => {
  const running = new Map(), reduced = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const duration = 600;
  const smooth = t => t*t*t*(10 + t*(-15 + 6*t));
  const digits = /^\d$/;
  function glyphs(text, measure) {
    // Match whole-number places from the units column, fractions from the decimal point.
    let x = 0, number = 0, literal = 0;
    const columns = new Map();
    for (const part of text.match(/\d+(?:[,.]\d+)?|\D+/gu) || []) {
      const decimal = part.search(/[,.]/), units = decimal < 0 ? part.length : decimal;
      const numeric = digits.test(part[0]);
      let i = 0;
      for (const value of part) {
        const key = numeric ? number+':'+(i++-units) : 't'+literal++;
        columns.set(key,{value,x});
        x += measure(value);
      }
      if (numeric) ++number;
    }
    return {columns,width:x};
  }
  function between(a,b,column) {
    const pool = digits.test(b||a) ? '7381924506' : /^\p{Lu}$/u.test(b||a) ? 'ULNKTGEVOARS' :
      /^\p{Ll}$/u.test(b||a) ? 'ulnktgevoars' : '';
    if (!pool) return [];
    const offset=(column*7+(b||a).codePointAt(0))%pool.length;
    return [...pool.slice(offset),...pool.slice(0,offset)].filter(c=>c!==a&&c!==b).slice(0,3);
  }
  function stop(el) {
    const state = running.get(el);
    if (!state) return;
    running.delete(el);
    cancelAnimationFrame(state.frame);
    state.canvas.remove();
    if (state.fill) el.style.setProperty('-webkit-text-fill-color',state.fill,state.priority);
    else el.style.removeProperty('-webkit-text-fill-color');
    state.after?.();
  }
  function fall(el, before, after, done) {
    const old = running.get(el);
    const previous = String(before ?? ''), next = String(after ?? '');
    if (previous === next || old?.target === next) { if (!old) done?.(); return; }
    const input = el instanceof HTMLInputElement;
    if (reduced.matches || document.documentElement.dataset.motion === 'reduce' || document.hidden ||
        !previous || !next || !el.isConnected || Math.max(previous.length,next.length)>256 ||
        input && (!el.matches('input[type=number],input[inputmode=decimal],#pdf-jump-page,[role=combobox]') || el.type==='password')) {
      stop(el); done?.(); return;
    }
    const rect = el.getBoundingClientRect(), style = getComputedStyle(el);
    const inset = parseFloat(style.paddingLeft)+parseFloat(style.borderLeftWidth);
    const width = rect.width-inset-parseFloat(style.paddingRight)-parseFloat(style.borderRightWidth);
    const height = Math.min(rect.height, parseFloat(style.lineHeight)||parseFloat(style.fontSize)*1.3);
    if (width<=0 || height<=0 || style.visibility!=='visible' || rect.height>height*2.7 ||
        rect.top>=innerHeight || rect.bottom<=0) { stop(el); done?.(); return; }
    const canvas = old?.canvas || document.createElement('canvas');
    const dpr = devicePixelRatio;
    canvas.width = Math.ceil(width*dpr);
    canvas.height = Math.ceil(height*dpr);
    canvas.setAttribute('aria-hidden','true');
    canvas.dataset.fall129='';
    canvas.style.cssText='position:fixed;pointer-events:none;z-index:2147483647;inset:auto;max-width:none;max-height:none;padding:0;border:none;margin:0';
    Object.assign(canvas.style,{left:rect.left+inset+'px',top:rect.top+(rect.height-height)/2+'px',width:width+'px',height:height+'px'});
    const ctx = canvas.getContext('2d');
    if (!ctx) { stop(el); done?.(); return; }
    ctx.scale(dpr,dpr);
    ctx.font=style.font || style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
    ctx.fillStyle=style.color;
    const spacing=parseFloat(style.letterSpacing)||0, tab=style.fontVariantNumeric.includes('tabular-nums');
    const measure=c=>ctx.measureText(tab&&digits.test(c)?'0':c).width+spacing;
    const m=ctx.measureText('Hg');
    const base=(height+(m.fontBoundingBoxAscent-m.fontBoundingBoxDescent))/2;
    const from=glyphs(previous,measure), to=glyphs(next,measure);
    const offset=w=>Math.max(0,width-w)*({center:.5,right:1,end:1}[style.textAlign]||0);
    const started=performance.now();
    const tracks=new Map();
    for(const key of new Set([...from.columns.keys(),...to.columns.keys(),...(old?.tracks.keys() || [])])){
      const a=from.columns.get(key), b=to.columns.get(key), prior=old?.tracks.get(key);
      const source=a?.value||'', target=b?.value||'';
      const x0=prior?.x ?? (a ? a.x+offset(from.width) : b?.x+offset(to.width));
      const x1=b ? b.x+offset(to.width) : x0;
      if(prior && prior.target===target && prior.x1===x1){tracks.set(key,prior);continue}
      // Keep every partially visible character when retargeted mid-roll.
      const rows=prior ? prior.rows.filter(r=>Math.abs(r.y)<1).map(r=>({value:r.value,start:r.y,y:r.y})) :
        [{value:source,start:0,y:0}];
      const speed=prior?.speed||0;
      let distance=0;
      if(source!==target || prior?.distance){
        const middle=input ? [] : between(source,target,tracks.size);
        const first=1-Math.min(0,...rows.map(r=>r.start));
        distance=first+middle.length;
        for(const [i,value] of [...middle,target].entries())rows.push({value,start:-first-i,y:-first-i});
      }
      tracks.set(key,{started,target,x0,x1,x:x0,dx:prior?.vx||0,speed,vy:speed,distance,rows});
    }
    if(old)cancelAnimationFrame(old.frame);
    const state={target:next,canvas,tracks,after:done,fill:old ? old.fill : el.style.webkitTextFillColor,
      priority:old ? old.priority : el.style.getPropertyPriority('-webkit-text-fill-color')};
    running.set(el,state);
    if(!old) {
      (el.closest('dialog[open],:popover-open') || document.body).append(canvas);
      el.style.setProperty('-webkit-text-fill-color','transparent','important');
    }
    function draw(now){
      if(now-started >= duration || !el.isConnected || document.hidden || reduced.matches ||
          document.documentElement.dataset.motion==='reduce' || (input ? el.value || el.placeholder : el instanceof HTMLSelectElement ? el.selectedOptions[0]?.label : el.textContent)!==next){
        stop(el);return;
      }
      ctx.clearRect(0,0,width,height);
      for(const row of tracks.values()){
        const t=Math.max(0,Math.min(1,(now-row.started)/duration)), p=smooth(t);
        const slope=30*t*t*(1-t)*(1-t);
        // Initial velocity is inherited. Its contribution and derivative vanish at the end.
        const carry=t*(1-t)**4, rate=(1-t)**3*(1-5*t);
        row.x=row.x0+(row.x1-row.x0)*p+row.dx*carry;
        row.vx=(row.x1-row.x0)*slope+row.dx*rate;
        row.speed=row.distance*slope+row.vy*rate;
        for(const r of row.rows){
          r.y=r.start+row.distance*p+row.vy*carry;
          if(r.value&&Math.abs(r.y)<1)ctx.fillText(r.value,row.x,base+r.y*height);
        }
      }
      state.frame=requestAnimationFrame(draw);
    }
    draw(started);
  }
  fall.stop=stop;
  const cancel=()=>{for(const el of running.keys())stop(el)};
  window.addEventListener('resize',cancel,{passive:true});
  document.addEventListener('scroll',e=>{
    for(const el of running.keys())if(e.target.contains(el))stop(el);
  },{capture:true,passive:true});
  document.addEventListener('visibilitychange',cancel);
  document.addEventListener('pointerdown',e=>{if(running.has(e.target))stop(e.target)},true);
  window.KulinnaFall129=fall;
})();
