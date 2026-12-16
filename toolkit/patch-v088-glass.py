"""One glass layer per menu and shared document-space ruler intervals."""
STYLE = """
@media screen and (forced-colors:none) and (prefers-reduced-transparency:no-preference) {
 html:root[data-theme] body :is(#kt-all-apps,#folder-menu86,.toolkit-context-menu,.workspace-menu,.studio-popover,.present-ribbon-popup,.home-create-grid,[role=menu],[role=listbox]:not(select),.toolkit-view-popover,#overview-template-menu,#writer-tex-slash-menu,#grid86){
   background:color-mix(in srgb,var(--toolkit-overlay-tint,Canvas) 70%,transparent)!important;
   backdrop-filter:blur(24px) saturate(135%)!important;
 }
 html:root[data-theme] body :is(#kt-all-apps,#folder-menu86,.toolkit-context-menu,.workspace-menu,.studio-popover,.present-ribbon-popup,.home-create-grid,[role=menu],[role=listbox]:not(select),.toolkit-view-popover,#overview-template-menu,#writer-tex-slash-menu)
 :is([role=group],ul,li,button:not([data-color],.swatch,[style*="background"]),[role=menuitem],[role=option]){
   background-color:transparent!important;box-shadow:none!important;backdrop-filter:none!important;
 }
 html:root[data-theme] body :is(#kt-all-apps,#folder-menu86,.toolkit-context-menu,.workspace-menu,.studio-popover,.present-ribbon-popup,.home-create-grid,[role=menu],[role=listbox]:not(select),.toolkit-view-popover,#overview-template-menu,#writer-tex-slash-menu)
 :is(button,[role=menuitem],[role=option]):is(:enabled:hover,:focus-visible,[aria-selected=true],[aria-current=true],[aria-checked=true]){
   outline:1px solid currentColor!important;outline-offset:-2px;
 }
 html:root[data-theme] body #kt-all-apps button{background:transparent!important}
 html:root[data-theme] body #kt-all-apps button>:is(img,svg){opacity:.7!important}
}
html:root body #kt-all-apps button>:is(img,svg){
 flex:0 0 25px!important;width:25px!important;height:25px!important;object-fit:contain;
}
html:root body .slide-ruler-y span{writing-mode:vertical-rl;right:2px}
html:root body .slide-ruler span{font-size:10px;font-weight:500;line-height:1}
"""

def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError("088 scale anchor: "+old[:60])
        bundle=bundle.replace(old,new)
    edit(' #writer-ruler{visibility:hidden}',STYLE+' #writer-ruler{visibility:hidden}')
    edit(' #data-scroll,.refs-records,#text-workspace .cm-scroller,.kt-notes70 .nt-body textarea,.kt-flow73 textarea[name=text]{',' #data-scroll{')
    edit(' #kt-hub70 .nt-body textarea,#kt-hub70 .kt-flow73 textarea[name=text]{inline-size:calc(100% - 14px)!important}', '')
    edit('margin-block-start:calc(14px + 1rem)!important;padding-block-start:.34rem!important','margin-block-start:1rem!important;padding-block-start:.34rem!important')
    edit('   invoice:[".invoice-editorial-paper-scroll",".invoice-editorial-paper"],\n   text:["#text-workspace .cm-scroller",".cm-content"],\n   references:[".refs-records"],\n   boards:[".b70-scroll",".b70-plane"],\n   notes:[".nt-body textarea"],flow:[\'.kt-flow73 [name="text"]\']','   boards:[".b70-scroll",".b70-plane"]')
    edit('["data","text","references","boards","notes","flow"].includes(area)?14:0','["data","boards"].includes(area)?14:0')
    edit('let p=def[1]?v.querySelector(def[1]):v;', 'let p=area==="writer"?v.querySelector(".writer-paper:not([hidden])"):v.querySelector(def[1]);')
    edit('area==="invoice"?b.width/595.28:area==="writer"||area==="boards"?b.width/p.offsetWidth:zoom(area);','area==="writer"?parseFloat(p.style.getPropertyValue("--writer-zoom")):area==="boards"?b.width/p.offsetWidth:zoom(area);')
    edit('const unit=[1,2,5,10,20,50,100,200,500,1000,2000,5000].find(u=>u*z>=48)||10000;', '''const unit=interval88(z,Math.max(Math.abs(offset),Math.abs(w-offset))/z);
   canvas.dataset.interval=String(unit);''')
    edit('const layout86=(()=>{','''function interval88(zoom,extent){
   const minimum=extent>=10000?39:extent>=1000?30:24;
   const target=minimum/Math.max(.001,zoom||1);
   const factor=10**Math.floor(Math.log10(target));
   return Math.max(1,Math.ceil(factor*([1,2,2.5,3,4,5,6,8,10].find(n=>n*factor>=target)||10)));
 }
 const layout86=(()=>{''')
    edit('[10,20,50,100,200,500,1e3,2e3].find(s=>s*n>=64)??4e3','interval88(n,e)')
    edit('for(let l=100;l<a;l+=100){let c=document.createElement("span");c.textContent=l,c.style[o==="x"?"left":"top"]=l/a*100+"%",s.append(c)}i.append(s)}t.append(i)}function KEt()', '''s.dataset.extent=String(a);i.append(s)}t.append(i);queueMicrotask(()=>layout86.queue())}function KEt()''')
    edit('return {snap,enabled,zoom};','return {snap,enabled,zoom,queue};')
    edit('   if(!v||(!hub&&document.body.hasAttribute("data-overview"))', '''   if(area==="slides"&&!hub){
     const surface=document.querySelector(".slide-ruler-x")?.parentElement;
     if(surface){
       if(view!==surface){resize.disconnect();resize.observe(surface);view=surface}
       const bounds=surface.getBoundingClientRect();
       for(const axis of surface.querySelectorAll(".slide-ruler")){
         const horizontal=axis.classList.contains("slide-ruler-x"), extent=Number(axis.dataset.extent);
         const axisSize=horizontal?bounds.width:bounds.height;
         if(!axisSize||!extent)continue;
         const interval=interval88(axisSize/extent,extent);
         if(axis.dataset.interval===String(interval))continue;
         axis.dataset.interval=String(interval);
         const marks=document.createDocumentFragment();
         for(let at=interval;at<extent;at+=interval){
           const mark=document.createElement("span");
           mark.textContent=String(at);mark.style[horizontal?"left":"top"]=at/extent*100+"%";marks.append(mark);
         }
         axis.replaceChildren(marks);
       }
     }
   }
   if(!v||(!hub&&document.body.hasAttribute("data-overview"))''')
    return header,bundle
