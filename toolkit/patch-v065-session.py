from pathlib import Path


def apply(header, bundle):
    ui = Path(__file__).with_name('toolkit-v065-autosave-ui.js').read_text(encoding='utf-8')
    def patch(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f'Unexpected save integration: {old}')
        bundle=bundle.replace(old,new,1)

    anchor='function toolkitVersionActiveDocument() {'
    patch(anchor,ui+'\n'+anchor)
    anchor='toolkitVersionActiveDocument()&&{label:"Versionsverlauf"'
    patch(anchor,'{label:"Speicherübersicht",icon:"save",category:k,terms:"automatisch manuell ungesichert dokumente speichern",run:toolkitSaveOverview},'+anchor)
    # Clean views have no recovery entry. Explicit saves, transfers, pending
    # edits and restored sessions retain their document identity.
    patch('async function XGt(){if(!Swe)return;', '''const toolkitSessionKept = new Set();
async function XGt(){if(!Swe)return;''')
    patch('yhe.set(key,locationRecord);','toolkitSessionKept.add(Aet(vh,workspace,id));yhe.set(key,locationRecord);')
    patch('let u=Aet(vh,s,c.id),d=vwe.get(u);if(!d||', '''let u=Aet(vh,s,c.id),d=vwe.get(u);
if(!d && !toolkitSessionKept.has(u) && toolkitUnchangedPreview(s,c) &&
   !toolkitDocumentAutosave.enabled(s,c.id)) continue;
if(!d||''')
    patch('if(n.has(s))continue;let l=Ef+"clean:"+s','if(n.has(s))continue;toolkitSessionKept.delete(s);let l=Ef+"clean:"+s')
    patch('const restored = await PG(snapshot,{preserveId:true,activate:false,background});',
          '''const restored = await PG(snapshot,{preserveId:true,activate:false,background});
            toolkitSessionKept.add(Aet(vh,snapshot.workspace,restored));''')
    return header,bundle
