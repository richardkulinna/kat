"""One manifest reader for a full restore and the selective, read-only archive browser."""
from pathlib import Path


def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:
            raise ValueError(f'115 copy hook not unique: {key}')
        bundle=bundle.replace(key,replacement,1)

    edit('const blobs=new Map(),entries=[];', 'const entries=[];')
    start='  async function restore(file,signal,approve){'
    edit(start,'  async function readManifest115(file,signal){\n    signal.throwIfAborted();')
    key='    let next=0,done=0;\n    async function verify(){'
    edit(key,'''    signal.throwIfAborted();
    return {direct,meta,get,entries};
  }
  async function restore(file,signal,approve){
    const {direct,meta,get,entries}=await readManifest115(file,signal);
    const blobs=new Map();
'''+key)
    key='  return {archive,restore,rows};\n})();'
    edit(key,Path(__file__).with_name('archive-copy115.js').read_text(encoding="utf-8")+
         '\n  archive.selection115=selection115;\n'+key+'\nconst archive115=mirror88.archive.selection115;')
    return header,bundle
