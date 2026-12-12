from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def patch(text,anchor,value):
        if text.count(anchor)!=1: raise ValueError('Present 0.72: '+anchor[:80])
        return text.replace(anchor,value)
    for anchor,tool,text,icon in [
        ('show-hide','path','Interaktive Wege','route'),
        ('transition-preview','zoom','Morph und Raumzoom','move'),
        ('workspace-content','live','Live-Diagramm','chart-column'),
        ('record-play','record','Video aufnehmen','video'),
        ('apply-standard','layout','Layoutvarianten','layout-template')
    ]:
        key='<button type="button" id="slides-'+anchor+'"'
        if anchor=='transition-preview': key=key.replace(' id=', ' class="present-command-tall" id=')
        header=patch(header,key,'<button type="button" data-present72="'+tool+'" data-icon="'+icon+'" class="present-command-tall" aria-haspopup="dialog">'+text+'</button>'+key)
    key='<p id="slides-present-note"'
    header=patch(header,key,'<div id="present72-controls"><output></output><button type="button" data-toolkit-no-icon hidden></button></div>'+key)
    key='<button type="button" id="slides-present-exit"'
    header=patch(header,key,'<button type="button" id="present72-stop" hidden>Aufnahme beenden</button>'+key)
    key='class="present-command-tall">Von Beginn an</button>'
    pos=header.index(key,header.index('id="slides-record-from-start"'))
    header=header[:pos]+header[pos:].replace(key,'class="present-command-tall" title="Folienzeiten und Klicks aufnehmen, ohne Ton">Ablauf aufnehmen</button>',1)
    header=patch(header,'</head>','<style>'+(root/'toolkit-v072-present.css').read_text()+'</style></head>')
    anchor='function Ife(t){for(let e=t-1;'
    bundle=patch(bundle,anchor,(root/'toolkit-v072-present.js').read_text()+'\n'+anchor)
    anchor='motion:xb(o.motion),...o.rehearsal'
    bundle=patch(bundle,anchor,'...present72Read(o),'+anchor)
    anchor='function Wt(Ae){if(c||dt("gallery")?.hidden===!1)return;'
    bundle=patch(bundle,anchor,anchor+'if(!l&&present72Follow(Ae,t(),s,ot))return;')
    anchor='dt("stage").dataset.slideIndex=s;let et='
    bundle=patch(bundle,anchor,'dt("stage").dataset.slideIndex=s;present72Stage(a,t(),s,l);let et=')
    anchor='uD(t,a,r.motion,o>e?-1:1)'
    bundle=patch(bundle,anchor,'uD(t,a,r.motion,o>e?-1:1,r.present72)')
    anchor='function uD(t,e,n,r=1){let i=n.transition;'
    bundle=patch(bundle,anchor,'function uD(t,e,n,r=1,scene){let i=n.transition;')
    anchor='k(l.layer,u,f,!0),a&&k(a.layer,d,p,!1);let x='
    bundle=patch(bundle,anchor,'k(l.layer,u,f,!0),a&&k(a.layer,d,p,!1);if(i==="zoom"&&scene?.zoom)present72Zoom(t,o,scene,n.duration,r,c);let x=')
    for stage in ['Ol','Xt']:
        key=f'uD({stage},i,n.motion)'
        bundle=bundle.replace(key,f'uD({stage},i,n.motion,1,n.present72)')
    anchor='return e.rehearsal&&(e.rehearsal.cues=e.rehearsal.cues.filter'
    bundle=patch(bundle,anchor,'if(e.present72){for(const k of ["object","zoom"])e.present72[k]=n.get(e.present72[k])||""}'+anchor)
    bundle=bundle.replace('text("Form",47,32,710,216,148)','text("Form",47,32,760,270,140)')
    return header,bundle
