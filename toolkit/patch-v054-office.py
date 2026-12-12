"""Connect the Toolkit's editable Office dialogs to its native XML writers."""

from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new):
    matches = source.count(old)
    if matches != 1:
        raise ValueError(f"Expected one Office compatibility anchor, found {matches}: {old[:120]}")
    return source.replace(old, new)


def apply(header, bundle):
    marker = "async function i7e(t){"
    bundle = replace(bundle, marker, (ROOT / "toolkit-v054-office.js").read_text() + "\n" + marker)
    anchors = (
        ('title:S,cells:b,formats:v,formulaCache:k,date1904:u,workbookSheet:S,',
         'title:S,cells:b,formats:v,formulaCache:k,validations:toolkitOfficeReadValidations(w),date1904:u,workbookSheet:S,'),
        ('workbookHidden:t.workbookHidden,date1904:t.date1904===!0,selected:',
         'workbookHidden:t.workbookHidden,validations:t.validations??[],date1904:t.date1904===!0,selected:'),
        ('...t.date1904&&{date1904:!0},...t.formats?.size',
         '...t.date1904&&{date1904:!0},...t.validations?.length&&{validations:t.validations},...t.formats?.size'),
        ('e.workbookHidden:void 0,date1904:e.date1904===!0,title:FV(e.title)',
         'e.workbookHidden:void 0,validations:toolkitOfficeValidations(e.validations),date1904:e.date1904===!0,title:FV(e.title)'),
        ('</sheetData>\n    ${o?', '</sheetData>\n    ${toolkitOfficeWriteValidations(t.validations)}\n    ${o?'),
        ('p="";d>=14&&d<=17',
         'p="",elapsed=toolkitOfficeElapsedFormat(d,h);elapsed?p=elapsed:d>=14&&d<=17'),
        ('["percent","decimal","date","datetime","time","EUR","GBP","USD"].includes(t?.number)',
         '["percent","decimal","date","datetime","time","elapsedMinutes","elapsedSeconds","EUR","GBP","USD"].includes(t?.number)'),
        ('function V8(t,e,n){if(typeof t!="number"||!e?.number)return null;',
         'function V8(t,e,n){if(typeof t!="number"||!e?.number)return null;if(e.number==="elapsedMinutes"||e.number==="elapsedSeconds")return toolkitOfficeDisplayElapsed(t,e.number);'),
        ('datetime:"dd.mm.yyyy hh:mm:ss",time:"hh:mm:ss"},l=',
         'datetime:"dd.mm.yyyy hh:mm:ss",time:"hh:mm:ss",elapsedMinutes:"[h]:mm",elapsedSeconds:"[h]:mm:ss"},l='),
        ('g=0,w=!ma(),b=a*96/25.4',
         'g=0,officePictures=[],w=!ma(),b=a*96/25.4'),
        ('return kge.toBlob(B);function z(W)',
         'return toolkitOfficeWriteWordPictures(await kge.toBlob(B),officePictures);function z(W)'),
        ('let J=await set(W.attrs,c,i&&!W.attrs.icon?mo(i,a*96/25.4,s*96/25.4):0)',
         'let J=await set(W.attrs,c,i&&!W.attrs.icon?mo(i,a*96/25.4,s*96/25.4):0,officePictures)'),
        ('async function set(t,e,n){',
         'async function set(t,e,n,officePictures){'),
        ('if(t.frameShape||t.imageFit==="cover")l=rb(r,i,o,t.frameShape,t.frameRadius??n),c="png";',
         'let nativePicture=officePictures&&toolkitOfficePictureGeometry(t.frameShape,t.frameRadius??n,i,o,r,!!t.frameShape||t.imageFit==="cover"),pictureName=t.alt||"Bild";if(nativePicture){pictureName="Kulinna-Office-Picture-"+officePictures.length;officePictures.push({geometry:nativePicture,alt:t.alt||"Bild"})}if(t.frameShape||t.imageFit==="cover")l=nativePicture?l:rb(r,i,o,t.frameShape,t.frameRadius??n),c=nativePicture?c:"png";'),
        ('n&&(f.beginPath(),f.roundRect(0,0,i,o,Math.min(n,i/2,o/2)),f.clip())',
         'n&&!nativePicture&&(f.beginPath(),f.roundRect(0,0,i,o,Math.min(n,i/2,o/2)),f.clip())'),
        ('else if(n>0)l=QO(r,i,o,n),c="png";else if(a||c==="webp")',
         'else if(n>0&&!nativePicture)l=QO(r,i,o,n),c="png";if(a||!["png","jpeg","jpg","gif","bmp"].includes(c))'),
        ('description:t.alt||"",name:t.alt||"Bild"}}}',
         'description:t.alt||"",name:pictureName}}}'),
        ('h&&o[s].setAttribute("alt",h)}),IGt(n.content)',
         'h&&o[s].setAttribute("alt",h);toolkitOfficeReadWordPicture(a,o[s],u,d)}),toolkitOfficeWordReadCells(e,n.content),IGt(n.content)'),
        ('"data-frame-shape","data-image-fit","data-image-wrap"',
         '"data-frame-shape","data-frame-radius","data-kulinna-cell","data-image-fit","data-image-wrap"'),
        ('frameRadius:{default:null,rendered:!1}',
         'frameRadius:{default:null,parseHTML:t=>t.hasAttribute("data-frame-radius")?Math.min(96,Math.max(0,Number(t.getAttribute("data-frame-radius"))||0)):null,renderHTML:({frameRadius:t})=>t?{"data-frame-radius":t}:{}}'),
        ('let re=await L(ne.content??[]);_.push(new lW({columnSpan:',
         'let cellColor=toolkitOfficeColor(ne.attrs?.kulinnaCell?.text),re=await L(ne.content??[],{cellColor});_.push(new lW({columnSpan:'),
        ('fill:(r.tableFill||"#ebf0f7").slice(1)}},children:re.length',
         'fill:(r.tableFill||"#ebf0f7").slice(1)}},...toolkitOfficeWordCell(ne.attrs?.kulinnaCell),children:re.length'),
        ('toolkitWriterFormatColor(n,"quote",r.color).slice(1):undefined),writerTocTargets',
         'toolkitWriterFormatColor(n,"quote",r.color).slice(1):le.cellColor?.slice(1)),writerTocTargets'),
        ('async function yFe(t,e){if(!e.some(o=>Object.hasOwn(lV,o.motion.transition)||o.objects.some(a=>a.type==="table")))return t;',
         'async function yFe(t,e,officePictures){if(!officePictures.some(slide=>slide.some(Boolean))&&!e.some(o=>Object.hasOwn(lV,o.motion.transition)||o.objects.some(a=>a.type==="table")))return t;'),
        ('if(!l&&!c.length)return;let u=`ppt/slides/slide',
         'if(!l&&!c.length&&!officePictures[s]?.some(Boolean))return;let u=`ppt/slides/slide'),
        ('if(c.forEach((f,p)=>h[p]?.setAttribute("firstRow",f.header===!1?"0":"1")),l){',
         '''const pictures=d.getElementsByTagNameNS(efe,"pic");
        officePictures[s]?.forEach((geometry,index)=>toolkitOfficeApplyPicture(pictures[index],geometry));
        if(c.forEach((table,index)=>{
          const properties=h[index];
          if(!properties)return;
          properties.setAttribute("firstRow",table.header===!1?"0":"1");
          if(typeof toolkitPresentTableCell!=="function")return;
          s0(properties.parentElement,"tr").forEach((row,r)=>s0(row,"tc").forEach((cell,c)=>
            toolkitOfficeSetPptCell(cell,toolkitPresentTableCell(table,r,c))));
        }),l){'''),
        ('u=r/ww[t.aspect]/72;for(let[d,h]of t.slides.entries()){let f=n.addSlide();',
         'u=r/ww[t.aspect]/72,officePictures=[];for(let[d,h]of t.slides.entries()){let f=n.addSlide(),pictures=officePictures[d]=[];'),
        ('valign:"top",margin:0,breakLine:!1,rotate:g.rotation',
         'valign:"top",margin:0,lineSpacing:A*1.18,breakLine:!1,rotate:g.rotation'),
        ('f.addImage({data:H,x:w.x+(w.w-B)/2',
         'let geometry=g.type==="image"&&!g.presentationInk&&toolkitOfficePictureGeometry(g.frameShape,g.radius,B*r/ww[t.aspect],z*i/WO,M,!!I);pictures.push(geometry);f.addImage({data:geometry?T:H,x:w.x+(w.w-B)/2'),
        ('g.placeholder&&{objectName:"Kulinna-Bildplatzhalter"},altText:',
         'b&&{objectName:b},...g.placeholder&&{objectName:"Kulinna-Bildplatzhalter"},altText:'),
        ('return yFe(await n.write({outputType:"blob"}),t.slides)',
         'return yFe(await n.write({outputType:"blob"}),t.slides,officePictures)'),
        ('H.push(Ss({type:ot,...G,fill:se,stroke:pe},u))',
         'H.push(Ss({type:ot,...G,fill:se,stroke:pe,radius:toolkitOfficeReadRadius(gn(q,"prstGeom"),G.w,G.h)},u))'),
        ('alt:$n(gn(X,"cNvPr"),"descr"),...G},u))',
         'alt:$n(gn(X,"cNvPr"),"descr"),...G,...toolkitOfficeReadPicture(X,G.w,G.h)},u))'),
        ('header:["1","true"].includes(fe),...G,size:16,fill:se,stroke:pe}',
         'header:["1","true"].includes(fe),...G,size:16,fill:se,stroke:pe,tableCells:toolkitOfficeReadPptCells(gn(X,"tbl"),I)}'),
        ('a=_4(Ua(i,"fills"),"fill"),s=new Map(_4(Ua(i,"numFmts")',
         'a=_4(Ua(i,"fills"),"fill"),borders=_4(Ua(i,"borders"),"border"),s=new Map(_4(Ua(i,"numFmts")'),
        ('align:Ua(l,"alignment")?.getAttribute("horizontal")};return sre(g)',
         'align:Ua(l,"alignment")?.getAttribute("horizontal"),borders:toolkitOfficeReadExcelBorders(borders[+l.getAttribute("borderId")],r)};return sre(g)'),
        ('function sre(t={}){let e={};',
         'function sre(t={}){let borders=toolkitOfficeBorders(t?.borders),e=borders?{borders}:{};'),
        ('e.align&&(t.style.textAlign=e.align))}function kwt',
         'e.align&&(t.style.textAlign=e.align),toolkitOfficeDataBorders(t,e))}function kwt'),
        ("""i=HZ(),a=HZ(['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'])""",
         """i=HZ(),borders=HZ(['<border><left/><right/><top/><bottom/><diagonal/></border>']),a=HZ(['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'])"""),
        ('A=y?i.add(y)+164:0;return v||k||A||p?a.add(`<xf numFmtId="${A}" fontId="${v}" fillId="${k}" borderId="0" xfId="0"',
         'A=y?i.add(y)+164:0,border=toolkitOfficeWriteExcelBorder(c?.borders),borderId=border?borders.add(border):0;return v||k||A||p||borderId?a.add(`<xf numFmtId="${A}" fontId="${v}" fillId="${k}" borderId="${borderId}" xfId="0"${borderId?\' applyBorder="1"\':""}'),
        ('<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>\n        <cellStyleXfs',
         '<borders count="${borders.values.length}">${borders.values.join("")}</borders>\n        <cellStyleXfs'),
        ('m=r.id(t.formats.get(d),a),g=`r="${p}"',
         'm=r.id(toolkitOfficeDataCell(t,h,f,t.formats.get(d)),a),g=`r="${p}"'),
        ('s=new Set([...t.cells.keys(),...t.formats.keys()]),l=new Map;for(let d',
         's=toolkitOfficeDataCells(t),l=new Map;for(let d'),
        ('<sheetFormatPr defaultRowHeight="${Math.max(15,(a?.size??11)+5)}"/>',
         '<sheetFormatPr defaultColWidth="15.14" defaultRowHeight="${Math.round(Math.max(27,(a?.size??11)*96/72+10))*.75}"/>'),
        ('function _tn(t,e,n,r){let o=',
         'function _tn(t,e,n,r,profile){let colors=toolkitOfficeChartPalette(profile),o='),
        ('P=t.type==="points"||o==="scatter"?\'<c:spPr><a:ln><a:noFill/></a:ln></c:spPr><c:marker><c:symbol val="circle"/></c:marker>\':"";',
         'P=toolkitOfficeChartSeries(colors,t.type,o,T,O.length);'),
        ('k=_tn(p.chart,g,m,v);',
         'k=_tn(p.chart,g,m,v,p.standard);'),
        ('if(!/\\.(?:xml|rels)$/iu.test(f.name))return!1;if(e+=f.originalSize',
         'if(!/\\.(?:xml|rels)$/iu.test(f.name)&&!/^xl\\/media\\/[^/]+\\.(?:png|jpe?g|gif)$/iu.test(f.name))return!1;if(e+=f.originalSize'),
        ('chart:Awt(r,g.path,w,S,d),frozenTop:',
         'chart:Awt(r,g.path,w,S,d),media:toolkitOfficeXlsxImages(n,r,g.path,w),frozenTop:'),
        ('function est(t,e,n){let r=ztn()',
         'async function est(t,e,n){let r=ztn()'),
        ('k=_tn(p.chart,g,m,v,p.standard);k&&(Object.assign(s,k),l.push(GB(`xl/charts/chart${m}.xml`,"drawingml.chart"),GB(`xl/drawings/drawing${m}.xml`,"drawing")))',
         'chart=_tn(p.chart,g,m,v,p.standard),k=await toolkitOfficeXlsxDrawings(chart,p,m);k&&(Object.assign(s,k),l.push(GB(`xl/drawings/drawing${m}.xml`,"drawing")),chart&&l.push(GB(`xl/charts/chart${m}.xml`,"drawingml.chart")))'),
        ('${GB("xl/workbook.xml","spreadsheetml.sheet.main")}${GB("xl/styles.xml"',
         '<Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/>\n      ${GB("xl/workbook.xml","spreadsheetml.sheet.main")}${GB("xl/styles.xml"'),
        ('map(([f,p])=>[f,op(Ftn+p)])),{level:4})',
         'map(([f,p])=>[f,typeof p==="string"?op(Ftn+p):p])),{level:4})'),
        ('label:"Excel-Arbeitsmappe",type:Dye,write:()=>{let e=t.workbookId',
         'label:"Excel-Arbeitsmappe",type:Dye,write:async()=>{let e=t.workbookId'),
        ('new Blob([est(e,t,Hc)],{type:Dye})',
         'new Blob([await est(e,t,Hc)],{type:Dye})'),
    )
    for old, new in anchors:
        bundle = replace(bundle, old, new)
    return header, bundle
