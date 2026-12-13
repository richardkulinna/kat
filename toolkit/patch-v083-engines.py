"""Install offline renderer factories before the first workspace initialization."""
from pathlib import Path


def apply(header,bundle):
    compiled=(Path(__file__).parent / "src/engines/embedded.js").read_text(encoding="utf-8")
    anchor="const toolkitSaveCommands = new Map();"
    if bundle.count(anchor)!=1:
        raise ValueError("Missing renderer installation point")
    bundle=bundle.replace(anchor,compiled+"\n"+anchor)
    first=bundle.index('function $z(t,e){let n=yr("g",{transform:zT(t)')
    end=bundle.index('function P3t(t){',first)
    if end-first>800 or 'ktDesignAppearance(t,j3t(t))' not in bundle[first:end]:
        raise ValueError("Design layer rendering contract changed")
    bundle=bundle[:first]+'''function $z(t,e){
      return ToolkitRender83.design().layer(t,e,yr,zT(t),ktDesignAppearance(t,j3t(t)));
    }
    function HT(t,e,n=!1){return ToolkitRender83.design().paint(t,e,n,yr,$z)}
    '''+bundle[end:]
    return header,bundle
