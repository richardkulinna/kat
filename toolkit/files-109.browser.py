"""Model native locate responses against the real browser archive and trash."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
key="const toolkitWebsiteOpenedSamples = new Set();"
assert html.count(key)==1
html=html.replace(key,key+"""
window.files109=async()=>{
  await toolkitLaunchView;
  const assert=(ok,message)=>{if(!ok)throw Error(message)};
  const original={destination:"file",id:"arch",workspace:"text",documentId:"doc",nativeFileId:"stable",filename:"Alpha.txt",path:"C:/Alpha.txt",title:"Alpha",blob:new Blob(["One"]),modified:Date.now()};
  const copy={...original,id:"copy",nativeFileId:"different",path:"D:/Beta.txt",filename:"Beta.txt",title:"Beta",documentId:"other"};
  const location={archiveId:original.id,nativeFileId:original.nativeFileId,filename:original.filename,path:original.path};
  await dr([{table:"documents",key:original.id,value:original},{table:"documents",key:copy.id,value:copy},
    {table:"fileLocations",key:"text:doc",value:location}]);
  const scope=toolkitDocumentVersionScope();
  const group=async()=>{const row=await Br("documents","arch");return [{row,path:row.path}]};
  const get=()=>Br("documents","arch");
  for(const locationState of ["missing","removed","unavailable","offline",undefined]){
    await reconcile109({id:"stable",exists:false,locationState},await group(),scope);
    assert(await get(),"false positive "+locationState);
  }
  const old=await group();
  const moved={id:"stable",exists:true,filename:"Gamma.txt",path:"C:/Neu/Gamma.txt",locationState:"available"};
  const bound=toolkitLinkedNativeSupported,locate=qU;
  toolkitLinkedNativeSupported=true;
  const scan=async result=>{
    toolkitTrackedNativeFiles.clear();
    qU=async(type,data)=>type==="locate"?{items:data.fileId==="stable"?[result]:[]}:locate(type,data);
    await scanLinked109();
  };
  await scan(moved);
  assert((await get()).path===moved.path,"move");
  assert((await Br("fileLocations","text:doc")).filename===moved.filename,"binding");
  const deleted={...moved,id:"stable",exists:false,locationState:"windows-trash"};
  await reconcile109(deleted,old,scope);
  assert(await get(),"stale request deleted a move");
  const collision={...moved,path:"C:/Neu/Beta.txt",filename:"Beta.txt"};
  await scan(collision);
  assert((await get()).filename==="Beta (2).txt","conflicting filename");
  await scan(deleted);
  toolkitLinkedNativeSupported=bound;
  qU=locate;
  assert(!await get(),"deleted still in archive");
  const entries=await xwe(toolkitTrashPrefix),keys=toolkitTrashedDocumentKeys(entries);
  assert(entries.length===1 && await entries[0].record.blob.text()==="One","bytes");
  assert(toolkitDocumentInTrash({workspace:"text",id:"doc"},keys),"live ID visible");
  assert(!toolkitDocumentInTrash(copy,keys),"unrelated copy");
  assert((await Br("documents","copy")).path===copy.path,"copy moved");
  await toolkitRestoreHistoryFile("arch");
  const restored=await get();
  assert(restored && !restored.nativeFileId && !restored.path && await restored.blob.text()==="One","restore");
  assert((await xwe(toolkitTrashPrefix)).length===0,"still deleted");
  return true;
};
""")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    p=browser.new_page(viewport={'width':1440,'height':920},reduced_motion="reduce")
    url="https://tools.kulinna.art/toolkit/studio/"
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.route("**/*",lambda r:r.fulfill(body=html,content_type="text/html;charset=utf-8") if r.request.url==url else r.abort())
    p.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    p.goto(url)
    assert p.evaluate('files109()')
    assert not errors,errors
    print('Missing / move / stale result / Windows bin / independent copy / archive restore OK')
    browser.close()
