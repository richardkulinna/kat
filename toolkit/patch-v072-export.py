"""Extend the existing export flow with locally encoded Motion files."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    js=(root/"toolkit-v072-export.js").read_text(encoding="utf-8")
    css=(root/"toolkit-v072-export.css").read_text(encoding="utf-8")

    def edit(old,new):
        nonlocal bundle
        if bundle.count(old)!=1:
            raise ValueError(f"Missing Motion export anchor {old[:80]}")
        bundle=bundle.replace(old,new,1)

    start='async function toolkitEncodeMotionVideo(project) {'
    edit(start,js+'\n'+start)
    edit('...mode==="export"&&Blt()&&!pY&&{webm:{label:"WebM-Video",type:"video/webm",write:()=>toolkitEncodeMotionVideo(structuredClone(e))}}',
         '...mode==="export"&&!pY&&toolkitMotionFormats72(e)')
    edit('function prn(){if(Blt()&&!pY)return Ynn("export","webm")}',
         'function prn(){if(!pY)return Ynn("export",Blt()?"webm":"gif")}')
    edit('kmotion:{label:"Motion-Projekt",type:"application/json",write:()=>VT(e)}',
         'kmotion:{label:"Motion-Projekt zum Weiterbearbeiten",type:"application/json",write:()=>VT(e)}')
    edit('new Blob(l,{type:"video/webm"})','new Blob(l,{type:e.split(";")[0]})')
    before=bundle.index('Blt()||D8(Ye("export-video"),')
    after=bundle.index('for(let o of["rectangle","ellipse","text"])',before)
    if bundle[before-1] != ",":
        raise ValueError("Unexpected export event binding")
    bundle=bundle[:before-1]+";"+bundle[after:]
    edit('{name: "format", label: "Format", value: preferred, options: formatOptions}',
         '{name: "format", label: "Format", value: preferred, options: formatOptions, ...workspace==="motion"&&{prepare:select=>toolkitMotionFormatHint72(select,formats)}}')
    header=header.replace('>Video als WebM</button>','>Video, GIF und Lottie…</button>',1)
    return header.replace('</head>','<style>'+css+'</style></head>',1),bundle
