// PDF.js lays out text in unrotated crop space. The CSS layer applies the native
// turn, the enclosing sheet the editor turn. Keep reading order independent of both.
const columnLayout100 = new WeakMap();
function glyphTurn100(span) {
  return Ty(parseFloat(span.style.getPropertyValue("--rotate")) || 0);
}
function column100(range, layer, page, turn, spans) {
  const first = range.startContainer.parentElement?.closest("span[role=presentation]");
  const last = range.endContainer.parentElement?.closest("span[role=presentation]");
  if (range.startContainer.nodeType!==3 || range.endContainer.nodeType!==3 ||
      !first || !last || first===last || !layer.contains(first) || !layer.contains(last) ||
      first.dir==="rtl" || last.dir==="rtl" || glyphTurn100(first)!==glyphTurn100(last)) return;
  const angle = glyphTurn100(first);
  const rotation = Ty(turn + angle);
  let layout = columnLayout100.get(layer);
  const key = [rotation, page.width, page.height, spans.length].join("/");
  if (!layout || layout.key!==key) {
    // Collect all layout reads once per rendered layer. A shared, empty gutter
    // must separate actual lines on both sides. A short last line is sufficient.
    const runs=[];
    for (const span of spans) {
      if (!span.textContent.trim() || glyphTurn100(span)!==angle) continue;
      const box = span.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const a=a7((box.left-page.left)/page.width,(box.top-page.top)/page.height,rotation);
      const b=a7((box.right-page.left)/page.width,(box.bottom-page.top)/page.height,rotation);
      runs.push({span,x:Math.min(a.x,b.x),end:Math.max(a.x,b.x),
        y:(a.y+b.y)/2,h:Math.abs(a.y-b.y)});
    }
    runs.sort((a,b)=>a.y-b.y);
    const rows=[];
    for (const run of runs) {
      let row=rows.at(-1);
      if (!row || run.y-row[0].y>.5*Math.min(run.h,row[0].h)) rows.push(row=[]);
      row.push(run);
    }
    const gaps=new Uint32Array(101);
    for(const row of rows) {
      row.sort((a,b)=>a.x-b.x);
      let edge=row[0].end;
      for(let i=1;i<row.length;i++){
        const right=row[i].x;
        if(right-edge>=.08) {
          const lo=Math.max(22,Math.ceil(100*(edge+.035)));
          const hi=Math.min(78,Math.floor(100*(right-.035)));
          for(let k=lo;k<=hi;k++)gaps[k]++;
        }
        edge=Math.max(edge,row[i].end);
      }
    }
    let cut=50;
    for(let i=22;i<=78;i++){
      if(gaps[i]>gaps[cut] || (gaps[i]===gaps[cut] && Math.abs(50-i)<Math.abs(50-cut)))cut=i;
    }
    const index=new Map(),parts=[[],[]];
    if(gaps[cut]>=2){
      let section=0;
      for(const row of rows){
        // A spanning title separates two blocks. Never extend the selection past it.
        if(row.some(r=>r.x<cut/100 && r.end>cut/100)){section++;continue}
        for(const r of row){
          const col=Number(r.x>=cut/100);
          index.set(r.span,{col,section,i:parts[col].length,row});
          parts[col].push(r.span);
        }
      }
    }
    layout={key,index,parts};
    columnLayout100.set(layer,layout);
  }
  const a=layout.index.get(first),b=layout.index.get(last);
  if(!a || !b || a.section!==b.section || a.row===b.row) return;
  const {parts,index}=layout;
  let selected,reverse=false;
  if(a.col===b.col) {
    if(a.i>b.i)return;
    selected=parts[a.col].slice(a.i,b.i+1);
  } else {
    // Some content streams alternate left and right lines. A drag from the
    // bottom left to the top right can therefore have reversed DOM endpoints.
    reverse=a.col===1;
    const left=reverse?b:a, right=reverse?a:b;
    selected=[...parts[0].slice(left.i),...parts[1].slice(0,right.i+1)]
      .filter(s=>index.get(s).section===a.section);
  }
  return {selected,start:reverse?range.endOffset:range.startOffset,
    end:reverse?range.startOffset:range.endOffset};
}
function pdfAuthor100(row) {
  return typeof row?.author==="string" ? row.author.trim().slice(0,180) : "";
}
