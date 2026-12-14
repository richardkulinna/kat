"""Present letter animations use the standard entrance, undo, timing and playback paths."""
from pathlib import Path


def apply(header, bundle):
    runtime = Path(__file__).with_name('toolkit-v085-letters.js').read_text(encoding='utf-8')
    def splice(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'Present letter effects anchor: {old}')
        bundle = bundle.replace(old, new)

    splice('turn:"Eindrehen",keyframes:', 'turn:"Eindrehen",letterRise:"Aufsteigen",letterFade:"Auftauchen",letterBounce:"Springen",keyframes:')
    splice('function UCt(t,e,n,r,i){', runtime + '\nfunction UCt(t,e,n,r,i){')
    splice('let s=t.querySelector(".slide-content"),l={rise:',
           'if(!i&&L3(e)&&a.startsWith("letter")&&playLetters85(t.querySelector(".slide-content"),a,o,n,r))return;let s=t.querySelector(".slide-content"),l={rise:')
    splice('function aTt(t){let e=Ho();if(!e.length)return;',
           'function aTt(t){let e=Ho();if(!e.length||t.startsWith("letter")&&!e.every(L3))return;')
    splice('a.textContent=r,i.append(o,a),i.addEventListener("click",()=>aTt(n))',
           'a.textContent=r,i.append(o,a),n.startsWith("letter")&&letterSample85(i,o,n,r),i.addEventListener("click",()=>aTt(n))')
    splice('for(let c of je("slides-object-presets").children)c.disabled=!n.length,',
           'for(let c of je("slides-object-presets").children)c.hidden=c.dataset.preset.startsWith("letter")&&(!n.length||!n.every(L3)),c.disabled=!n.length||c.hidden,')
    return header, bundle
