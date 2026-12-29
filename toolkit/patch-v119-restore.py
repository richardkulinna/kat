"""Recover each saved tab independently and retain unresolved snapshots across reloads."""
from pathlib import Path

def apply(header,bundle):
    root=Path(__file__).parent
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1: raise ValueError(f'119 startup hook {old[:85]}')
        bundle=bundle.replace(old,new,1)
    hook='async function jet(t){'
    edit(hook,(root/'restore119.js').read_text()+'\n'+hook)
    # A failed checkpoint must not get pruned by the next successful autosave.
    edit('const removed80=[...vwe.keys()].filter(key=>!n.has(key));','''for(const [id119,issue119] of recovery119){
  if(issue119.local&&!n.has(id119)){
    r.push(issue119.row);
    if(vwe.has(id119))n.set(id119,vwe.get(id119));
  }
}
const removed80=[...vwe.keys()].filter(key=>!n.has(key));''')
    # Never steal the active document when a background warm-up finishes.
    edit('if (previous==="pdf"||previous==="design") requestIdleCallback(()=>{','''if (previous==="pdf"||previous==="design") queueMicrotask(()=>toolkitLaunchView.then(()=>requestIdleCallback(()=>{''')
    edit('toolkitEditors82.preload(previous);\n  });','toolkitEditors82.preload(previous);\n  }),()=>{}));')
    edit("if(front && ['writer','text'].includes(front.workspace)){","if(front){")
    edit('const {values: snapshots} = await toolkitReadStartupDecks(ids);','''const snapshots=await readBatch119(ids);''')
    edit('''if(early88 && row!==front) await yield88();
          if (!local''','''if((early88||front) && row!==front) await yield88();
          if(recovery119.has(row.id))continue;
          try {
          if (!local''')
    edit('''const snapshot = snapshots.get(row.id);
          if (!snapshot) continue;''','''const snapshot = snapshots.get(row.id);
          if(!snapshot){
            if(ids.includes(row.id))problem119(row,source,local,"Die lokale Kopie fehlt.");
            continue;
          }
          checkSnapshot119(snapshot,row);''')
    edit('const restored = await PG(restore97,{preserveId:true,activate:false,background});',
         '''const restored = await waitForTab119(row,source,local,PG(restore97,{preserveId:true,activate:false,background}));
            if(!restored)continue;''')
    edit('''app.applyPending(row.originalId,snapshot.data);
          }
        }''','''app.applyPending(row.originalId,snapshot.data);
          }
          } catch(error119) {
            problem119(row,source,local,"Die gespeicherte Fassung lässt sich nicht öffnen.");
          }
        }''')
    edit('''for (const row of e?.rows??[]) {
      if (row.autosave76===true)''','''for (const row of e?.rows??[]) {
      if(recovery119.has(row.id))continue;
      try {
      if (row.autosave76===true)''')
    edit('''app.openDocument(row.originalId,{focus:false});
    }
}catch(r){ywe''','''app.openDocument(row.originalId,{focus:false});
      }catch{problem119(row,e,true,"Dieses Dokument wurde nicht vollständig geladen.")}
    }
}catch(r){ywe''')
    edit('''for (const [area,id] of lastBackground) wh[area].openDocument(id,{focus:false});''',
         '''for (const [area,id] of lastBackground) wh[area].openDocument(id,{focus:false});
notify119();''')
    # The Windows coordinator retains missing slots in the normal app window,
    # where a new physical file can actually be chosen for that single tab.
    edit('''if (!snapshot && !clean) {
          remaining.push(row);
          continue;
        }''','''if (!snapshot && (!clean || row.dirty || row.pending)) {
          target.push({...row,id:Aet(instance,workspace,row.originalId)});
          moved.add(row.id);
          continue;
        }''')
    hook='{label:"Zwischenablage · Verlauf und Favoriten", category:"Toolkit"'
    edit(hook,'''recovery119.size>0&&{label:"Startprobleme beheben",category:"Toolkit",icon:"folder-open",
      terms:"wiederherstellen erneut versuchen speicherort suchen fehlende datei",run:openRecovery119},
    '''+hook)
    return header.replace('</head>','<style>'+(root/'restore119.css').read_text()+'</style></head>',1),bundle
