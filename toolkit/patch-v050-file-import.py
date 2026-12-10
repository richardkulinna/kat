"""Match References files by content and route external drops and file transfers."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new):
        nonlocal bundle
        if bundle.count(old) != 1:
            raise ValueError(f'File import anchor differs: {old[:120]}')
        bundle = bundle.replace(old, new, 1)

    start = bundle.index("function k2t(")
    end = bundle.index("Ri();var tE=", start)
    bundle = bundle[:start] + bundle[end:]
    module = (ROOT / "toolkit-v050-file-import.js").read_text(encoding="utf-8")
    patch("function _s(t={}){", module + "\nfunction _s(t={}){")
    patch("collection:vg(t.collection).slice(0,180),tags:",
          "fileIdentities:toolkitReferenceFileIdentities(t.fileIdentities),collection:vg(t.collection).slice(0,180),tags:")
    patch('async function dl(t,e){await Ll();let n=ou.get(t.id),',
          '''async function dl(t,e){await Ll();
    if(e instanceof Blob){
      const fingerprint=await toolkitReferenceFileHash(e);
      if(fingerprint)t={...t,fileIdentities:toolkitReferenceFileIdentities([fingerprint],t.fileIdentities)};
    }
    let n=ou.get(t.id),''')
    patch('h=t.imageIdentity||e.imageIdentity;return!r&&h===t.imageIdentity',
          '''h=t.imageIdentity||e.imageIdentity;
    const identities=toolkitReferenceFileIdentities(t.fileIdentities,e.fileIdentities);
    const newIdentity=identities.some(item=>!toolkitReferenceFileMatches(t.fileIdentities,item));
    return!newIdentity&&!r&&h===t.imageIdentity''')
    patch('annotations:[...t.annotations,...s],attachment:r?e.attachment:t.attachment}',
          'annotations:[...t.annotations,...s],fileIdentities:identities,attachment:r?e.attachment:t.attachment}')
    anchor = 'if(["bib","bibtex","ris","json","kulinnarefs","kref"].includes(n))return Vq((await oh(t)).text,n,e);if(t.type==="application/pdf"||n==="pdf")'
    patch(anchor, '''if(["bib","bibtex","ris","json","kulinnarefs","kref"].includes(n))return Vq((await oh(t)).text,n,e);
    const identity=await toolkitReferenceFileHash(t);
    const exact=await toolkitReferenceSourceForFile(t,identity);
    const pdf=t.type==="application/pdf"||n==="pdf";
    if(exact!==null){
      const reused=await toolkitReferenceReuseFile(exact,t,identity,pdf);
      if(reused)return reused;
    }
    if(pdf)''')
    patch('return{...await aoe(_s({...r,collection:e}),i),lookupState:r.lookupState}',
          'return{...await aoe(_s({...r,fileIdentities:[identity],collection:e}),i),lookupState:r.lookupState}')
    patch('let d=JSON.parse(t);if(d?.format!=="kulinna-references"||d.version!==1||!Array.isArray(d.sources))',
          '''let d=JSON.parse(t);
    // Standalone .kref files from earlier document actions contained one raw record.
    if(d?.csl?.title&&!d.format)d={format:"kulinna-references",version:1,sources:[{item:d}]};
    if(d?.format!=="kulinna-references"||d.version!==1||!Array.isArray(d.sources))''')
    patch('for(let{item:d,pdf:h}of i){if(!d.csl.title||s.has(d.id))',
          '''for(let{item:d,pdf:h}of i){
    if(h)d.fileIdentities=toolkitReferenceFileIdentities([await toolkitReferenceFileHash(h)],d.fileIdentities);
    if(!d.csl.title||s.has(d.id))''')
    patch('r.push({item:i,...o&&{pdf:await wkt(o)}})', 'r.push(await toolkitReferencePackage(i,o,true))')
    patch('''if (workspace === "references" && data?.source) return new File([JSON.stringify(data.source, null, 2)],
    P8(title, "kref"), {type: "application/json"});''',
          '''if (workspace === "references" && data?.source) {
    const source = await toolkitReferencePackage(data.source,data.attachment,true);
    return new File([JSON.stringify({format:"kulinna-references",version:1,sources:[source]})],
      P8(title,"kref"), {type:"application/json"});
  }''')
    patch('let r=0,i=0,o=0,a,s=[],l=t.length?t:[e];for(let[c,u]of l.entries())',
          'let r=0,i=0,o=0,a,s=[],l=t.length?t:[e],matched=0;for(let[c,u]of l.entries())')
    patch('r+=d.added,i+=d.restored,o+=d.ignored,a||=d.first,d.lookupState',
          'r+=d.added,i+=d.restored,o+=d.ignored,matched+=d.matched??0,a||=d.first,d.lookupState')
    patch('''+(i?" "+i+" erg\\xE4nzt.":"")+(s.length?" "+s.join(" "):""))''',
          '''+(i?" "+i+" ergänzt.":"")+(matched?" "+matched+" bereits verknüpft.":"")+(s.length?" "+s.join(" "):""))''')
    patch('["refs-pdf-download","refs-pdf-remove","refs-pdf-edit"]',
          '["refs-pdf-download","refs-pdf-save-association","refs-pdf-remove","refs-pdf-edit"]')
    patch('n("refs-pdf-edit",Ctn),n("refs-pdf-download",',
          'n("refs-pdf-edit",Ctn),n("refs-pdf-save-association",()=>toolkitReferenceSaveAssociation().catch(error=>Pr(error.message))),n("refs-pdf-download",')
    button = '<button type="button" id="refs-pdf-download" data-ui-icon="download" disabled>PDF herunterladen</button>'
    if header.count(button) != 1:
        raise ValueError("References attachment toolbar anchor differs.")
    header = header.replace(button, button + '''
          <button type="button" id="refs-pdf-save-association" data-ui-icon="link" disabled hidden>Zuordnung speichern</button>''')
    return header, bundle
