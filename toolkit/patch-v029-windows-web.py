"""Connect application-scoped tabs and the document switcher to Toolkit windows."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    count = source.count(old)
    if count != 1:
        raise ValueError(f'Expected one window routing anchor for {old[:100]!r}, found {count}')
    return source.replace(old, new, 1)


def apply(header, bundle):
    header = header.replace('</style>', (ROOT / 'toolkit-v029-windows-web.css').read_text() + '\n</style>', 1)
    header = replace(header, '<span class="document-strip-caption">Offene Dokumente</span>', '''<button type="button" class="toolkit-open-documents" id="toolkit-open-documents" data-ui-icon="chevron-down" popovertarget="toolkit-open-documents-panel" aria-controls="toolkit-open-documents-panel" aria-expanded="false"><span>Offene Docs</span></button>
    <div id="toolkit-open-documents-panel" popover role="region" aria-labelledby="toolkit-open-documents">
      <p id="toolkit-open-documents-empty">Keine Dokumente geöffnet.</p>
      <div id="toolkit-open-documents-list"></div>
    </div>''')
    tabs = '<div id="global-document-tabs" role="tablist" aria-label="Geöffnete Dokumente"></div>'
    new_tab = '<button type="button" id="toolkit-new-window" data-ui-icon="plus" aria-label="Neues Dokument" title="Neues Dokument"></button>'
    header = replace(header, tabs, '<div id="toolkit-document-rail">\n      ' +
                     tabs.replace('Geöffnete Dokumente', 'Offene Dokumenttabs'))
    header = replace(header, new_tab, new_tab + '\n    </div>')

    def patch(old, new):
        nonlocal bundle
        bundle = replace(bundle, old, new)

    definitions = 'var va=t=>document.getElementById(t),yct='
    patch(definitions, '\n'.join((ROOT / module).read_text() for module in
        ('toolkit-v029-windows-web.js', 'toolkit-v042-document-tabs.js')) + '\n' + definitions)
    install = 'installToolkitRibbonSizing();'
    patch(install, install + 'installToolkitWindowDocuments(Ls,us,()=>_u);toolkitInstallWindowLifecycle();')
    settings_guard = 'const requestExit = toolkitMenuExit({dirty:dirtySettings,save:saveSettings,name:()=>"Einstellungen"});'
    patch(settings_guard, settings_guard + '\nn.toolkitSaveSettingsForExit = () => n.hidden || !dirtySettings() || saveSettings();')
    patch('async function jet(t){', 'async function jet(t){const restoreOnlyThisWindow=toolkitConsumeBrowserUpdateReload();')
    patch('_S(),e?.workspace}', '_S(),restoreOnlyThisWindow&&(sA(),sm()),e?.workspace}')
    patch('async function Zen(){let t;try{if(t=await pot(),qB=!0,',
          'async function Zen(){let t;try{if(t=toolkitHasBrowserUpdateReload()?null:await pot(),qB=!0,')
    patch('async function YZt(){let t=0;try{let e=await Xtt();',
          'async function YZt(){let t=0;try{let e=toolkitHasBrowserUpdateReload()?null:await Xtt();')
    patch('let h=new Map(sp(t).filter(m=>!m.nativeWindow).map(m=>[m.documentKey,{...m,app:t[m.workspace]}])),f;',
          '''const records=toolkitStripDocuments(t);
const h=new Map(records.map(record=>[record.documentKey,{...record,app:t[record.workspace]}]));
const overview=document.body.dataset.overview,area=overview||n();
const f=overview?undefined:records.findLast(record=>!record.nativeWindow&&record.workspace===area&&record.active)?.documentKey;
const tabStop=f??records[0]?.documentKey;''')
    repaint_start = bundle.index('w.record=g;let v=!g.nativeWindow&&g.workspace===n()&&g.active;')
    repaint_end = bundle.index('}if(f&&f!==l)', repaint_start)
    bundle = bundle[:repaint_start] + 'toolkitPaintDocumentTab(w,g,{area,selected:f===m,tabStop:tabStop===m})' + bundle[repaint_end:]
    patch('}if(f&&f!==l){let m=o.get(f).node,g=m.getBoundingClientRect().left-i.getBoundingClientRect().left;g<0?i.scrollLeft+=g:g+m.offsetWidth>i.clientWidth&&(i.scrollLeft+=g+m.offsetWidth-i.clientWidth)}',
          '}toolkitUpdateDocumentTabSizing(i,records);')
    patch('if(l=f,![...o.values()].some(({button:m})=>m.tabIndex===0)){let m=[...o.values()].find(({node:g})=>g===i.firstElementChild);m&&(m.button.tabIndex=0)}',
          '')
    patch('let i=document.getElementById("global-document-tabs"),o=new Map,a=new Map,s,l;',
          'let i=document.getElementById("global-document-tabs"),o=new Map,a=new Map,s;')
    patch(r'for(let[m,g]of a)g.disabled=![...h.values()].some(w=>w.workspace===m&&!w.nativeWindow&&w.active),g.title=g.disabled?"\xD6ffne zuerst ein Dokument.":"Titel des aktiven Dokuments \xE4ndern"',
          r'''for(const [workspace,button] of a){
  const disabled=!records.some(record=>record.workspace===workspace&&!record.nativeWindow&&record.active);
  const title=disabled?"\xD6ffne zuerst ein Dokument.":"Titel des aktiven Dokuments \xE4ndern";
  if(button.disabled!==disabled)button.disabled=disabled;
  if(button.title!==title)button.title=title;
}''')
    patch('m.innerHTML=_t(h.app.icon),m.firstElementChild?.setAttribute("aria-hidden","true");',
          'm.innerHTML=toolkitTabLogo(h.workspace,h.app.icon),m.firstElementChild?.setAttribute("aria-hidden","true");')
    patch('m.addEventListener("dblclick",()=>d(w))', 'm.addEventListener("dblclick",()=>{if(!w.record.nativeWindow)d(w)})')
    patch('||(Fm(w.record,t,e),c())', '||(Fm(w.record,t,e),!w.record.nativeWindow&&toolkitPulseWindow(w.record.workspace),c())')
    patch('?.record;O&&(yE(t,w.record.workspace,w.record.id,{workspace:O.workspace,id:O.id,after:j})',
          '?.record;O&&(toolkitMoveDocumentTab(t,w.record.documentKey,O.documentKey,j)')
    patch('p.dataset.appAppearance=h.workspace,p.dataset.documentId=h.id;',
          'p.dataset.appAppearance=h.workspace,p.dataset.documentId=h.id,p.dataset.documentKey=h.documentKey;')
    patch('return i.insertBefore(p,f),w}', 'return toolkitBindDocumentTab(m,()=>w.record),i.insertBefore(p,f),w}')
    patch('function d(h){let{record:f,button:p,node:m}=h;if(!f.app.renameDocument||m.querySelector("input"))return;',
          'async function d(h){let{record:f,button:p,node:m}=h;if(!f.app.renameDocument||m.querySelector("input")||await toolkitRenameBoundFromTab(f)||!p.isConnected)return;')
    patch('if(a.nativeWindow){o.preventDefault();return}n=!0,r={x:o.clientX,y:o.clientY}',
          'if(a.nativeWindow)return;n=!0,r={x:o.clientX,y:o.clientY}')
    patch('let a=o.target.closest(".global-document-tab");if(r(),!a)return{};',
          'let a=o.target.closest(".global-document-tab:not([data-toolkit-remote])");if(r(),!a)return{};')
    patch('document.addEventListener("kulinna:workspace-changed",c),c(),c}Ea();Ea();',
          'document.addEventListener("kulinna:workspace-changed",c),document.addEventListener("kulinna:overview",c),c(),c}Ea();Ea();')
    focus_start = bundle.index('function toolkitFlashDocumentWindow()')
    focus_end = bundle.index('function toolkitCutEditorText(', focus_start)
    bundle = bundle[:focus_start] + '''function toolkitFlashDocumentWindow(workspace) {
  if (!go) toolkitPulseWindow(workspace);
}

''' + bundle[focus_end:]
    patch('let h=ure(t),f=n(),p=h.find(b=>b.workspace===f&&b.active)',
          'let h=toolkitPublishBrowserFileKeys(ure(t)),overview=document.body.dataset.overview,f=overview||n(),windowWorkspace=toolkitWindowWorkspace(f,h),p=overview?null:h.find(b=>b.workspace===f&&b.active)')
    patch('type:"kulinna.window",owner:nb,workspace:f,module:e[f].name',
          'type:"kulinna.window",owner:nb,workspace:f,windowWorkspace,borrowedOverview:toolkitBorrowedDocumentsOverview,module:e[f].name')
    patch('function c(d){if(d?.type==="kulinna.windows"&&Array.isArray(d.items)&&go)o7e=d.items.filter(h=>h.owner!==nb&&Object.hasOwn(t,h.workspace)).map(h=>({...h,nativeWindow:!0})),_F();',
          'function c(d){if(toolkitHandleAppCloseMessage(d))return;if(d?.type==="kulinna.dismiss-overview"&&go)toolkitDismissWorkspaceOverview(d.workspace);else if(d?.type==="kulinna.return-to-documents"&&go)toolkitReturnToDocuments();else if(d?.type==="kulinna.windows"&&Array.isArray(d.items)&&go){toolkitSetPeerWindowAreas(d.workspaces);o7e=d.items.filter(h=>h.owner!==nb&&Object.hasOwn(t,h.workspace)).map(h=>({...h,nativeWindow:!0}));_F();}')
    patch('UF.set(h.owner,{windowName:h.windowName,documents:h.documents.map',
          'UF.set(h.owner,{windowName:h.windowName,workspace:h.workspace,documents:h.documents.map')
    patch('h.type==="kulinna.bye"?(UF.delete(h.owner),_F())',
          'h.type==="kulinna.bye"?(toolkitClearBrowserAppClosePeer(h.owner),UF.delete(h.owner),_F())')
    patch('Fm(d,t,r),toolkitFlashDocumentWindow()', 'Fm(d,t,r),toolkitFlashDocumentWindow(d.workspace)')
    patch('if(e==="select"||e==="close"){let i=UF.get(t.owner)?.windowName;',
          'if(e==="select"){let i=UF.get(t.owner)?.windowName;')
    patch('action:e,title:n};if(go)bE(r)', 'action:e,title:n,requester:nb,background:!go&&(e==="close"||e==="force-close")};if(go)bE(r)')
    patch("""d.action==="close"&&(r(d.workspace,{focus:!1}),toolkitCloseDocument(d,t,document.querySelector('#global-document-tabs [aria-selected="true"]')))""",
          '(d.action==="close"||d.action==="force-close")&&toolkitCloseIncomingDocument(d,t,r)')
    patch('d.action==="rename"&&h.renameDocument?.(d.id,d.title)',
          '''d.action==="trash-document"&&toolkitTrashLiveDocument(d,true).catch(error=>e4(error.message)),
          d.action==="rename"&&h.renameDocument?.(d.id,d.title)''')
    patch('if(t.nativeWindow)return kE(t,"select");n(t.workspace,{focus:!1})',
          'if(t.nativeWindow){kE(t,"select");toolkitDismissWorkspaceOverview();return}n(t.workspace,{focus:!1})')

    patch('background:c=!1,project:u}={}){let d={type:"kulinna.open"',
          'background:c=!1,project:u,view,split=false,placement,returnToDocuments=false}={}){let d={type:"kulinna.open"')
    patch('back:s,background:c,project:u};if(go)return bE(d)',
          'back:s,background:c,project:u,view,split,placement,returnToDocuments};if(go)return bE(d)')
    patch('...n&&{browse:"1"}}).toString(),f.location.replace',
          '...n&&{browse:"1"},...view&&{view}}).toString(),f.location.replace')
    patch('back:x2.get("back"),browse:x2.has("browse")}',
          'back:x2.get("back"),browse:x2.has("browse"),view:x2.get("view")}')
    patch('function JGt(t,e,n=!1){if(go)return window.chrome.webview.postMessage({type:"kulinna.detach-window",workspace:t,instance:e,main:n})',
          'function JGt(t,e,n=!1,placement){if(go)return window.chrome.webview.postMessage({type:"kulinna.detach-window",workspace:t,instance:e,main:n,placement})')
    patch('let n=!1,r,i=(o=!1)=>{let a=e();if(a.nativeWindow||!US)return;let s=o?"main":$e();if(!JGt(a.workspace,s,o))',
          'let n=!1,r,i=(o=!1,placement)=>{let a=e();if(a.nativeWindow||!US)return;let s=o?(toolkitIsolationPrefix()||"main"):$e();if(!JGt(a.workspace,s,o,placement))')
    patch('let o=e();if(o.nativeWindow||!US)return[];let a=[{icon:"external-link",label:"In eigenes Fenster verschieben"',
          'let o=e();if(o.nativeWindow)return [toolkitRemoteDocumentRecallItem(o)].filter(Boolean);if(!US)return[];let a=[{icon:"external-link",label:"In eigenes Fenster verschieben"')
    patch(r'return vh!=="main"&&a.unshift({icon:"arrow-down-left",label:"Ins Hauptfenster zur\xFCckholen",action:()=>i(!0)}),a',
          r'return !toolkitIsPrimaryDocumentWindow()&&(a[0]={icon:"arrow-down-left",label:"Ins Hauptfenster zur\xFCckholen",action:()=>i(!0)}),a')
    patch('await n.closeDocument(e.id,{transferred:!0}),await hk(),P1("Dokument im Zielfenster ge\\xF6ffnet."),vh!=="main"&&!Iet?.()&&!Object.values(z5).some(i=>i.documents().length)&&(go?window.chrome.webview.postMessage({type:"kulinna.close-empty"}):window.close())',
          'await n.closeDocument(e.id,{transferred:!0}),await hk(),P1("Dokument im Zielfenster ge\\xF6ffnet.")')

    patch('if(toolkitGuardWorkspaceChange(()=>AL(t)))return;',
          'if(toolkitGuardWorkspaceChange(()=>AL(t))||toolkitRouteAppWindow(t,{view:"new"}))return;')
    for before, after in (
        ('try{await tye(e)}catch(n){uo(', 'try{await Ls.writer.openFile(e)}catch(n){uo('),
        ('try{await Nfe(e)}catch(n){Yr(', 'try{await Ls.slides.openFile(e)}catch(n){Yr('),
        ('if(e.target.value="",n)try{await eY(n)}', 'if(e.target.value="",n)try{await Ls.data.openFile(n)}'),
        ('o&&!await Wst(o)', 'o&&!await Ls.design.openFile(o)'),
        ('if(o==="open-file")await Alt(s[0]);', 'if(o==="open-file")await Ls.motion.openFile(s[0]);'),
        ('try{if(!await Bke(e))break}', 'try{if(!await Ls.pdf.openFile(e))break}'),
        ('(await Pve(r)).mixedEndings', '(await Ls.text.openFile(r)).mixedEndings'),
    ):
        patch(before, after)
    patch('for(let t of yct)t.addEventListener("click",()=>{let e=t.dataset.workspace;e==="home"||e==="invoice"||e==="references"?wm(e):Q0.show(e)});',
          '''for (const button of yct) {
            button.addEventListener("click", toolkitOpenWorkspaceFromBar);
            button.addEventListener("dblclick", toolkitOpenWorkspaceFromBar);
            button.setAttribute("aria-keyshortcuts", "Shift+Enter");
            button.addEventListener("keydown", event => {
              if (!event.shiftKey || event.key !== "Enter") return;
              event.preventDefault();
              toolkitOpenWorkspaceOverview(button.dataset.workspace, {view:"overview"});
            });
          }''')
    patch('va("workspace-title").addEventListener("click",()=>wm("home"));',
          'va("workspace-title").addEventListener("click",()=>toolkitOpenWorkspaceOverview("home"));')
    patch('let e=Q0.area;us(_u,{focus:!1}),document.querySelector',
          'let e=Q0.area;toolkitBorrowedDocumentsOverview?toolkitReturnToDocuments():us(_u,{focus:!1}),document.querySelector')
    patch('pct({apps:Ls,workspaces:$k,go:wm,current:()=>_u});',
          'pct({apps:Ls,workspaces:$k,go:wm,current:()=>document.body.dataset.overview||_u});')
    patch('function p(){let v=r(),k=e[v].name,x=document.getElementById(v+"-workspace");return[f(document.getElementById("toolkit-options"),"einstellungen darstellung bewegung","Toolkit"),...Urn[v].map(([y,A])=>f(x.querySelector(y),A,k)),',
          '''function p(){let v=r(),k=e[v].name,overview=Boolean(document.body.dataset.overview),x=document.getElementById(overview?"app-overview":v+"-workspace");const scope=overview?[
  ["#overview-new","neu erstellen leeres dokument"],
  ["#overview-open","öffnen importieren datei"],
  ["#overview-template-toggle","vorlage vorlagen"]
]:(Urn[v]??[]);return[f(document.getElementById("toolkit-options"),"einstellungen darstellung bewegung","Toolkit"),...scope.map(([y,A])=>f(x.querySelector(y),A,k)),''')
    patch(r'category:"Arbeitsbereich",terms:(y==="home"?"start startseite bibliothek":y)+" \xF6ffnen wechseln",run:()=>n(y)',
          r'category:"Arbeitsbereich",terms:(y==="home"?"start startseite bibliothek":y)+" \xF6ffnen wechseln",run:()=>toolkitOpenWorkspaceOverview(y)')
    patch('showOverview:t=>t==="invoice"?wm(t):Q0.show(t),goToLocalDocument:us,apps:Ls',
          'showOverview:toolkitOpenWorkspaceOverview,goToLocalDocument:us,apps:Ls')
    patch('document.addEventListener("kulinna:workspace",({detail:t})=>wm(t.workspace,t));',
          'document.addEventListener("kulinna:workspace",({detail:t})=>t.workspace==="references"?toolkitOpenWorkspaceOverview(t.workspace,{...t,back:_u}):wm(t.workspace,t));')
    patch('t.addEventListener("click",()=>wm("references"));xL.addEventListener("click",()=>{Jk&&wm(Jk)});',
          't.addEventListener("click",()=>toolkitOpenWorkspaceOverview("references",{back:_u}));xL.addEventListener("click",()=>{if(Jk)toolkitOpenWorkspaceOverview(Jk)});')
    patch(r'if(me){await Fm(me,r,n);return}if(await re.openFile(_,{restoreId:ne.documentId})===!1)throw new Error("Das Dateiformat wird nicht unterst\xFCtzt.");',
          r'if(me){await Fm(me,r,n);return}if(await toolkitSendWorkspaceFile(q,_,{...ne,archiveEntryId:ne.blob instanceof Blob?ne.id:undefined}))return;const fileResult=await re.openFile(_,{restoreId:ne.documentId});if(fileResult===toolkitRemoteFileReused)return;if(fileResult===!1)throw new Error("Das Dateiformat wird nicht unterst\xFCtzt.");')
    patch('if(q.workspace==="references"){let{importFiles:ne}=',
          'if(q.workspace==="references"){if(await toolkitSendWorkspaceFile(q.workspace,_))return;let{importFiles:ne}=')
    patch('async function O(L,V){return await t[L].openFile(V)===!1?!1:(n(L,{focus:!1}),!0)}let T=async L=>O(L.workspace,L.nativeFileId&&gy()?await OO(L.nativeFileId):new File([L.blob],L.filename,{type:L.blob.type,lastModified:L.modified}));',
          '''async function O(L,V,record={}){
  if(record.documentId){
    const open=sp(t).find(item=>item.workspace===L&&item.id===record.documentId);
    if(open){Fm(open,t,n);return true;}
  }
  if(await toolkitSendWorkspaceFile(L,V,{...record,archiveEntryId:record.id}))return true;
  const fileResult=await t[L].openFile(V,{restoreId:record.documentId});
  if(fileResult===!1)return !1;
  if(fileResult!==toolkitRemoteFileReused)n(L,{focus:!1});
  return !0;
}let T=async L=>{let file=await toolkitArchivedDocumentFile(L);
  if(L.template&&L.workspace==="writer"&&typeof toolkitWriterTemplateFile==="function")file=await toolkitWriterTemplateFile(file);
  return O(L.workspace,file,L);
};''')
    patch('if(ne.id&&ne.path){let we=re.documents().find(U=>U.active)',
          'if(ne.id&&ne.path&&!toolkitOfflineArchiveFiles.has(_)){let we=re.documents().find(U=>U.active)')
    patch('await UY[area];\n  if (!file || await Ls[area].openFile(file, {recoveredDirty: true}) === false)',
          'await UY[area];\n  if (file && await toolkitSendWorkspaceFile(area, file, {recoveredDirty:true, editorTab:tab, activateSlide:area==="slides"&&kind==="transition"?2:undefined})) return;\n  if (!file || await Ls[area].openFile(file, {recoveredDirty: true}) === false)')
    patch('if(await Ls[t].openFile(e,{recoveredDirty:!0})===!1)',
          'if(await toolkitSendWorkspaceFile(t,e,{recoveredDirty:true}))return;if(await Ls[t].openFile(e,{recoveredDirty:!0})===!1)')
    patch('t==="references"){us(t,{focus:!1}),await lA([e]);return}if(await toolkitSendWorkspaceFile',
          't==="references"){if(await toolkitSendWorkspaceFile(t,e))return;us(t,{focus:!1}),await lA([e]);return}if(await toolkitSendWorkspaceFile')
    patch('else{if(await Ls[t].openFile(e)===!1)throw new Error(',
          'else{if(await toolkitSendWorkspaceFile(t,e))return;const fileResult=await Ls[t].openFile(e);if(fileResult===toolkitRemoteFileReused)return;if(fileResult===!1)throw new Error(')
    patch('t==="references")us(t,{focus:!1}),await lA([e]);else',
          't==="references"){if(await toolkitSendWorkspaceFile(t,e))return;us(t,{focus:!1}),await lA([e]);}else')
    patch('try{if(await(e.receive??e.openFile)(t.file,t)===!1)return;',
          'try{if(await toolkitSendWorkspaceFile(t.target,t.file,{...t,receive:true}))return;if(await(e.receive??e.openFile)(t.file,t)===!1)return;')
    patch('us(e,t),Ls[t.back]&&(Jk=t.back,xL.hidden=!1,',
          'us(e,{...t,focus:Boolean(t.sourceId)});if(t.archive||t.handoff)await toolkitOpenHandedOffDocument(t);else if(t.fresh&&!t.browse&&!t.sourceId)va("refs-new").click();Ls[t.back]&&(Jk=t.back,xL.hidden=!1,')
    patch('let e=await Br("decks",t);return e?t===Aet(vh,e.workspace,e.originalId)',
          'let e=await Br("decks",t);if(e&&await toolkitSendWorkspaceData(e.workspace,{sessionId:t}))return true;return e?t===Aet(vh,e.workspace,e.originalId)')
    patch('root.querySelector("#invoice-new").onclick = () => create();',
          'root.querySelector("#invoice-new").onclick = () => { if (!toolkitRouteAppWindow("invoice", {view:"new"})) create(); };')
    patch('const open = action("", () => openDocument(record.id), "home-document-open");',
          '''const open = action("", async () => {
        if (!await toolkitSendWorkspaceData("invoice", {invoiceId: record.id})) openDocument(record.id);
      }, "home-document-open");''')
    patch('if (await Ls.invoice.openFile(file) === false)',
          'if (await toolkitSendWorkspaceFile("invoice", file)) return;\n      if (await Ls.invoice.openFile(file) === false)')
    patch('t.archive||t.handoff?await h7e(t,n):t.template&&e==="slides"?await jV():t.browse&&n.documents().length||!t.fresh?n.focus?.()',
          't.archive||t.handoff?await toolkitOpenHandedOffDocument(t,n):t.template&&e==="slides"?await jV():t.browse||!t.fresh?(t.view==="overview"?(e==="invoice"?va("invoice-home").click():Q0.show(e)):n.focus?.())')
    patch('if (current() === workspace && !preferences.includes(workspace) && !apps[workspace].documents().length)',
          'if (current() === workspace && !apps[workspace].documents().length)')
    patch('const target = earlier.findLast(item => live.has(item.documentKey));',
          'const target = earlier.findLast(item => item.workspace === record.workspace && live.has(item.documentKey)) ??\n        ure(apps).find(item => item.workspace === record.workspace && item.active);')
    return header, bundle
