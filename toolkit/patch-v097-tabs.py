"""Install all tab positions before restoring the active foreground editor."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    # A new process has no sessionStorage. Activating Code before Write would
    # assign Write a fresh timestamp until its background row is visited.
    # Hydrate the entire local order atomically, retaining manually moved tabs.
    edit('const remap=new Map();\n        for(const row of rows){\n          const suffix=', '''const remap=new Map();
        let changed97=false;
        for(const row of rows){
          const key97=row.workspace+":"+row.originalId;
          if(Number.isSafeInteger(row.order)&&dg.get(key97)!==row.order){
            dg.set(key97,row.order);
            U4=Math.max(U4,row.order);
            changed97=true;
          }
          const suffix=''')
    edit('        if(remap.size){\n          const order=toolkitStoredTabOrder();', '''        if(changed97){
          try{sessionStorage.setItem(VF,JSON.stringify([...dg].slice(-1000)))}catch{}
          // An already-initialized editor may have rendered the strip.
          document.dispatchEvent(new Event("kulinna:documents"));
        }
        if(remap.size){
          const order=toolkitStoredTabOrder();''')
    edit('if (local || !getDocuments(row.workspace).has(row.originalId)) cre(', 'if (!local && !getDocuments(row.workspace).has(row.originalId)) cre(')
    # A document snapshot can predate a reorder. The session row is newer.
    edit('const restored = await PG(snapshot,{preserveId:true,activate:false,background});',
         '''const restore97=Number.isSafeInteger(row.order)?{...snapshot,order:row.order}:snapshot;
            const restored = await PG(restore97,{preserveId:true,activate:false,background});''')
    edit('function cre(t,e,n){if(Number.isSafeInteger(n)){dg.set(', 'function cre(t,e,n){if(Number.isSafeInteger(n)&&lre(t,e)!==n){dg.set(')
    return header,bundle
