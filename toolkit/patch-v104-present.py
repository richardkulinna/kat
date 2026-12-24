"""One shared cue plan for slide preview, timeline and motion clipboard."""
from pathlib import Path


def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(f"{bundle.count(key)} × {key}")
        bundle=bundle.replace(key,replacement)
    # Changing child structure here invalidated :has() on the entire document
    # (5262 elements for the 50-object presentation). Reuse live text nodes.
    edit('function NFe({getDeck:t,', '''function label104(node,value){
        if(node.firstChild?.nodeType===3 && node.childNodes.length===1){
          if(node.firstChild.data!==value)node.firstChild.data=value;
        }else node.textContent=value;
    }
    function NFe({getDeck:t,''')
    edit(r'ut.textContent=cr+" \xB7 "+Ft,dt("preview-next")',r'label104(ut,cr+" \xB7 "+Ft),dt("preview-next")')
    edit('ut&&ut.textContent!==Ft&&(ut.textContent=Ft),rt&&rt.textContent!==St&&(rt.textContent=St)','ut&&label104(ut,Ft),rt&&label104(rt,St)')
    edit('status.textContent=(cfg?.seconds?', 'label104(status,(cfg?.seconds?')
    edit('String(Math.abs(remaining)%60).padStart(2,"0");','String(Math.abs(remaining)%60).padStart(2,"0"));')
    # Keep object-relative and slide-relative times distinct. The second value
    # is also the time carried from Present to Motion by the object clipboard.
    edit("for(let d of i)d.previewAt=u,u+=d.length;", """for(let d of i){
        d.previewAt=u;
        for(const track of d.tracks)track.onset104=u+track.at;
        u+=d.length
    }""")
    edit("r.map(({object:w,group:b,at:v})=>","r.map(({object:w,group:b,at:v,onset104})=>")
    edit("let j=b.previewAt+v,O=SV(w)","let j=onset104,O=SV(w)")
    edit("({object:r,at:i,group:o})=>[r.id,{...r.entrance,at:o.previewAt+i,keys:r.motionKeys}]",
         "({object:r,onset104})=>[r.id,{...r.entrance,at:onset104,keys:r.motionKeys}]")
    edit("for(let{object:u,at:d}of s.tracks){let h=i.get(u.id);",
         "for(let{object:u,at:d,onset104}of s.tracks){let h=i.get(u.id);")
    edit("UCt(h,u,d+l,c,o)","UCt(h,u,n?d+l:onset104,c,o)")
    edit("UCt(clone,{...o,entrance:cue86(mode,o,i)},i*(mode===\"click\"?450:160),0,false);",
         "UCt(clone,{...o,entrance:cue86(mode,o,i)},preview104.get(o.id),0,false);")
    edit("order??=visibleOrder86()||[];",'''order??=visibleOrder86()||[];
      const preview104=new Map(pw({motion:{transition:"none"},objects:order.map((o,i)=>({...o,entrance:cue86(mode,o,i)}))})
        .tracks.map(t=>[t.object.id,t.onset104]));''')
    # A paragraph may be centered, indented or wrapped. The left edge of a
    # later line isn't the first visible character of its first line.
    edit('top = Math.min(top, Math.max(rect.top, limit.top));\n        left = Math.min(left, Math.max(rect.left, limit.left));',
         '''const y=Math.max(rect.top,limit.top),x=Math.max(rect.left,limit.left);
        if(y<top){top=y;left=x}
        else if(y===top)left=Math.min(left,x);''')
    # Preserve delays that outlast the target scene. Motion stores timestamps
    # in whole frames and has a hard one-minute project limit.
    edit('let i=[],o=new Map(n.items.map(a=>[a.id,a.raw]));for(let a of ib(n,t)){',
         '''let i=[],o=new Map(n.items.map(a=>[a.id,a.raw]));
         const transfer104=ib(n,t);
         let span104;
         if(t==="motion"&&n.area==="slides"){
           span104=e.duration();
           for(const a of transfer104){
             if(a.raw||!a.timing)continue;
             const end=Number(a.timing.at)+kb(a.timing).duration;
             if(Number.isFinite(end))span104=Math.max(span104,Math.ceil(end));
           }
           if(span104>60000)throw new Error("Die Klickfolge ist länger als 60 Sekunden. Bitte kürze sie vor dem Einfügen in Motion.");
         }
         for(let a of transfer104){''')
    edit('a.timing,e.duration())),','a.timing,span104)),')
    edit('let l=e.normalize(s);if(!l)throw','let l=e.normalize(s,span104);if(!l)throw')
    edit('e.add(i)}},document.getElementById(e.ribbon)', 'e.add(i,span104)}},document.getElementById(e.ribbon)')
    edit('normalize:o=>F2(qt(),o.type,o),add:o=>Mo(a=>{a.layers.push(...o)',
         'normalize:(o,end)=>F2(end?{...qt(),duration:end}:qt(),o.type,o),add:(o,end)=>Mo(a=>{if(end>a.duration)a.duration=end;a.layers.push(...o)')
    start=bundle.index('je("group90").addEventListener("click"')
    end=bundle.index('je("order90").addEventListener("click"',start)
    bundle=bundle[:start]+Path(__file__).with_name('present104.js').read_text(encoding="utf-8")+bundle[end:]
    edit('function My(){if(I3?.stop()', 'function My(){release104();if(I3?.stop()')
    edit('if(Ol.dataset.group90)My();','''if(cue104 && e>=cue104.origin && e<=cue104.origin+cue104.length){
        seek104(cue104,e-cue104.origin);
        run104(cue104,false);
        return;
    }
    if(Ol.dataset.group90)My();''')
    edit('je("group90").disabled=!group;', 'je("slow104").disabled=je("group90").disabled=!group;')
    anchor='<button type="button" id="order90"'
    assert header.count(anchor)+bundle.count(anchor)==1
    target=header if anchor in header else bundle
    was_header=anchor in header
    target=target.replace(anchor,'''<button type="button" id="slow104" title="Klickgruppe mit einem Viertel der Geschwindigkeit abspielen" aria-pressed="false" data-toolkit-no-icon>Zeitlupe</button>
      '''+anchor)
    if was_header: header=target
    else: bundle=target
    header=header.replace("</head>",'''<style>
      #slides-motion-sequence :is(#group90,#slow104){display:inline-flex;align-items:center;justify-content:center;gap:var(--x);border-radius:var(--x)}
      #slides-motion-sequence :is(#group90,#slow104) svg{width:1.15em;height:1.15em}
      #slides-motion-sequence #group90{min-width:9em}
      #slides-motion-sequence #slow104[aria-pressed=true]{outline:2px solid currentColor;outline-offset:-2px}
    </style></head>''')
    return header,bundle
