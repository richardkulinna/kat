// A deliberately single-file, linear Git repository. The portable export is
// a Git v2 bundle with a PACK v2 stream of non-delta objects (SHA-1).
const toolkitCodeGit73=(()=>{
  const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  const digest=async blob=>new Uint8Array(await crypto.subtle.digest("SHA-1",await blob.arrayBuffer()));
  async function object(type,data,objects){
    const body=new Blob([data]);
    const id=await digest(new Blob([type+" "+body.size+"\0",body]));
    objects?.set(hex(id),{body,type});
    return id;
  }
  async function snapshot(file){
    const path=yK(file);
    if(!path || /[\\/\u0000-\u001f]/.test(path)||/^(\.{1,2}|\.git[. ]*)$/i.test(path))throw new Error("Benenne die Datei vor dem Commit um.");
    return {path,data:gK(file),time:Math.floor(Date.now()/1000)};
  }
  async function hash(entry,objects){
    const blob=await object("blob",entry.data,objects);
    const tree=await object("tree",new Blob(["100644 "+entry.path+"\0",blob]),objects);
    const author="Toolkit <local@toolkit.invalid> "+entry.time+" +0000";
    return hex(await object("commit","tree "+hex(tree)+"\n"+(entry.parent?"parent "+entry.parent+"\n":"")+
      "author "+author+"\ncommitter "+author+"\n\n"+entry.message+"\n",objects));
  }
  const key=file=>"code.git73."+file.id;
  const read=async file=>await Br("decks",key(file))||[];
  async function status(file){
    const head=(await read(file)).at(-1);
    if(!head)return "Noch kein Commit für diese Datei.";
    const now=await snapshot(file);
    const same=now.path===head.path&&hex(await digest(now.data))===hex(await digest(head.data));
    return "main · "+head.id.slice(0,8)+" · "+(same?"Unverändert":"Geändert");
  }
  async function commit(file,message){
    const next=await snapshot(file);
    if(!message.trim())throw new Error("Beschreibe deine Änderung.");
    async function save(){
      const entries=await read(file),prev=entries.at(-1);
      if(prev&&prev.path===next.path&&hex(await digest(next.data))===hex(await digest(prev.data)))throw new Error("Keine Änderung seit dem letzten Commit.");
      if(entries.reduce((sum,e)=>sum+e.data.size,next.data.size)>32*1024*1024)throw new Error("Lokale Historie über 32 MiB. Exportiere den bisherigen Verlauf.");
      next.message=message.trim().slice(0,240);
      next.parent=prev?.id;
      next.id=await hash(next);
      await dr([{table:"decks",key:key(file),value:[...entries,next]}]);
    }
    await (navigator.locks?navigator.locks.request(key(file),save):save());
  }
  async function bundle(file){
    const entries=await read(file),objects=new Map();
    if(!entries.length)throw new Error("Erstelle zuerst einen Commit.");
    for(const entry of entries)if(await hash(entry,objects)!==entry.id)throw new Error("Die gespeicherte Historie ist inkonsistent.");
    const count=objects.size,parts=["PACK",Uint8Array.of(0,0,0,2,count>>>24,count>>>16,count>>>8,count)];
    for(const {body,type} of objects.values()){
      const header=[({commit:1,tree:2,blob:3}[type]<<4)|(body.size&15)];
      for(let n=body.size>>>4;n;n>>>=7){header[header.length-1]|=128;header.push(n&127);}
      parts.push(Uint8Array.from(header),await new Response(body.stream().pipeThrough(new CompressionStream("deflate"))).blob());
    }
    const pack=new Blob(parts),id=entries.at(-1).id;
    const archive=new Blob(["# v2 git bundle\n"+id+" refs/heads/main\n"+id+" HEAD\n\n",pack,await digest(pack)],{type:"application/octet-stream"});
    Jf(archive,"code.bundle");
  }
  return {status,read,commit,bundle};
})();
