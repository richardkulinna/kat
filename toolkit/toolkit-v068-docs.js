// The catalogue and independent project attachments share a visible namespace.
function toolkitCatalogueLock(action) {
  return navigator.locks?.request
    ? navigator.locks.request("kulinna-documents-names",action) : action();
}
function toolkitNameKey(name) {
  return String(name??"").normalize("NFC").trim().replace(/[. ]+$/u,"").toLocaleLowerCase("de");
}
function toolkitVisibleFileName(record) {
  if (!record || record.kind==="folder") return "";
  return record.filename || record.blob?.name || (record.title && toolkitRecordedDocumentFilename(record)) || record.title || "";
}
function toolkitCollisionError(name) {
  const error=new Error("„"+name+"“ gibt es in diesem Ordner bereits. Wähle einen anderen Dateinamen.");
  error.name="DuplicateFileName";
  return error;
}
function toolkitValidateFileChanges(entries,changes,attachments=[]) {
  const names=new Set();
  const changed=new Map(changes);
  const old=new Map(entries.map(record=>[record.id,record]));
  function key(record) {
    return JSON.stringify([record.folder||"",toolkitNameKey(toolkitVisibleFileName(record))]);
  }
  for (const record of [...entries,...attachments]) {
    if (!changed.has(record.id) && toolkitVisibleFileName(record)) names.add(key(record));
  }
  // Existing collisions from earlier releases don't prevent edits to those files.
  const relocated=[];
  for (const [id,record] of changed) {
    if (!toolkitVisibleFileName(record)) continue;
    if (old.has(id) && key(old.get(id))===key(record)) names.add(key(record));
    else relocated.push(record);
  }
  for (const record of relocated) {
    const value=key(record);
    if (names.has(value)) throw toolkitCollisionError(toolkitVisibleFileName(record));
    names.add(value);
  }
}
async function toolkitProjectNames(folderIds) {
  const result=[];
  for (const folder of new Set(folderIds.filter(Boolean))) {
    for (const file of await toolkitProjectFiles.list(folder))
      result.push({folder,id:"project:"+file.id,filename:file.name});
  }
  return result;
}
async function toolkitCheckProjectNames(projectId,entries,replace) {
  const docs=await Br("documents");
  const others=await toolkitProjectNames([projectId]);
  toolkitValidateFileChanges(docs,entries.map((file,i)=>["incoming:"+i,{folder:projectId,filename:file.name}]),
    others.filter(file=>file.id!=="project:"+replace));
}
async function toolkitUniqueArchiveEntry(record,pendingRecords=[]) {
  if (!toolkitVisibleFileName(record)) return record;
  const folder=record.folder||"";
  const records=[...await Br("documents"),...pendingRecords,...await toolkitProjectNames([folder])];
  const taken=new Set(records.filter(item=>(item.folder||"")===folder && item.id!==record.id).map(item=>toolkitNameKey(toolkitVisibleFileName(item))));
  const initial=toolkitVisibleFileName(record);
  if (!taken.has(toolkitNameKey(initial))) return record;
  const parts=toolkitDocumentNameParts(initial);
  let name, index=2;
  do {name=parts.name+" ("+(index++)+")";} while (taken.has(toolkitNameKey(name+parts.extension)));
  return {...record,filename:name+parts.extension,title:name};
}
async function toolkitCheckBeforeSave(records) {
  const attachments=await toolkitProjectNames(records.map(item=>item.folder));
  toolkitValidateFileChanges(await Br("documents"),records.map((record,i)=>[record.id??"new:"+i,record]),attachments);
}
async function toolkitCatalogueBatch(db,tables,writes) {
  return toolkitCatalogueLock(async()=>{
    const changes=writes.filter(item=>item.table==="documents").map(item=>[item.key,item.value]);
    const peers=await toolkitProjectNames(changes.map(([,value])=>value?.folder));
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(tables,"readwrite");
      let failure;
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(failure||tx.error);
      const query=tx.objectStore("documents").getAll();
      query.onsuccess=()=>{
        try {
          toolkitValidateFileChanges(query.result,changes,peers);
          for (const {table,key,value} of writes) {
            const store=tx.objectStore(table);
            if (value===undefined) store.delete(key);
            else store.put(value,key);
          }
        } catch(error) {failure=error;tx.abort();}
      };
    });
  });
}

// Persist only small, inert thumbnails of saved files. Never store active
// editor state, executable HTML, or linked file handles in the preview cache.
function toolkitArchivePreviewKey(record) {
  return "document-thumbnail-v1:"+toolkitDocumentVersionScope()+":"+record.id;
}
function toolkitStablePeekRecord(record) {
  return record.id && record.blob instanceof Blob && Number.isFinite(record.modified);
}
async function toolkitPersistThumbnail(record,source,paper) {
  const node=paper.querySelector("canvas,img");
  let png;
  if (node) {
    if (node instanceof HTMLImageElement) await node.decode().catch(()=>{});
    const width=node.naturalWidth||node.width, height=node.naturalHeight||node.height;
    if (width && height) {
      const canvas=document.createElement("canvas");
      const scale=Math.min(1,420/width,420/height);
      canvas.width=Math.max(1,Math.round(width*scale));
      canvas.height=Math.max(1,Math.round(height*scale));
      canvas.getContext("2d").drawImage(node,0,0,canvas.width,canvas.height);
      png=canvas.toDataURL("image/png");
    }
  }
  const text=paper.textContent.trim().slice(0,2000);
  if ((!text && !png) || png?.length>320000) return;
  const db=await Kv();
  const tx=db.transaction(["documents","decks"],"readwrite");
  const get=tx.objectStore("documents").get(record.id);
  get.onsuccess=()=>{
    if (get.result?.modified===record.modified && get.result?.blob?.size===record.blob.size)
      tx.objectStore("decks").put({text,png,revision:source.revision},toolkitArchivePreviewKey(record));
  };
}
async function toolkitReadThumbnail(record,source,paper) {
  const stored=await Br("decks",toolkitArchivePreviewKey(record)).catch(()=>null);
  if (!stored || stored.revision!==source.revision) return false;
  if (stored.png?.startsWith("data:image/png;base64,")) {
    const image=new Image();
    image.alt="";
    image.src=stored.png;
    await image.decode().catch(()=>{});
    if (image.naturalWidth) paper.append(image);
  }
  if (stored.text && !paper.childElementCount) paper.append(Po("pre",stored.text));
  return !!paper.childElementCount;
}
function toolkitRepaintThumbnail(main,holder,record,filename,readBlob) {
  const source=toolkitDocumentPeekSource(record,filename);
  const cache=toolkitDocumentPeekCache.get(source.key);
  const paint=paper=>{
    holder.prepend(paper);
    holder.dataset.rendered=record.workspace;
  };
  const hot=toolkitWarmThumbnails.get(source.key);
  if (hot && Object.is(source.revision,hot.revision)) {
    paint(toolkitCloneDocumentPeek(hot.node));
    return;
  }
  if (cache && Object.is(source.revision,cache.revision)) {
    const paper=Po("span","","toolkit-document-peek-content docs-paper");
    const clone=toolkitCloneDocumentPeek(cache.node);
    if (clone.dataset.area) paper.dataset.area=clone.dataset.area;
    paper.append(...clone.childNodes);
    paint(paper);
    return;
  }
  const stable=toolkitStablePeekRecord(record) && source.key && !source.local && !source.remote;
  toolkitThumbnailSources.set(main,async()=>{
    const paper=Po("span","","toolkit-document-peek-content docs-paper");
    const available=stable && await toolkitReadThumbnail(record,source,paper);
    if (!available && !await toolkitFillDocumentPeek(record,filename,paper,AbortSignal.timeout(6000),readBlob,source)) return;
    if (!main.isConnected || !toolkitLargeExplorer()) return;
    paint(paper);
    if (available && source.key) {
      // A compact disk fallback belongs in the icon cache only. Keep the full
      // interactive hover preview independent, including tables and formatting.
      toolkitWarmThumbnails.set(source.key,{revision:source.revision,node:toolkitCloneDocumentPeek(paper)});
      if (toolkitWarmThumbnails.size>40) toolkitWarmThumbnails.delete(toolkitWarmThumbnails.keys().next().value);
    }
    if (!available && stable) void toolkitPersistThumbnail(record,source,paper).catch(()=>{});
  });
  toolkitThumbnailObserver.observe(main);
}

const toolkitAttachmentViews=new Map();
const toolkitWarmThumbnails=new Map();
document.addEventListener("kulinna:account-change",()=>toolkitWarmThumbnails.clear());
let toolkitAttachmentLoad=0;
function toolkitDrawAttachments(listing,folder,folders) {
  const request=++toolkitAttachmentLoad;
  if (!toolkitLargeExplorer() || !folder || !folders.get(folder)?.project || toolkitExplorerView.smart) return;
  function show(files) {
    if (request!==toolkitAttachmentLoad || !files.length) return;
    listing.hidden=false;
    listing.closest("#home-archive-pane").setAttribute("data-has-folders","");
    for (const file of files) {
      const item=Po("li","","docs-project-attachment");
      const button=Po("button","","home-document-open");
      button.type="button";
      const record={id:"project:"+file.id,workspace:"external",filename:file.name,title:file.name,
        ...(file.kind==="copy"?{snapshotId:"project:"+folder+":"+file.id,updated:file.modified}:{})};
      const read=()=>toolkitProjectFiles.read(folder,file.id);
      // A linked original must never cause a permission request on hover.
      const preview=async()=>{
        if (file.kind==="copy") return read();
        if (await toolkitProjectFiles.status(folder,file.id)==="available") return read();
        return null;
      };
      button.setAttribute("aria-label",file.name);
      button.append(Po("span",file.name,"toolkit-documents-control-label"));
      toolkitBindQuickLook(button,record,file.name,read);
      toolkitExplorerThumbnail(button,record,file.name,preview);
      button.onpointerenter=event=>{
        if(event.pointerType!=="touch") toolkitShowDocumentPeek(button,record,preview,toolkitDocumentPeekDwell.pointer);
      };
      button.onpointerleave=()=>toolkitStopDocumentPeek(button);
      button.onclick=async event=>{
        if (toolkitExplorerSingleClick(event)) return;
        try {
          if (/\.(pdf|png|jpe?g|gif|webp|avif|bmp|tiff?|txt|md|log)$/iu.test(file.name))
            await toolkitPreview({...record,blob:await read()});
          else await toolkitProjectFiles.open(folder,file.id);
        } catch(error) {e4(error.message);}
      };
      item.append(button);
      listing.append(item);
    }
  }
  const cached=toolkitAttachmentViews.get(folder);
  if (cached) show(cached);
  else void toolkitProjectFiles.list(folder).then(files=>{
    if (request!==toolkitAttachmentLoad) return;
    toolkitAttachmentViews.set(folder,files);
    show(files);
  }).catch(error=>e4(error.message));
}
document.addEventListener("toolkit-project-files-change",event=>{
  toolkitAttachmentViews.delete(event.detail.projectId);
  if (toolkitLargeExplorer() && toolkitDocumentsExplorer?.folder===event.detail.projectId) toolkitDocumentsExplorer.refreshListing();
});

function toolkitRememberArchiveAccess(record) {
  if (!record?.id || !(record.blob instanceof Blob)) return;
  const key="overview.archive-access."+toolkitDocumentVersionScope();
  const values=vr(key,[]);
  Cr(key,[[record.id,Date.now()],...(Array.isArray(values)?values:[]).filter(pair=>pair?.[0]!==record.id)].slice(0,300));
}
