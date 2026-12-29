"""Replay removal, reconnection and Save As during a native lookup in Chromium."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


html = Path(sys.argv[1]).read_text()
anchor = "const toolkitWebsiteOpenedSamples = new Set();"
assert html.count(anchor) == 1
html = html.replace(anchor, anchor + r'''
window.drive120=async()=>{
  await toolkitLaunchView;
  const check=(test,msg)=>{if(!test)throw Error(msg)};
  const source={id:"drive-test",workspace:"text",documentId:"doc",nativeFileId:"original",
    destination:"file",filename:"Alpha.txt",path:"X:/Alpha.txt",title:"Alpha",
    modified:Date.now(),blob:new Blob(["retained"])};
  const binding={archiveId:source.id,nativeFileId:source.nativeFileId,path:source.path,filename:source.filename};
  const setBinding=value=>dr([{table:"fileLocations",key:"text:doc",value}]);
  const get=()=>Br("documents",source.id);
  const row=async()=>{
    const value=await get();
    check(value?.modified===source.modified&&value.path===source.path&&await value.blob.text()==="retained","copy changed");
    check(!(await xwe(toolkitTrashPrefix)).length,"spurious trash");
  };
  await dr([{table:"documents",key:source.id,value:source}]);
  await setBinding(binding);
  for(const [name,state] of [["NotAllowedError","denied"],["NotFoundError","missing"],["UnknownError","unavailable"]]){
    const browserFileHandle={getFile:async()=>{throw new DOMException("Test",name)}};
    const value=await toolkitResolveLinkedLocation({...source,browserFileHandle},{});
    check(value.locationState===state,name);
    await row();
  }
  const restored=await toolkitResolveLinkedLocation({...source,browserFileHandle:{getFile:async()=>new File(["ok"],"Alpha.txt")}},{});
  check(restored.exists&&!toolkitBrowserRecoveryLocations.has(source.id),"browser reconnection");
  const offline={id:"original",path:source.path,filename:source.filename,exists:false,locationState:"offline"};
  const available={...offline,exists:true,locationState:"available"};
  const deleted={...offline,locationState:"deleted"};
  const scope=toolkitDocumentVersionScope();
  const native=toolkitLinkedNativeSupported, recovery=toolkitNativeRecoverySupported, locate=qU;
  toolkitLinkedNativeSupported=toolkitNativeRecoverySupported=true;
  try{
    const stub=(...values)=>{
      toolkitTrackedNativeFiles.clear();
      qU=async(type,data)=>{
        if(type!=="locate")throw Error("unexpected native mutation "+type);
        check(data.fileId==="original"&&values.length,"unexpected request");
        return {items:[values.shift()]};
      };
    };
    stub(offline);
    await scanLinked109();
    await row();
    check(toolkitNativeLocationLabels.offline==="Laufwerk nicht verbunden","offline label");
    let refused=false;
    stub(offline);
    try {await toolkitTrashOriginal(source)}catch(error){refused=error.message.includes("Laufwerk")}
    check(refused,"offline original unexpectedly accepted");
    const actions=toolkitNativeOriginalActions(source,message=>{throw Error(message)});
    check(!actions.some(a=>a.icon==="pencil"||a.icon==="folder-input"),"rename offline");
    stub(available);
    await actions.find(a=>a.label==="Speicherort erneut prüfen").action();
    check(toolkitTrackedNativeFiles.get("original").value.exists,"retry not refreshed");
    await row();
    for(const result of [offline,available]){
      stub(deleted,result);
      await scanLinked109();
      await row();
      check(toolkitTrackedNativeFiles.get("original").value.locationState===result.locationState,"stale lookup cached");
    }
    const before=[{row:await get(),path:source.path}];
    for(const link of [{...binding,nativeFileId:"new-id"},{...binding,autosaveOnly82:true}]){
      await setBinding(link);
      await reconcile109(deleted,before,scope);
      await row();
    }
    await setBinding(binding);
    stub(deleted,deleted);
    await scanLinked109();
    const trash=await xwe(toolkitTrashPrefix);
    check(!await get()&&trash.length===1&&await trash[0].record.blob.text()==="retained","confirmed delete");
    return true;
  }finally{toolkitLinkedNativeSupported=native;toolkitNativeRecoverySupported=recovery;qU=locate}
};
''')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium")
    page = browser.new_page(reduced_motion="reduce")
    url = "https://tools.kulinna.art/toolkit/studio/"
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route("**/*", lambda route: route.fulfill(body=html,content_type="text/html;charset=utf-8")
               if route.request.url == url else route.abort())
    page.add_init_script('if(window===top)localStorage.setItem("kulinna-tour-v1","done")')
    page.goto(url)
    assert page.evaluate("drive120()")
    assert not errors, errors
    print("0.120 browser permissions, offline disk, retry, relink, autosave, confirmed deletion OK")
    browser.close()
