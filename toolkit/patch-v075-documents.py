"""Refine existing Documents selection, drag targets and local action feedback."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def patch(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f"Documents 0.75 anchor: {old[:90]}")
        bundle=bundle.replace(old,new,1)
    marker='function toolkitLocalArchiveRows() {'
    patch(marker,(root/'toolkit-v075-documents.js').read_text()+'\n'+marker)
    patch('bytes<1048576?Math.ceil(bytes/1024)+" KB":(bytes/1048576).toLocaleString("de",{maximumFractionDigits:1})+" MB"',
          'docs75Size(bytes)')
    marker='toolkitRowRecords.set(row,()=>availableRecord);'
    patch(marker,marker+'\n  if(organiser)docs75BindSize(row,main,record);')
    marker='button?.setAttribute("aria-pressed", String(selected));'
    patch(marker,marker+'\n  docs75QueueSummary();')
    marker='touch.addEventListener("change",hint);\n  hint();'
    patch(marker,marker+'\n  docs75Install(heading);')
    marker='event.dataTransfer.setData("application/x-kulinna-archive-entry", record.id);'
    patch(marker,marker+'\n        docs75StartDrag(main,record.id);')
    patch('void run(() => moveFile(record, id))();','void run(() => docs75Drop(record,id,moveFile,status))();')
    marker='toolkitRememberTrash(record.id, true);'
    patch(marker,marker+'\n        docs75Feedback("„"+(record.filename||record.title)+"“ wiederhergestellt.");')
    marker='await toolkitDocumentTrashItem(record,error=>{throw new Error(error)}).action();\n    toolkitLocalSelectedFiles.clear();'
    patch(marker,marker+'\n    docs75Feedback((records.length===1?"1 Datei":records.length+" Dateien")+" in den Papierkorb verschoben. Rückgängig mit Strg+Z.");')
    marker='source.pop();target.push(action);P1(action.name+(redo?" wiederholt.":" rückgängig gemacht."));'
    patch(marker,marker+'\n    if(home&&action.scope==="home")docs75Feedback(action.name+(redo?" wiederholt.":" rückgängig gemacht."));')
    return header,bundle
