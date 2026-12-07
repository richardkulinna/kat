"""Use explicit source metadata and accept AVIF in Toolkit's image importers."""

import re
from pathlib import Path


ROOT = Path(__file__).parent


def replace(source, old, new, expected=1):
    count = source.count(old)
    if count != expected:
        raise ValueError(f"Expected {expected} 0.37 format anchors, found {count}: {old[:120]}")
    return source.replace(old, new)


def apply(header, bundle):
    header = replace(header, 'accept="image/png,image/jpeg,image/gif,image/webp,.svg"',
                     'accept="image/png,image/jpeg,image/gif,image/webp,image/avif,.avif,.svg"', expected=4)
    header = replace(header, '.png,.jpg,.jpeg,.gif,.webp,.svg" multiple hidden>',
                     '.png,.jpg,.jpeg,.gif,.webp,.avif,.svg" multiple hidden>')

    marker = 'function coe(t){'
    bundle = replace(bundle, marker, (ROOT / 'toolkit-v037-avif.js').read_text() + "\n" + marker)
    bundle = replace(bundle, 'async function uoe(t,e){', 'async function uoe(t,e){if(e==="image/avif")return toolkitAvifValidate(t);')
    bundle = replace(bundle, 'let e=new Uint8Array(await t.slice(0,12).arrayBuffer()),n=coe(e);',
                     'let e=await t.slice(0,4096).arrayBuffer(),n=coe(new Uint8Array(e))||(toolkitAvifHeader(new DataView(e),t.size)?"image/avif":"");')
    bundle = replace(bundle, r'JPEG-, WebP-, GIF- oder SVG-Datei.', r'JPEG-, WebP-, GIF-, AVIF- oder SVG-Datei.')
    asset = 'return{kind:"image",src:await new Promise((o,a)=>{let s=new FileReader;'
    bundle = replace(bundle, asset, 'return{kind:"image",src:t.blob.type==="image/avif"?await toolkitAvifRasterData(t.blob):await new Promise((o,a)=>{let s=new FileReader;')
    bundle = replace(bundle, r't.type==="image/svg+xml"||/\.svg$/iu.test(t.name)',
                     r't.type==="image/svg+xml"||/\.svg$/iu.test(t.name)||toolkitAvifFileHint(t)', expected=2)
    bundle = replace(bundle, r'"W\xE4hle PNG, JPG, GIF, WebP oder SVG."', r'"W\xE4hle PNG, JPG, GIF, WebP, AVIF oder SVG."')
    bundle = replace(bundle, r'"W\xE4hle ein Bild im Format PNG, JPG, GIF oder WebP."',
                     r'"W\xE4hle ein Bild im Format PNG, JPG, GIF, WebP, AVIF oder SVG."')

    for old, new, count in (
        ('.png,.jpg,.jpeg,.webp,.gif,.svg"', '.png,.jpg,.jpeg,.webp,.gif,.avif,.svg"', 1),
        ('.png,.jpg,.jpeg,.gif,.webp,.svg"', '.png,.jpg,.jpeg,.gif,.webp,.avif,.svg"', 1),
        (r'(png|jpe?g|gif|webp|svg)', r'(png|jpe?g|gif|webp|avif|svg)', 1),
        (r'(png|jpe?g|webp|gif|svg)', r'(png|jpe?g|webp|gif|avif|svg)', 2),
        (r'(svg|png|jpe?g|webp|gif)', r'(svg|png|jpe?g|webp|gif|avif)', 1),
    ):
        bundle = replace(bundle, old, new, expected=count)

    for old, new in (
        ('i=new Blob(n),o=coe(new Uint8Array(await i.slice(0,12).arrayBuffer()));',
         'i=new Blob(n),header=await i.slice(0,4096).arrayBuffer(),o=coe(new Uint8Array(header))||(toolkitAvifHeader(new DataView(header),i.size)?"image/avif":"");'),
        (r'PNG-, JPEG-, WebP- oder GIF-Bild.', r'PNG-, JPEG-, WebP-, GIF- oder AVIF-Bild.'),
        ('let u=await new Promise((d,h)=>{let f=new FileReader;f.onload=()=>d(f.result),f.onerror=()=>h(new Error(',
         'let u=c.type==="image/avif"?await toolkitAvifRasterData(c):await new Promise((d,h)=>{let f=new FileReader;f.onload=()=>d(f.result),f.onerror=()=>h(new Error('),
        ('Mkt=new Set(["image/png","image/jpeg","image/gif","image/webp"])',
         'Mkt=new Set(["image/png","image/jpeg","image/gif","image/webp","image/avif"])'),
    ):
        bundle = replace(bundle, old, new)

    crossref = re.compile(r'return ZE\(\{type:\{"journal-article".*?ISSN:c\.ISSN\?\.\[0\]\}\)\}')
    bundle, count = crossref.subn('return ZE(toolkitReferenceCrossrefCsl(c,t))}', bundle)
    if count != 1:
        raise ValueError(f"Expected one Crossref metadata mapper, found {count}")
    for old, new in (
        ('type:o?"book":i?"article-journal":a?"webpage":"document"',
         'type:o?"book":i?"document":a?"webpage":"document"'),
        ('type:h?"article-journal":d.csl.type',
         'type:toolkitReferencePdfType(s(a("prism:aggregationtype")),s(a("dc:type")),d.csl.type)'),
        ('"ScholarlyArticle","NewsArticle","BlogPosting","Book","Report","Dataset","WebPage"',
         '"ScholarlyArticle","NewsArticle","BlogPosting","Book","Chapter","Report","Dataset","WebPage","TechArticle","Thesis"'),
        ('d={Book:"book",Article:"article-journal",ScholarlyArticle:"article-journal",NewsArticle:"article-newspaper",Dataset:"dataset",Report:"report",BlogPosting:"post-weblog"},h=[s["@type"]].flat().map(m=>d[m]).find(Boolean)',
         'h=[s["@type"]].flat().map(toolkitReferencePageType).find(Boolean),type=a("citation_journal_title")?"article-journal":a("citation_conference_title")?"paper-conference":a("citation_book_title")?"chapter":h||"webpage"'),
        ('type:a("citation_journal_title")||a("citation_doi")?"article-journal":h||"webpage"', 'type'),
        ('"container-title":a("citation_journal_title","citation_conference_title"),publisher:a("citation_publisher","dc.publisher","og:site_name")||s.publisher?.name',
         '"container-title":a("citation_journal_title","citation_conference_title","citation_book_title","og:site_name"),publisher:a("citation_publisher","dc.publisher")||s.publisher?.name'),
        (r'page:[a("citation_firstpage"),a("citation_lastpage")].filter(Boolean).join("\u2013")',
         'page:toolkitReferencePageTypes.has(type)?toolkitReferencePageRange(a("citation_firstpage"),a("citation_lastpage")):undefined'),
        ('Uq={"article-journal":"Zeitschriftenartikel",book:', 'Uq={article:"Artikel","article-journal":"Zeitschriftenartikel","article-newspaper":"Zeitungsartikel","article-magazine":"Magazinartikel","post-weblog":"Blogbeitrag",entry:"Nachschlagewerkbeitrag",periodical:"Periodikum",manuscript:"Manuskript",software:"Software",standard:"Norm",motion_picture:"Film oder Video",collection:"Sammlung",book:'),
        (r'let n=/^[a-z-]{1,48}$/u.test(t.type??"")?t.type:"document"', r'let n=/^[a-z][a-z_-]{0,47}$/u.test(t.type??"")?t.type:"document"'),
    ):
        bundle = replace(bundle, old, new)
    return header, bundle
