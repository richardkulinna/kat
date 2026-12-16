"""Preserve local editing position separately from document revisions."""
VIEW=r"""
const queuedDrafts88=new Map();
function materialize88(id){
  const item=queuedDrafts88.get(id);
  if(!item)return;
  jk({..._Q(JSON.stringify(item.data)),documentId:id,dirty:item.dirty===true,restoreInBackground:true});
  queuedDrafts88.delete(id);
}
function captureView88(area,id){
  if(area==='writer'){
    const doc=Ui.find(t=>t.documentId===id);
    if(!doc)return;
    const {anchor,head}=doc.editor.state.selection;
    const scroll=doc===De && !aa.hidden ? {top:fC.scrollTop,left:fC.scrollLeft}:toolkitWriterScrollState.get(doc);
    return {anchor,head,zoom:doc===De?kh:doc.zoom86,...scroll};
  }
  if(area==='text'){
    const doc=wi.find(t=>t.id===id);
    if(!doc)return;
    const state=doc===nt?zn.state:doc.state;
    const {anchor,head}=state.selection.main;
    return {anchor,head,zoom:bB};
  }
}
function resumeView88(area,id,saved){
  if(!saved)return;
  const zoom=Number.isFinite(saved.zoom)?Math.min(400,Math.max(25,saved.zoom)):null;
  const {anchor,head}=saved;
  const valid=(min,max)=>[anchor,head].every(pos=>Number.isSafeInteger(pos)&&pos>=min&&pos<=max);
  if(area==='writer'){
    const doc=Ui.find(t=>t.documentId===id);
    if(!doc)return;
    const {view}=doc.editor;
    if(valid(1,view.state.doc.content.size-1)){
      if(view.state.doc.resolve(anchor).parent.inlineContent && view.state.doc.resolve(head).parent.inlineContent)
        doc.editor.commands.setTextSelection({from:anchor,to:head});
    }
    if(zoom)doc.zoom86=zoom;
    const scroll={left:Math.max(0,Number(saved.left)||0),top:Math.max(0,Number(saved.top)||0)};
    toolkitWriterScrollState.set(doc,scroll);
    if(doc===De){
      if(zoom&&kh!==zoom){kh=zoom;TZ(true)}
      toolkitWriterQueueViewport(doc);
    }
  }else if(area==='text'){
    const doc=wi.find(t=>t.id===id);
    if(!doc)return;
    const state=doc===nt?zn.state:doc.state;
    if(valid(0,state.doc.length)){
      const spec={selection:{anchor,head}};
      if(doc===nt)zn.dispatch(spec);else doc.state=state.update(spec).state;
    }
    if(zoom&&bB!==zoom){bB=zoom;Cve()}
  }
}
function yield88(){
  return new Promise(resolve=>setTimeout(resolve,0));
}
"""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        assert bundle.count(old)==1,old
        bundle=bundle.replace(old,new,1)
    edit('async function jet(t){',VIEW+'async function jet(t){')
    edit('originalId:c.id,autosave76:', 'originalId:c.id,view88:captureView88(s,c.id),autosave76:')
    # Dirty Write drafts remain authoritative even when the session is older.
    # Carry pending entries into any autosave which races startup.
    edit('let e=t.documents.map(({data:o,dirty:a,id:s})=>({..._Q(JSON.stringify(o)),documentId:s,dirty:a===!0})),n=De?.placeholder?', '''let first88=Math.min(Math.max(0,t.active??0),t.documents.length-1);
    const entries88=t.documents;
    const e=entries88.map(({data:o,dirty:a,id:s},index)=>{
      if(index!==first88 && s){queuedDrafts88.set(s,entries88[index]);return null}
      return {..._Q(JSON.stringify(o)),documentId:s,dirty:a===!0};
    }),n=De?.placeholder?''')
    edit('let i=e.map(jk);oA(n??i[Math.min(Math.max(0,t.active??0),i.length-1)]),uo(e.length===1?', 'let i=e.map(entry=>entry&&jk(entry));if(n)oA(n);else if(i[first88]!==De)oA(i[first88]);uo(e.length===1?')
    edit('await mot({documents:n,active:e.indexOf(De)})','await mot({documents:n.concat([...queuedDrafts88.values()]),active:e.indexOf(De)})')
    edit('const isolation = toolkitIsolationArea();\n    for (const source of sources) {','''const isolation = toolkitIsolationArea();
    let early88;
    for (const source of sources) {''')
    edit('const local = source === e;', '''const local = source === e;
      const front=local&&rows.find(r=>r.active&&r.workspace===source.workspace);
      if(front && ['writer','text'].includes(front.workspace)){
        rows.splice(rows.indexOf(front),1);
        rows.unshift(front);
      }''')
    edit('for (let offset=0; offset<rows.length; offset+=32) {\n        const batch = rows.slice(offset, offset+32);','''for(let offset=0;offset<rows.length;){
        const count=offset===0 && front && rows[0]===front ? 1:32;
        const batch=rows.slice(offset,offset+count);
        offset+=count;''')
    edit('const exists = local && getDocuments(row.workspace).has(row.originalId);','''const exists = local && (getDocuments(row.workspace).has(row.originalId) ||
            row.workspace==="writer" && queuedDrafts88.has(row.originalId));''')
    edit('const snapshot = snapshots.get(row.id);\n          if (!snapshot) continue;', '''if(local && row.workspace==="writer" && queuedDrafts88.has(row.originalId)){
            materialize88(row.originalId);
            getDocuments(row.workspace).add(row.originalId);
          }
          if(local && getDocuments(row.workspace).has(row.originalId)) resumeView88(row.workspace,row.originalId,row.view88);
          const snapshot = snapshots.get(row.id);
          if (!snapshot) continue;''')
    edit('if (local) getDocuments(row.workspace).add(restored);','''if (local) getDocuments(row.workspace).add(restored);
            resumeView88(row.workspace,restored,row.view88);''')
    edit('app.applyPending(row.originalId,snapshot.data);\n          }\n        }','''app.applyPending(row.originalId,snapshot.data);
          }
        }
        // Only Write and Code support true background restore. Never race
        // foreground-only imports, deep links, standalone starts or updates.
        if(!early88 && front && batch[0]===front && ['writer','text'].includes(front.workspace)
            && !go && !location.hash && !restoreOnlyThisWindow && sources.length===1 &&
            rows.every(r=>r.workspace==='text'||r.workspace==='writer'&&r.view88)
            && !toolkitNavigation77 && _u==='home' && va('toolkit-preferences').hidden &&
            !document.querySelector("dialog:modal") && getDocuments(front.workspace).has(front.originalId)){
          early88=front;
          wh[front.workspace].openDocument(front.originalId,{focus:false});
          us(front.workspace,{focus:true});
          document.documentElement.removeAttribute('data-toolkit-booting');
          if(offset<rows.length)await new Promise(r=>setTimeout(r,90));
        }''')
    edit('for (const row of batch) {\n          if (local ||','''for (const row of batch) {
          if(early88 && row!==front) await yield88();
          if (local ||''')
    edit('if (!app) continue;\n      if (app.documents().some(doc=>doc.id===row.originalId)) lastBackground.delete(row.workspace);','''if (!app) continue;
      if(early88 && (row.workspace===early88.workspace || _u===row.workspace)){
        lastBackground.delete(row.workspace);
        continue;
      }
      if (app.documents().some(doc=>doc.id===row.originalId)) lastBackground.delete(row.workspace);''')
    edit('return"home"}for (const [area,id] of lastBackground)', '''return"home"}finally{
      for(const id of queuedDrafts88.keys()){
        try{materialize88(id)}catch{ywe("Ein Write-Entwurf bleibt zur Wiederherstellung vorgemerkt.")}
      }
    }for (const [area,id] of lastBackground)''')
    edit('document.addEventListener("input",_S),document.addEventListener("focusout",_S)', 'document.addEventListener("input",_S),document.addEventListener("focusout",_S),document.addEventListener("selectionchange",()=>{if(["writer","text"].includes(_u))_S()}),document.addEventListener("kulinna:zoom",_S,true)')
    # Window owners live in sessionStorage. After a fresh browser start map
    # only a matching row's previous key to this window, leaving other slots intact.
    edit("originalId:c.id,view88:",'originalId:c.id,tabKey88:[nb,s,c.id].join(":"),view88:')
    edit("const local = source === e;","""const local = source === e;
      if(local){
        const remap=new Map();
        for(const row of rows){
          const suffix=":"+row.workspace+":"+row.originalId;
          if(typeof row.tabKey88==="string" && row.tabKey88.endsWith(suffix) &&
            row.tabKey88!==nb+suffix)remap.set(row.tabKey88,nb+suffix);
        }
        if(remap.size){
          const order=toolkitStoredTabOrder();
          if(order.some(key=>remap.has(key))) toolkitSaveTabOrder(order.map(key=>remap.get(key)??key));
        }
      }""")
    return header,bundle
