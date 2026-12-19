"""Keep Toolkit transient within a live editor and size tabs against the usable rail."""
def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(key)
        bundle=bundle.replace(key,replacement)
    header=header.replace('</head>','''<style>
html:root[data-theme] body .document-strip #toolkit-document-rail #global-document-tabs .global-document-tab.global-document-tab {
  --slot91:max(46px,calc((100cqi - var(--toolkit-new-tab-gap) + var(--toolkit-tab-gap)) / var(--toolkit-tab-columns,6) - var(--toolkit-tab-gap)));
  flex:0 0 var(--slot91)!important;inline-size:var(--slot91)!important;
  min-inline-size:0!important;max-inline-size:none!important;
}
</style></head>''')
    edit('Math.max(8, metrics.count)','Math.max(6, metrics.count)')
    edit('function toolkitOpenHub(documents, direct = false) {','''
var caller91;
function dismiss91(){
  if(!caller91)return;
  const {area,overview,docs}=caller91;
  caller91=null;
  if(overview)toolkitOpenWorkspaceOverview(overview,{view:"overview"});
  else if(docs)toolkitOpenHub(true,true);
  else us(area);
}
window.addEventListener("toolkit:open91",()=>{if(!caller91)toolkitOpenHub(false)});
document.addEventListener("keydown",event=>{
  if(!caller91||event.key!=="Escape"||event.defaultPrevented||!va("toolkit-preferences").hidden||
     document.querySelector("dialog[open],:popover-open"))return;
  event.preventDefault();
  dismiss91();
});
function toolkitOpenHub(documents, direct = false) {''')
    edit('if (!direct && window.toolkitNativeHub?.(documents ? "documents" : "toolkit")) return;', '''
  if(!direct && !documents){
    if(caller91)return dismiss91();
    const docs=home.hasAttribute("data-docs-explorer")&&!home.hidden;
    const overview=document.body.dataset.overview;
    if(_u!=="home"||docs||overview)caller91={area:_u,overview,docs};
  }
  if(documents){
    caller91=null;
    if (!direct && window.toolkitNativeHub?.("documents")) return;
  }''')
    edit('toolkitEditors82?.preload(t);','if(t!=="home")caller91=null;toolkitEditors82?.preload(t);')
    edit('function toolkitWindowWorkspace(activeWorkspace, documents) {','''function toolkitWindowWorkspace(activeWorkspace, documents) {
  if(go&&caller91)return toolkitAssignedWindowWorkspace;''')
    edit('window.toolkitNativeHub = area => {','''window.toolkitNativeHub = area => {
    if(caller91)dismiss91();''')
    edit('function toolkitSendAppLaunch(workspace, options) {','''function toolkitSendAppLaunch(workspace, options) {
  if(caller91)dismiss91();''')
    edit('if(t.nativeWindow){kE(t,"select");toolkitDismissWorkspaceOverview();return}', 'if(t.nativeWindow){dismiss91();kE(t,"select");toolkitDismissWorkspaceOverview();return}')
    return header,bundle
