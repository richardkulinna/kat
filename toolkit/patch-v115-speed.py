"""Yield during large restores without changing the file format or any content check."""
def apply(header,bundle):
    a=bundle.index('  async function restore(file,signal,approve)')
    b=bundle.index('  async function snapshot()',a)
    src=bundle[a:b]
    def edit(key,replacement):
        nonlocal src
        if src.count(key)!=1: raise ValueError(key)
        src=src.replace(key,replacement)
    edit('let next=0,done=0;', """let next=0,done=0,stopped115=false;
    const yield115=()=>globalThis.scheduler?.yield?.()||new Promise(resolve=>setTimeout(resolve,0));
    status('Dateien prüfen · '+entries.length+' Einträge');
    async function unpack115(value){
      if(value?.[0]!=='o'||!Array.isArray(value[1]))bad();
      const tables={};
      let last=performance.now();
      for(const [key,encoded] of value[1]){
        if(typeof key!=='string'||unsafe(key)||Object.hasOwn(tables,key)||encoded?.[0]!=='l'||!Array.isArray(encoded[1]))bad();
        const rows=tables[key]=[];
        for(const row of encoded[1]){
          if(performance.now()-last>=10){
            await yield115();signal.throwIfAborted();last=performance.now();
          }
          rows.push(decode(row,blobs));
        }
      }
      return tables;
    }""")
    edit('while(next<entries.length){','while(!stopped115&&next<entries.length){')
    edit('if(path!==setupName)blobs.set(path,bytes);','signal.throwIfAborted();if(path!==setupName)blobs.set(path,bytes);')
    edit('await Promise.all(Array.from({length:4},verify));',"""try{await Promise.all(Array.from({length:4},verify))}
    finally{stopped115=true}
    signal.throwIfAborted();""")
    edit('copy[name]=decode(meta.stores[name],blobs);','copy[name]=await unpack115(meta.stores[name]);')
    edit('for(const [key,value] of meta.settings)', 'blobs.clear();for(const [key,value] of meta.settings)')
    bundle=bundle[:a]+src+bundle[b:]
    key='const bytes=await blob.arrayBuffer(),hash=await sha(bytes);\n      label??=files.get(blob);\n      if(label&&Object.hasOwn(sizes,label))return label;'
    if bundle.count(key)!=1:raise ValueError('pack96')
    bundle=bundle.replace(key,'''label??=files.get(blob);
      if(label&&Object.hasOwn(sizes,label))return label;
      const bytes=await blob.arrayBuffer(),hash=await sha(bytes);
      signal.throwIfAborted();''')
    return header,bundle
