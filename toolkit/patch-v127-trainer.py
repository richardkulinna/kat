"""Resume an exercise with a new isolated sample and numeric progress only."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(f'Practice hook {key!r}')
        bundle=bundle.replace(key,replacement,1)
    start=bundle.index('  const dialog=document.createElement("dialog");',bundle.index('function openPractice117(requested)'))
    end=bundle.index('  let active;\n  function clear(){',start)
    bundle=bundle[:start]+(root/'trainer127.js').read_text()+'\n'+bundle[end:]
    edit('    const area=list.value,[name,hint,value]=tasks[area];',
         '    const area=list.value,[name,,value]=tasks[area],resume=steps[area];')
    edit('    done.disabled=true;\n    status.textContent=name+" wird vorbereitet …";',
         '    busy127();status.textContent=name+" wird vorbereitet …";')
    edit('      status.textContent="Das Beispiel konnte nicht geöffnet werden. Versuche es mit „Zurücksetzen“ erneut.";',
         '      status.textContent="Beispiel nicht verfügbar. Lade es mit „Neu starten“ erneut.";')
    edit('        done.disabled=false;\n        status.textContent=hint;',
         '        run.ready=true;show127();')
    edit('postMessage({type:"kt-start",value,reduce:true},"*",[channel.port2]);',
         'postMessage({type:"kt-start",value,reduce:true,step127:resume},"*",[channel.port2]);')
    edit('  reset.onclick=load;\n  list.onchange=load;',
         '''  reset.onclick=()=>{steps[list.value]=0;load()};
  list.onchange=load;''')
    edit('if(active && !active.frame.inert)active.frame.focus();else list.focus();',
         '''if(active?.ready){
        active.frame.focus();
        active.channel.port1.postMessage({type:"focus127"});
      }else list.focus();''')
    edit('''        window.addEventListener("keydown",key=>{
          if(key.key==="F6"){
            key.preventDefault();key.stopImmediatePropagation();send("controls");
          }
        },true);''','''        let lastFocus127;
        window.addEventListener("keydown",key=>{
          if(key.key==="F6"){
            lastFocus127=document.activeElement;
            key.preventDefault();key.stopImmediatePropagation();send("controls");
          }
        },true);
        port.onmessage=({data})=>{
          if(data?.type!=="focus127")return;
          const previous=lastFocus127;
          const target=previous?.isConnected&&previous.getClientRects().length?previous:
            Array.from(document.querySelectorAll(".ProseMirror,.cm-content,.kt-notes70 textarea,.kt-flow73 [name=text],.boards70 [data-b=name]"))
              .find(el=>el.getClientRects().length);
          target?.focus({preventScroll:true});
        };''')
    edit('      if(personal){send("ready");return;}',(root/'sample127.js').read_text())
    header=header.replace('</head>','<style id="trainer127-style">'+(root/'trainer127.css').read_text()+'</style></head>',1)
    return header,bundle
