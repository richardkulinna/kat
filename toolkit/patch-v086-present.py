"""Preserve cue timing when changing the visual reading order."""
from pathlib import Path

def apply(header,bundle):
    def edit(a,b):
        nonlocal bundle
        if bundle.count(a)!=1: raise ValueError(a[:80])
        bundle=bundle.replace(a,b)
    def span(start,end,after):
        a=bundle.index(start)
        edit(bundle[a:bundle.index(end,a)],after)
    anchor='<select id="slides-whole-preset"'
    assert header.count(anchor)==1
    header=header.replace(anchor,'''<button id="whole86" type="button" aria-expanded="false" aria-controls="whole86-list" data-toolkit-no-icon>Ganze Folie ▾</button>
    <div popover="auto" id="whole86-list" aria-label="Animationsvorlagen" role="group"></div>
    <select hidden id="slides-whole-preset"''').replace('</head>', '''<style>
#template-library .template-choice[data-preview-workspace]{text-align:left;overflow:hidden}
#template-library .template-choice[data-preview-workspace] small{line-height:1.45;text-wrap:pretty}
#template-library .template-choice strong{text-wrap:balance}
@media(prefers-reduced-motion:no-preference){
html:not([data-motion="reduce"]) #template-library .template-choice{transition:border-color .16s,background-color .16s}
html:not([data-motion="reduce"]) #template-inspection>*{animation:template86 .17s ease-out}
@keyframes template86{from{opacity:.55;translate:0 4px}to{opacity:1;translate:0}}
}
#slides-whole-preset[hidden]{display:none!important}
#whole86-list{position:fixed;inset:auto;margin:0;padding:8px;max-height:min(480px,75vh);overflow:auto;border-radius:16px;border:1px solid #fff5;background:color-mix(in srgb,Canvas 76%,transparent);backdrop-filter:blur(24px) saturate(140%);color:CanvasText;box-shadow:0 12px 32px #12112b25}
#whole86-list:popover-open{display:grid;gap:4px}
#whole86-list button{display:flex;align-items:center;justify-content:flex-start;padding:8px 12px;border:0;border-radius:10px;background:transparent;color:inherit;font:inherit;min-height:32px}
#whole86-list button:is(:hover,:focus-visible){background:color-mix(in srgb,currentColor 12%,transparent)}
#whole86-list button[data-mode="sort"]{border-top:1px solid #8885}
</style></head>''')
    edit('function present85ApplyPreset(mode) {\n  My();','function visibleOrder86() {')
    span('  if (!ordered.length && mode !== "none")','function lTt(){I3=',Path(__file__).with_name('toolkit-v086-present.js').read_text())
    span('function iqe(t){let e=Pqe(', 'function aTt(t){', '''function iqe(direction){
      const groups=Pqe(pw(yt()).tracks), index=groups.findIndex(group=>group.some(o=>o.id===La)), next=index+direction;
      if(index<0||!groups[next])return;
      en(()=>{
        const before=groups.flat();
        [groups[index],groups[next]]=[groups[next],groups[index]];
        reorder86(before,groups.flat());
      });
    }''')
    edit('return Sb({title:t.name,theme:t.theme,standard:e,design:e?.presentationGrid,slides:i})',
         'return templateMotion86(Sb({title:t.name,theme:t.theme,standard:e,design:e?.presentationGrid,slides:i}))')
    edit('let V=wqe(deck,L,w,false);h.hidden=', 'let V=wqe(deck,L,w,false);previewTemplate86(L,deck.slides[w]);h.hidden=')
    edit('Abweichung oder fehlendes Ergebnis", "Maßnahme und Zuständigkeit", "Frist zur Nachprüfung','Abweichung und betroffener Prüfpunkt", "Maßnahme und verantwortliche Person", "Nachprüfung am')
    edit('Bei einer Rückfrage erfasst sie den Ort und die Frage, bevor sie den Weg erklärt.', 'Bei einer Rückfrage notiert sie Ort, Uhrzeit und Frage ohne Namen. Sie markiert den Versuch als unterstützt, bevor sie den Weg erklärt.')
    edit('var VY=Iqe(', 'describeTemplates86(DV);var VY=Iqe(')
    return header,bundle
