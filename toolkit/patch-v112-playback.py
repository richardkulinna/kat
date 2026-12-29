"""One shared clock, next slide preparation, and a non-destructive reduced motion preview."""
from pathlib import Path
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError((key,bundle.count(key)))
        bundle=bundle.replace(key,replacement)
    def before(key,fragment):
        nonlocal header
        if header.count(key)!=1:raise ValueError((key,header.count(key)))
        header=header.replace(key,fragment+key)
    before('<span id="slides-rehearsal-state"', '''<button type="button" id="slides-present-pause112" data-toolkit-no-icon aria-label="Effekte pausieren" aria-keyshortcuts="P" title="Effekte pausieren (P)" aria-pressed="false"></button>
          ''')
    before('<label data-icon="monitor-up"><input type="checkbox" id="slides-show-audience">','''<label data-icon="eye" title="Zeige Inhalte ohne Kamerafahrten oder fließende Übergänge. Die Effekte bleiben gespeichert."><input type="checkbox" id="slides-show-reduced112">Bewegung reduzieren</label>
          ''')
    before('<label class="motion-timeline-view">Zeitzoom', '''<label class="motion-timeline-view" title="Die Vorschau zeigt ein Standbild pro Sekunde. Der Export bleibt unverändert."><input type="checkbox" id="motion-reduced112">Bewegung reduzieren</label>
        ''')
    before('</head>', '''<style>
#slides-present-pause112{display:inline-flex;align-items:center;justify-content:center;min-width:36px;min-height:36px}
#slides-present-pause112 svg{width:1.15rem;height:1.15rem}
#slides-present-pause112[aria-pressed=true]{color:white;background:#bc303e}
.motion-timeline-view:has(#motion-reduced112){white-space:nowrap;gap:var(--x);cursor:pointer}
#motion-reduced112{width:auto;accent-color:#fba529}
</style>''')
    key='function UCt(t,e,n,r,i){'
    edit(key,Path(__file__).with_name('playback-112.js').read_text()+'\n'+key)
    # Stage and audience consume the exact same event times, including on re-render.
    edit('z=new Map,N=()=>performance.now();function H()', '''z=new Map,N=playback112.clock;
    function toggle112(){playback112.toggle([dt("stage"),...d().map(v=>v.stage)])}
    function H()''')
    edit('for(let[rt,Ft]of z)Ae.play(rt,N()-Ft)}','for(let[rt,Ft]of z)Ae.play(rt,N()-Ft);playback112.freeze(et)}')
    edit('function X(Ae){if(!Ae||z.has(Ae.id))','function X(Ae){if(playback112.paused||!Ae||z.has(Ae.id))')
    edit('function W(Ae,et=!1){return et?z.delete(Ae)?','function W(Ae,et=!1){if(playback112.paused)return false;return et?z.delete(Ae)?')
    edit('function ot(Ae){let et=t().slides[Ae];','function ot(Ae){if(playback112.paused)return false;let et=t().slides[Ae];')
    edit('function Et(Ae){if(c){Wr();return}','function Et(Ae){if(playback112.paused)return;if(c){Wr();return}')
    edit('function Wt(Ae){if(c||dt("gallery")','function Wt(Ae){if(playback112.paused||c||dt("gallery")')
    edit('Ft("exit",()=>a.close())','Ft("pause112",toggle112),playback112.release(),Ft("exit",()=>a.close())')
    edit('function Yt(){clearInterval(y),clearTimeout(S),x=null','function Yt(){warmGeneration90++;playback112.release();clearInterval(y),clearTimeout(S),x=null')
    edit('if(!l&&Ae.shiftKey&&Ae.key.toLowerCase()==="s")return rt(ci);','if(!Ae.repeat&&Ae.key.toLowerCase()==="p")return rt(toggle112);if(!l&&Ae.shiftKey&&Ae.key.toLowerCase()==="s")return rt(ci);')
    edit('const start=performance.now();\n  function tick(){\n    if(!dialog.open){clearInterval(present72Clock);return}\n    const elapsed=Math.floor((performance.now()-start)/1000);','const start=playback112.clock();\n  function tick(){\n    if(!dialog.open){clearInterval(present72Clock);return}\n    const elapsed=Math.floor((playback112.clock()-start)/1000);')
    # Existing idle callback handles cancellation on abrupt navigation.
    edit('  const queue=[];\n  for(const doc of docs)for(const [font,text] of fonts)','  const queue=[()=>playback112.prepare(slide)];\n  for(const doc of docs)for(const [font,text] of fonts)')
    edit('i=pw({...e,objects:e.objects.filter(o=>r.has(o.id))});for(let{object:o,group:a}', 'i=playback112.plan(e,r)??pw({...e,objects:e.objects.filter(o=>r.has(o.id))});for(let{object:o,group:a}')
    edit('y.animate(WFe("fade",j,r,0)','y.animate(playback112.frames("fade",j,r,0)')
    edit('P=WFe(i,j,r,w);M!==O','P=playback112.frames(i,j,r,w);M!==O')
    edit('o=t.ownerDocument.defaultView.matchMedia("(prefers-reduced-motion: reduce)").matches;function a(s,l,c=0)','o=playback112.reduce()||t.ownerDocument.defaultView.matchMedia("(prefers-reduced-motion: reduce)").matches;function a(s,l,c=0)')
    edit('KFe=t=>t.ownerDocument.defaultView.matchMedia(', 'KFe=t=>playback112.reduce()||t.ownerDocument.defaultView.matchMedia(')
    edit('const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="reduce";\n  for(const entry of plan.groups)', 'const reduce=playback112.reduce()||matchMedia("(prefers-reduced-motion: reduce)").matches;\n  for(const entry of plan.groups)')
    edit('playing:!0,ownerDocument:t.ownerDocument','playing:!playback112.reduce(),ownerDocument:t.ownerDocument')
    edit('let d=l.performance.now(),h=d,f=p=>{!a.isConnected||c.matches||(p-h>=100&&(HNe(s,t,e,n,r,(p-d)*t.speed/1e3),h=p)', 'let d=playback112.clock(),h=d,f=p=>{p=playback112.clock();!a.isConnected||c.matches||(!playback112.paused&&p-h>=100&&(HNe(s,t,e,n,r,(p-d)*t.speed/1e3),h=p)')
    edit('let k=w.performance.now(),x=y=>{s.isConnected&&!l.isContextLost()&&!b.matches&&(g((y-k)*a.speed/1e3)', 'let k=playback112.clock(),x=y=>{s.isConnected&&!l.isContextLost()&&!b.matches&&(!playback112.paused&&g((playback112.clock()-k)*a.speed/1e3)')
    # Motion already advances all layers, keyframes and the camera on a single clock.
    # Sample that clock without touching authored keyframes or the exported movie.
    edit('let a=lL?o%i:o,s=gp(a,qt());s!==Ue.time', 'let a=lL?o%i:o,s=gp(Ye("reduced112").checked?Math.max(lL&&o>=i?0:t,Math.floor(a/1000)*1000):a,qt());s!==Ue.time')
    return header,bundle
