"""Large CSV edits in memory, exact decimal totals and precise dependency eviction."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)

    start=header.index('html body dialog#csv93{')
    end=header.index('</style>',start)
    header=header[:start]+(root/'csv-102.css').read_text()+header[end:]
    start=bundle.index('function workerCSV93(){')
    end=bundle.index('function data69Open(initial)',start)
    bundle=bundle[:start]+(root/'csv-102.js').read_text()+bundle[end:]

    # Reverse links must be detached when a formula or a lookup target changes.
    # Otherwise every formerly referenced cell keeps invalidating its old users.
    edit('const dependents93=new Map;', 'const dependents93=new Map, sources102=new Map;')
    edit('if(!parents.has(parent)){parents.add(parent);edges93++}', '''if(!parents.has(parent)){
        parents.add(parent);
        if(!sources102.has(parent))sources102.set(parent,new Set);
        sources102.get(parent).add(key);
        edges93++;
      }''')
    edit('for(const parent of dependents93.get(key)||[]) keys.add(parent);','''for(const parent of dependents93.get(key)||[]) keys.add(parent);
      }
      for(const parent of keys){
        for(const key of sources102.get(parent)||[]){
          const users=dependents93.get(key);
          if(users?.delete(parent))edges93--;
          if(!users?.size)dependents93.delete(key);
        }
        sources102.delete(parent);''')
    return header,bundle
