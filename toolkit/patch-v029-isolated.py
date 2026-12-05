"""Keep standalone app chrome and resumable sessions within their launch scope."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        count = bundle.count(old)
        if count != 1:
            raise ValueError(f'Expected one isolation anchor for {old[:90]!r}, found {count}')
        bundle = bundle.replace(old, new, 1)

    header = header.replace('</style>', '''
html[data-toolkit-isolated] .workspace-switch { display: none !important; }
</style>''', 1)
    scope = 'function cl(t,e){return hg&&/^[a-z0-9-]{1,100}$/iu.test(hg)?t+":"+hg:t}'
    patch(scope, (ROOT / 'toolkit-v029-isolated.js').read_text(encoding='utf-8') + '\n' + scope.replace('t+":"+hg', 't+":"+toolkitIsolationSlot(hg)'))
    patch('"kulinna.window.owner."+(hg||"main")', '"kulinna.window.owner."+toolkitIsolationSlot(hg||"main")')
    patch('"kulinna.documents.v2."+location.pathname', '"kulinna.documents.v2."+location.pathname+toolkitIsolationChannel()')
    patch('"kulinna.detach."+location.pathname', '"kulinna.detach."+location.pathname+toolkitIsolationChannel()')
    patch('"kulinna."+n+".v1."+location.pathname', '"kulinna."+n+".v1."+location.pathname+toolkitIsolationChannel()')
    patch('new BroadcastChannel("kulinna-linked-data")', 'new BroadcastChannel("kulinna-linked-data"+toolkitIsolationChannel())')
    patch('window.name=hg?"kulinna-document-"+hg:"kulinna-main"', 'window.name=toolkitIsolationArea()&&hg===toolkitIsolationArea()?"kulinna-isolated-"+hg:hg?"kulinna-document-"+hg:"kulinna-main"')
    patch('vh=QGt.get("fenster")||"main"', 'vh=toolkitIsolationSlot(QGt.get("fenster")||"main")')
    patch('list.slot !== "main" && Array.isArray(list.rows)', 'list.slot !== "main" && toolkitSavedSlotInScope(list.slot) && Array.isArray(list.rows)')
    patch('else if(vh==="main"&&navigator.locks)', 'else if((vh==="main"||vh===toolkitIsolationPrefix())&&navigator.locks)')
    patch('a=>a.slot!==vh&&a.rows.length&&!i.has(Oet+a.slot)', 'a=>a.slot!==vh&&toolkitSavedSlotInScope(a.slot)&&a.rows.length&&!i.has(Oet+a.slot)')
    patch('i of r){for(let o of i.rows){if(!Met(o.workspace))continue;', 'i of r){for(let o of i.rows){if(!Met(o.workspace)||toolkitIsolationArea()&&o.workspace!==toolkitIsolationArea())continue;')
    patch('.flatMap(r=>r.rows)].filter(r=>!t||r.workspace===t)', '.flatMap(r=>r.rows)].filter(r=>toolkitSessionInScope(r.id)&&(!t||r.workspace===t))')
    patch('i=Ef+"version:"+$e()', 'i=Ef+"version:"+(toolkitIsolationPrefix()?toolkitIsolationPrefix()+":":"")+$e()')
    patch('if(typeof t!="string"||![Ef+"doc:",Ef+"version:"].some(n=>t.startsWith(n)))', 'if(!toolkitSessionInScope(t)||![Ef+"doc:",Ef+"version:"].some(n=>t.startsWith(n)))')
    patch('SNe=(t,e)=>"save:"+t+":"+e', 'SNe=(t,e)=>"save:"+(toolkitIsolationPrefix()?toolkitIsolationPrefix()+":":"")+t+":"+e')
    patch('function us(t,{sourceId:e,annotationId:n,focus:r=!0}={}){', 'function us(t,{sourceId:e,annotationId:n,focus:r=!0}={}){const isolated=toolkitIsolationArea();if(isolated){if(t==="home")t=isolated;if(t!==isolated)return;}')
    patch('}={}){let d={type:"kulinna.open",workspace:t', '}={}){if(toolkitIsolationArea()&&t!==toolkitIsolationArea())return false;let d={type:"kulinna.open",workspace:t')
    patch('let h="kulinna-"+t,f=window.open', 'let h=toolkitIsolationArea()?"kulinna-isolated-"+t: "kulinna-"+t,f=window.open')
    patch('...view&&{view}}).toString(),f.location.replace', '...view&&{view},...toolkitIsolationArea()&&{isolated:toolkitIsolationArea()}}).toString(),f.location.replace')
    patch('if(n){let o=window.open("","kulinna-main")', 'if(n){const isolated=toolkitIsolationArea();let o=window.open("",isolated?"kulinna-isolated-"+isolated:"kulinna-main")')
    patch('a.hash="",o.location.replace(a.href)', 'a.hash=isolated?toolkitStandaloneHash(isolated):"",o.location.replace(a.href)')
    patch('parent:YGt||Uh}).toString()', 'parent:YGt||Uh,...toolkitIsolationArea()&&{isolated:toolkitIsolationArea()}}).toString()')
    patch('let e=t.workspace;if(!Object.hasOwn($k,e))return;', 'let e=t.workspace;if(!Object.hasOwn($k,e)||toolkitIsolationArea()&&e!==toolkitIsolationArea())return;')
    patch('async function toolkitSendWorkspaceData(workspace, data) {', '''async function toolkitSendWorkspaceData(workspace, data) {
  const isolated = toolkitIsolationArea();
  if (isolated && workspace !== isolated) {
    P1("Diese Datei gehört zu einem anderen Arbeitsbereich.");
    return true;
  }''')
    patch('if (!go) return false;\n  const visible = document.body.dataset.overview || _u;', 'if (!go || toolkitIsolationArea()) return false;\n  const visible = document.body.dataset.overview || _u;')
    patch('if (toolkitIsDocumentsOrigin(local)) return workspace !== "home" && view !== "overview";', 'if (toolkitIsDocumentsOrigin(local)) return workspace !== "home";')
    patch('function toolkitOpenWorkspaceOverview(workspace, details = {}) {', '''function toolkitOpenWorkspaceOverview(workspace, details = {}) {
  const isolated = toolkitIsolationArea();
  if (isolated) {
    if (workspace === "home") workspace = isolated;
    if (workspace !== isolated) return;
  }''')
    patch('''  if (workspace !== "home" && workspace !== "references" && toolkitIsDocumentsOrigin()) {
    toolkitBorrowedDocumentsOverview = workspace;
    if (overview) Q0.show(workspace);
    else us(workspace);
    return;
  }
''', '')
    patch('async function AL(t){\n', 'async function AL(t){\n  if (toolkitIsolationArea() && t !== toolkitIsolationArea()) return;\n')
    patch('...Object.entries(e).map(([y,A])=>({label:A.name,icon:Yv[y],category:"Arbeitsbereich"',
          '...Object.entries(e).filter(([y])=>!toolkitIsolationArea()||y===toolkitIsolationArea()).map(([y,A])=>({label:A.name,icon:Yv[y],category:"Arbeitsbereich"')
    patch('installToolkitNavigation(Ls,us,()=>_u);', 'installToolkitNavigation(Ls,us,()=>_u);installToolkitIsolationUI();')
    patch('} else if (go && startRoute.has("boot")) {', '''} else if (!go && toolkitIsolationArea() && startRoute.has("boot")) {
  us(toolkitIsolationArea(), {focus: false});
  toolkitLaunchView = kL.then(() => {
    if (!Ls[toolkitIsolationArea()].documents().length) toolkitOpenWorkspaceOverview(toolkitIsolationArea());
  });
} else if (go && startRoute.has("boot")) {''')
    return header, bundle
