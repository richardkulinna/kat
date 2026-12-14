"""Present 0.85 — independent cue clocks and local undo on every surface."""


def apply(header, bundle):
    edits = [
        # Keep the transition on the stage. A manual cue starts on the input
        # timestamp, even when the transition or another cue is still playing.
        ('let et=t().slides[s].motion,ut=et.transition==="none"||matchMedia("(prefers-reduced-motion: reduce)").matches?0:et.duration,rt=Math.max(N(),T+ut);z.set(Ae.id,rt)',
         'let rt=N();z.set(Ae.id,rt)'),
        # Only undo the selected cue. Replacing the complete slide resets
        # running WAAPI animations and can invalidate text/transition layers.
        ('if(n)return{groups:r.groups,play(s,l){',
         '''if(n)return{groups:r.groups,undo(id){
            const group=r.groups.find(item=>item.id===id);
            if(!group||group.type==="auto")return;
            for(const {object} of group.tracks){
                const node=i.get(object.id);
                if(!node)continue;
                for(const effect of node.getAnimations({subtree:true})){
                    if(!("animationName" in effect)&&!("transitionProperty" in effect))effect.cancel();
                }
                node.dataset.cueHidden="";
                node.setAttribute("aria-hidden","true");
            }
         },play(s,l){'''),
        ('function W(Ae,et=!1){return et?z.delete(Ae)?(He(),',
         '''function undoCue85(id){
              O?.undo(id);
              for(const view of d())view.cues?.undo(id);
              Q();de(true);
            }
            function W(Ae,et=!1){return et?z.delete(Ae)?(undoCue85(Ae),'''),
        # A trigger that has already fired becomes ordinary slide content,
        # so clicking the same spot still advances to the next click group.
        ('if(et){le(et.dataset.id);return}Et(1)}function Wr()',
         'if(et&&et.getAttribute("aria-disabled")!=="true"){le(et.dataset.id);return}Et(1)}function Wr()'),
    ]
    for before, after in edits:
        if bundle.count(before) != 1:
            raise ValueError(f"Present playback anchor changed: {before[:60]}")
        bundle = bundle.replace(before, after)
    return header, bundle
