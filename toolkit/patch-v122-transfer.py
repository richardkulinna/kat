"""PDF 0.122 · compare comments across editions without touching the old file."""
from pathlib import Path


def apply(header,bundle):
    root=Path(__file__).parent
    def edit(key,replacement):
        nonlocal bundle
        if bundle.count(key)!=1:raise ValueError(f'PDF transfer hook {key!r}')
        bundle=bundle.replace(key,replacement,1)
    hook='<button id="review92"'
    if header.count(hook)!=1:raise ValueError(hook)
    header=header.replace(hook,'<button id="transfer122" type="button" aria-haspopup="dialog" aria-expanded="false" data-ui-icon="messages-square" data-pdf-needs-document disabled>Kommentare übernehmen</button>'+hook)
    header=header.replace('</head>','<style>'+(root/'transfer122.css').read_text()+'</style></head>',1)
    edit('async pageInfo(e,n=!1){', '''async runs122(num){
      const page=await this.#t.getPage(num);
      try{
        const {items,styles}=await page.getTextContent();
        return textRuns122(items,styles,page.getViewport({scale:1}));
      }finally{page.cleanup()}
    }
    async pageInfo(e,n=!1){''')
    edit('function toolkitInstallCommentReview() {',(root/'transfer122.js').read_text()+'''
function toolkitInstallCommentReview() {
  Pe("transfer122").onclick=openTransfer122;''')
    edit('async function toolkitCommentUpdate(scope, change) {','async function toolkitCommentUpdate(scope, change,valid122) {')
    edit('next = change(Array.isArray(request.result) ? request.result : []);',
         'if(typeof valid122==="function"&&!valid122()){transaction.abort();return}next = change(Array.isArray(request.result) ? request.result : []);')
    edit('const message = Po("span", record.text);','''const message = Po("span", record.text);
      if(scope.area==="pdf")for(const reply of pdfReplies122(record.replies122))
        message.append(Po("small","↳ "+[reply.author,reply.text].filter(Boolean).join(" · "),"reply122"));''')
    edit('[record.text, record.anchor.label, record.anchor.quote].filter(Boolean)',
         '[record.text, record.anchor.label, record.anchor.quote,...pdfReplies122(record.replies122).map(r=>r.author+" "+r.text)].filter(Boolean)')
    edit('resolved:row.resolved===true,author:pdfAuthor100(row),created:',
         'resolved:row.resolved===true,replies122:pdfReplies122(row.replies122),author:pdfAuthor100(row),created:')
    edit('list.push({id,kind:"note",text:row.text,author:pdfAuthor100(row),',
         'list.push({id,kind:"note",text:row.text,author:pdfAuthor100(row),replies122:row.replies122,')
    edit('page.node.addAnnot(ctx.register(dict));\n}\nfunction bTt(',
         'attach122(doc,page,note,dict);\n}\nfunction bTt(')
    edit('e.node.addAnnot(t.context.register(u))}var Up=', 'attach122(t,e,n,u)}var Up=')
    # Native PDF reply annotations must remain linked to the original parent.
    # Do not recreate them as detached editable sticky notes on PDF round trip.
    edit('for(let s of o){if(s.subtype!=="Text"||!s.contentsObj?.str?.trim()||!s.rect)continue;',
         '''const parents122=new Set(o.map(row=>row.inReplyTo).filter(Boolean));
    for(let s of o){if(s.subtype!=="Text"||s.inReplyTo||parents122.has(s.id)||!s.contentsObj?.str?.trim()||!s.rect)continue;''')
    edit('function Qqe(t,e,n){let r=t.node.Annots();if(!r)return[];',
         '''function Qqe(t,e,n){let r=t.node.Annots();if(!r)return[];
    const parents122=new Set();
    for(let j=0;j<r.size();j++)try{
      const a=r.lookup(j);if(a instanceof Qt&&a.get(oe.of("IRT")))parents122.add(String(a.get(oe.of("IRT"))));
    }catch{}''')
    edit('if(!(c instanceof Qt)||c.lookup(oe.of("Subtype"))?.toString()!=="/Text")continue;',
         'if(!(c instanceof Qt)||c.get(oe.of("IRT"))||parents122.has(String(r.get(l)))||c.lookup(oe.of("Subtype"))?.toString()!=="/Text")continue;')
    return header,bundle
