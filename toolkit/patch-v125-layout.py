"""Design. Preview grouped transforms, keep artwork in frame, stop large exports."""
from pathlib import Path


def apply(header,bundle):
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:
            raise ValueError(f"Design 125 hook {key!r}")
        bundle=bundle.replace(key,replacement,1)

    script=Path(__file__).with_name('design125.js').read_text(encoding="utf-8")
    anchor="function Hst(t){if(!ss||ss.id!==t.pointerId||ss.session!==Re)return;"
    edit(anchor,script+'\n'+anchor)
    edit('for(const {layer:base,values:target} of ss.next){',
         'if(!transform125(ss,ti,o,r,c))for(const {layer:base,values:target} of ss.next){')
    edit('function Jst(){let t=Tt("design-layer-list"),','function Jst(){inspect125();let t=Tt("design-layer-list"),')
    header=header.replace('</head>','''<style>
      #design-layer-list [data-clip125] .design-layer-name small {
        display:block;font-size:11px;font-weight:600;line-height:1.15;
        color:light-dark(#a0004f,#ff99c1);text-overflow:ellipsis;overflow:hidden;
      }
      #design-layer-list [data-clip125][aria-pressed=true] small {color:inherit}
      #design-layer-list .design-layer:has([data-clip125]) {min-height:44px}
      #focal113 [data-fit125] {display:flex;align-items:center;gap:var(--x);font-size:13px}
    </style></head>''',1)
    start=bundle.index('async function eH(t,e){let n=new Blob([B2(t,e)]')
    end=bundle.index('finally{URL.revokeObjectURL(r)}}',start)+len('finally{URL.revokeObjectURL(r)}}')
    edit(bundle[start:end],'async function eH(t,e){return raster125(t,e)}')
    edit('preflight113:()=>checkText113(n),write:()=>eH(n)',
         'preflight113:()=>checkText113(n),write:(_,signal)=>eH(n,{signal})')

    # Keep the original crop as default. Fit applies one uniform scale to the
    # whole scene. The chosen focal point keeps its fractional output position.
    edit('const focal113={shared:{x:raw.shared.x,y:raw.shared.y}};',
         'const focal113={shared:{x:raw.shared.x,y:raw.shared.y},...raw.fit125===true&&{fit125:true}};')
    edit('function crop113(board,format,point){','''function crop113(board,format,point,fit=false){
      if(fit){
        const scale=Math.max(board.width/format.width,board.height/format.height);
        const width=scale*format.width,height=scale*format.height;
        return {width,height,x:(board.width-width)*point.x,y:(board.height-height)*point.y};
      }''')
    edit('<div data-scope>\n          <button data-select="shared"',
         '''<label data-fit125><input type="checkbox"> Ganzes Layout mit Abständen einpassen</label>
        <div data-scope>
          <button data-select="shared"''')
    edit('<button data-discard hidden>Verwerfen</button><button data-keep hidden>Weiterbearbeiten</button>',
         '''<button data-cancel125 hidden>Export abbrechen</button>
      <button data-discard hidden>Verwerfen</button><button data-keep hidden>Weiterbearbeiten</button>''')
    edit('const selected=key=>state[key]||state.shared;', '''const selected=key=>state[key]||state.shared;
      const fit=find("[data-fit125] input"),cancel125=find("[data-cancel125]");
      fit.checked=!!state.fit125;
      let job125;
      cancel125.onclick=()=>job125?.abort();
      fit.onchange=()=>{
        if(fit.checked)state.fit125=true;else delete state.fit125;
        message(fit.checked?"Die Mitte bleibt im selben Verhältnis zum Rand.":"Der Ausschnitt füllt das Ausgabeformat.");
        render();
      };''')
    edit('frame.hidden=mode==="shared";','frame.hidden=mode==="shared"||!!state.fit125;')
    edit('crop113(board,f,selected(f.id))','crop113(board,f,selected(f.id),state.fit125)')
    edit('ctx.clearRect(0,0,out.width,out.height);\n      const sx=canvas.width/board.width',
         '''ctx.clearRect(0,0,out.width,out.height);
      if(state.fit125&&!board.transparent){ctx.fillStyle=board.background;ctx.fillRect(0,0,out.width,out.height)}
      const sx=canvas.width/board.width''')
    edit('const rect=crop113(board,format,selected(format.id));',
         '''const fitting=!!state.fit125,rect=crop113(board,format,selected(format.id),fitting);''')
    edit('layers:board.layers.map(layer=>({...layer,x:layer.x-rect.x,y:layer.y-rect.y}))};',
         '''layers:board.layers.map(layer=>({...layer,x:layer.x-rect.x,y:layer.y-rect.y})),
         ...fitting&&{clip125:{x:-rect.x,y:-rect.y,width:board.width,height:board.height}}};''')
    edit('if(!await checkText113(page)||!modal.open)return;', '''if(!await checkText113(fitting?board:page)||!modal.open)return;
      job125=new AbortController();
      cancel125.hidden=false;
      message(format.label+" wird vorbereitet …");''')
    edit('const result=png?await eH(output,{focalPage113:page}):B2(output,{focalPage113:page});',
         'const result=png?await eH(output,{focalPage113:page,signal:job125.signal}):B2(output,{focalPage113:page});')
    edit('}catch{message("Die Ausgabe ist fehlgeschlagen. Prüfe die eingebetteten Bilder.")}\n    finally{busy=false;',
         '''}catch{message(job125?.signal.aborted?"Export abgebrochen.":"Die Ausgabe ist fehlgeschlagen. Prüfe die eingebetteten Bilder.")}
    finally{job125=null;cancel125.hidden=true;busy=false;''')
    edit('modal.addEventListener("close",()=>{modal.remove();trigger.focus({preventScroll:true})},{once:true});\n  find("[data-body]").hidden=true;',
         '''modal.addEventListener("close",()=>{job125?.abort();modal.remove();trigger.focus({preventScroll:true})},{once:true});
  find("[data-body]").hidden=true;''')
    edit('if(focalPage113){\n        const scale=yr("g",', '''if(focalPage113){
        if(focalPage113.clip125){
          const boundary=yr("clipPath",{id:"focal-board125"});
          boundary.append(yr("rect",focalPage113.clip125));
          const content=yr("g",{"clip-path":"url(#focal-board125)"});
          content.append(...r.children);
          if(!t.transparent)r.append(yr("rect",{x:0,y:0,width:focalPage113.width,height:focalPage113.height,fill:t.background}));
          r.append(boundary,content);
        }
        const scale=yr("g",''')
    return header,bundle
