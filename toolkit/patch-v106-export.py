"""Non-blocking package verification. Preserve both the archive and the existing import API."""
from pathlib import Path

def apply(header,bundle):
    a=bundle.index("async function sums97(parts){")
    b=bundle.index("const toolkitProjectFiles = (() => {",a)
    bundle=bundle[:a]+Path(__file__).with_name("export106.js").read_text()+bundle[b:]
    anchor='if(metadata.paths97)metadata={...metadata,sums97:await sums97(payload)};'
    assert bundle.count(anchor)==1
    bundle=bundle.replace(anchor,'''if(metadata.paths97){
      const hashes=await sums97(payload,Boolean(review97));
      if(!hashes)return null;
      metadata={...metadata,sums97:hashes};
    }''')
    # Chromium can create a Blob handle before reserving its storage. Verify
    # that the completed package really exists before offering a download.
    anchor='return new File([header, bytes, ...payload], `${title}.kproject`, {type: archiveType});'
    assert bundle.count(anchor)==1
    bundle=bundle.replace(anchor,'''const output106=new File([header, bytes, ...payload], `${title}.kproject`, {type: archiveType});
    try{
      const end=output106.size;
      const probes=await Promise.all([output106.slice(0,headerSize).arrayBuffer(),output106.slice(end-1,end).arrayBuffer()]);
      if(probes[0].byteLength!==headerSize||probes[1].byteLength!==1)throw new Error();
    }catch{throw new Error("Projektpaket nicht lesbar. Prüfe den freien Speicherplatz und die Quelldateien. Das Original bleibt erhalten.")}
    return output106;''')
    return header.replace('</head>','''<style>
body>.export106 {position:fixed;inset:auto max(1rem,3 * var(--x)) max(3rem,6 * var(--x)) auto;
  box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:calc(2 * var(--x));
  padding:max(.85rem,2 * var(--x));max-width:92vw;flex-wrap:wrap;z-index:2147483600;
  font:500 .9rem/1.35 Inter,system-ui,sans-serif;background:rgb(18 21 32 / 70%);backdrop-filter:blur(24px);
  color:#f8fafb;border-radius:var(--x);box-shadow:var(--lift103)}
body>.export106 div {display:grid;gap:var(--x);min-width:min(13rem,65vw);font-variant-numeric:tabular-nums}
body>.export106 span {font-size:.84rem}
body>.export106 progress {width:100%;height:.38rem;accent-color:#ff66b1}
body>.export106 button {display:inline-flex;align-items:center;gap:var(--x);padding:.55rem .7rem;
  color:inherit;background:transparent;border:1px solid #fff5;border-radius:var(--x)}
body>.export106 button svg {width:1rem;height:1rem}
body>.export106 button:is(:hover,:focus-visible) {background:#ffffff18}
</style></head>''',1),bundle
