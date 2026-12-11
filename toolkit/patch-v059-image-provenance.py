"""Preserve original image attribution when a document uses an edited version."""

from pathlib import Path


ROOT = Path(__file__).parent


def apply(header, bundle):
    def patch(old, new, count=1):
        nonlocal bundle
        occurrences = bundle.count(old)
        if occurrences != count:
            raise ValueError(f"Image provenance anchor expected {count}, found {occurrences}: {old[:120]}")
        bundle = bundle.replace(old, new)

    source = (ROOT / "toolkit-v059-image-provenance.js").read_text(encoding="utf-8")
    patch("function Zn(t){", source + "\nfunction Zn(t){")
    patch('i=Number.isInteger(t.year)&&t.year>0&&t.year<=9999?t.year:r?2026:null;return{',
          'i=Number.isInteger(t.year)&&t.year>0&&t.year<=9999?t.year:r?2026:null,identity=toolkitImageIdentity(t.imageIdentity),provenance=toolkitNormalizeImageProvenance(t.imageProvenance);return{')
    patch('sourceUrl:n("sourceUrl"),licenseUrl:n("licenseUrl")}}var xs=',
          'sourceUrl:n("sourceUrl"),licenseUrl:n("licenseUrl"),...identity&&{imageIdentity:identity},...provenance&&{imageProvenance:provenance}}}var xs=')

    # Keep a registry's source metadata and a particular document image's edit state independent.
    patch('license:e.csl.license||e.credit?.license||t.license}:t}',
          'license:e.csl.license||e.credit?.license||t.license,imageIdentity:t.imageIdentity,imageProvenance:t.imageProvenance}:t}')
    patch('if(!n||!(n.sourceUrl||n.author||n.creditLine||n.licenseUrl||n.provider==="embedded"))return"";',
          'if(!n)return"";if(!(n.sourceUrl||n.author||n.creditLine||n.licenseUrl||n.provider==="embedded"))return toolkitImageAttribution("",n);')
    patch('o.push(n.license,n.licenseUrl),o.filter(Boolean).join(" \\xB7 ")}var _m=',
          'o.push(n.license,n.licenseUrl),toolkitImageAttribution(o.filter(Boolean).join(" \\xB7 "),n)}var _m=')
    patch('let i=new Map,o=new Map,a=new Map;for(let b of t){let v=Ei(b);',
          'let i=new Map,o=new Map,a=new Map,modifiedAssets=new Map,modifiedReferences=new Map;for(let b of t){let v=Ei(b);')
    patch('let v=Qq(b);v&&a.set(fEe(v),v)}let s=new Map;',
          'let v=Qq(b);if(!v)continue;const key=fEe(v);if(v.imageProvenance)modifiedAssets.set(key,v);a.set(key,v)}let s=new Map;')
    patch('o.set(A,x),l.set(b,{ref:y,credit:x})}', 'o.set(A,x),l.set(b,{ref:y,credit:x});if(modifiedAssets.has(b))modifiedReferences.set(A,modifiedAssets.get(b))}')
    patch('function f(){return n==="kecs"?[...i.values()]',
          'function f(){let entries=n==="kecs"?[...i.values()]')
    patch('u.bibliographyEntries().map(([b,v])=>[b,loe(v,o.get(b))])}let p=',
          'u.bibliographyEntries().map(([b,v])=>[b,loe(v,o.get(b))]);return entries.map(([id,text])=>[id,toolkitImageAttribution(text,modifiedReferences.get(id),true)])}let p=')
    patch('function w(b,v="auto"){let k=g(b);if(!k)return"";let{ref:x,credit:y}=k;return v!==',
          'function w(b,v="auto",transform=text=>text){let k=g(b);if(!k)return"";let{ref:x,credit:y}=k;const text=v!==')
    patch('u.number(x)+". ":"")+d(x)}return{...u,full:d,inline:h,bibliography:p,mediaBibliography:m,caption:w,credit:b=>g(b)?.credit,count:i.size,citations:t}',
          'u.number(x)+". ":"")+d(x);return toolkitImageAttribution(transform(text),b.credit)}return{...u,full:d,inline:h,bibliography:p,mediaBibliography:m,caption:w,credit:b=>{const value=g(b)?.credit;return value&&{...value,imageIdentity:b.credit?.imageIdentity,imageProvenance:b.credit?.imageProvenance}},count:i.size,citations:t}')
    patch('caption:s=>a(i.caption(s,r))', 'caption:s=>i.caption(s,r,a)')

    # Both import paths already know the original file fingerprint.
    patch('credit:t.credit??{title:t.title}', 'credit:toolkitImageCreditWithIdentity(t.credit??{title:t.title},r)', 3)
    patch('async function yb(t){return(await Boe(t)).credit}',
          'async function yb(t){const {credit,sha1,originalSize}=await Boe(t);return toolkitImageCreditWithIdentity(credit,{sha1,size:originalSize})}')

    # Applying neutral effect settings leaves the file and undo stack alone.
    patch('let x;if(l.addEventListener("submit",y=>{y.preventDefault();try{let A=document.createElement("canvas");',
          'let x,applied=false;if(l.addEventListener("submit",y=>{y.preventDefault();try{const type=u.value,settings=w();applied=true;if(!toolkitImageEffectChanges(type,d.value,settings)){s.close();return}let A=document.createElement("canvas");')
    patch('r&&yae.delete(r),Cr("image.effect",u.value),s.close()}catch(A){s.remove(),a(A)}}),s.addEventListener("close",()=>{!x&&r&&yae.set(r,{source:t,type:u.value,amount:d.value,options:w(),comparing:f.getAttribute("aria-pressed")==="true"}),s.remove(),o(x??null)',
          'r&&yae.delete(r),Cr("image.effect",u.value),s.close()}catch(A){s.remove(),a(A)}}),s.addEventListener("close",()=>{!applied&&r&&yae.set(r,{source:t,type:u.value,amount:d.value,options:w(),comparing:f.getAttribute("aria-pressed")==="true"}),s.remove(),o(x&&x!==t?{src:x,change:u.value==="crop"?"crop":"filter"}:null)')
    patch('let t=$a();if(!(t?.type!=="image"||!t.src))try{let e=await K6',
          'let t=$a(),slide=yt();if(!(t?.type!=="image"||!t.src||t.locked||t.placeholder))try{let e=await K6')
    patch('if(!e)return;en(()=>{t.src=e}),Yr("Bildeffekt angewendet.',
          'if(!e||yt()!==slide||!slide.objects.includes(t))return;en(()=>{t.src=e.src;t.credit=toolkitImageChangedCredit(t.credit,e.change)}),Yr("Bildeffekt angewendet.')
    patch('nodeAt(n)===r&&(e.chain().focus().setNodeSelection(n).updateAttributes("image",{src:i,height:null}).run()',
          'nodeAt(n)===r&&(e.chain().focus().setNodeSelection(n).updateAttributes("image",{src:i.src,credit:toolkitImageChangedCredit(r.attrs.credit,i.change),height:null}).run()')
    patch('if(!(r?.type.name!=="image"||r.attrs.icon))try{let i=await K6',
          'if(!(r?.type.name!=="image"||r.attrs.icon||r.attrs.placeholder))try{let i=await K6')
    patch('if(!t||t.type!=="image"||t.locked)return;let n=await K6',
          'if(!t||t.type!=="image"||t.locked||t.placeholder)return;let n=await K6')
    patch('if(n){if(!xx(n))throw new Error("Das bearbeitete Bild',
          'if(n&&kd.includes(e)&&e.document.layers.includes(t)){if(!xx(n.src))throw new Error("Das bearbeitete Bild')
    patch('pA(t.id,{src:n},e),e===Re&&qa("Bildeffekt angewendet.")',
          'pA(t.id,{src:n.src,credit:toolkitImageChangedCredit(t.credit,n.change)},e),e===Re&&qa("Bildeffekt angewendet.")')

    # Filling an actual clipping frame also changes the image as shown in the document.
    patch('let r=await (n.kind?toolkitFrameMedia(n):pl(n)),{editor:i}=t;if(i.isDestroyed)return;',
          'let r=await (n.kind?toolkitFrameMedia(n):pl(n)),image=await mp(r.src),{editor:i}=t;if(i.isDestroyed)return;const {frameShape,width,height}=e.attrs;r={...r,credit:toolkitImageFrameCredit(r.credit,{shape:frameShape,width,height,image})};')
    patch('let n=await (e.kind?toolkitFrameMedia(e):pl(e));if(!yt().objects.includes(t)',
          'let n=await (e.kind?toolkitFrameMedia(e):pl(e)),image=await mp(n.src);n={...n,credit:toolkitImageFrameCredit(n.credit,{shape:t.frameShape,width:t.w,height:t.h,image})};if(!yt().objects.includes(t)')
    patch('let l=vo(t,a.citationStyle),c=Math.min(1,(r?.w??a.width*.65)',
          'if(s)t={...t,credit:toolkitImageFrameCredit(t.credit,{shape:s.frameShape,width:s.width,height:s.height,image:o})};let l=vo(t,a.citationStyle),c=Math.min(1,(r?.w??a.width*.65)')
    return header, bundle
