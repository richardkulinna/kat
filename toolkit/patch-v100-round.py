"""One PDF review selection, stored with the project and its normal undo stack."""
from pathlib import Path


def apply(header, bundle):
    root = Path(__file__).parent
    controls = (root / "round-100.js").read_text(encoding="utf-8")
    style = (root / "round-100.css").read_text(encoding="utf-8")

    def edit(key, replacement):
        nonlocal bundle
        if bundle.count(key) != 1:
            raise ValueError(f"PDF round anchor changed: {key[:80]}")
        bundle = bundle.replace(key, replacement, 1)

    # KPDF reassigns IDs to imported comments. Only rewrite the selection when
    # importing rows into an empty store, not on restore over existing rows.
    anchor = 'importedComments:!1,sourceId:'
    edit(anchor, '''...Array.isArray(t.reviewRound100)&&{
      reviewRound100:t.reviewRound100.filter(id=>typeof id==="string"&&id.length<=512)
    },''' + anchor)
    edit('const imported=[];\n      for(const row of input82){',
         '''const imported=[], roundIds100=new Map();
      for(const row of input82){''')
    edit('imported.push({id:$e(),text:row.text,anchor,color:toolkitCommentColorChoice(row.color),',
         '''const fresh100=$e();
        roundIds100.set("comment/"+row.id, "comment/"+fresh100);
        imported.push({id:fresh100,text:row.text,anchor,color:toolkitCommentColorChoice(row.color),''')
    edit('prev=>prev.length?prev:imported);', '''prev=>{
          if(prev.length)return prev;
          if(r.project.reviewRound100)r.project.reviewRound100=r.project.reviewRound100.map(
            key=>roundIds100.get(key)??key);
          return imported;
        });''')

    # Page ids are optional. The PDF source index is unique and stable when
    # pages are reordered and KPDF files reopened.
    edit('id:"note92-"+p.id+"-"+mark.id,mark92:mark,',
         'id:"note92-"+p.source+"-"+mark.id,mark92:mark,')
    edit('anchor:{kind:"pdf-mark",page,pageId:p.id,markId:mark.id,label:"Notiz"}',
         'anchor:{kind:"pdf-mark",page,pageId:p.id,pdfSource:p.source,markId:mark.id,label:"Notiz"}')
    edit('}).sort((a,b)=>a.page92-b.page92);', '}).sort(compare100);')
    anchor = '  function rememberView() {\n    recentViews.delete(session.scope.key);'
    edit(anchor, controls + '\n' + anchor)
    anchor = '    const completed = records.filter(record => record.resolved === true).length;'
    edit(anchor, '''    const pool100 = refreshRound100();
    const completed = pool100.filter(record => record.resolved === true).length;''')
    edit('filterLabels.all + " " + records.length;', 'filterLabels.all + " " + pool100.length;')
    edit('filterLabels.open + " " + (records.length - completed);',
         'filterLabels.open + " " + (pool100.length - completed);')
    edit('visible = records.filter(record => {\n      if (filter !== "all"',
         'visible = pool100.filter(record => {\n      if (filter !== "all"')
    anchor = '      jump.append(location, message, kv("locate-fixed"));'
    edit(anchor, '''      if (session.draft100) {
        item.append(picker100(record,location,message));
        return item;
      }
''' + anchor)

    # A deferred selectionchange or viewport repaint can clear pdf81Paint
    # immediately after a jump. The brief review highlight isn't a selection.
    edit('''host.append(flash);pdf81Paint.push(flash);
          setTimeout(()=>flash.remove(),2800);''', '''host.append(flash);
          const listeners100 = new AbortController();
          const clear100 = () => {
            listeners100.abort();
            clearTimeout(timer100);
            flash.remove();
          };
          const timer100 = setTimeout(clear100,2800);
          for(const event of ["pointerdown","keydown"])document.addEventListener(
            event,clear100,{capture:true,signal:listeners100.signal});''')
    # The resume action uses the ordinary jump and its error handling, even
    # when the first pending item is hidden by the current search or filter.
    event = '      jump.addEventListener("click", async () => {'
    begin = bundle.index(event, bundle.index('function toolkitInstallCommentReview()'))
    end = bundle.index('      });\n      const state = toolkitCommentStatusCheckbox(scope, record,', begin)
    handler = bundle[begin+len(event):end]
    bundle = bundle[:begin] + '      jump.addEventListener("click", () => jump100(record, jump));' + bundle[end + len('      });'):]
    anchor = '  function render() {\n    const pool100 = refreshRound100();'
    edit(anchor, '''  async function jump100(record, jump) {
    const scope = session?.scope;''' + handler + '''  }

''' + anchor)
    edit('    session = {scope,trigger};\n    const restored = recentViews.get(scope.key);',
         '''    session = {scope,trigger};
    toolbar100.hidden=true;
    const restored = recentViews.get(scope.key);''')
    edit('    if (event.altKey || event.shiftKey) return;\n    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {',
         '''    if(event.key==="Escape" && session?.draft100) {
      event.preventDefault();
      event.stopPropagation();
      edit100.click();
      return;
    }
    if (event.altKey || event.shiftKey) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f") {''')
    edit('const first = list.querySelector(".toolkit-comment-review-jump");',
         'const first = list.querySelector(".toolkit-comment-review-jump,.round100-pick input");')
    edit('if (session?.scope.key === scope.key) status.textContent = resolved ? "Kommentar erledigt." : "Kommentar wieder geöffnet.";',
         '''if (session?.scope.key === scope.key) {
            status.textContent = resolved ? "Kommentar erledigt." : "Kommentar wieder geöffnet.";
            if(scope.area==="pdf" && resolved) reopen100(scope,record);
          }''')
    # Let the PDF occupy the full viewport on narrow screens. Keep explicit
    # preferences independently for the wide and narrow layouts in this window.
    edit('let r=(c,u)=>Pe(c).addEventListener("click",u);for(let c of["pdf-open","pdf-empty-open"])',
         '''const narrow100=matchMedia("(max-width: 480px)");
    const pageRail100=new Map();
    const layout100=()=>{
      const narrow=narrow100.matches;
      const rail=Pe("pdf-pages"),show=pageRail100.get(narrow)??!narrow;
      Pe("pdf-pages-toggle").setAttribute("aria-expanded",String(show));
      if(rail.hidden===show)rail.hidden=!show;
    };
    narrow100.addEventListener("change",layout100);
    layout100();
    let r=(c,u)=>Pe(c).addEventListener("click",u);for(let c of["pdf-open","pdf-empty-open"])''')
    edit('r("pdf-pages-toggle",()=>{let c=Pe("pdf-pages");c.hidden=!c.hidden,Pe("pdf-pages-toggle").setAttribute("aria-expanded",String(!c.hidden)),wL()})',
         '''r("pdf-pages-toggle",()=>{
      pageRail100.set(narrow100.matches,Pe("pdf-pages").hidden);
      layout100();
      wL();
    })''')
    if header.count('</head>') != 1:
        raise ValueError("Missing HTML header")
    return header.replace('</head>', f'<style id="round100">{style}</style></head>'), bundle
