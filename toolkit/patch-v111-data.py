"""Reuse exact filter results and refine the longest matching prefix, in original row order."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    edit('  self.onmessage=({data:{rows,col,id,query,direction,change}})=>{','''  // At most eight 100k-row results (3.2 MiB of row IDs). The UI gets its own buffer.
  const filters111=new Map();
  self.onmessage=({data:{rows,col,id,query,direction,change}})=>{
    if(rows||change||column!==col)filters111.clear();''')
    edit('    const needle=query.trim().toLowerCase(),indexes=new Uint32Array(records.length);','''    const needle=query.trim().toLowerCase();
    const cached=filters111.get(needle);
    if(!direction&&cached){
      const indexes=cached.indexes.slice();
      self.postMessage({...cached,id,indexes},[indexes.buffer]);return;
    }
    let candidates,depth111=0;
    for(const [prefix,saved] of filters111){
      if(prefix.length>depth111&&needle.startsWith(prefix)){
        candidates=saved.indexes;depth111=prefix.length;
      }
    }
    const length111=candidates?.length??records.length,indexes=new Uint32Array(length111);''')
    edit('''    for(let i=0;i<records.length;i++){
      if(needle&&!text[i].includes(needle))continue;''','''    for(let j=0;j<length111;j++){
      const i=candidates?candidates[j]:j;
      if(needle&&!text[i].includes(needle))continue;''')
    edit('    const result=indexes.subarray(0,used);','''    const result=indexes.subarray(0,used);
    if(!cached&&needle.length<=128&&used<=100000){
      if(filters111.size===8)filters111.delete(filters111.keys().next().value);
      filters111.set(needle,{indexes:result.slice(),count,total:display(sum)});
    }''')
    # A large display can show more than the original 22-row viewport.
    edit('    const pos=grid.scrollTop;\n    let lo=0,hi=indexes.length;', '''    const pos=grid.scrollTop, bottom111=pos+grid.clientHeight;
    let lo=0,hi=indexes.length;''')
    edit('for(let i=start;i<Math.min(indexes.length,start+22);i++)nodes.push(line(rows[indexes[i]],i+2,indexes[i]));',
         'for(let i=start;i<indexes.length&&(i<start+22||topAt(i)<bottom111+64);i++)nodes.push(line(rows[indexes[i]],i+2,indexes[i]));')
    # The result count and sum are a live calculation. Do not mask digits
    # or force one layout per character while typing the next filter.
    edit("const skip='[contenteditable],textarea,pre,", "const skip='#csv93 [role=status],[contenteditable],textarea,pre,")
    return header,bundle
