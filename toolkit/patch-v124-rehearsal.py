"""Re-time a bounded sequence of recorded events on Present's real stage."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:raise ValueError(f'Present segment hook {key!r}')
        bundle=bundle.replace(key,replacement,1)
    hook='<button type="button" id="slides-record-play"'
    if header.count(hook)!=1:raise ValueError(hook)
    header=header.replace(hook,'<button type="button" id="slides-record-segment124" data-icon="timer" class="present-command-tall" aria-haspopup="dialog" aria-expanded="false" disabled>Abschnitt proben</button>'+hook)
    edit('    last.disabled=!latest.length;','    last.disabled=segmentButton124.disabled=!latest.length;')
    hook='  function finishSlide(s){\n    if(!s.record||!s.slide)return;'
    edit(hook,(root/'rehearsal124.js').read_text()+'\n'+hook)
    # While an isolated section runs, navigation follows the recorded visit
    # and cue order. Unrelated presenter controls cannot escape the selection.
    edit('function Et(Ae){if(playback112.paused)return;if(c){Wr();return}',
         'function Et(Ae){if(playback112.paused)return;if(c){Wr();return}if(a.step124)return a.step124(Ae);')
    edit('if(!l&&present72Follow(Ae,t(),s,ot))return;',
         'if(a.step124)return Et(1);if(!l&&present72Follow(Ae,t(),s,ot))return;')
    edit('function le(Ae){let et=O?.groups.find(ut=>ut.type==="object"',
         'function le(Ae){if(a.step124)return Et(1);let et=O?.groups.find(ut=>ut.type==="object"')
    edit('Ft("step-go",()=>{c&&Wr(),P?X(P):B>=0&&ot(B)})',
         'Ft("step-go",()=>{if(a.step124)return Et(1);c&&Wr(),P?X(P):B>=0&&ot(B)})')
    edit('function ot(Ae){if(playback112.paused)return false;let et=t().slides[Ae];',
         'function ot(Ae){if(playback112.paused||a.step124&&!a.executing124)return false;let et=t().slides[Ae];')
    edit('(Ae!==s&&(s=Ae,H(),He()),!0)}function Et(', '((Ae!==s||a.executing124)&&(s=Ae,H(),He()),!0)}function Et(')
    edit('let rt=N();z.set(Ae.id,rt),O.play(Ae.id,N()-rt);',
         'let rt=N()-(a.elapsed124||0);z.set(Ae.id,rt),O.play(Ae.id,N()-rt);')
    for undo in ["!0","!1"]:
        cue='a.dispatchEvent(new CustomEvent("kulinna:presenter-cue",{detail:{id:Ae'+('' if undo=='!0' else '.id')+',undo:'+undo+'}}))'
        edit(cue,'!a.preparing124&&'+cue)
    return header.replace('</head>','<style>'+(root/'rehearsal124.css').read_text()+'</style></head>',1),bundle
