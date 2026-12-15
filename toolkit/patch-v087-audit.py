"""Keep the hub rulers clear of editable content and inside the dialog."""
def apply(header,bundle):
    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError('Ruler anchor '+old[:60])
        bundle=bundle.replace(old,new)
    edit(' #layout86{position:fixed;', ''' #kt-hub70 #layout86{position:absolute}
 #kt-hub70 .b70-scroll{margin:14px 0 0 14px}
 #kt-hub70 .nt-body textarea,#kt-hub70 .kt-flow73 textarea[name=text]{inline-size:calc(100% - 14px)!important}
 #kt-hub70 label.kt-inset:is(.nt-body,:has(> textarea[name=text])) > span{transform:translateY(-.64rem) scale(.8)!important}
 #kt-hub70 label.kt-inset:is(.nt-body,:has(> textarea[name=text])) > textarea{margin-block-start:calc(14px + 1rem)!important;padding-block-start:.34rem!important}
 #layout86{position:fixed;''')
    edit('["data","text","references","notes","flow"].includes(area)?14:0','["data","text","references","boards","notes","flow"].includes(area)?14:0')
    edit('const sig=[area,left,top,w,h,dx,dy,z,', '''// Calculate grid offsets in viewport space, then position the overlay in dialog space.
   const origin=hub?.getBoundingClientRect();
   const localX=hub?left-origin.left-hub.clientLeft+hub.scrollLeft:left;
   const localY=hub?top-origin.top-hub.clientTop+hub.scrollTop:top;
   const bounds=hub&&v.closest(".kt-flow73,.kt-notes70")?.getBoundingClientRect();
   const clipPath=bounds?"inset("+Math.max(0,bounds.top-top)+"px 0 "+Math.max(0,top+h-bounds.bottom)+"px 0)":"none";
   const sig=[area,clipPath,localX,localY,w,h,dx,dy,z,''')
    edit('if(sig===signature)return;', 'if(sig===signature&&root.parentNode===(hub||document.body))return;')
    edit('Object.assign(root.style,{left:left+"px",top:top+"px",width:w+"px",height:h+"px"});','Object.assign(root.style,{clipPath,left:localX+"px",top:localY+"px",width:w+"px",height:h+"px"});')
    return header,bundle
