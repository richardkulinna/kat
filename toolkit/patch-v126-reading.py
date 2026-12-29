"""Contain long source previews and verify note passages before navigation."""
from pathlib import Path
def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1: raise ValueError(f"{bundle.count(key)} matches of {key[:66]}")
        bundle=bundle.replace(key,replacement)
    edit('large && delay ? Math.max(delay, 500) : delay',
         'large && delay ? Math.max(delay, mode==="plain"?250:500) : delay')
    # HTML removes the first line feed immediately after a pre start tag.
    edit('function toolkitCodePlainMediaPreview(source) {',r"""function toolkitCodePlainMediaPreview(source) {
  if(source.startsWith("\n"))source="\n"+source;""")
    # Work inside the existing sandbox. Only process the single plain pre
    # after the source has passed through the established format adapters.
    edit("function codeFrame96(){","function codeFrame96(plain126){")
    edit("codeFrame96.toString()+')()", '''codeFrame96.toString()+')('+(mode!=="html"&&mode!=="markdown"&&mode!=="css")+')''')
    key='        const next=parser.parseFromString(data,"text/html");'
    edit(key,key+'\n        if(plain126)blocks126(next.body);')
    key='    let previous;\n    function change(target,old,next){'
    edit(key,(root/'source126.js').read_text()+'\n'+key)
    start=bundle.index('function locateNote114(text,anchor){')
    end=bundle.index('toolkitHub70.register("notes", (container, requested) => {',start)
    locate,choose=(root/'passage126.js').read_text().split('// @choose126')
    bundle=bundle[:start]+locate+'\n'+bundle[end:]
    edit('if(text)paragraphs114.push({docId:current.id,position:start+match.index+match[0].indexOf(text),text});','''if(text){
        const position=start+match.index+match[0].indexOf(text);
        const begin=body.value.lastIndexOf("\\n",position-1)+1,stop=body.value.indexOf("\\n",position);
        const whole126=body.value.slice(begin,stop<0?undefined:stop).trim()===text;
        paragraphs114.push({docId:current.id,position,text,whole126});
      }''')
    # Re-importing an explicit selection may reuse the card for that very
    # position. Opening a link alone may not choose among several hits.
    edit("        const position=locateNote114(note.text,card.note114);","""        const ref=card.note114;
        const position=Number.isInteger(ref.position)&&note.text.startsWith(ref.text,ref.position)
          &&paragraphs114.some(p=>p.position===ref.position&&p.text===ref.text)
          ?ref.position:locateNote114(note.text,ref);""")
    edit('    const at=locateNote114(body.value,requested);',choose)
    edit('    status.textContent="Originalstelle aus Boards markiert.";','''    status.textContent=at===requested.position?"Originalstelle aus Boards markiert.":"Verschobene Textstelle aus Boards markiert.";
    }''')
    return header.replace('</head>',"""<style>
dialog.noteChoice126{width:min(90vw,32rem);max-height:80dvh;padding:calc(2 * var(--x));color:var(--at-ink);background:color-mix(in srgb,var(--at-bg) 70%,transparent);backdrop-filter:blur(25px);overflow:auto;border:1px solid var(--at-line);border-radius:var(--x)}
.noteChoice126 mark{background:color-mix(in srgb,var(--hub-accent,#ffc166) 29%,transparent);color:inherit;font-weight:650}
.noteChoice126 h2{margin-block:0 .5em;font-size:1.2rem}
.noteChoice126 button{display:block;width:100%;text-align:left;overflow-wrap:anywhere;white-space:normal;height:auto;padding:.75em;background:transparent;color:inherit;border:0;border-bottom:1px solid var(--at-line)}
.noteChoice126 button:is(:hover,:focus-visible){background:color-mix(in srgb,currentColor 10%,transparent)}
.noteChoice126 button b{display:block}
</style></head>""",1),bundle
