"""Extend the native Data calculation engine, formula tools and Excel charts."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    count = source.count(old)
    if count != 1:
        raise ValueError(f"Expected one 0.38 Data anchor, found {count}: {old[:120]}")
    return source.replace(old, new)


def apply(header, bundle):
    help_button = '<button type="button" id="data-formula-help" data-ui-icon="circle-help">Formelbeispiele</button>'
    header = replace(header, help_button, help_button
                     .replace("Formelbeispiele", "Formelkatalog") +
                     '<button type="button" id="data-formula-program" data-ui-icon="sigma">Formel anwenden</button>')
    header = replace(header, '<option value="donut">Ring</option></select>',
                     '<option value="donut">Ring</option>'
                     '<option value="horizontal">Balken</option>'
                     '<option value="stacked">Gestapelte Säulen</option>'
                     '<option value="percentStacked">100 % gestapelte Säulen</option>'
                     '<option value="pie">Kreis</option>'
                     '<option value="scatter">XY-Streuung</option>'
                     '<option value="radar">Radar</option></select>')

    marker = 'var H4=class extends Error{}'
    modules = "\n".join((ROOT / f"toolkit-v038-data-{name}.js").read_text() for name in ("formulas", "charts"))
    bundle = replace(bundle, marker, modules + "\n" + marker)
    formula_help_start = 'Me("formula-help").addEventListener("click",'
    formula_help_end = ',Me("cite").addEventListener'
    start = bundle.index(formula_help_start)
    end = bundle.index(formula_help_end, start)
    bundle = replace(bundle, bundle[start:end], '''Me("formula-help").addEventListener("click",()=>toolkitDataFormulaCatalogue()),
    Me("formula-program").addEventListener("click",()=>toolkitDataProgramFormula().catch(error=>$r(error.message)))''')
    for old, new in (
        (r'(\$?[a-z_][a-z0-9_]*\$?\d*)|(<=|>=|<>|[+\-*/^%=<>&(),;:])|(#BEZUG!))/iy,Y2t=',
         r'(\$?[\p{L}_][\p{L}\d_.]*\$?\d*)|(<=|>=|<>|[+\-*/^%=<>&(),;:])|(#BEZUG!|#REF!|#DIV\/0!|#ZAHL!|#NUM!|#WERT!|#VALUE!|#NV|#N\/A|#NAME\?))/iuy,Y2t='),
        ('Vne={SUM:"SUM"', 'Vne={...toolkitDataFormulaAliases,SUM:"SUM"'),
        ('function LOe(t){let e=t.trim(),n=[];', 'function LOe(t){let e=toolkitDataFormulaDecimal(t.trim()),n=[];'),
        ('h[5]?n.push({kind:"invalidReference"})', 'h[5]?n.push(toolkitDataNormalizeError(h[5])==="#BEZUG!"?{kind:"invalidReference"}:{kind:"error",value:toolkitDataNormalizeError(h[5])})'),
        ('d.kind==="literal")return d;', 'd.kind==="literal"||d.kind==="error")return d;'),
        ('f.length&&o(),f.push(s());while(i()===";"||i()===",");',
         'f.length&&o(),f.push([")",";",","].includes(i())?{kind:"missing"}:s());while(i()===";"||i()===",");'),
        ('case"invalidReference":return bs("#BEZUG!");',
         'case"invalidReference":return bs("#BEZUG!");case"error":return bs(t.value);case"missing":return "";'),
        ('function NOe(t,e){if(!Qne(t))return null;let n=t.slice(1).trim(),r="";',
         'function NOe(t,e){if(!Qne(t))return null;let n=toolkitDataFormulaDecimal(t.slice(1).trim()),r="";'),
        (r'test(n.slice(i))?Vne[h]:', r'test(n.slice(i))?toolkitDataXlsxFunction(Vne[h]):'),
        ('(d?"#REF!":"")', '(d?toolkitDataXlsxError(d):"")'),
        ('"#WERT!":"#VALUE!","#NAME?":"#NAME?"}));', '"#WERT!":"#VALUE!","#NV":"#N/A","#NAME?":"#NAME?"}));'),
        ('function $2t({fn:t,args:e},n){', 'function $2t({fn:t,args:e},n){if(Object.hasOwn(toolkitDataFormulaNames,t))return toolkitDataEvaluate(t,e,n);'),
        ('let p=lg(LOe(h.slice(1)),(m,g,w)=>{let b=w?e?.(w):s;return b||bs("#BLATT!"),a(b,m,g)});',
         'const read=Object.assign((m,g,w)=>{let b=w?e?.(w):s;return b||bs("#BLATT!"),a(b,m,g)},{row:l,column:c});let p=lg(LOe(h.slice(1)),read);'),
        ('"chart-create","cite","freeze-top"', '"chart-create","cite","freeze-top","formula-program"'),
        ('["#data-formula-help","funktionen berechnung"]',
         '["#data-formula-help","funktionen berechnung"],["#data-formula-program","formel ausfüllen zeile spalte bereich"]'),

        ('var zOe={bar:', 'var zOe={...toolkitDataChartNames,bar:'),
        ('function fE(t,e){let n=Hh(t.range);', 'function fE(t,e){if(t.type==="scatter")return toolkitDataScatterData(t,e);let n=Hh(t.range);'),
        ('return a.length?t.type==="donut"&&', 'if(t.type==="radar"&&(o.length<3||o.length>16))return{message:"Wähle für ein Radardiagramm 3 bis 16 Kategorien."};return a.length?["donut","pie"].includes(t.type)&&'),
        ('ein Ringdiagramm eine', 'ein Kreis- oder Ringdiagramm eine'),
        ('function nwt(t,e,n,r,i,o,a){', 'function nwt(t,e,n,r,i,o,a,hole=true){'),
        ('t.arc(u,d,h*.59,v,f,!0),t.closePath()', '(hole?t.arc(u,d,h*.59,v,f,!0):t.lineTo(u,d)),t.closePath()'),
        ('function _8(t,e,n,r=null){let', 'function _8(t,e,n,r=null){if(["horizontal","stacked","percentStacked","scatter","radar"].includes(e.type))return toolkitDataPaintExtendedChart(t,e,fE(e,n),r);let'),
        ('e.type==="donut")return nwt(s,o,a[0].values,d,c,h,f)', '["donut","pie"].includes(e.type))return nwt(s,o,a[0].values,d,c,h,f,e.type==="donut")'),
        ('Me("chart-categories").checked=t.categories;let r=_8', 'Me("chart-categories").checked=t.categories,Me("chart-categories").closest("label").hidden=t.type==="scatter";let r=_8'),

        ('let i={barChart:"bar",lineChart:"line",areaChart:"area",doughnutChart:"donut",pieChart:"donut"}[n[0].localName];',
         'let i=toolkitDataXlsxChartType(n[0]);'),
        ('if(i==="donut"&&o.length!==1)return null;', 'if(["donut","pie"].includes(i)&&o.length!==1)return null;'),
        ('s=o.map(f=>a(f,"val")),l=s[0]', 's=o.map(f=>a(f,i==="scatter"?"yVal":"val")),l=s[0]'),
        ('let c=a(o[0],"cat");if(c&&', 'let c=a(o[0],i==="scatter"?"xVal":"cat");if(i==="scatter"&&(!c||!o.every(series=>{const x=a(series,"xVal");return x&&fc(x)===fc(c)})))return null;if(c&&'),
        ('let o={bar:"bar",line:"line",area:"area",points:"line",donut:"doughnut"}[t?.type]',
         'let o={bar:"bar",horizontal:"bar",stacked:"bar",percentStacked:"bar",line:"line",area:"area",points:"line",donut:"doughnut",pie:"pie",scatter:"scatter",radar:"radar"}[t?.type]'),
        ('s=a.top+Number(t.header),l=a.left+Number(t.categories);',
         's=a.top+Number(t.header),l=a.left+Number(o==="scatter"||t.categories);'),
        ('P=t.type==="points"?', 'P=t.type==="points"||o==="scatter"?'),
        ('<c:cat>${f}</c:cat>', '''${o==="scatter"?`<c:xVal><c:numRef><c:f>${u(a.left,s,a.bottom)}</c:f><c:numCache><c:formatCode>General</c:formatCode>${d(h(a.left,true))}</c:numCache></c:numRef></c:xVal>`:`<c:cat>${f}</c:cat>`}'''),
        ('<c:val><c:numRef><c:f>${u(j,s,a.bottom)}', '<c:${o==="scatter"?"yVal":"val"}><c:numRef><c:f>${u(j,s,a.bottom)}'),
        ('</c:val></c:ser>`),o==="doughnut")break', '</c:${o==="scatter"?"yVal":"val"}></c:ser>`),o==="doughnut"||o==="pie")break'),
        ('''let m=o+"Chart",g=o==="bar"?'<c:barDir val="col"/><c:grouping val="clustered"/>':o==="doughnut"?'<c:varyColors val="1"/>':'<c:grouping val="standard"/>',w=o==="doughnut"?'<c:holeSize val="58"/>':'<c:axId val="10"/><c:axId val="20"/>',''',
         '''let m=o+"Chart",pie=o==="doughnut"||o==="pie",horizontal=t.type==="horizontal",stacked=t.type==="stacked"||t.type==="percentStacked",g=o==="bar"?`<c:barDir val="${horizontal?"bar":"col"}"/><c:grouping val="${stacked?t.type:"clustered"}"/>`:pie?'<c:varyColors val="1"/>':o==="scatter"?'<c:scatterStyle val="marker"/>':o==="radar"?'<c:radarStyle val="marker"/>':'<c:grouping val="standard"/>',w=o==="doughnut"?'<c:holeSize val="58"/>':pie?"":(stacked?'<c:overlap val="100"/>':"")+'<c:axId val="10"/><c:axId val="20"/>','''),
        ('v=o==="doughnut"?"":b("catAx",10,20,"b")+b("valAx",20,10,"l")',
         'v=pie?"":b(o==="scatter"?"valAx":"catAx",10,20,horizontal?"l":"b")+b("valAx",20,10,horizontal?"b":"l")'),
    ):
        bundle = replace(bundle, old, new)
    return header, bundle
