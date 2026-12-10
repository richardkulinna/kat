"""Connect Data snapshots and provenance to Write and Present documents."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    count = source.count(old)
    if count != 1:
        raise ValueError(f"Expected one chart-link anchor, found {count}: {old[:120]}")
    return source.replace(old, new)


def apply(header, bundle):
    style = (ROOT / "toolkit-v044-chart-links.css").read_text(encoding="utf-8")
    code = (ROOT / "toolkit-v044-chart-links.js").read_text(encoding="utf-8")
    header = replace(header, "</head>", "<style>\n" + style + "\n</style>\n</head>")
    marker = "function qm(t){let e=xE(t?.id);"
    bundle = replace(bundle, marker, code + "\n" + marker)
    for old, new in (
        ('if(t.kind==="chart")return{id:e,kind:"chart"};',
         'if(t.kind==="chart")return{id:e,kind:"chart",...xE(t.chartId)&&{chartId:xE(t.chartId)},...toolkitDataLinkMetadata(t)};'),
        ('return n?{id:e,kind:"table",range:fc(n)}:null',
         'return n?{id:e,kind:"table",...toolkitDataLinkMetadata(t,fc(n))}:null'),
        ('async function fre(t,e,n){let r=n==null?null:{documentId:e,data:n};await dr([{table:"decks",key:m7e(t),value:r??void 0}]),V4.set(t,r),WF.delete(t),g7e(t),hre?.postMessage({id:t})}', ''),
        ('function Mwt(t){let e=W8?.state(t);', 'function Mwt(t,persisted=false){let e=!persisted&&W8?.state(t);'),
        ('let n=Mwt(e.id);if(!n)return null;', 'let n=Mwt(e.id,e.kind==="table");if(!n)return null;'),
        ('if(e.kind==="table")return{rows:pre(i,Hh(e.range),r)};',
         'if(e.kind==="table"){let range=Hh(e.range);return{rows:pre(i,range,r),...toolkitDataProvenance(r,range,o.revision)}}'),
        ('if(!r.chart)return null;let a=WF.get(e.id);',
         'if(!r.chart||e.chartId&&e.chartId!==toolkitChartId(r.chart))return null;let a=WF.get(e.id);'),
        ('function g7e(t){Q4.dispatchEvent', 'queueMicrotask(toolkitMountLinkedChartControls);function g7e(t){Q4.dispatchEvent'),
        ('if(e&&n?.dataLink){A2(n.dataLink.id);return}',
         'if(e&&n?.dataLink){e.querySelector(".data-link-source")?.click();return}'),
        ('async function A2(t){if(!(!xE(t)||!W8)&&!W8.open(t))try{',
         'async function A2(t,chartId,range){if(!(!xE(t)||!W8)&&!W8.open(t,chartId,undefined,range))try{'),
        ('n?c7e(n):await W8.restore(t,e.data)',
         'n?(c7e(n),(chartId||range)&&hre?.postMessage({id:t,openChart:chartId,openRange:range,documentId:e.documentId})):await W8.restore(t,e.data,chartId,range)'),
        ('let e=xE(t?.id);!e||!V4.has(e)||XF(e,!0)});',
         'let e=xE(t?.id);if(!e)return;if(xE(t.openChart)||typeof t.openRange==="string"&&Hh(t.openRange)){W8?.open(e,t.openChart,t.documentId,t.openRange);return}V4.has(e)&&XF(e,!0)});'),
        ('open(e){let n=ei.find(r=>r.linkId===e);return n?(yst(n.id),document.dispatchEvent',
         'open(e,chartId,documentId,range){let n=ei.find(r=>r.linkId===e&&(!documentId||r.id===documentId));if(n?.chart&&chartId===toolkitChartId(n.chart))n.chartOpen=true;return n?(yst(n.id),toolkitSelectLinkedDataRange(range),Qye(),document.dispatchEvent'),
        ('''async restore(e,n){await eY(new File([n],"Quelle.kdata")),ve?.linkId===e&&document.dispatchEvent''',
         '''async restore(e,n,chartId,range){await eY(new File([n],"Quelle.kdata"));if(ve?.linkId===e){toolkitSelectLinkedDataRange(range);if(ve.chart&&chartId===toolkitChartId(ve.chart)){ve.chartOpen=true;Qye()}}ve?.linkId===e&&document.dispatchEvent'''),
        ('clearTimeout(YZ.get(t)),await fre(t.linkId,t.id,eL(t))',
         'clearTimeout(YZ.get(t));return toolkitPublishDataSource(t,eL(t),toolkitChartRegistrySnapshot(t,Hc(t)))'),
        ('await fre(n.linkId,n.id,n.linkSavedSource)', 'await toolkitPublishDataSource(n,n.linkSavedSource)'),
        ('Kye(t).catch(()=>$r("Datenverkn\\xFCpfungen konnten nicht aktualisiert werden."))',
         'Kye(t).catch(error=>$r(error.message))'),
        ('t.linkKnown&&!t.linked&&await v7e(t.linkId)&&ei.includes(t)&&(t.linked=!0,zye(t))',
         't.linkKnown&&!t.linked&&await v7e(t.linkId)&&ei.includes(t)&&(toolkitPrepareDataSource(t),t.linked=!0)'),
        ('Wye(n)&&(n.version=++n.clock,e=!0,n===ve&&tY())',
         'Wye(n)&&(n.version=++n.clock,e=!0,zye(n),n===ve&&tY())'),
        ('link:{id:u.linkId,kind:"chart"}', 'link:toolkitChartLink(u)'),
        ('link:{id:u.linkId,kind:"table",range:m}',
         'link:{id:u.linkId,kind:"table",live:true,...toolkitDataProvenance(u,h,V4.get(u.linkId)?.revision)}'),
        ('return c&&await r(i(a)),u', 'if(c){const source=await r(i(a));u.link=qm({...u.link,revision:source?.revision})}return u'),
        ('w.checked=i.linked!==!1', 'w.checked=!1'),
        ('b.append(w,"Mit Data verkn\\xFCpfen")', 'b.append(w,"Live verknüpfen")'),
        ('range:fc(e),type:t.type,title:typeof t.title', 'id:toolkitChartId(t),range:fc(e),type:t.type,title:typeof t.title'),
        ('e=qV(HOe(t,Hc(),fc(t))),{message:n}=fE(e,Hc())',
         'e=qV({id:$e(),...HOe(t,Hc(),fc(t))}),{message:n}=fE(e,Hc())'),
        ('if(!o||e&&o.id!==e)continue;let a=X8(o);a?.src&&i.type==="image"&&a.src!==i.src?(Object.assign(i,{src:a.src,alt:a.alt}),n=!0):a?.rows&&i.type==="table"&&JSON.stringify(a.rows)!==JSON.stringify(i.rows)&&(i.rows=a.rows,n=!0)',
         '''if(!o||e&&o.id!==e)continue;
         const value=toolkitRefreshLinkedData(o);
         if(!value)continue;
         const link=toolkitRefreshedDataLink(o,value), linkChanged=!toolkitSameDataLink(o,link);
         if(i.type==="image"&&value.src&&(linkChanged||value.src!==i.src)){
           Object.assign(i,{src:value.src,alt:value.alt,dataLink:link});n=!0;
         }else if(i.type==="table"&&value.rows&&(linkChanged||JSON.stringify(value.rows)!==JSON.stringify(i.rows))){
           Object.assign(i,{rows:value.rows,dataLink:link});n=!0;
         }'''),
        ('if(!c||e&&c.id!==e)return;let u=X8(c);if(u)return s.type.name==="image"&&u.src&&u.src!==s.attrs.src&&o.push(d=>d.setNodeMarkup(l,void 0,{...s.attrs,src:u.src,alt:u.alt})),s.type.name==="table"',
         '''if(!c||e&&c.id!==e)return;
         let u=toolkitRefreshLinkedData(c);
         if(!u)return;
         const link=toolkitRefreshedDataLink(c,u);
         if(s.type.name==="image"&&u.src&&(!toolkitSameDataLink(c,link)||u.src!==s.attrs.src)){
           o.push(d=>d.setNodeMarkup(l,void 0,{...s.attrs,src:u.src,alt:u.alt,dataLink:link}));return false;
         }
         if(s.type.name==="table"&&!toolkitSameDataLink(c,link)){
           o.push(d=>d.setNodeMarkup(l,void 0,{...s.attrs,dataLink:link}));
         }
         return s.type.name==="table"'''),
        ('a.editor.registerPlugin(Tot())',
         'a.editor.registerPlugin(new Rn({filterTransaction:toolkitGuardLinkedWriterTables})),a.editor.registerPlugin(Tot())'),
        ('p.append(b7e(f.dataLink.id))', 'p.append(f.dataLink.kind==="chart"?toolkitPresentLinkedChart(f):b7e(f.dataLink))'),
        ('n.stopPropagation(),A2(t)}),e}ul();Nd();Fd();var pEe=',
         'n.stopPropagation(),toolkitOpenLinkedTable(e,t)}),e}ul();Nd();Fd();var pEe='),
        ('r.append(i,...o);let a=null;function s(u){r.removeAttribute("style")',
         '''r.append(i,...o);let a=null,chartControl;
         function s(u){
           if(qm(u.dataLink)?.kind==="chart"&&!chartControl){chartControl=toolkitWriterLinkedChart(t,n);r.append(chartControl)}
           if(chartControl) toolkitUpdateChartControl(chartControl);
           r.removeAttribute("style")'''),
        ('return r.addEventListener("pointerdown",u=>{if(u.button||a)return;let d=n();',
         'return r.addEventListener("pointerdown",u=>{if(u.button||a||u.target.closest(".toolkit-linked-chart-control"))return;let d=n();'),
        ('stopEvent:u=>u.type.startsWith("pointer")||u.type==="mousedown",ignoreMutation:()=>!0,selectNode:()=>r.classList.add("ProseMirror-selectednode")',
         'stopEvent:u=>u.type.startsWith("pointer")||u.type==="mousedown"||!!u.target.closest?.(".toolkit-linked-chart-control"),ignoreMutation:()=>!0,selectNode:()=>r.classList.add("ProseMirror-selectednode")'),
        ('t.onclick=()=>{let i=n();i&&A2(i.link.id)},e.onclick=',
         't.onclick=()=>{let i=n();if(i)i.link.kind==="table"?toolkitOpenLinkedTable(t,i.link):A2(i.link.id,i.link.chartId||toolkitLegacyChartId)},e.onclick='),
        ('a.dispatch(jo(o.tr).setNodeMarkup(i.position,void 0,{...s.attrs,dataLink:null}))',
         'a.dispatch(jo(o.tr).setMeta("linkedDataRefresh",true).setNodeMarkup(i.position,void 0,{...s.attrs,dataLink:null}))'),
        ('action:()=>A2(t.dataLink.id)},{label:',
         'action:()=>A2(t.dataLink.id,t.dataLink.kind==="chart"?(t.dataLink.chartId||toolkitLegacyChartId):undefined,t.dataLink.kind==="table"?t.dataLink.range:undefined)},{label:'),
    ):
        bundle = replace(bundle, old, new)
    return header, bundle
