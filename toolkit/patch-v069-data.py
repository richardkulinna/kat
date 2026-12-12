from pathlib import Path

def apply(header,bundle):
    root=Path(__file__).parent
    def before(s,key,prefix):
        if s.count(key)!=1: raise ValueError(key)
        return s.replace(key,prefix+key)
    header=before(header,'<button type="button" id="data-select-used"', '<button type="button" id="data-analysis" aria-haspopup="dialog" data-ui-icon="chart-column">Analyse</button>')
    header=before(header,'<button type="button" id="data-formula-help"', '<button type="button" id="data-explain" aria-haspopup="dialog" data-ui-icon="circle-help">Formel erklären</button>')
    header=before(header,'</head>', '<style>'+ (root/'toolkit-v069-data.css').read_text() +'</style>')
    bundle=before(bundle,'function lnn(){let t=Me("title")',(root/'toolkit-v069-data.js').read_text()+'\n')
    bundle=before(bundle,'linkId:xE(e.linkId),tableOrigins:o','analysis:data69Meta(e.analysis),')
    bundle=before(bundle,'id:n,linkId:r,linked:!1,linkKnown:!!t.linkId','analysis:t.analysis??{},')
    bundle=before(bundle,'format:"kulinna-data",version:1,title:t.title','...t.analysis&&Object.keys(t.analysis).length&&{analysis:t.analysis},')
    bundle=before(bundle,'if(e.standard&&(t.standard=e.standard[r]),e.corners','if(e.analysis)t.analysis=e.analysis[r];')
    bundle=before(bundle,'Me("chart-create").addEventListener("click",rnn)','Me("analysis").onclick=()=>data69Open(0),Me("explain").onclick=()=>data69Open(2),')
    marker="qV({id:$e(),...HOe(t,Hc(),fc(t))})"
    if bundle.count(marker)!=1: raise ValueError(marker)
    bundle=bundle.replace(marker,"data69Chart(ve,HOe(t,Hc(),fc(t)))")
    return header,bundle
